#!/usr/bin/env bash
# run.sh <part>: one part of the phone tests on a fresh emulator; run inside `nix develop path:android`, from android/.
# The steps are the laptop's own (setup, then one instrument call); only the machine differs.
set -eo pipefail
part=$1; A="adb -s emulator-5580"; P=dev.crema.launcher; O=$PWD/../out; mkdir -p "$O"
D=~/.android/avd/crema36.avd; mkdir -p "$D"
printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-36\n' "$D" > ~/.android/avd/crema36.ini
cat > "$D/config.ini" <<C
abi.type=x86_64
avd.ini.encoding=UTF-8
disk.dataPartition.size=6G
hw.cpu.arch=x86_64
hw.cpu.ncore=4
hw.gpu.enabled=yes
hw.keyboard=no
hw.lcd.density=480
hw.lcd.height=2856
hw.lcd.width=1280
hw.lcd.vsync=60
hw.ramSize=4G
image.sysdir.1=system-images/android-36/google_apis/x86_64/
tag.id=google_apis
vm.heapSize=256M
C
emulator -avd crema36 -port 5580 -gpu swiftshader_indirect -memory 4096 -no-snapshot -no-window -no-audio -no-boot-anim > "$O/emulator.log" 2>&1 &
for _ in $(seq 150); do [ "$($A shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 4; done
[ "$($A shell getprop sys.boot_completed | tr -d '\r')" = 1 ] || { echo "the emulator did not boot"; tail -30 "$O/emulator.log"; exit 3; }
echo "booted after ${SECONDS}s"; sleep 20
$A install -r app/build/outputs/apk/debug/app-debug.apk
$A install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
$A shell pm clear $P
$A shell settings put system font_scale 1.0
$A shell cmd audio set-ringer-mode NORMAL || true
$A shell appwidget grantbind --package $P --user 0
for x in READ_CONTACTS CAMERA READ_CALENDAR; do $A shell pm revoke $P android.permission.$x || true; done
$A shell pm grant $P android.permission.WRITE_SECURE_SETTINGS
$A shell cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity
U=$($A shell pm create-user --profileOf 0 --managed Work | tr -d '\r' | grep -o '[0-9]*$')
$A shell am start-user -w "$U"; $A shell pm install-existing --user "$U" com.google.android.calendar
tools/fakeapps.sh
echo "set up after ${SECONDS}s"
n=$(grep -c . "../.github/phone-tests/$part.list"); t=$SECONDS
$A shell am instrument -w -r -e class "$(paste -sd, "../.github/phone-tests/$part.list")" $P.test/androidx.test.runner.AndroidJUnitRunner | tr -d '\r' > "$O/$part.raw" || true
$A logcat -d -b crash > "$O/crash.txt" || true
ok=$(grep -c 'STATUS_CODE: 0$' "$O/$part.raw" || true); bad=$(grep -cE 'STATUS_CODE: -[12]$' "$O/$part.raw" || true)
echo "$part: $ok of $n passed, $bad failed, tests took $((SECONDS - t))s"
awk '/STATUS: test=/{t=$0; sub(/.*test=/,"",t)} /STATUS: stack=/{s=$0; sub(/.*stack=/,"",s)} /STATUS_CODE: -[12]$/{print "FAILED " t ": " s}' "$O/$part.raw"
$A emu kill || true
[ "$ok" = "$n" ] && [ "$bad" = 0 ]
