#!/usr/bin/env bash
# usage: full.sh <outroot> <looks...>: every surface the harness can reach, latte and espresso, into
# <outroot>/<look>/<kind>-<mode>.png. A look is a theme id, or "house" for the default café look.
# Kinds are named <window>[.<page>], the names dev/coverage.txt uses.
H=$(cd "$(dirname "$0")" && pwd)
OUT=$1; shift
PAGES="wifi bt sound calendar orders grounds battery office wardrobe vantage screentime report downloads"
TABS="tins quests collection sets trade accessories letters gifts backroom achievements themes profile"
PANES="wifi bt sound display appearance keyboard pointer power storage privacy notifs apps time users about"
ONLY=bar,notifs,launcher,control,club,settings,guide,session,cheat,dash,tables,barista,house,pad,catplace,lock,rail
steps=(notify 'Build finished|nixos-rebuild switched to generation 412' wait 5 keep notif:notif
       toggle launcher wait 3 keep launcher:launcher toggle launcher
       toggle control wait 3 keep office:office)
for p in $PAGES; do steps+=(page "control|$p" wait 2 keep office:office.$p); done
steps+=(close - wait 1)
for m in ">:windows" ";:clip" "!:shell" "?:web" "/:pantry" "+:nix" "#:walls" "@:orders" "=:translate" "*:photos"; do steps+=(sign "${m%%:*}" wait 3 keep launcher:launcher.${m#*:} close - wait 1); done
for t in $TABS; do steps+=(club $t wait 2 keep club:club.$t); done
steps+=(close - wait 1)
for p in $PANES; do steps+=(settings $p wait 2 keep settings:settings.$p); done
steps+=(close - wait 1)
for w in session cheat dash tables barista house pad; do steps+=(toggle $w wait 2 keep $w:$w close - wait 1); done
steps+=(guide start wait 2 keep guide:guide close - wait 1 cat - wait 3 keep catplace:catplace cat - wait 2 keep bar:bar lock - wait 3 keep lock:lock)
for look in "$@"; do
  id=$look; [ "$look" = house ] && id=""
  rm -rf ${SHOT:-/tmp/crema-shots}/parts ${SHOT:-/tmp/crema-shots}/kept; python3 $H/prep.py
  for t in dark light; do
    if [ $t = light ]; then L="theme -"; else L=""; fi
    bash $H/shoot.sh $ONLY 1 $L pref "cafeTheme|\"$id\"" wait 3 "${steps[@]}" 2>&1 | grep -v grabToImage
  done
  rm -rf ${SHOT:-/tmp/crema-shots}/parts; mv ${SHOT:-/tmp/crema-shots}/kept ${SHOT:-/tmp/crema-shots}/parts
  (unset LD_LIBRARY_PATH; bash $H/compose.sh $OUT/$look >/dev/null 2>&1)
  echo "$look: $(ls $OUT/$look | wc -l) shots"
done
