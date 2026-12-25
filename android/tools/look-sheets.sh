#!/usr/bin/env bash
# usage (inside `nix develop path:android`, the emulator on port 5580, after tools/interact.sh installed both APKs):
# android/tools/look-sheets.sh <outdir> [espresso] — every look's seven surfaces (LookSheets.kt), one contact sheet per 13 looks:
# a row per look (its name on the left), columns page 1, folder, app page, drawer, Home settings, widgets, looks.
set -e
OUT=$(realpath -m "$1"); mkdir -p "$OUT"; T=$(mktemp -d)
A="adb -s emulator-5580"; PKG=dev.crema.launcher
M="env -u LD_LIBRARY_PATH magick"
# each look's wallpaper for the live wallpaper (as tools/shots.sh)
$A shell mkdir -p /sdcard/Android/data/$PKG/files/walls
$A push -q ~/.cache/crema/phone-walls/stills/. /sdcard/Android/data/$PKG/files/walls/ >/dev/null
$A push -q $(ls ~/.cache/crema/phone-walls/*.mp4 ~/.cache/crema/phone-walls/*.jpg 2>/dev/null) /sdcard/Android/data/$PKG/files/walls/ >/dev/null
tap() { # the centre of the first element with this text, from a uiautomator dump (as tools/shots.sh)
    $A shell uiautomator dump /sdcard/ui.xml >/dev/null
    local x1 y1 x2 y2
    read -r x1 y1 x2 y2 < <($A shell cat /sdcard/ui.xml | grep -oE "text=\"$1\"[^>]*bounds=\"[^\"]+\"" | head -1 | grep -oE "[0-9]+" | tail -4 | tr '\n' ' ') || true
    [ -n "$y2" ] && $A shell input tap $(( (x1 + x2) / 2 )) $(( (y1 + y2) / 2 ))
}
# the look's own wallpaper behind home: crema's live wallpaper, set through the system's chooser (emulator only)
if ! $A shell dumpsys wallpaper | grep -q "mWallpaperComponent=ComponentInfo{$PKG/"; then
    $A shell am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT $PKG/.LiveWall >/dev/null; sleep 5
    tap "Set wallpaper"; sleep 4; tap "Home screen"; sleep 4
    $A shell dumpsys wallpaper | grep -q "mWallpaperComponent=ComponentInfo{$PKG/" || { tap "Home screen"; sleep 4; }
fi
$A shell dumpsys wallpaper | grep -q "mWallpaperComponent=ComponentInfo{$PKG/" && echo "live wallpaper on" || { echo "live wallpaper NOT on"; exit 1; }
MODE=${2:-latte}; [ "$MODE" = espresso ] && NIGHT=yes || NIGHT=no; PRE=$([ "$MODE" = espresso ] && echo looks-espresso || echo looks)
$A shell cmd uimode night $NIGHT >/dev/null; sleep 3
for b in 0 13 26 39; do
    $A shell am instrument -w -e sheets "$b-$((b + 12))" -e class $PKG.LookSheets#everyLooksSurfaces $PKG.test/androidx.test.runner.AndroidJUnitRunner | grep -E -A2 "^OK|FAIL|Error in" | grep -vE "^\s+at " | head -6
done
$A exec-out run-as $PKG tar c -C files sheets | tar x -C "$T"
for b in 0 13 26 39; do
    rows=()
    for d in $(ls -d "$T"/sheets/* | sort | sed -n "$((b + 1)),$((b + 13))p"); do
        name=$(cat "$d/name.txt")
        $M -size 180x723 xc:'#1b1714' -fill '#efe6da' -font DejaVu-Sans -pointsize 22 -gravity center -annotate +0+0 "$name" "$d/0-name.jpg"
        $M "$d"/0-name.jpg "$d"/[1-7]-*.jpg -background '#1b1714' -splice 6x0 +append "$d/row.jpg"
        rows+=("$d/row.jpg")
    done
    [ ${#rows[@]} -gt 0 ] && $M "${rows[@]}" -background '#1b1714' -splice 0x6 -append -resize 60% -quality 70 "$OUT/$PRE-$(printf %02d $((b / 13 + 1))).webp"
done
mkdir -p "$OUT/rows-$MODE"; for d in "$T"/sheets/*; do cp "$d/row.jpg" "$OUT/rows-$MODE/$(basename "$d").jpg"; done
$A shell cmd uimode night no >/dev/null
ls -la "$OUT"/$PRE-*.webp; rm -rf "$T"
