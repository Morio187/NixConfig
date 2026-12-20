#!/usr/bin/env bash
# usage: glyphs.sh <out> <worlds...>: bar-size icons and props per world, offscreen (no compositor), into <out>/<world>.png
H=$(cd "$(dirname "$0")" && pwd); C=/tmp/crema-glyph; OUT=$(realpath -m "$1"); shift; mkdir -p "$OUT"
rm -rf $C; cp -r "$H/../.." $C; cp $H/glyphs.qml $C/shell.qml
(unset HYPRLAND_INSTANCE_SIGNATURE WAYLAND_DISPLAY; QT_QPA_PLATFORM=offscreen CREMA_DEV=1 GLYPH_OUT="$OUT" GLYPH_WORLDS="$*" setsid qs -p $C > $C.log 2>&1 &)
for i in $(seq 1 300); do grep -q "GLYPHS DONE" $C.log && break; grep -qE "ERROR|is not a type" $C.log && break; sleep 1; done
sleep 1; grep -E "ERROR|TypeError|ReferenceError|is not" $C.log | cut -c1-300 | head
for p in $(ps -eo pid,args | awk '/[q]uickshell -p \/tmp\/crema-glyph/ {print $1}'); do kill $p; done; ls "$OUT" | wc -l
