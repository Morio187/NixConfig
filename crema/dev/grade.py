#!/usr/bin/env python3
"""grade.py [out.webp]: the wallpaper grade (modules/desktop/Grade.js) worked out for every look's first wallpaper in
~/.config/crema/theme-walls.json: the preview's mean colour, the theme accent (latte and espresso), the wash's strength
and the hue gap between the wallpaper and the accent before and after. Prints the table; with out.webp, also lays
before/after pairs of eight looks (the preview washed exactly as the Bottom-layer window does) side by side."""
import json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME = os.path.expanduser("~")
WS = HOME + "/.local/share/Steam/steamapps/workshop/content/431960"
env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
PAIRS = ["house", "matcha", "policebox", "greenrain", "powerpellet", "reef", "darkside", "dreamhouse"]
HOUSE = {"latte": "#8a5a34", "espresso": "#d9a66a"}  # ThemesTab's house accents


def node(js):
    return json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)


def preview(wid):
    d = os.path.join(WS, wid)
    for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if f.startswith("preview."):
            return os.path.join(d, f)
    return None


def mean(f):
    out = subprocess.run(["magick", f + "[0]", "-resize", "1x1!", "-format", "%[fx:r] %[fx:g] %[fx:b]", "info:"],
                         env=env, capture_output=True, text=True).stdout.split()
    return [float(x) for x in out] if len(out) == 3 else None


def main(out):
    walls = json.load(open(HOME + "/.config/crema/theme-walls.json"))
    acc = node('const fs=require("fs");const s=fs.readFileSync("theme/Themes.js","utf8").replace(/^\\.(pragma|import).*$/gm,"");'
               'const b=new Function(s+";return byId")();const o={};for(const[k,v] of Object.entries(b))o[k]={latte:v.latte.accent,espresso:v.espresso.accent};console.log(JSON.stringify(o))')
    acc["house"] = HOUSE
    rows = []
    for look, ids in walls.items():
        f = preview(ids[0]) if ids else None
        m = mean(f) if f else None
        if not m:
            rows.append((look, None)); continue
        for mode in ("latte", "espresso"):
            a = acc[look][mode].lstrip("#")[-6:]
            rows.append((look, mode, f, m, [int(a[i:i + 2], 16) / 255 for i in (0, 2, 4)]))
    calc = node('const G=new Function(require("fs").readFileSync("modules/desktop/Grade.js","utf8").replace(/^\\.pragma.*$/m,"")+";return {alphaFor,oklch,hueGap,steer}")();'
                f'const rows={json.dumps([r[3:5] for r in rows if r[1]])};'
                'console.log(JSON.stringify(rows.map(([m,t])=>{const a=G.alphaFor(m,t,0.75),s=G.steer(m,t);const mix=[0,1,2].map(i=>m[i]*(1-a)+s[i]*a);'
                'const w=G.oklch(m),x=G.oklch(mix),c=G.oklch(t);return [a,G.hueGap(w[2],c[2]),G.hueGap(x[2],c[2]),G.hueGap(x[2],w[2]),w[0],x[0],s];})))')
    it = iter(calc)
    table = []
    print(f"{'look':16} {'mode':9} {'wash':>5} {'gap before':>10} {'gap after':>9} {'moved':>6} {'L before':>8} {'L after':>7}")
    for r in rows:
        if not r[1]:
            print(f"{r[0]:16} no downloaded preview"); continue
        a, g0, g1, mv, l0, l1, wash = next(it)
        table.append((r, a, wash))
        print(f"{r[0]:16} {r[1]:9} {a*100:4.1f}% {g0:9.1f}° {g1:8.1f}° {mv:5.1f}° {l0:8.3f} {l1:7.3f}")
    if not out:
        return
    with tempfile.TemporaryDirectory() as tmp:
        tiles = []
        for (look, mode, f, m, t), a, wash in table:
            if look not in PAIRS or mode != "latte":
                continue
            b, g = os.path.join(tmp, look + "-b.png"), os.path.join(tmp, look + "-a.png")
            subprocess.run(["magick", f + "[0]", "-resize", "480x270^", "-gravity", "center", "-extent", "480x270", b], env=env, check=True)
            hexc = "#" + "".join(f"{round(c * 255):02x}" for c in wash)  # the wash colour (Grade.steer), not always the accent
            subprocess.run(["magick", b, "-fill", hexc, "-colorize", f"{a * 100:.1f}%", g], env=env, check=True)
            tiles += ["-label", f"{look}: as shipped", b, "-label", f"{look}: graded {a * 100:.1f} %", g]
        subprocess.run(["magick", "montage", *tiles, "-tile", "4x", "-geometry", "+6+6", "-background", "#2a2622",
                        "-fill", "#efe6d6", "-pointsize", "16", "-quality", "75", out], env=env, check=True)
    print(out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
