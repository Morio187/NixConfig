#!/usr/bin/env python3
"""Build crema/dev/shots/review/COVERAGE.md: every feature row (dev/coverage.txt) against every look
(house, the café themes, renowned and the 44 worlds), ticked from the evidence manifest
dev/shots/review/evidence.tsv (look, kind, mode, file). --check fails when a QML file, a House guide item or
a theme id is missing from the checklist, or when COVERAGE.md is out of date."""
import json, math, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REVIEW = os.path.join(ROOT, "dev/shots/review")
OUT = os.path.join(REVIEW, "COVERAGE.md")


def node(expr, src):
    js = f'const fs=require("fs");const s=fs.readFileSync("{src}","utf8").replace(/^\\.(pragma|import).*$/gm,"");' \
         f'console.log(JSON.stringify(new Function(s+";return {expr}")()))'
    return json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)


def looks():
    ids = node("list.map(t=>t.id)", "theme/Themes.js")
    return ["house"] + [i for i in ids if i]


def rows():
    out, files, cur = [], {}, ""
    for line in open(os.path.join(ROOT, "dev/coverage.txt")):
        line = line.rstrip("\n")
        if not line or line.startswith("#"):
            continue
        m = re.match(r"^((?:components|modules|services)/\S+): (.+)$", line)
        if m:
            files[m.group(1)] = m.group(2)
            continue
        name, rest = [x.strip() for x in line.split("|", 1)]
        kinds, _, reason = rest.partition("#")
        out.append((name, kinds.split() if kinds.strip() != "-" else [], reason.strip()))
    return out, files


def evidence():
    ev = {}
    path = os.path.join(REVIEW, "evidence.tsv")
    if os.path.exists(path):
        for line in open(path):
            p = line.rstrip("\n").split("\t")
            if len(p) == 4 and not line.startswith("#"):
                ev[(p[0], p[1], p[2])] = p[3]
    return ev


def build():
    L, (R, comp), ev = looks(), rows(), evidence()
    inv = dict(l.split(": ", 1) for l in open(os.path.join(ROOT, "dev/guide-inventory.txt")).read().splitlines()
               if l and not l.startswith("#"))
    filemap = {f: t for f, t in {**inv, **comp}.items() if f.endswith(".qml")}
    ticked = total = 0
    lines = []
    for name, kinds, reason in R:
        if not kinds:
            lines.append(f"| {name} | - | n/a | {reason} |")
            continue
        have = [l for l in L if all((l, k, m) in ev for k in kinds for m in ("latte", "espresso"))]
        ticked += len(have); total += len(L)
        miss = [l for l in L if l not in have]
        cell = "all" if not miss else ("none" if not have else "missing: " + " ".join(miss))
        lines.append(f"| {name} | {' '.join(kinds)} | {len(have)}/{len(L)} | {cell} |")
    pct = math.floor(1000 * ticked / total) / 10 if total else 0  # floored: a gap never reads as 100 %
    md = ["# Crema coverage", "",
          "Built by `dev/coverage.py` from `dev/coverage.txt` and `evidence.tsv`; `dev/coverage-check.sh` fails if a",
          "QML file, a House guide item or a theme is missing, or if this file is stale. A cell (row x look) is ticked",
          "when every shot kind of the row exists in latte and espresso for that look; the shots are in the contact",
          "sheets listed in `evidence.tsv` (sheets/<kind>-<mode>.jpg, one tile per look).", "",
          f"**Coverage: {ticked}/{total} cells ({pct:.1f} %)** over {len(R)} rows and {len(L)} looks.", "",
          "## Looks", "", " ".join(L), "",
          "## Rows", "", "| Feature | Shot kinds | Looks | Cells / reason |", "|---|---|---|---|", *lines, "",
          "## World props", "", "The prop each world draws for each bar icon (Themes.js props; `dev/tests/props-test.js` fails on",
          "anything that is not one of the world's own drawings).", "",
          "| World | Emblem | Tool | Battery | Counter | Tray | Workspaces | Money |", "|---|---|---|---|---|---|---|---|",
          *[f"| {w} | {p['emblem']} | {p['tool']} | {p['battery']} | {p.get('counter', '')} | {p.get('tray', '')} | {' '.join(p.get('pip', []))} | {p['money'][2]} |"
            for w, p in node("props", "theme/Themes.js").items()], "",
          "## Files", "", "Every QML file and the row it draws in.", ""]
    md += [f"- {f}: {t}" for f, t in sorted(filemap.items())]
    return "\n".join(md) + "\n", pct, filemap, R, L


# café metaphors in visible copy; a world shows its own words (Theme.world.props ? world : café). The named café
# features keep theirs: the counter game, the club, the barista, the guide and the café-cat's letters.
CAFE = re.compile(r'(text|title|sub|label|placeholderText|return|note|name)\b.*["`][^"`]*\b(spike|coffee|Coffee|pastry|Stale beans|on the menu|getting cold|Double shot|lid on|kept warm|fresh pot|settle up|lights out|Closed for the night|next door|Grounds|Knock out|Back office|Closing time|Sorry, we.re|FROM THE COUNTER|tickets|Tickets|Latte at|espresso at)\b')
CAFE_OK = ("modules/counter/", "modules/club/", "modules/barista/", "modules/guide/")


def cafe_copy():
    hits = []
    for top in ("modules", "components"):
        for d, _, fs in os.walk(os.path.join(ROOT, top)):
            for f in fs:
                rel = os.path.relpath(os.path.join(d, f), ROOT)
                if not f.endswith(".qml") or rel.startswith(CAFE_OK):
                    continue
                lines = open(os.path.join(d, f)).read().split("\n")
                for n, l in enumerate(lines, 1):
                    # a world wording on the line or the one before it (a ternary split over two lines) counts
                    worded = lambda x: "world.props" in x or "world ?" in x or "Theme.word(" in x  # Theme.world.props, a file's own `world` flag, or a world word
                    if CAFE.search(l) and not l.lstrip().startswith("//") and not worded(l) and not worded(lines[n - 2]):  # comments never show
                        hits.append(f"{rel}:{n}")
    return hits


def check():
    md, pct, filemap, R, L = build()
    errs = []
    qml = sorted(os.path.relpath(os.path.join(d, f), ROOT) for top in ("modules", "components")
                 for d, _, fs in os.walk(os.path.join(ROOT, top)) for f in fs if f.endswith(".qml"))
    errs += [f"QML file not in the checklist: {f}" for f in qml if f not in filemap]
    names = {r[0] for r in R}
    guide = node("sections.flatMap(x=>x.items.map(i=>i.t))", "modules/guide/Guide.js")
    errs += [f"guide item without a row: {t}" for t in guide if t not in names]
    want = {"house", "matcha", "earlgrey", "strawberry", "lavender", "diner", "gold", "renowned"} | set(node("Object.keys(worlds)", "theme/Themes.js"))
    errs += [f"look missing: {l}" for l in sorted(want - set(L))]
    for name, kinds, reason in R:
        if not kinds and not reason:
            errs.append(f"row without shots needs a reason: {name}")
    errs += [f"café words a theme world would show (give the line a Theme.world.props wording): {h}" for h in cafe_copy()]
    if not os.path.exists(OUT) or open(OUT).read() != md:
        errs.append("COVERAGE.md is stale: run python3 crema/dev/coverage.py")
    for e in errs:
        print(e)
    print(f"coverage {'FAILED' if errs else 'ok'}: {pct:.1f} % of cells, {len(R)} rows, {len(L)} looks, {len(qml)} QML files")
    return 1 if errs else 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(check())
    os.makedirs(REVIEW, exist_ok=True)
    md, pct, *_ = build()
    open(OUT, "w").write(md)
    print(f"COVERAGE.md: {pct:.1f} %")
