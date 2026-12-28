#!/usr/bin/env bash
# usage (inside `nix develop path:android`, the emulator running on port 5580): android/tools/shots.sh <outdir>
# Proof for crema on Android: the home screen, drawer, long-press menu and looks in house latte and espresso and
# three worlds, and frame strips of the cat (an idle move, a boop, a stroke). The look and dark mode are set through
# the debug build's own prefs (run-as) and `cmd uimode`; nothing on the laptop's screen is touched.
set -e
OUT=$(realpath -m "$1"); mkdir -p "$OUT"; T=$(mktemp -d)
A="adb -s emulator-5580"
PKG=dev.crema.launcher
cd "$(dirname "$0")/.."
# a build that failed leaves the old APK behind: shoot only a fresh one, and say when the install fails
[ app/build/outputs/apk/debug/app-debug.apk -nt app/src/main/AndroidManifest.xml ] || { echo "APK older than the manifest: build first"; exit 1; }
$A install -r app/build/outputs/apk/debug/app-debug.apk | grep -q Success || { echo "install failed"; exit 1; }
# each look's still wallpaper (tools/walls.js), into the app's own files folder
$A shell mkdir -p /sdcard/Android/data/$PKG/files/walls
$A push -q ~/.cache/crema/phone-walls/stills/. /sdcard/Android/data/$PKG/files/walls/ >/dev/null
# and the live wallpaper's loops and phone-size stills (android/tools/phone-walls.py)
$A push -q $(ls ~/.cache/crema/phone-walls/*.mp4 ~/.cache/crema/phone-walls/*.jpg 2>/dev/null) /sdcard/Android/data/$PKG/files/walls/ >/dev/null
$A shell cmd package set-home-activity $PKG/.HomeActivity >/dev/null
M="env -u LD_LIBRARY_PATH magick"
shot() { $A exec-out screencap -p > "$T/$1.png"; }
# once: home's entries (prefs written while the app is stopped), as a person would keep them: a folder of three, a short
# row of apps, and crema itself (its tile takes the test dot); the widget placed below makes the second page
$A shell am force-stop $PKG
COMPS=$($A shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER | grep / | tr -d '\r' | sed 's/^ *//' |
    awk -F/ '{ c = $2; if (substr(c, 1, 1) == ".") c = $1 c; print $1 "/" c "#0" }' | sort -u)
FOLDER="folder	Folder	$(echo "$COMPS" | grep -m1 calendar)	$(echo "$COMPS" | grep -m1 deskclock)	$(echo "$COMPS" | grep -m1 maps)"
PINS=$(printf '%s\n%s\n%s\n%s' "$FOLDER" "$(echo "$COMPS" | grep -m1 youtube.app)" "$(echo "$COMPS" | grep -m1 'android.gm/')" "$(echo "$COMPS" | grep $PKG)")
$A shell "run-as $PKG sh -c 'mkdir -p shared_prefs; cat > shared_prefs/crema.xml'" <<EOF
<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map><string name="look"></string><string name="pins">$PINS</string></map>
EOF
tap() { # the centre of the first element with this text, from a uiautomator dump
    $A shell uiautomator dump /sdcard/ui.xml >/dev/null
    local x1 y1 x2 y2
    read -r x1 y1 x2 y2 < <($A shell cat /sdcard/ui.xml | grep -oE "text=\"$1\"[^>]*bounds=\"[^\"]+\"" | head -1 | grep -oE "[0-9]+" | tail -4 | tr '\n' ' ') || true  # no newline at the end: read still fills them
    if [ -z "$y2" ]; then echo "tap: no \"$1\" on screen"; return 0; fi
    $A shell input tap $(( (x1 + x2) / 2 )) $(( (y1 + y2) / 2 ))
}
if ! $A shell dumpsys wallpaper | grep -q "mWallpaperComponent=ComponentInfo{$PKG/"; then # already on: the chooser offers nothing to tap
    $A shell am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT $PKG/.LiveWall >/dev/null; sleep 5
    tap "Set wallpaper"; sleep 4; tap "Home screen"; sleep 4
    $A shell dumpsys wallpaper | grep -q "mWallpaperComponent=ComponentInfo{$PKG/" || { tap "Home screen"; sleep 4; } # the dialog can come late
fi
$A shell dumpsys wallpaper | grep -q "mWallpaperComponent=ComponentInfo{$PKG/" && echo "live wallpaper on" || echo "live wallpaper NOT on"
look() { # look id, night yes/no: home is asked to wear it, as a pick in the looks would
    $A shell cmd uimode night "$2" >/dev/null
    $A shell am start -n $PKG/.HomeActivity --es look "${1:-house}" >/dev/null; sleep 7  # an empty value is lost on adb shell
}
# home in five looks
n=0
for spec in ":no:house latte" ":yes:house espresso" "greathall:yes:greathall" "fallingblocks:no:fallingblocks latte, moving" "greenrain:yes:greenrain"; do
    IFS=: read -r id night label <<< "$spec"
    look "$id" "$night"; shot "home$n"
    $M "$T/home$n.png" -resize 30% -background '#222' -gravity south -splice 0x40 -fill white -pointsize 22 -annotate +0+8 "$label" "$T/home$n-l.png"
    n=$((n+1))
done
$M "$T"/home{0..4}-l.png -background '#222' +append "$OUT/home.webp"
# the Pixel Launcher's parity pieces: widgets (Android's own bind step granted ahead), pages and their dots, a folder,
# a notification dot (crema's own test notification), the folder menu
$A shell appwidget grantbind --package $PKG --user 0
# the dots need the listener; it goes back off when the script ends, however it ends, unless it was on before (Android
# counts a live listener as Do not disturb access: left on, CentreTest's no-access case can't happen)
$A shell settings get secure enabled_notification_listeners | grep -q "$PKG.Dots" || trap '$A shell cmd notification disallow_listener $PKG/$PKG.Dots' EXIT
$A shell cmd notification allow_listener $PKG/$PKG.Dots
$A shell pm grant $PKG android.permission.POST_NOTIFICATIONS
look "" no
$A shell am start -n $PKG/.HomeActivity --ez notify true >/dev/null; sleep 2
$A shell input swipe 640 1250 640 1250 1100; sleep 2; tap "Widgets"; sleep 3; shot "widgets-pick"; tap "Analog"; sleep 3; tap "Numeral"; sleep 3  # the Clock widget asks for its face first
shot "page0"; $A shell input swipe 1100 1300 150 1300 200; sleep 2; shot "page1"
tap "Folder"; sleep 2; shot "folder"; $A shell input keyevent KEYCODE_BACK; sleep 1
$A shell input swipe 640 2300 640 2300 900; sleep 2; shot "appmenu"; $A shell input keyevent KEYCODE_BACK; sleep 1
$M "$T"/widgets-pick.png "$T"/page0.png "$T"/page1.png "$T"/folder.png "$T"/appmenu.png -resize 25% -background '#222' +append "$OUT/parity.webp"
# the moving wallpaper: fallingblocks' loop over two seconds, and what it costs while it plays
look fallingblocks no
for i in 1 2 3 4 5 6 7 8; do shot "move$i"; sleep 0.25; done
for i in 1 2 3 4 5 6 7 8; do $M "$T/move$i.png" -crop 1280x1250+0+650 +repage -resize 25% "$T/move$i-c.png"; done
$M "$T"/move{1..8}-c.png -background '#222' +append "$OUT/livewall-moving.webp"
cpu() { # the launcher's CPU %, averaged over 30 one-second samples
    $A shell top -b -d 1 -n 30 -o %CPU,ARGS | grep " $PKG\$" | awk '{ s += $1; n++ } END { printf "%.1f %% over %d samples", s / n, n }'
}
{ echo "crema LiveWall on the API 36 emulator (host GPU), fallingblocks' loop on home ($(date -Iminutes))"
  echo "playing, screen on: $(cpu)"
  $A shell dumpsys meminfo $PKG | grep -E "TOTAL PSS" | head -1
  $A shell input keyevent KEYCODE_SLEEP; sleep 3
  echo "paused, screen off: $(cpu)"
  $A shell input keyevent KEYCODE_WAKEUP; $A shell wm dismiss-keyguard; sleep 2; } > "$OUT/livewall-numbers.txt" 2>&1
# drawer, menu, looks in house espresso and greathall
for spec in ":yes:house" "greathall:yes:greathall"; do
    IFS=: read -r id night label <<< "$spec"
    look "$id" "$night"
    $A shell input swipe 640 1600 640 500 150; sleep 2; shot "drawer-$label"; $A shell input keyevent KEYCODE_BACK; sleep 1
    $A shell input swipe 219 2649 219 2649 900; sleep 2; shot "menu-$label"; $A shell input keyevent KEYCODE_BACK; sleep 1
    $A shell input swipe 640 1200 640 1200 1100; sleep 2; shot "looks-$label"; $A shell input keyevent KEYCODE_BACK; sleep 1
done
$M "$T"/drawer-house.png "$T"/menu-house.png "$T"/looks-house.png "$T"/drawer-greathall.png "$T"/menu-greathall.png "$T"/looks-greathall.png -resize 30% -background '#222' +append "$OUT/surfaces.webp"
# the cat: one shot a second until it has done an idle move, then a boop, then a stroke
look "" yes
CAT="1280x320+0+2310"
for i in $(seq -w 1 45); do shot "idle$i"; sleep 1; done
$A shell input tap 870 2470; for i in 1 2 3 4 5 6; do shot "boop$i"; done
($A shell input swipe 840 2480 1140 2480 1400; $A shell input swipe 1140 2480 840 2480 1400; $A shell input swipe 840 2480 1140 2480 1400) &
for i in 1 2 3 4 5 6; do shot "pet$i"; sleep 0.5; done; wait
for f in "$T"/idle*.png "$T"/boop*.png "$T"/pet*.png; do $M "$f" -crop $CAT +repage -resize 50% "${f%.png}-c.png"; done
$M montage "$T"/idle*-c.png -tile 5x -geometry +2+2 -background '#222' "$OUT/cat-idle.webp"
$M "$T"/boop*-c.png -background '#222' +append "$T/boop.png"
$M "$T"/pet*-c.png -background '#222' +append "$T/pet.png"
$M "$T/boop.png" "$T/pet.png" -background '#222' -append "$OUT/cat-boop-pet.webp"
rm -rf "$T"
echo "shots in $OUT"
