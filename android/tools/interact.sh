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
$A shell pm revoke $P android.permission.READ_CONTACTS 2>/dev/null || true # search asks for contacts first
$A shell pm grant $P android.permission.WRITE_SECURE_SETTINGS # the user's one-time grant (README), on the emulator
$A shell cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity >/dev/null
tools/fakeapps.sh # a drawer several screens long, as on a real phone (the fast scroller's rows)
R=$P.test/androidx.test.runner.AndroidJUnitRunner; T=$P.InteractionTest
# rows that make the system recreate home (a new wallpaper's or a new theme's colours) run on their own, with one retry:
# Compose's idle sync can hang on that recreate in the harness; a real hang on the phone would be an ANR, and none has
ALONE="pickerWorksAfterAWallpaperRecolour phoneColoursFollowTheLookAndGoBack"
run() { out=$($A shell am instrument -w "$@" $R); echo "$out" | grep -E "^(OK|FAILURES|Tests run)|^[0-9]+\) |Error|Exception" | head -40
    echo "$out" | grep -q "^OK " && return; echo "$out" | grep -E "^\s+at (dev\.crema|androidx\.compose\.ui\.test)" | head -12; return 1; }
if [ -n "$1" ]; then run -e class $T#$1; exit; fi
run -e notClass "$(for t in $ALONE; do printf '%s#%s,' $T $t; done | sed 's/,$//')" || exit 1
for t in $ALONE; do run -e class $T#$t || run -e class $T#$t || exit 1; done
tools/rehearse.sh
