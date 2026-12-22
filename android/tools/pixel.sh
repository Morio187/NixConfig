#!/usr/bin/env bash
# Driving crema on the user's own Pixel, around what they keep open (source inside `nix develop path:android`).
# Every tap and swipe is refused if any point along it comes within 60 px of a picture-in-picture window; `alive`
# says whether that window is still pinned (stop at once if not); `shot` saves crema's screen with the status bar
# cropped and the PiP window blacked out, so nothing of the user's own ends up in an image.
A="adb -s ${PIXEL:-adb-5A290DLCH00569-8nTCBA._adb-tls-connect._tcp}"
M="env -u LD_LIBRARY_PATH magick"
STATUS=150 # px of status bar at the top, cropped from every shot

pip() { # x1 y1 x2 y2 of the pinned window, or nothing
    $A shell dumpsys activity activities | grep -A1 "mode=pinned" | grep -oE "mBounds=Rect\([0-9]+, [0-9]+ - [0-9]+, [0-9]+\)" | head -1 | grep -oE "[0-9]+" | tr '\n' ' '
}
alive() { $A shell dumpsys activity activities | grep -q "mode=pinned"; }
near() { # x y: is it within 60 px of the PiP window?
    read -r x1 y1 x2 y2 <<< "$(pip)" || true
    [ -n "$y2" ] && [ "$1" -ge $((x1 - 60)) ] && [ "$1" -le $((x2 + 60)) ] && [ "$2" -ge $((y1 - 60)) ] && [ "$2" -le $((y2 + 60)) ]
}
tap() { # x y [hold ms]
    if near "$1" "$2"; then echo "refused: ($1,$2) is by the PiP window"; return 1; fi
    if [ -n "$3" ]; then $A shell input swipe "$1" "$2" "$1" "$2" "$3"; else $A shell input tap "$1" "$2"; fi
}
swipe() { # x1 y1 x2 y2 ms: refused if any of 9 points along it is by the PiP window
    local i
    for i in 0 1 2 3 4 5 6 7 8; do
        if near $(( $1 + ($3 - $1) * i / 8 )) $(( $2 + ($4 - $2) * i / 8 )); then echo "refused: swipe crosses the PiP window"; return 1; fi
    done
    $A shell input swipe "$1" "$2" "$3" "$4" "${5:-200}"
}
shot() { # out.png
    local raw; raw=$(mktemp --suffix=.png)
    $A exec-out screencap -p > "$raw"
    read -r x1 y1 x2 y2 <<< "$(pip)" || true
    if [ -n "$y2" ]; then $M "$raw" -fill black -draw "rectangle $x1,$y1 $x2,$y2" "$raw"; fi
    $M "$raw" -crop +0+$STATUS +repage "$1"
    rm -f "$raw"
}

# after an update, Android 17 gives the home role back to crema only after a while (seen: over 30 s); pressing HOME in
# that gap opens the system's home chooser, which is the user's to answer. Install, then wait until HOME is crema again
update() { # apk
    # every asset looks.json names must be in the APK (assets/fonts is generated: a build without it would not open)
    env -u LD_LIBRARY_PATH python3 -I -c '
import json, sys, zipfile
z = zipfile.ZipFile(sys.argv[1]); n = set(z.namelist())
miss = [f for f in json.loads(z.read("assets/looks.json"))["fonts"].values() if "assets/" + f not in n]
sys.exit("not installing, missing from the APK: " + " ".join(miss)) if miss else None' "$1" || return 1
    $A install -r "$1" | tail -1
    for i in $(seq 1 90); do $A shell cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.HOME | tail -1 | grep -q crema && return 0; sleep 1; done
    echo "HOME is not crema after 90 s: leave the phone alone"; return 1
}
