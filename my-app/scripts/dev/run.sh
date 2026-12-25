#!/bin/bash
# Builds the site and serves it on :3111. The log is /tmp/build.log.
cd "$(dirname "$0")/../.." || exit 1
for p in $(pgrep -f next-server); do [ "$(readlink /proc/$p/cwd)" = "$PWD" ] && kill "$p"; done
sleep 1
npx next build > /tmp/build.log 2>&1 || { tail -30 /tmp/build.log; exit 1; }
grep -E "┌|work/\[" /tmp/build.log
(setsid npx next start -p 3111 > /tmp/start.log 2>&1 &)
sleep 3
