#!/usr/bin/env bash
# fails when a render style puts under 45 % of the solid cells' ink into an icon at 20 px and is not marked fine:
# such a style reads pale on the bar (thin lattice strips, tiny hearts) unless PixelGlyph draws it heavy
cd "$(dirname "$0")/../theme/glyphs" || exit 1
unset LD_LIBRARY_PATH
ink() { rsvg-convert -w 20 -h 20 "$1" | magick - -alpha extract -threshold 50% -format "%[fx:mean]" info:; }
base=$(ink blocks/wifi.svg); bad=0
for p in $(node -e 'const s=require("fs").readFileSync("Glyphs.js","utf8");for(const m of s.matchAll(/^sets\.(\w+) = look\("blocks", "(\w+)"/gm))console.log(m[1]+":"+m[2])'); do
  set=${p%%:*}; st=${p#*:}
  grep -qE "^    $st: \{[^}]*fine: true" Glyphs.js && continue
  r=$(python3 -c "print(round($(ink $set/wifi.svg)/$base, 2))")
  python3 -c "import sys; sys.exit(0 if $r >= 0.45 else 1)" || { echo "pale style: $st ($set) at $r of the solid ink, mark it fine"; bad=1; }
done
exit $bad
