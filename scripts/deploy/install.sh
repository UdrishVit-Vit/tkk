#!/usr/bin/env bash
set -euo pipefail
umask 077
usage() {
    printf 'Usage: sudo bash %s --staging STAGING_MACHINE_ID PRODUCTION_MACHINE_ID\n' "$0" >&2
    exit 2
}
[[ $# == 3 && $1 == --staging && $EUID == 0 ]] || usage
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
src=$(dirname -- "$(realpath -e -- "$0")")
documentation=$(realpath -e -- "$src/../../docs/DEPLOYMENT.md")
/usr/bin/python3 "$src/tkk" internal-host-check "$2" "$3"
for directory in /srv /srv/tkk /srv/tkk/releases /etc/tkk /usr/local /usr/local/sbin /usr/local/share; do
    [[ -d $directory && ! -L $directory && $(stat -c %u -- "$directory") == 0 ]]
    mode=$(stat -c %a -- "$directory")
    (( (8#$mode & 8#022) == 0 ))
done
for directory in /srv/tkk/.deploy /srv/tkk/incoming /srv/tkk/backups /usr/local/share/tkk; do
    if [[ ! -e $directory && ! -L $directory ]]; then
        install -d -o root -g root -m 0700 -- "$directory"
    fi
    [[ -d $directory && ! -L $directory && $(stat -c '%u:%a' -- "$directory") == 0:700 ]]
done
temporary=''
cleanup() { if [[ -n $temporary ]]; then rm -f -- "$temporary"; fi; }
trap cleanup EXIT
atomic_install() {
    local file=$1 destination=$2 mode=$3
    [[ ! -L $destination && ( ! -e $destination || -f $destination ) ]]
    temporary=$(mktemp "$(dirname -- "$destination")/.tkk-install.XXXXXX")
    install -o root -g root -m "$mode" -- "$file" "$temporary"
    mv -T -- "$temporary" "$destination"
    temporary=''
}
profile=/etc/tkk/deployment.conf
if [[ -e $profile || -L $profile ]]; then
    [[ -f $profile && ! -L $profile && $(stat -c '%u:%a' -- "$profile") == 0:600 ]]
    cmp -s -- "$profile" <(printf 'STAGING_MACHINE_ID=%s\nPRODUCTION_MACHINE_ID=%s\nSITE=dev.enoa.club\n' "$2" "$3") ||
        { printf 'Existing staging registration differs.\n' >&2; exit 1; }
fi
[[ ! -L /srv/tkk/.deploy/lock ]]
exec 9>>/srv/tkk/.deploy/lock
flock -n -x 9 || { printf 'Another release operation holds the lock.\n' >&2; exit 1; }
[[ ! -e /srv/tkk/.deploy/transaction.json ]] ||
    { printf 'Recover the unfinished transaction before upgrading tkk.\n' >&2; exit 1; }
atomic_install "$src/tkk" /usr/local/sbin/tkk 0755
atomic_install "$documentation" /usr/local/share/tkk/DEPLOYMENT.md 0644
profile_source=$(mktemp /srv/tkk/.deploy/.profile.XXXXXX)
printf 'STAGING_MACHINE_ID=%s\nPRODUCTION_MACHINE_ID=%s\nSITE=dev.enoa.club\n' "$2" "$3" > "$profile_source"
atomic_install "$profile_source" "$profile" 0600
rm -f -- "$profile_source"
printf 'Installed /usr/local/sbin/tkk. No service was restarted.\n'
