#!/usr/bin/env bash
# The interaction suite (app/src/androidTest, rows in INTERACTIONS.md) on the emulator, then the crash rehearsal.
# No phone install ships unless this passes. Run inside `nix develop path:android` with the emulator up on port 5580.
set -e
A="adb -s emulator-5580"; P=dev.crema.launcher
cd "$(dirname "$0")/.."
$A install -r app/build/outputs/apk/debug/app-debug.apk | grep -q Success
$A install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk | grep -q Success
# the stock launcher is home while the suite runs: a closed test's activity is not relaunched as home under the next
$A shell appwidget grantbind --package $P --user 0 # binding a widget without the dialog, for the widget rows
$A shell pm grant $P android.permission.WRITE_SECURE_SETTINGS # the user's one-time grant (README), on the emulator
$A shell cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity >/dev/null
R=$P.test/androidx.test.runner.AndroidJUnitRunner; T=$P.InteractionTest; W=pickerWorksAfterAWallpaperRecolour
run() { out=$($A shell am instrument -w "$@" $R); echo "$out" | grep -E "^(OK|FAILURES|Tests run)|^[0-9]+\) |Error|Exception" | head -40
    echo "$out" | grep -q "^OK "; }
if [ -n "$1" ]; then run -e class $T#$1; exit; fi
# the recolour row gets one retry: Compose's idle sync can hang on the system's recreate in the harness (2 of 4 runs);
# a real hang on the phone would show as an ANR, and none has
run -e notClass $T#$W && { run -e class $T#$W || run -e class $T#$W; } && tools/rehearse.sh
