#!/usr/bin/env bash
# Read-only inventory adapted from Foundation 07.9.
set -euo pipefail
export LC_ALL=C PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
section() { printf '\n== %s ==\n' "$1"; }

section host
grep -E '^(ID|VERSION_ID)=' /etc/os-release
printf 'hostname=%s architecture=%s logical_cpu=%s\n' "$(hostname)" "$(uname -m)" "$(getconf _NPROCESSORS_ONLN)"
if [[ -x /opt/tkk-runtime/node/bin/node ]]; then /opt/tkk-runtime/node/bin/node --version; fi
if command -v pnpm >/dev/null; then pnpm --version; fi
uptime
free -m
df -hP /srv /opt /tmp
df -iP /srv /opt /tmp

section services
for unit in tkk.service nginx.service tkk-pg-backup.service tkk-pg-backup.timer; do
    printf '[%s]\n' "$unit"
    systemctl show "$unit" -p LoadState -p ActiveState -p SubState -p User -p WorkingDirectory -p Result
done
ss -H -ltn 'sport = :3102'

section storage
for path in /srv/tkk /srv/tkk/releases /srv/tkk/current /srv/tkk/previous /srv/tkk/shared /var/lib/tkk; do
    if [[ -e $path || -L $path ]]; then stat -c '%A %U %G %n' -- "$path"; else printf '%s: absent or inaccessible\n' "$path"; fi
done
for path in /srv/tkk/current /srv/tkk/shared /var/lib/tkk; do
    if [[ -d $path ]]; then
        printf 'Possible SQLite files under %s: ' "$path"
        find -H "$path" -maxdepth 6 -type f \( -name '*.sqlite*' -o -name '*.db' \) -printf . | wc -c
    fi
done
if [[ -x /usr/local/sbin/tkk && $EUID == 0 ]]; then /usr/local/sbin/tkk doctor; fi
