#!/usr/bin/env python3
"""roster.py <launcher dump> <out.json>: the Pixel Launcher's home layout, read from its own `dumpsys activity` output
(Launcher3's data model), turned into crema's: the dock, then the home pages as crema's pages 2, 3 … (same pages, apps
in reading order), folders by name with their apps in their order. Predictions (negative ids) and Google's search
widget are left out. Nothing is written on Google's side. The output names the user's apps: keep it out of the repo.
"""
import json, re, sys
from collections import defaultdict

text = open(sys.argv[1]).read()
model = text[text.index("---- items id map"):]
recs = re.split(r"\n\s*\tItemInfo\(", model)[1:]

items = []
for r in recs:
    head = re.match(r"id=(-?\d+) type=(\w+) container=# \S+@(\w+)", r)
    if not head or int(head.group(1)) < 0:
        continue  # Google's predictions
    kind = re.search(r"ContainerInfo@\w+\s*\n(\w+) \{", r)
    comp = re.search(r"targetComponent=ComponentInfo\{([^}]+)\}", r)
    screen = re.search(r"screen=(-?\d+) cell\((-?\d+),(-?\d+)\)", r)
    rank = re.search(r" rank=(\d+)", r)
    title = re.search(r"title=(.*?)(?:,? (?:supportsMultiInstance|items:)|;|\)$)", r)
    items.append({"id": int(head.group(1)), "type": head.group(2), "ref": head.group(3),
                  "in": kind.group(1) if kind else "folder", "comp": comp.group(1) if comp else None,
                  "screen": int(screen.group(1)), "x": int(screen.group(2)), "y": int(screen.group(3)),
                  "rank": int(rank.group(1)) if rank else 0, "title": title.group(1).strip() if title else ""})

key = lambda it: it["comp"] + "#0"  # crema's app key: the component and the main user
# folder contents share one container reference; folders are matched to those groups in the order both appear
groups = defaultdict(list)
for it in items:
    if it["in"] == "folder" and it["type"] == "APP" and it["comp"]:
        groups[it["ref"]].append(it)
folders = [it for it in items if it["type"] == "FOLDER"]
contents = dict(zip([f["id"] for f in folders], groups.values()))

dock = [key(it) for it in sorted((i for i in items if i["in"] == "hotseat" and i["comp"]), key=lambda i: i["screen"])]
# each page keeps its cells: an entry at row y, column x sits at y * columns + x, and an empty cell is "~" (crema leaves
# it empty), so every app lands where it was on Google's home
cols = max((i["x"] for i in items if i["in"] == "workspace"), default=3) + 1
pages = defaultdict(dict)
for it in (i for i in items if i["in"] == "workspace"):
    if it["type"] == "FOLDER":
        apps = [key(a) for a in sorted(contents.get(it["id"], []), key=lambda a: a["rank"])]
        if apps:
            pages[it["screen"]][it["y"] * cols + it["x"]] = "\t".join(["folder", it["title"]] + apps)
    elif it["comp"]:
        pages[it["screen"]][it["y"] * cols + it["x"]] = key(it)
grid = lambda cells: [cells.get(i, "~") for i in range(max(cells) + 1)] if cells else []

out = {"dock": dock, "columns": cols, "pages": [grid(pages[s]) for s in sorted(pages)]}
json.dump(out, open(sys.argv[2], "w"), indent=1)
print(f"dock {len(dock)}, {cols} columns, pages {[len(p) for p in out['pages']]}, folders {len(folders)} "
      f"({sum(len(g) for g in contents.values())} apps in them)")
