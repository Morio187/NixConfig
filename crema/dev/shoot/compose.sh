#!/usr/bin/env bash
# compose probe parts into one png per window/scheme: compose.sh <outdir>
cd ${SHOT:-/tmp/crema-shots}/parts || exit; mkdir -p "$1"
for key in $(ls | sed -E 's/^([a-z.]+-(latte|espresso)-[0-9.]+x[0-9.]+)-.*/\1/' | sort -u); do
  sz=${key##*-}; w=${sz%x*}; h=${sz#*x}; w=${w%.*}; h=${h%.*}; [ "$h" -gt 1200 ] && h=1200
  bg=$([[ $key == *espresso* ]] && echo "#3a3532" || echo "#c9c2b8")
  # one file per child index: a child that moved leaves its old file behind, so take only the newest of each
  args=(); for i in $(ls $key-*.png | sed -E 's/.*-([0-9]+)\+[-0-9]+\+[-0-9]+\.png$/\1/' | sort -un); do
    f=$(ls -t $key-$i+*.png | head -1); p=${f%.png}; xy=${p#*-*-*-*+}; x=${xy%+*}; y=${xy#*+}; args+=("$f" -geometry "+$x+$y" -composite); done
  magick -size ${w}x${h} "xc:$bg" "${args[@]}" "$1/${key%-*}.png"
done
