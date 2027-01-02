#!/usr/bin/env bash
# run.sh <part>: one part of the phone tests on a fresh emulator; run inside `nix develop path:android`, from android/.
# The steps are the laptop's own (setup, then one instrument call); only the machine differs.
set -eo pipefail
part=$1; A="adb -s emulator-5580"; P=dev.crema.launcher; O=$PWD/../out; mkdir -p "$O"
# up <graphics mode>: a fresh emulator, set up
up() {
D=~/.android/avd/crema36.avd; rm -rf "$D"; mkdir -p "$D"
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
# dusk and dawn follow the clock of the place the app is made for
emulator -avd crema36 -port 5580 -timezone Europe/Berlin -gpu "$1" -memory 4096 -no-snapshot -no-window -no-audio -no-boot-anim >> "$O/emulator.log" 2>&1 & E=$!
for _ in $(seq 150); do [ "$($A shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 4; done
[ "$($A shell getprop sys.boot_completed | tr -d '\r')" = 1 ] || { echo "the emulator did not boot"; tail -30 "$O/emulator.log"; exit 3; }
# the system's "Pixel Launcher isn't responding" lies over crema and takes every touch and back; a crash of crema itself still ends its test
$A shell settings put global hide_error_dialogs 1
$A logcat -G 16M || true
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
echo "set up after ${SECONDS}s ($1)"
}
list=../.github/phone-tests/$part.list; n=$(grep -c . "$list"); t=$SECONDS; : > "$O/$part.raw"
# a run that stands still is stopped and leaves where every thread of the app was
one() {
  rm -f "$O/rc"
  { timeout 4500 $A shell am instrument -w -r -e class "$1" $P.test/androidx.test.runner.AndroidJUnitRunner || echo $? > "$O/rc"; } | stdbuf -oL tr -d '\r' | tee -a "$O/$part.raw" |
    while IFS= read -r l; do case "$l" in *STATUS:\ test=*|*STATUS_CODE:*) printf '%(%T)T %s\n' -1 "${l#*INSTRUMENTATION_}";; esac; done >> "$O/$part.times" || true
  if [ "$(cat "$O/rc" 2>/dev/null)" = 124 ]; then
    echo "stood still, last: $(tail -2 "$O/$part.times" | paste -sd' ')"
    $A root || true; sleep 3; $A shell 'kill -3 $(pidof '$P'); sleep 5; cat /data/anr/*' > "$O/threads.txt" || true; $A exec-out screencap -p > "$O/still.png" || true
  fi
  return 0
}
gone() { ! kill -0 $E 2>/dev/null || [ "$(cat "$O/rc" 2>/dev/null)" = 255 ]; }
# class#test of every test that came to an end (or, with "last", of the one that was running)
ran() { awk -v w="$1" '/STATUS: class=/{c=$0; sub(/.*class=/,"",c)} /STATUS: test=/{t=$0; sub(/.*test=/,"",t)} /STATUS_CODE: 1$/{l=c"#"t} /STATUS_CODE: (0|-[1-4])$/{if (w!="last") print c"#"t; l=""} END{if (w=="last" && l) print l}' "$O/$part.raw"; }
: > "$O/slow"
# p12 and p13 hold the tests whose drawings crash the fast mode: in the slow one from the start, no restarts
case $part in p12|p13) mode=swangle;; *) mode=swiftshader;; esac
up $mode
if [ "$part" = tail ]; then
  # the tail's tests change the phone's colours, accounts or permissions, so each gets a run of its own, as on the laptop
  while read -r c; do one "$c" </dev/null; done < "$list"
  ! gone || { echo "tail: THE EMULATOR CRASHED"; exit 4; }
elif [ $mode = swangle ]; then
  cp "$list" "$O/slow"; one "$(paste -sd, "$list")"
  ! gone || { echo "$part: THE EMULATOR CRASHED in the slow mode, in $(ran last)"; exit 4; }
else
  # The emulator's fast software graphics crash on a few drawings. Such a test is done again in the slow mode, the rest goes on
  # in the fast one. Nothing counts as passed that has not passed once; a crash in the slow mode is a failure.
  cp "$list" "$O/todo"
  while [ -s "$O/todo" ]; do
    one "$(paste -sd, "$O/todo")"; gone || break
    c=$(ran last); [ -n "$c" ] || { echo "$part: THE EMULATOR CRASHED between tests"; exit 4; }
    echo "$part: the emulator crashed in $c"; echo "$c" >> "$O/slow"
    { ran; cat "$O/slow"; } | sort -u > "$O/done"; grep -vxFf "$O/done" "$list" > "$O/todo" || true
    kill -9 $E 2>/dev/null || true; adb kill-server || true; sleep 5
    [ ! -s "$O/todo" ] || up swiftshader
  done
  if [ -s "$O/slow" ]; then
    $A emu kill 2>/dev/null || true; kill -9 $E 2>/dev/null || true; adb kill-server || true; sleep 5
    up swangle; one "$(paste -sd, "$O/slow")"
    ! gone || { echo "$part: THE EMULATOR CRASHED in the slow mode too, in $(ran last)"; exit 4; }
  fi
fi
$A logcat -d -b crash > "$O/crash.txt" || true
$A logcat -d -v time > "$O/logcat.txt" || true
# the pictures the tests took, to look at when one failed
$A exec-out run-as $P tar c files/shots > "$O/shots.tar" 2>/dev/null || true
# passed: 0; failed: -1, -2; skipped: -3, -4
ok=$(grep -c 'STATUS_CODE: 0$' "$O/$part.raw" || true); bad=$(grep -cE 'STATUS_CODE: -[12]$' "$O/$part.raw" || true); skip=$(grep -cE 'STATUS_CODE: -[34]$' "$O/$part.raw" || true)
msg="$part: $ok of $n passed ($(cat "$O/slow" 2>/dev/null | wc -l) in the slow mode), $bad failed, $skip skipped, took $((SECONDS - t))s"; echo "$msg"; echo "$msg" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
awk '/STATUS: test=/{t=$0; sub(/.*test=/,"",t)} /STATUS: stack=/{s=$0; sub(/.*stack=/,"",s)} /STATUS_CODE: -[1-4]$/{print "NOT PASSED " t " (" $NF "): " s}' "$O/$part.raw" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
r=0
if [ "$part" = tail ]; then
  for x in READ_CONTACTS READ_CALENDAR; do $A shell pm revoke $P android.permission.$x || true; done
  tools/rehearse.sh || r=1; tools/rehearse.sh app/build/outputs/apk/release/app-release.apk || r=1
fi
$A emu kill || true
[ "$r" = 0 ] && [ $((ok + skip)) = "$n" ] && [ "$bad" = 0 ]
