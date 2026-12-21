#!/usr/bin/env python3
"""usage: words.py <shotroot> <outdir>: per world, the words a world speaks in its own idiom side by side: the lock's
sign, the session menu with its notes, and the office from its title to the Sounds line (day and night, away, motion
and sound). Espresso; 8 worlds a sheet, words-1..6.webp. Crops are for the 1600x1000 headless shots."""
import os, subprocess, sys, tempfile

H = os.path.dirname(os.path.abspath(__file__))
root, out = sys.argv[1], sys.argv[2]
worlds = subprocess.run(["node", "-e", 'const fs=require("fs");const s=fs.readFileSync(process.argv[1],"utf8").replace(/^\\.(pragma|import).*$/gm,"");'
                         'console.log(Object.keys(new Function(s+";return worlds;")()).join(" "))', os.path.join(H, "../../theme/Themes.js")],
                        capture_output=True, text=True, check=True).stdout.split()
env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
crops = [("lock", "600x150+500+20"), ("session", "820x240+390+378"), ("office.office", "400x720+1190+25")]
tmp = tempfile.mkdtemp(); rows = []
for w in worlds:
    parts = []
    for i, (kind, geo) in enumerate(crops):
        f = os.path.join(root, w, f"{kind}-espresso.png")
        p = f"{tmp}/{w}-{i}.png"
        if os.path.exists(f):
            subprocess.run(["magick", f, "-crop", geo, "+repage", p], env=env, check=True)
        else:
            subprocess.run(["magick", "-size", geo.split("+")[0], "xc:#444", "-fill", "white", "-gravity", "center", "-annotate", "+0+0", f"no {kind} shot", p], env=env, check=True)
        parts.append(p)
    office = parts[2]
    left = f"{tmp}/{w}-l.png"
    subprocess.run(["magick", parts[0], parts[1], "-background", "#222", "-gravity", "center", "-append", left], env=env, check=True)
    row = f"{tmp}/{w}-row.png"
    subprocess.run(["magick", "-background", "#222", "-fill", "#e8dcc8", "-size", "200x720", "-gravity", "center", "-pointsize", "26", f"label:{w}",
                    left, office, "-gravity", "north", "+append", "-resize", "75%", row], env=env, check=True)
    rows.append(row)
os.makedirs(out, exist_ok=True)
for n in range(0, len(rows), 8):
    dst = os.path.join(out, f"words-{n // 8 + 1}.webp")
    subprocess.run(["magick", *rows[n:n + 8], "-background", "#111", "-splice", "0x6", "-append", "-quality", "80", dst], env=env, check=True)
    print(dst)
