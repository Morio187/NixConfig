#!/usr/bin/env bash
# usage: film.sh <out.webp> <window> <look> <secs> <ipc...>: films one window at ~30 fps (filmprobe.qml) while the IPC
# steps run, then lays the frames out as a strip with their times. Runs in its own SHOT/DEV slot (default .../film).
H=$(cd "$(dirname "$0")" && pwd); OUT=$(realpath -m "$1"); W=$2; LOOK=$3; SECS=$4; shift 4
export SHOT=${SHOT:-/tmp/crema-shots-film} DEV=${DEV:-/tmp/crema-dev-film} PROBE=filmprobe.qml SHOT_FILM=/tmp/crema-film
rm -rf $SHOT $SHOT_FILM; mkdir -p $SHOT_FILM; python3 $H/prep.py
id=$LOOK; [ "$LOOK" = house ] && id=""
SHOT_FILM=$SHOT_FILM bash $H/shoot.sh $W $SECS pref "cafeTheme|\"$id\"" wait 3 "$@" 2>&1 | grep -E "TypeError|ReferenceError" | head -3
python3 $H/filmstrip.py $SHOT_FILM ${WIN:-$W} "$OUT"  # WIN: the probe's window name when it is not the part's (control -> office)
