#!/usr/bin/env python3
"""sheet.py <shotroot> [kinds...]: one contact sheet per shot kind and mode from <shotroot>/<look>/<kind>-<mode>.png
(full.sh's output), a labelled tile per look, into crema/dev/shots/review/sheets/<kind>-<mode>.webp; then records
each look's shot in dev/shots/review/evidence.tsv (what dev/coverage.py ticks from). Run coverage.py after."""
import os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REVIEW = os.path.join(ROOT, "dev/shots/review")
SHEETS = os.path.join(REVIEW, "sheets")
TSV = os.path.join(REVIEW, "evidence.tsv")
env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}


def main(src, only):
    os.makedirs(SHEETS, exist_ok=True)
    found = {}  # (kind, mode) -> [(look, path)]
    for look in sorted(os.listdir(src)):
        d = os.path.join(src, look)
        for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            if not f.endswith(".png") or "-" not in f:
                continue
            kind, mode = f[:-4].rsplit("-", 1)
            if mode in ("latte", "espresso") and (not only or kind in only):
                found.setdefault((kind, mode), []).append((look, os.path.join(d, f)))
    ev = {}
    if os.path.exists(TSV):
        for line in open(TSV):
            p = line.rstrip("\n").split("\t")
            if len(p) == 4 and not line.startswith("#"):
                ev[tuple(p[:3])] = p[3]
    # a plain launcher or control-centre shot that is really a later page (the other mode's leftover parts, fixed in
    # shoot.sh 2026-12-21) is refused: it must differ from the windows menu / the Downloads page of the same look
    twin = {"launcher": "launcher.windows", "office": "office.downloads"}
    def same(a, b):
        r = subprocess.run(["magick", "compare", "-metric", "RMSE", a, b, "null:"], env=env, capture_output=True, text=True)
        try:
            return float(r.stderr.split("(")[1].split(")")[0]) < 0.01
        except (IndexError, ValueError):
            return False
    for (kind, mode), items in list(found.items()):
        if kind in twin:
            keep = []
            for look, path in items:
                other = os.path.join(src, look, f"{twin[kind]}-{mode}.png")
                if os.path.exists(other) and same(path, other):
                    print(f"refused {look} {kind}-{mode}: it shows {twin[kind]}")
                    ev.pop((look, kind, mode), None)
                else:
                    keep.append((look, path))
            found[(kind, mode)] = keep
    for (kind, mode), items in sorted(found.items()):
        rel = f"sheets/{kind}-{mode}.webp"
        with tempfile.TemporaryDirectory() as tmp:
            tiles = []
            for i, (look, path) in enumerate(items):
                t = os.path.join(tmp, f"{i:03d}.png")
                # trim the empty screen round the window, then a tile at most 420 px wide
                subprocess.run(["magick", path, "-trim", "+repage", "-resize", "320x540>", t], env=env, check=True)
                tiles += ["-label", look, t]
            bg = "#3a3532" if mode == "espresso" else "#c9c2b8"
            subprocess.run(["magick", "montage", *tiles, "-tile", "6x", "-geometry", "+8+8", "-background", bg,
                            "-fill", "#e8e0d4" if mode == "espresso" else "#2a2420", "-pointsize", "14",
                            "-quality", "60", os.path.join(REVIEW, rel)], env=env, check=True)
        for look, _ in items:
            ev[(look, kind, mode)] = rel
        print(f"{rel}: {len(items)} looks")
    with open(TSV, "w") as f:
        f.write("# look\tkind\tmode\tsheet (dev/shoot/sheet.py)\n")
        for k in sorted(ev):
            f.write("\t".join([*k, ev[k]]) + "\n")


if __name__ == "__main__":
    main(sys.argv[1], set(sys.argv[2:]))
