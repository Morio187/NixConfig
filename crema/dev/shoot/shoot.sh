#!/usr/bin/env bash
# usage: shoot.sh <only> <secs> <ipc...>: a headless sway + dev shell, then IPC steps (fn arg, wait N, keep window[:kind]).
# SHOT (default /tmp/crema-shots) and DEV (default /tmp/crema-dev) give a run its own folders, so two runs can share the
# machine; each finds its own sway socket and stops only its own sway and shell, by PID.
H=$(cd "$(dirname "$0")" && pwd); L=${SHOT:-/tmp/crema-shots}; DEV=${DEV:-/tmp/crema-dev}; mkdir -p $L/parts
# sway from ~/.cache/crema-sway (a GC root: nix build --inputs-from ~/NixConfig nixpkgs#sway --out-link ~/.cache/crema-sway);
# a bare store path was collected once and every shot after it came out empty
SW=${SW:-$(command -v sway || echo $HOME/.cache/crema-sway/bin/sway)}
[ -x "$SW" ] || { echo "ABORT: no sway at $SW"; exit 1; }
ONLY=$1; SECS=$2; shift 2
# keep copies only parts this session wrote: the other mode's leftovers (a launcher closing on a menu sign) stay out
START=$L/.start-$$; touch $START
env -u LD_LIBRARY_PATH WLR_BACKENDS=headless WLR_RENDERER=pixman WLR_LIBINPUT_NO_DEVICES=1 setsid $SW -c $H/sway.conf >$L/sway.log 2>&1 &
S=$!
WL=""; for i in $(seq 1 30); do sleep 0.3; WL=$(ss -xlpn 2>/dev/null | grep "pid=$S," | grep -oE 'wayland-[0-9]+' | head -1); [ -n "$WL" ] && break; done
if [ -z "$WL" ] || [ "$WL" = "$WAYLAND_DISPLAY" ]; then echo ABORT; kill $S 2>/dev/null; exit 1; fi
env -u HYPRLAND_INSTANCE_SIGNATURE WAYLAND_DISPLAY=$WL CREMA_DEV=1 CREMA_ONLY=$ONLY SHOT_PARTS=$L/parts setsid qs -p $DEV > $L/dev.log 2>&1 &
P=$!
sleep 4
while [ $# -gt 0 ]; do if [ "$1" = wait ]; then sleep $2; elif [ "$1" = keep ]; then mkdir -p $L/kept; n=${2%%:*}; k=${2#*:}; for f in $(find $L/parts -maxdepth 1 -name "$n-*" -newer $START); do cp -p "$f" "$L/kept/$k-${f#$L/parts/$n-}"; done; [ "$n" != "$k" ] && rm -f $L/parts/$n-*; elif [ "$2" = - ]; then timeout 20 qs ipc --pid $P call crema $1; else IFS="|" read -ra A <<< "$2"; timeout 20 qs ipc --pid $P call crema $1 "${A[@]}"; fi; shift 2; sleep 1; done
sleep $SECS
grep -E "PROBE|ERROR|TypeError|Failed|WARN.*qml" $L/dev.log | sed 's/.*\(PROBE\)/\1/' | cut -c1-600
kill $P $S 2>/dev/null; sleep 2
rm -f $START; ps -p $P,$S >/dev/null && echo "still running: $P $S"; echo clean
