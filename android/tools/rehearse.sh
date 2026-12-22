#!/usr/bin/env bash
# Before any install on the user's phone: the same build on the emulator with a layout shaped like theirs (7 pages on a
# 4-column grid, gaps, a folder, an app on home twice), paged through and its folder opened; exits 1 on any crash.
# Run inside `nix develop path:android` with the emulator up on port 5580. With an APK (the release build, which is what
# goes on the phone): the same walk without the layout import (run-as needs a debuggable build), plus the drawer, the looks
# and the cat's place opened by hand.
set -e
A="adb -s emulator-5580"; P=dev.crema.launcher
cd "$(dirname "$0")/.."
APK=${1:-app/build/outputs/apk/debug/app-debug.apk}
$A install -r "$APK" | grep -q Success
$A shell cmd package set-home-activity $P/.HomeActivity >/dev/null
COMPS=$($A shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER | grep / | tr -d '\r' | sed 's/^ *//' |
    awk -F/ '{ c = $2; if (substr(c, 1, 1) == ".") c = $1 c; print $1 "/" c "#0" }' | sort -u)
python3 - "$COMPS" > /tmp/crema-rehearse.json <<'EOF'
import json, sys
apps = sys.argv[1].split()
cell = lambda i: apps[i % len(apps)]
pages = [["~"] * 4 + [cell(i) for i in range(20)]] + [[cell(p * 24 + i) for i in range(24)] for p in range(1, 7)]
pages[1][5] = "folder\tDating\t" + "\t".join(apps[:2])  # a folder, as the user's
pages[2][0] = pages[2][1]                                  # the same app twice on one page
print(json.dumps({"dock": apps[:4], "columns": 4, "pages": pages}))
EOF
if [ -z "$1" ]; then $A shell "run-as $P sh -c 'cat > files/import.json'" < /tmp/crema-rehearse.json; fi
$A logcat -c -b crash
$A shell am start -n $P/.HomeActivity --ez import true >/dev/null 2>&1; sleep 6
for i in 1 2 3 4 5 6 7; do $A shell input swipe 1100 1300 150 1300 250; sleep 1.2; done
for i in 1 2 3 4 5; do $A shell input swipe 150 1300 1100 1300 250; sleep 0.8; done  # back to page 3, where the folder is
$A shell input tap 812 700; sleep 2                                                      # its cell, row 2 column 2 of 4
$A shell input keyevent KEYCODE_BACK; sleep 1; $A shell input keyevent KEYCODE_HOME; sleep 2
if [ -n "$1" ]; then # the drawer, then the home menu's Looks and the cat's place (rows at 51 %, 66 % of the screen)
    $A shell input swipe 640 2500 640 900 250; sleep 2; $A shell input keyevent KEYCODE_BACK; sleep 1
    $A shell input swipe 640 1500 640 1500 800; sleep 1.5; $A shell input tap 820 1600; sleep 3; $A shell input keyevent KEYCODE_BACK; sleep 1
    $A shell input swipe 640 1500 640 1500 800; sleep 1.5; $A shell input tap 820 1888; sleep 5; $A shell input keyevent KEYCODE_BACK; sleep 1
fi
crashes=$($A logcat -d -b crash | grep -c "dev.crema" || true)
safe=0; [ -n "$1" ] || safe=$($A shell run-as $P cat shared_prefs/crema-guard.xml 2>/dev/null | grep -c '"safe" value="true"' || true)
echo "rehearsal: $crashes crash lines, safe mode $safe"
[ "$crashes" = 0 ] && [ "$safe" = 0 ]
