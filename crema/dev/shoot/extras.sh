#!/usr/bin/env bash
# usage: extras.sh <outroot> <looks...>: the kinds full.sh can't reach with a window toggle: launcher sums, settings by
# name, the empty state (typed with the sign call), and the OSD (a scale step and back), latte and espresso
H=$(cd "$(dirname "$0")" && pwd)
OUT=$1; shift
steps=(sign "12*7+5" wait 3 keep launcher:launcher.sum close - wait 1
       sign "bluetooth" wait 3 keep launcher:launcher.setting close - wait 1
       sign "zqxjv" wait 3 keep launcher:launcher.empty close - wait 1
       scale true wait 1 scale false wait 0 keep osd:osd wait 1)
for look in "$@"; do
  id=$look; [ "$look" = house ] && id=""
  rm -rf ${SHOT:-/tmp/crema-shots}/parts ${SHOT:-/tmp/crema-shots}/kept; python3 $H/prep.py
  for t in dark light; do
    if [ $t = light ]; then L="theme -"; else L=""; fi
    bash $H/shoot.sh launcher,osd 1 $L pref "cafeTheme|\"$id\"" wait 3 "${steps[@]}" 2>&1 | grep -E "ABORT|TypeError"
  done
  rm -rf ${SHOT:-/tmp/crema-shots}/parts; mv ${SHOT:-/tmp/crema-shots}/kept ${SHOT:-/tmp/crema-shots}/parts
  (unset LD_LIBRARY_PATH; bash $H/compose.sh $OUT/$look >/dev/null 2>&1)
  echo "$look: $(ls $OUT/$look 2>/dev/null | wc -l) shots"
done
