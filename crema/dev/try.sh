#!/bin/sh
# Dev check: run only some crema parts in dev mode, screenshot, quit.
# usage: crema/dev/try.sh <parts> [out.png] [seconds] [ipc call...]   (GEOM="x,y wxh" crops)
#   e.g. crema/dev/try.sh bar /tmp/bar.png 3
#        crema/dev/try.sh launcher /tmp/l.png 3 toggle launcher
QS=/run/current-system/sw/bin/qs
DIR=$(cd "$(dirname "$0")/.." && pwd)
parts=$1; out=${2:-/tmp/crema-$1.png}; secs=${3:-3}; shift 3 2>/dev/null
CREMA_DEV=1 CREMA_ONLY=$parts $QS -p "$DIR" > /tmp/crema-$parts.log 2>&1 &
pid=$!
sleep 1.5
[ $# -gt 0 ] && $QS ipc --pid $pid call crema "$@"
sleep "$secs"
WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-wayland-1} /run/current-system/sw/bin/grim ${GEOM:+-g "$GEOM"} "$out"
kill $pid 2>/dev/null
grep -E "WARN|ERROR|TypeError|ReferenceError" /tmp/crema-$parts.log | head -30
echo "screenshot: $out  log: /tmp/crema-$parts.log"
