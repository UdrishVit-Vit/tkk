#!/usr/bin/env bash
# Offline fixtures only. Run as an unprivileged user.
set -euo pipefail

here=$(cd -- "$(dirname -- "$0")" && pwd)
for script in "$here"/*.sh; do bash -n "$script"; done
printf 'PASS Bash syntax\n'
if command -v shellcheck >/dev/null; then
    if shellcheck "$here"/*.sh; then printf 'PASS ShellCheck\n'; else printf 'FAIL ShellCheck\n'; exit 1; fi
else
    printf 'NOT_RUN ShellCheck unavailable\n'
fi

"${PYTHON:-python3}" - "$here/tkk" <<'PY'
from contextlib import contextmanager, ExitStack, nullcontext, redirect_stdout
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO, StringIO
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import hashlib
import importlib.machinery
import importlib.util
import json
import os
import socket
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import threading

sys.dont_write_bytecode = True
loader = importlib.machinery.SourceFileLoader("tkk_fixture", sys.argv[1])
module = importlib.util.module_from_spec(importlib.util.spec_from_loader(loader.name, loader))
loader.exec_module(module)
old_rev = "a" * 40
new_rev = "b" * 40
transfer = "c" * 32 + "/fixture.tar.gz"
failures = 0


def expect_failure(message, operation, *args, **kwargs):
    try:
        operation(*args, **kwargs)
    except module.Failure as error:
        assert message in str(error), str(error)
    else:
        raise AssertionError("Operation unexpectedly succeeded")


def case(name, operation):
    global failures
    try:
        operation()
        print(f"PASS {name}")
    except Exception as error:
        failures += 1
        print(f"FAIL {name}: {error!r}")


def fixture(path, *, revision=new_rev, entry=True, extra=(), asset=b"export default true;"):
    with tarfile.open(path, "w:gz") as archive:
        for directory in (".output", ".output/server", ".output/public", ".output/public/_nuxt"):
            info = tarfile.TarInfo(directory)
            info.type = tarfile.DIRTYPE
            archive.addfile(info)
        files = {
            ".output/REVISION": (revision + "\n").encode(),
            ".output/public/_nuxt/app.js": asset,
        }
        if entry:
            files[".output/server/index.mjs"] = b"export default {};"
        for name, data in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(data)
            info.mode = 0o644
            archive.addfile(info, BytesIO(data))
        for name, kind, target in extra:
            info = tarfile.TarInfo(name)
            info.type = kind
            info.linkname = target
            archive.addfile(info)


@contextmanager
def environment(baseline_name=old_rev):
    with tempfile.TemporaryDirectory(prefix="enoa-deployment-test-") as directory, ExitStack() as stack:
        app = Path(directory)
        releases, state, incoming = [app / name for name in ("releases", ".deploy", "incoming")]
        for path in (releases, state, incoming):
            path.mkdir()

        stack.enter_context(patch.multiple(module, APP=app, STATE=state, RELEASES=releases, INCOMING=incoming))
        stack.enter_context(patch.object(module, "guard"))
        stack.enter_context(patch.object(module, "protected"))
        stack.enter_context(patch.object(module, "usable_baseline"))
        stack.enter_context(patch.object(module, "access_as_tkk"))
        stack.enter_context(patch.object(module, "ready"))
        stack.enter_context(patch.object(module, "run"))
        stack.enter_context(patch.object(module, "fsync_dir"))
        links = {}
        if os.name != "posix":
            # Windows lacks the POSIX openat interface and may forbid symlinks.
            # Keep the real checksum, extraction and transaction state machine.
            def stage(name, digest, destination):
                archive = destination / "artifact.tar.gz"
                with (incoming / name).open("rb") as source:
                    module.copy_incoming(source, archive, digest)
                return archive

            def target(name, optional=False):
                return links.get(name)

            stack.enter_context(patch.object(module, "stage_archive", stage))
            stack.enter_context(patch.object(module, "deployment_lock", nullcontext))
            stack.enter_context(patch.object(module, "set_link", links.__setitem__))
            stack.enter_context(patch.object(module, "target_link", target))

        original_scan = module.archive_scan
        stack.enter_context(patch.object(module, "archive_scan",
            lambda archive, revision, destination=None, **_: original_scan(archive, revision, destination)))
        # Estimate tests run on arbitrary runner disks.
        stack.enter_context(patch.object(module, "RESERVE", 0))
        source = incoming / transfer
        source.parent.mkdir()
        fixture(source, revision=old_rev)
        baseline = releases / baseline_name
        baseline.mkdir()
        module.archive_scan(source, old_rev, baseline)
        module.set_link("current", baseline)
        fixture(source)
        args = SimpleNamespace(artifact=transfer, sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                               revision=new_rev, verify_only=False)
        with redirect_stdout(StringIO()):
            yield app, args


def archive_cases(root):
    valid = root / "good.tar.gz"
    fixture(valid)
    unpacked = root / "unpacked"
    unpacked.mkdir()
    case("correct archive: validate and extract", lambda: module.archive_scan(valid, new_rev, unpacked))
    case("wrong SHA256", lambda: wrong_sha(valid, root / "copied.tar.gz"))
    case("revision mismatch", lambda: expect_failure("revision mismatch", module.archive_scan, valid, old_rev))
    broken = root / "damaged.tar.gz"
    broken.write_bytes(valid.read_bytes()[:-5])
    case("damaged gzip trailer", lambda: expect_failure("damaged", module.archive_scan, broken, new_rev))
    for label, name, kind, target, expected in (
        ("path traversal", ".output/../escape", tarfile.REGTYPE, "", "noncanonical"),
        ("absolute path", "/etc/escape", tarfile.REGTYPE, "", "noncanonical"),
        ("escaping symlink", ".output/server/link", tarfile.SYMTYPE, "../../../home", "noncanonical"),
        ("absolute symlink", ".output/server/link", tarfile.SYMTYPE, "/etc/passwd", "Unsafe"),
        ("symlink with internal parent step", ".output/server/link", tarfile.SYMTYPE,
         "nested/../index.mjs", "Noncanonical"),
        ("special file", ".output/server/fifo", tarfile.FIFOTYPE, "", "Unsupported"),
        ("forbidden artifact data", ".output/.env", tarfile.REGTYPE, "", "Forbidden"),
    ):
        candidate = root / "alternate.tar.gz"
        fixture(candidate, extra=[(name, kind, target)])
        case(label, lambda: expect_failure(expected, module.archive_scan, candidate, new_rev))
    symlink = root / "internal-link.tar.gz"
    fixture(symlink, extra=[(".output/server/client", tarfile.SYMTYPE, "../public/_nuxt")])
    case("safe symlink", lambda: module.archive_scan(symlink, new_rev))
    no_entry = root / "no-entry.tar.gz"
    fixture(no_entry, entry=False)
    case("missing entry point", lambda: expect_failure("file missing", module.archive_scan, no_entry, new_rev))


def generated_content(root):
    from contextlib import closing

    for name in (".output/server/node_modules/@vue/shared",
                 ".output/server/node_modules/unhead/dist/shared/chunk.mjs", module.CONTENT_DB):
        module.path_parts(name)
    for name in (".output/shared/data", ".output/server/accounts.sqlite", module.CONTENT_DB + "-wal",
                 ".output/server/node_modules/unhead/dist/shared/.env"):
        expect_failure("Forbidden artifact path", module.path_parts, name)

    database = root / "catalog.sqlite"
    with closing(sqlite3.connect(database)) as connection:
        connection.execute("CREATE TABLE _content_info (id TEXT PRIMARY KEY)")
        connection.execute("CREATE TABLE _content_example (id TEXT PRIMARY KEY)")
        connection.commit()
        with database.open("rb") as source:
            module.validate_content_db(source)
        connection.execute("CREATE TABLE accounts (id TEXT PRIMARY KEY)")
        connection.commit()
        with database.open("rb") as source:
            expect_failure("Unexpected table", module.validate_content_db, source)


def wrong_sha(archive, destination):
    with archive.open("rb") as file:
        expect_failure("SHA256 mismatch", module.copy_incoming, file, destination, "0" * 64)


def production_identity():
    staging_id = "1" * 32
    with patch.object(Path, "read_text", return_value=staging_id), \
            patch.object(module.socket, "gethostname", return_value="vquxvxuotd"):
        expect_failure("not the registered", module.check_identity, staging_id, staging_id)
        expect_failure("not the registered", module.check_identity, "2" * 32, "3" * 32)


def port_conflict():
    with socket.socket() as occupied:
        occupied.bind(("127.0.0.1", 0))
        occupied.listen()
        assert module.select_port() != occupied.getsockname()[1]


def health_checks():
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            if self.path == "/_nuxt/app.js" and not self.server.bad_asset:
                self.send_response(200)
                self.send_header("Content-Type", "text/javascript")
                body = b"export default true;"
            elif self.path in module.HEALTH:
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=UTF-8")
                body = ('<html><div id="__nuxt">' + module.HEALTH[self.path]
                        + '<script src="/_nuxt/app.js"></script></div></html>').encode()
            else:
                self.send_response(404)
                body = b"missing"
            self.end_headers()
            self.wfile.write(body)

    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        server.bad_asset = False
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            module.health(server.server_port)
            server.bad_asset = True
            expect_failure("No working client asset", module.health, server.server_port)
        finally:
            server.shutdown()
            worker.join(timeout=5)


def concurrent():
    with environment() as (app, args):
        child_code = (
            "import fcntl,sys; "
            "f=open(sys.argv[1],'a');fcntl.flock(f,fcntl.LOCK_EX);"
            "print('locked',flush=True);sys.stdin.read()"
        )
        child = subprocess.Popen([sys.executable, "-c", child_code, str(app / ".deploy/lock")],
                                 stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        try:
            assert child.stdout.readline().strip() == "locked"
            expect_failure("holds the deployment lock", module.deploy, args)
        finally:
            child.stdin.close()
            child.wait(timeout=5)
            child.stdout.close()


def transaction_cases():
    def verify_only():
        with environment() as (app, args), patch.object(module, "preview") as preview:
            args.verify_only = True
            module.deploy(args)
            preview.assert_called_once()
            assert module.target_link("current").name == old_rev
            assert not (app / "releases" / new_rev).exists()
            module.run.assert_not_called()

    def lifecycle():
        with environment() as (_, args), patch.object(module, "preview") as preview:
            module.deploy(args)
            assert module.target_link("current").name == new_rev
            assert module.target_link("previous").name == old_rev
            restarts = module.run.call_count
            module.deploy(args)
            assert module.run.call_count == restarts
            preview.assert_called_once()
            module.rollback()
            assert module.target_link("current").name == old_rev
            assert module.target_link("previous").name == new_rev

    def broken_preview():
        with environment() as (app, args), patch.object(module, "preview", side_effect=module.Failure("Preview failed")):
            expect_failure("Preview failed", module.deploy, args)
            assert module.target_link("current").name == old_rev
            assert (app / "releases" / new_rev).is_dir()
            assert all(call.args[:2] != ("systemctl", "restart") for call in module.run.call_args_list)

    def broken_start(also_rollback):
        def restart(release):
            if release.name == new_rev or also_rollback:
                raise module.Failure("Service start failure")

        with environment() as (_, args), patch.object(module, "preview"), \
                patch.object(module, "restart_and_check", side_effect=restart) as activation:
            message = "Rollback failed" if also_rollback else "previous release restored and verified"
            expect_failure(message, module.deploy, args)
            assert activation.call_count == 2
            assert module.target_link("current").name == old_rev
            assert module.transaction_path().exists() == also_rollback
            if also_rollback:
                activation.side_effect = None
                module.rollback()
                assert not module.transaction_path().exists()

    def interruption():
        class AbruptExit(BaseException):
            pass

        with environment() as (_, args), patch.object(module, "preview"), \
                patch.object(module, "restart_and_check", side_effect=AbruptExit) as activation:
            try:
                module.deploy(args)
            except AbruptExit:
                pass
            else:
                raise AssertionError("Expected interruption")
            assert json.loads(module.transaction_path().read_text())["old"] == old_rev
            assert module.target_link("current").name == new_rev
            expect_failure("Unfinished transaction", module.deploy, args)
            activation.side_effect = None
            module.rollback()
            assert module.target_link("current").name == old_rev
            assert not module.transaction_path().exists()

    case("verify only leaves current and releases untouched", verify_only)
    case("failed Preview leaves running release untouched", broken_preview)
    case("activation, idempotent re-installation and manual rollback", lifecycle)
    case("failed service start and automatic rollback", lambda: broken_start(False))
    case("failed rollback leaves recoverable transaction", lambda: broken_start(True))
    case("interrupted switch detected and recovered", interruption)


def identity_cases():
    def repeat(directory_name, registered, conflict):
        with environment(directory_name) as (app, args), patch.object(module, "preview") as preview:
            current = module.target_link("current")
            previous = app / "releases" / new_rev
            previous.mkdir()
            module.archive_scan(app / "incoming" / transfer, new_rev, previous)
            module.set_link("previous", previous)
            source = app / "incoming" / transfer
            fixture(source, revision=old_rev)
            if registered:
                marker = current / ".artifact-sha256"
                marker.write_text(hashlib.sha256(source.read_bytes()).hexdigest() + "\n", encoding="ascii")
            if conflict:
                fixture(source, revision=old_rev, asset=b"export default false;")
            args.sha256 = hashlib.sha256(source.read_bytes()).hexdigest()
            args.revision = old_rev

            if conflict:
                expect_failure("Artifact identity conflict", module.deploy, args)
            else:
                with redirect_stdout(StringIO()) as stdout:
                    module.deploy(args)
                assert stdout.getvalue().strip() == f"Already active {old_rev}"
                module.ready.assert_called_once_with(current)

            assert module.target_link("current") == current
            assert module.target_link("previous") == previous
            assert set((app / "releases").iterdir()) == {current, previous}
            assert not module.transaction_path().exists()
            module.run.assert_not_called()
            preview.assert_not_called()

    def invalid_revision(contents, message):
        with environment(old_rev[:7]) as (app, args), patch.object(module, "preview") as preview:
            current = module.target_link("current")
            marker = current / ".output/REVISION"
            if contents is None:
                marker.unlink()
            else:
                marker.write_bytes(contents)
            expect_failure(message, module.deploy, args)
            assert module.target_link("current") == current
            assert module.target_link("previous", optional=True) is None
            assert list((app / "releases").iterdir()) == [current]
            module.run.assert_not_called()
            preview.assert_not_called()

    def rollback_to(directory_name):
        with environment(directory_name) as (_, args), patch.object(module, "preview"):
            module.deploy(args)
            module.rollback()
            assert module.target_link("current").name == directory_name
            assert module.revision_at(module.target_link("current")) == old_rev
            assert module.target_link("previous").name == new_rev
            restarts = [call for call in module.run.call_args_list
                        if call.args == ("systemctl", "restart", module.UNIT)]
            assert len(restarts) == 2

    case("repeat activation with short current name and matching legacy output",
         lambda: repeat(old_rev[:7], registered=False, conflict=False))
    case("repeat activation with full current name and matching archive checksum",
         lambda: repeat(old_rev, registered=True, conflict=False))
    case("same revision with modified legacy output is rejected",
         lambda: repeat(old_rev[:7], registered=False, conflict=True))
    case("same revision with a different registered archive is rejected",
         lambda: repeat(old_rev, registered=True, conflict=True))
    case("missing current REVISION leaves deployment untouched",
         lambda: invalid_revision(None, "Missing or unsafe .output/REVISION"))
    case("corrupt current REVISION leaves deployment untouched",
         lambda: invalid_revision(bytes([255]) * 40 + b"\n", "Invalid .output/REVISION"))
    case("rollback to a release with a short directory name", lambda: rollback_to(old_rev[:7]))
    case("rollback to a release with a full directory name", lambda: rollback_to(old_rev))


def backup_case():
    with environment() as (app, _):
        shared = app / "shared"
        shared.mkdir()
        (shared / "payload.txt").write_text("test data", encoding="ascii")
        private_key = shared / "private.key"
        private_key.write_text("synthetic TLS fixture", encoding="ascii")
        embedded = shared / "fixture.txt"
        embedded.write_text("-----BEGIN PRIVATE KEY-----\nsample", encoding="ascii")
        directory = app / "backups"
        directory.mkdir()
        with patch.object(module, "backup_sources", return_value=([shared], {private_key})):
            module.backup()
        archive, = directory.glob("*.tar.gz")
        sidecar = archive.with_name(archive.name + ".sha256")
        assert sidecar.read_text().split()[0] == hashlib.sha256(archive.read_bytes()).hexdigest()
        if os.name == "posix":
            assert archive.stat().st_mode & 0o777 == 0o600
            assert sidecar.stat().st_mode & 0o777 == 0o600
        with tarfile.open(archive) as contents:
            members = contents.getnames()
            assert any(name.endswith("/payload.txt") for name in members)
            assert not any(name.endswith(("/private.key", "/fixture.txt")) for name in members)


with tempfile.TemporaryDirectory(prefix="enoa-archive-test-") as directory:
    archive_cases(Path(directory))
    case("generated Nuxt catalog accepted and unrelated data rejected", lambda: generated_content(Path(directory)))
case("production and mismatching host identity rejected", production_identity)
case("occupied loopback port is skipped", port_conflict)
case("real loopback GET for five routes and a referenced resource", health_checks)
if os.name == "posix":
    case("concurrent deploy refused by flock", concurrent)
else:
    print("BLOCKED Linux flock and openat checks on non-POSIX host")
transaction_cases()
identity_cases()
case("backup checksum and private key exclusion", backup_case)
print("NOT_RUN Real systemd Preview, service restart, process revision proof and host restore")
sys.exit(bool(failures))
PY
