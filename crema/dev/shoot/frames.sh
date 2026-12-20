#!/usr/bin/env bash
# usage: frames.sh: runs frames.qml offscreen over every world; exits 1 on a frame ink under 3:1 on its block
H=$(cd "$(dirname "$0")" && pwd); C=/tmp/crema-frames
rm -rf $C; mkdir -p $C; for d in components modules services theme shell.qml; do cp -r "$H/../../$d" $C/; done; cp $H/frames.qml $C/shell.qml
(unset HYPRLAND_INSTANCE_SIGNATURE WAYLAND_DISPLAY; QT_QPA_PLATFORM=offscreen CREMA_DEV=1 setsid qs -p $C > $C.log 2>&1 &)
for i in $(seq 1 600); do grep -q "FRAMES DONE" $C.log && break; grep -qE "ERROR|is not a type" $C.log && break; sleep 1; done
for p in $(ps -eo pid,args | awk '/[q]uickshell -p \/tmp\/crema-frames/ {print $1}'); do kill $p; done
grep -E "ERROR|TypeError|ReferenceError|FRAMES" $C.log | sed 's/.*FRAMES/FRAMES/' | cut -c1-400
grep -q "FRAMES DONE 0" $C.log && grep -qE "FRAMES CHECKED [1-9]" $C.log # a check that checked nothing fails too
