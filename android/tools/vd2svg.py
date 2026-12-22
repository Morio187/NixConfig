#!/usr/bin/env python3
"""Android VectorDrawable XML -> SVG, enough for crema's own icon layers (paths, groups, fills, strokes, alpha,
evenOdd). Lets tools/icon-sheet.sh render the shipped XML itself, not a copy of it. Usage: vd2svg.py in.xml [px]"""
import sys, xml.etree.ElementTree as ET
A = "{http://schemas.android.com/apk/res/android}"

def group(el):
    g = lambda k, d=0.0: float(el.get(A + k, d))
    px, py = g("pivotX"), g("pivotY")
    t = f'translate({g("translateX") + px} {g("translateY") + py}) rotate({g("rotation")}) scale({g("scaleX", 1)} {g("scaleY", 1)}) translate({-px} {-py})'
    return f'<g transform="{t}">' + "".join(node(c) for c in el) + "</g>"

def path(el):
    a = lambda k: el.get(A + k)
    out = f'<path d="{a("pathData")}"'
    out += f' fill="{a("fillColor")}"' if a("fillColor") else ' fill="none"'
    if a("fillAlpha"): out += f' fill-opacity="{a("fillAlpha")}"'
    if a("fillType") == "evenOdd": out += ' fill-rule="evenodd"'
    if a("strokeColor"):
        out += f' stroke="{a("strokeColor")}" stroke-width="{a("strokeWidth") or 1}" stroke-linecap="{a("strokeLineCap") or "butt"}"'
        if a("strokeAlpha"): out += f' stroke-opacity="{a("strokeAlpha")}"'
    return out + "/>"

def node(el):
    return group(el) if el.tag == "group" else path(el) if el.tag == "path" else ""

def svg(file, px=432, extra=""):
    root = ET.parse(file).getroot()
    vw, vh = root.get(A + "viewportWidth"), root.get(A + "viewportHeight")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="0 0 {vw} {vh}">'
            + extra + "".join(node(c) for c in root) + "</svg>")

if __name__ == "__main__":
    print(svg(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 432))
