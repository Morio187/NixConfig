#!/usr/bin/env bash
# usage: signs.sh <outroot> <looks...>: the launcher opened on each menu sign, latte and espresso
H=$(cd "$(dirname "$0")" && pwd)
OUT=$1; shift
steps=()
for m in ">:windows" "/:pantry" "+:nix" "#:walls" "@:orders" "=:translate" "*:photos"; do steps+=(sign "${m%%:*}" wait 3 keep launcher:launcher.${m#*:} close - wait 1); done
for look in "$@"; do
  id=$look; [ "$look" = house ] && id=""
  rm -rf ${SHOT:-/tmp/crema-shots}/parts ${SHOT:-/tmp/crema-shots}/kept; python3 $H/prep.py
  for t in dark light; do
    if [ $t = light ]; then L="theme -"; else L=""; fi
    bash $H/shoot.sh launcher 1 $L pref "cafeTheme|\"$id\"" wait 3 "${steps[@]}" 2>&1 | grep -E "ABORT|TypeError"
  done
  rm -rf ${SHOT:-/tmp/crema-shots}/parts; mv ${SHOT:-/tmp/crema-shots}/kept ${SHOT:-/tmp/crema-shots}/parts
  (unset LD_LIBRARY_PATH; bash $H/compose.sh $OUT/$look >/dev/null 2>&1)
  echo "$look: $(ls $OUT/$look 2>/dev/null | wc -l) shots"
done
