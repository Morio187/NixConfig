#!/usr/bin/env bash
# usage: shoot.sh <only> <secs> <ipc...>: a headless sway + dev shell, then IPC steps (fn arg, wait N, keep window[:kind])
H=$(cd "$(dirname "$0")" && pwd); L=/tmp/crema-shots; mkdir -p $L
SW=${SW:-$(command -v sway || echo /nix/store/i09riphkzvf2q9hv2skaa1w43k83kck6-sway-1.12/bin/sway)}
ONLY=$1; SECS=$2; shift 2
(unset LD_LIBRARY_PATH; WLR_BACKENDS=headless WLR_RENDERER=pixman WLR_LIBINPUT_NO_DEVICES=1 setsid $SW -c $H/sway.conf >$L/sway.log 2>&1 &)
sleep 2; WL=$(ls -t /run/user/1000/ | grep -E "^wayland-[0-9]+$" | head -1); [ "$WL" = "$WAYLAND_DISPLAY" ] && { echo ABORT; exit 1; }
(unset HYPRLAND_INSTANCE_SIGNATURE; WAYLAND_DISPLAY=$WL CREMA_DEV=1 CREMA_ONLY=$ONLY setsid qs -p /tmp/crema-dev > $L/dev.log 2>&1 &)
mkdir -p /tmp/crema-shots/parts; sleep 4; P=$(ps -eo pid,ppid,args | awk '$2==1 && /quickshell -p \/tmp\/crema-dev/ {print $1}')
while [ $# -gt 0 ]; do if [ "$1" = wait ]; then sleep $2; elif [ "$1" = keep ]; then mkdir -p /tmp/crema-shots/kept; n=${2%%:*}; k=${2#*:}; for f in /tmp/crema-shots/parts/$n-*; do [ -e "$f" ] && cp -p "$f" "/tmp/crema-shots/kept/$k-${f#/tmp/crema-shots/parts/$n-}"; done; [ "$n" != "$k" ] && rm -f /tmp/crema-shots/parts/$n-*; elif [ "$2" = - ]; then qs ipc --pid $P call crema $1; else IFS="|" read -ra A <<< "$2"; qs ipc --pid $P call crema $1 "${A[@]}"; fi; shift 2; sleep 1; done
sleep $SECS
grep -E "PROBE|ERROR|TypeError|Failed|WARN.*qml" $L/dev.log | sed 's/.*\(PROBE\)/\1/' | cut -c1-600
kill $P; for p in $(ps -eo pid,args | awk '/[s]way.* -c \/home\/lk\/NixConfig\/crema\/dev\/shoot/ {print $1}'); do kill $p; done; sleep 2
ps -eo pid,args | grep -E "[q]uickshell -p /tmp/crema-dev|[s]way-unwrapped"; echo clean
