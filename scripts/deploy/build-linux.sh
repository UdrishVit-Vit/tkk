#!/usr/bin/env bash
set -euo pipefail
umask 077
die() { printf '%s\n' "$*" >&2; exit 1; }

[[ $# == 3 ]] || die "Usage: $0 REPOSITORY FULL_GIT_COMMIT EXISTING_BUILD_PARENT"
[[ $(uname -s) == Linux && $(uname -m) == x86_64 ]] || die 'Linux x86_64 required'
[[ $2 =~ ^[0-9a-f]{40}$ ]] || die 'Use a full lowercase Git commit SHA'
repo=$(realpath -e -- "$1")
revision=$2
parent=$(realpath -e -- "$3")
script_dir=$(dirname -- "$(realpath -e -- "$0")")
[[ -d $parent ]] || die 'Build parent must be a directory'
case "$parent/" in
    /srv/tkk/*|/var/lib/tkk/*|/etc/tkk/*|/var/lib/postgresql/*)
        die 'Build parent must be outside application and database storage' ;;
esac
[[ $(git -C "$repo" cat-file -t "$revision") == commit ]] || die 'Commit is unavailable'
[[ $(git -C "$repo" rev-parse --verify "$revision^{commit}") == "$revision" ]] || die 'Commit SHA mismatch'
epoch=$(git -C "$repo" show -s --format=%ct "$revision")
work=$(mktemp -d "$parent/enoa-$revision.XXXXXX")
printf 'Build directory: %s\n' "$work"
mkdir "$work/source" "$work/home" "$work/tmp"
git -C "$repo" archive "$revision" -- \
    app content public scripts patches package.json pnpm-lock.yaml pnpm-workspace.yaml \
    nuxt.config.ts content.config.ts tsconfig.json \
    ':(exclude)scripts/deploy/test-deployment.sh' |
    tar -x -C "$work/source" --no-same-owner --no-same-permissions

# A fresh HOME and a clean environment exclude external credentials and DB settings.
build_env=(env -i "PATH=$PATH" "HOME=$work/home" "TMPDIR=$work/tmp"
    "XDG_CONFIG_HOME=$work/home/.config" "LC_ALL=C.UTF-8" CI=1
    "SOURCE_DATE_EPOCH=$epoch" TKK_POSTGRES=0 NUXT_TELEMETRY_DISABLED=1)
cd "$work/source"
[[ $("${build_env[@]}" node -p 'process.versions.node') == 24.13.1 ]] || die 'Node.js 24.13.1 required'
[[ $("${build_env[@]}" pnpm --version) == 11.21.0 ]] || die 'pnpm 11.21.0 required'
"${build_env[@]}" python3 "$script_dir/tkk" internal-scan-source "$work/source"
"${build_env[@]}" pnpm install --frozen-lockfile
# pnpm 11 runs prebuild/build/postbuild as one lifecycle. Keep the previous
# frozen installation and fail if pnpm considers its dependencies stale.
"${build_env[@]}" pnpm --config.enable-pre-post-scripts=true \
    --config.verify-deps-before-run=error run build
[[ -s .output/server/index.mjs && -d .output/public/_nuxt ]] || die 'Incomplete Nuxt output'
printf '%s\n' "$revision" > .output/REVISION

artifact="enoa-$revision-linux-x64.tar.gz"
tar --sort=name --mtime="@$epoch" --owner=0 --group=0 --numeric-owner \
    -cf - .output | gzip -n > "$work/$artifact.partial"
"${build_env[@]}" python3 "$script_dir/tkk" internal-scan "$work/$artifact.partial" "$revision"
mv -T -- "$work/$artifact.partial" "$work/$artifact"
cd "$work"
sha256sum -- "$artifact" > "$artifact.sha256"
read -r digest _ < "$artifact.sha256"
"${build_env[@]}" node -e '
  const fs = require("node:fs");
  const [artifact, revision, sha256] = process.argv.slice(1);
  const manifest = { schema: 1, artifact, revision, sha256, bytes: fs.statSync(artifact).size,
    platform: "linux-x64", node: "24.13.1", pnpm: "11.21.0", tkkPostgres: 0 };
  fs.writeFileSync(artifact + ".manifest.json", JSON.stringify(manifest, null, 2) + "\n", {flag: "wx"});
' "$artifact" "$revision" "$digest"
printf 'Artifact: %s/%s\n' "$work" "$artifact"
