#!/usr/bin/env bash
# crema's app icon, rendered from the shipped layers (res/drawable/ic_crema_*.xml via tools/vd2svg.py), at 48/72/96/192
# dp (2 px a dp) in the circle and squircle masks and as a themed icon (light and dark), beside reference icons for
# scale and weight. usage: tools/icon-sheet.sh out.webp [dir with ref_*.png, the stock launcher's own icons]
set -e
cd "$(dirname "$0")/.."
out=$1; refs=${2:-}
M="env -u LD_LIBRARY_PATH magick"; R="env -u LD_LIBRARY_PATH rsvg-convert"; P="env -u LD_LIBRARY_PATH python3"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
D=app/src/main/res/drawable
SIZES="48 72 96 192"
for l in bg fg mono; do $P tools/vd2svg.py $D/ic_crema_$l.xml 648 > $T/$l.svg; $R $T/$l.svg -o $T/$l.png; done
# the visible icon is the middle 72 of the 108 units: 648 px -> the middle 432
for l in bg fg mono; do $M $T/$l.png -gravity center -crop 432x432+0+0 +repage $T/$l.png; done
$M $T/bg.png $T/fg.png -composite $T/full.png
$M -size 432x432 xc:'#dde3f3' \( $T/mono.png -fill '#26324d' -colorize 100 \) -composite $T/themed.png
$M -size 432x432 xc:'#2c3347' \( $T/mono.png -fill '#c9d5f5' -colorize 100 \) -composite $T/themed-dark.png
# masks: the circle, and the squircle (a superellipse, n=5)
$M -size 432x432 xc:black -fill white -draw "circle 216,216 216,0" $T/m-circle.png
pts=$($P -c "import math
print(' '.join('%.1f,%.1f'%(216+216*math.copysign(abs(math.cos(t))**0.4,math.cos(t)),216+216*math.copysign(abs(math.sin(t))**0.4,math.sin(t))) for t in [i*math.pi/180 for i in range(360)]))")
$M -size 432x432 xc:black -fill white -draw "polygon $pts" $T/m-squircle.png
cell() { # image mask px -> one cell
    $M $1 $2 -alpha off -compose CopyOpacity -composite -compose over -resize ${3}x${3} -background '#f4efe8' -gravity center -extent $((${3} + 40))x400 $T/c.png; cat $T/c.png; }
row() { # label image mask
    local i=0 files=""
    for s in $SIZES; do cell $2 $3 $((s * 2)) > $T/r$i.png; files="$files $T/r$i.png"; i=$((i + 1)); done
    $M $files -background '#f4efe8' +append -gravity west -splice 230x0 -font DejaVu-Sans -pointsize 22 -fill '#3a271a' -annotate +16+0 "$1" $T/row-$4.png
}
row "crema, circle" $T/full.png $T/m-circle.png 1
row "crema, squircle" $T/full.png $T/m-squircle.png 2
row "themed, light" $T/themed.png $T/m-circle.png 3
row "themed, dark" $T/themed-dark.png $T/m-circle.png 4
rows="$T/row-1.png $T/row-2.png $T/row-3.png $T/row-4.png"
if [ -n "$refs" ]; then
    for r in "$refs"/ref_*.png; do n=$(basename "$r" .png); n=${n#ref_}
        $M "$r" -resize 432x432 $T/ref.png
        row "$n (stock)" $T/ref.png $T/m-circle.png "ref-$n"; rows="$rows $T/row-ref-$n.png"
    done
fi
$M $rows -background '#f4efe8' -append -gravity northwest -splice 0x46 -font DejaVu-Sans -pointsize 22 -fill '#3a271a' -annotate +16+12 "crema's app icon from the shipped layers: 48, 72, 96 and 192 dp (2 px a dp)" -quality 86 "$out"
echo "$out"
