#!/usr/bin/env bash
# The short real-phone pass of INTERACTIONS.md, through tools/pixel.sh's guarded taps and swipes. Prints pass/FAIL per
# row; reads crema's own screen only (uiautomator dump, deleted after). Run inside `nix develop path:android`, phone idle.
cd "$(dirname "$0")/.."
source tools/pixel.sh
win() { $A shell dumpsys window | grep mCurrentFocus | grep -oE "Window\{[0-9a-f]+"; }
has() { $A shell uiautomator dump /sdcard/crema-ui.xml >/dev/null 2>&1; $A shell cat /sdcard/crema-ui.xml | grep -q "text=\"$1\""; }
center() { $A shell cat /sdcard/crema-ui.xml | tr '>' '\n' | grep "text=\"$1\"" | head -1 | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | grep -oE "[0-9]+" | tr '\n' ' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
r() { echo "$1: $2"; }
w0=$(win); $A shell input keyevent KEYCODE_BACK; sleep 1.5; [ "$(win)" = "$w0" ] && r "back on bare home keeps home" pass || r "back on bare home keeps home" FAIL
# the grid band's hash (the clock and the cat move; the band does not): the next page stays composed, so no node goes away
look() { $A exec-out screencap -p | $M - -crop 1280x900+0+800 rgb:- | md5sum; }
h0=$(look); swipe 900 1500 150 1500 250; sleep 1.5; h1=$(look); [ "$h1" != "$h0" ] && r "swipe left to the next page" pass || r "swipe left to the next page" FAIL
swipe 300 1500 1100 1500 250; sleep 1.5; [ "$(look)" != "$h1" ] && r "swipe right back" pass || r "swipe right back" FAIL
tap 640 1000 700; sleep 1; if has "Looks"; then r "long-press empty home opens menu" pass; tap $(center Looks); sleep 1.2
  has "Wallpaper follows the look" && r "looks picker opens" pass || r "looks picker opens" FAIL
  swipe 640 2300 640 900 250; sleep 1.5; has "Wallpaper follows the look" && r "looks picker scrolls up" FAIL || r "looks picker scrolls up" pass
  [ "$(win)" = "$w0" ] && r "home not restarted by the picker scroll" pass
  swipe 640 900 640 2400 250; sleep 0.6; swipe 640 900 640 2400 250; sleep 1.5; has "Wallpaper follows the look" && r "looks picker scrolls back down" pass || r "looks picker scrolls back down" FAIL
  $A shell input keyevent KEYCODE_BACK; sleep 1.2; has "Wallpaper follows the look" && r "back closes looks picker" FAIL || r "back closes looks picker" pass
else r "long-press empty home opens menu" FAIL; fi
$A shell rm -f /sdcard/crema-ui.xml
echo "crash lines: $($A logcat -d -b crash | grep -c dev.crema)"
