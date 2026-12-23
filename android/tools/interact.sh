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
$A shell pm revoke $P android.permission.CAMERA 2>/dev/null || true # pairing asks for the camera first
$A shell pm revoke $P android.permission.READ_CALENDAR 2>/dev/null || true # the glance and the search ask for the calendar first
$A shell pm grant $P android.permission.WRITE_SECURE_SETTINGS # the user's one-time grant (README), on the emulator
$A shell cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity >/dev/null
# a work profile with one app in it, for the drawer's Work tab (the emulator boots without it every run)
U=$($A shell pm list users | sed -n 's/.*UserInfo{\([0-9]*\):Work.*/\1/p')
[ -n "$U" ] || U=$($A shell pm create-user --profileOf 0 --managed Work | tr -d '\r' | grep -o '[0-9]*$')
$A shell am start-user -w "$U" >/dev/null; $A shell pm install-existing --user "$U" com.google.android.calendar >/dev/null
for p in $($A shell pm list packages --user "$U" dev.crema.fake | sed 's/package://' | tr -d '\r'); do $A shell pm uninstall --user "$U" "$p" >/dev/null; done # personal only
tools/fakeapps.sh # a drawer several screens long, as on a real phone (the fast scroller's rows)
R=$P.test/androidx.test.runner.AndroidJUnitRunner; T=$P.InteractionTest
# rows that make the system recreate home (a new wallpaper's or a new theme's colours) run on their own, with one retry:
# Compose's idle sync can hang on that recreate in the harness; a real hang on the phone would be an ANR, and none has
ALONE="pickerWorksAfterAWallpaperRecolour phoneColoursFollowTheLookAndGoBack workTabShowsWorkAppsAndPauses aContactHasCallAndMessage anEventShowsInTheSearch" # the last two grant contacts and the calendar: revoked after
run() { out=$($A shell am instrument -w "$@" $R); echo "$out" | grep -E "^(OK|FAILURES|Tests run)|^[0-9]+\) |Error|Exception" | head -40
    echo "$out" | grep -q "^OK " && return; echo "$out" | grep -E "^\s+at (dev\.crema|androidx\.compose\.ui\.test)" | head -12; return 1; }
if [ -n "$1" ]; then run -e class $T#$1; exit; fi
run -e notClass "$(for t in $ALONE; do printf '%s#%s,' $T $t; done | sed 's/,$//')" || exit 1
for t in $ALONE; do run -e class $T#$t || run -e class $T#$t || exit 1; done
$A shell pm revoke $P android.permission.READ_CONTACTS 2>/dev/null || true # back to asking, for the next run and the phone
$A shell pm revoke $P android.permission.READ_CALENDAR 2>/dev/null || true
tools/rehearse.sh
# and the build that ships (R8 shrinks it): the same walk on the release APK
# it must be there and newer than every source it is built from: an old one would pass for the build that ships
R=app/build/outputs/apk/release/app-release.apk
[ -f "$R" ] || { echo "no release APK: run gradle assembleRelease first"; exit 1; }
N=$(find app/src/main app/build.gradle.kts build.gradle.kts settings.gradle.kts -type f -newer "$R" | head -3)
[ -z "$N" ] || { echo "release APK older than its sources ($N): run gradle assembleRelease first"; exit 1; }
tools/rehearse.sh "$R"
