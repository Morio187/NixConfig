#!/usr/bin/env bash
# usage: batch.sh <outroot> <ids...>: espresso and latte shots of each theme into <outroot>/<id>
H=$(cd "$(dirname "$0")" && pwd)
OUT=$1; shift
for id in "$@"; do
  rm -rf ${SHOT:-/tmp/crema-shots}/parts ${SHOT:-/tmp/crema-shots}/kept; python3 $H/prep.py
  for t in dark light; do
    if [ $t = light ]; then L="theme -"; else L=""; fi
    bash $H/shoot.sh bar,notifs,launcher,control,club 3 $L pref "cafeTheme|\"$id\"" wait 3 notify 'Build finished|nixos-rebuild switched to generation 412' toggle launcher wait 4 keep launcher toggle launcher toggle control wait 4 keep office close - club tins wait 5 2>&1 | grep -v grabToImage
  done
  cp -p ${SHOT:-/tmp/crema-shots}/kept/* ${SHOT:-/tmp/crema-shots}/parts/ 2>/dev/null  # the panels as they were fully open, not caught closing
  (unset LD_LIBRARY_PATH; bash $H/compose.sh $OUT/$id >/dev/null 2>&1)
  echo "$id: $(ls $OUT/$id | tr '\n' ' ')"
done
