#!/usr/bin/env python3
"""crema theme worlds: writes the still texture tiles (theme/textures/).

    python3 dev/worlds.py        # from crema/

Everything is drawn here as data, no outside art. Glyph sets are pixel bitmaps: '#' is a lit cell.
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def write(path, text):
    path = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">{body}</svg>\n'


# Macrodata refill's loose digits: 3x5 cells, '#' lit, placed at (x, y) in a 48 px tile
DIGITS = {"0": "###,#.#,#.#,#.#,###", "1": ".#.,##.,.#.,.#.,###", "2": "###,..#,###,#..,###", "3": "###,..#,.##,..#,###",
          "4": "#.#,#.#,###,..#,..#", "5": "###,#..,###,..#,###", "6": "###,#..,###,#.#,###", "7": "###,..#,.#.,.#.,.#.",
          "8": "###,#.#,###,#.#,###", "9": "###,#.#,###,..#,###"}
NUMBERS = "".join(f"M{x + c} {y + r}h1v1h-1z" for d, x, y in [("4", 3, 4), ("7", 17, 2), ("0", 31, 9), ("9", 42, 3), ("2", 9, 18),
                  ("5", 25, 21), ("1", 39, 25), ("8", 4, 33), ("3", 18, 37), ("6", 33, 40)]
                  for r, row in enumerate(DIGITS[d].split(",")) for c, ch in enumerate(row) if ch == "#")
# Twenty-two minutes' spiral writing: a line curling in by half-turns, a smaller one, a short branch off the first
SPIRALS = ("M26 24a2 2 0 0 1 2 2a4 4 0 0 1-4 4a6 6 0 0 1-6-6a8 8 0 0 1 8-8a10 10 0 0 1 10 10l5 4M41 28l3-3"
           "M54 58a1.5 1.5 0 0 1 1.5 1.5a3 3 0 0 1-3 3a4.5 4.5 0 0 1-4.5-4.5a6 6 0 0 1 6-6")
# Hollow roast's hatching: three clumps of three strokes, each clump leaning its own way
HATCH = "M4 10l4-4M6 11l4-4M8 12l4-4M24 30l5-3M25 32l5-3M26 34l5-3M30 6l3 4M32 5l3 4M34 4l3 4"

# ---- textures: one tile per mode, tiled over every panel ----
TEXTURES = {
    # the well: a playfield grid, a dot where the lines cross
    "well": {
        "latte": svg(12, 12, '<path d="M11 0h1v12h-1zM0 11h11v1H0z" fill="#1d1838" fill-opacity=".055"/>'
                             '<rect x="11" y="11" width="1" height="1" fill="#1d1838" fill-opacity=".16"/>'),
        "espresso": svg(12, 12, '<path d="M11 0h1v12h-1zM0 11h11v1H0z" fill="#ecebff" fill-opacity=".045"/>'
                                '<rect x="11" y="11" width="1" height="1" fill="#ecebff" fill-opacity=".14"/>'),
    },
    # by day green-bar printout paper, by night a phosphor raster
    "scan": {
        "latte": svg(4, 48, '<rect width="4" height="24" fill="#1d6b34" fill-opacity=".07"/>'),
        "espresso": svg(4, 3, '<rect width="4" height="1" fill="#5cff84" fill-opacity=".045"/>'),
    },
    # ---- arcade ----
    # Overworld: brick courses, faint; sky-pale by day, the blue underground by night
    "bricks": {
        "latte": svg(16, 8, '<path d="M0 3h16v1H0zM0 7h16v1H0zM7 0h1v3H7zM15 4h1v3h-1z" fill="#2a1a12" fill-opacity=".05"/>'),
        "espresso": svg(16, 8, '<path d="M0 3h16v1H0zM0 7h16v1H0zM7 0h1v3H7zM15 4h1v3h-1z" fill="#4a66c8" fill-opacity=".16"/>'),
    },
    # Overworld's ground: two courses of brick with a lit top edge, along the foot of every popup (a trim)
    "ground": {
        "latte": svg(16, 10, '<rect width="16" height="10" fill="#c4501c"/><rect width="16" height="1" fill="#f2a070"/>'
                             '<path d="M0 5h16v1H0zM0 9h16v1H0zM15 1h1v4h-1zM7 6h1v3H7z" fill="#2a1a12"/>'),
        "espresso": svg(16, 10, '<rect width="16" height="10" fill="#2e4aa8"/><rect width="16" height="1" fill="#7a96f0"/>'
                                '<path d="M0 5h16v1H0zM0 9h16v1H0zM15 1h1v4h-1zM7 6h1v3H7z" fill="#0e1630"/>'),
    },
    # Block by block: a speckle like packed dirt or stone
    "dirt": {
        "latte": svg(16, 16, '<path d="M2 1h2v2H2zM11 3h2v2h-2zM6 7h2v2H6zM14 9h2v2h-2zM1 12h2v2H1zM9 13h2v2H9z" fill="#3a2a1a" fill-opacity=".07"/>'
                             '<path d="M7 2h2v2H7zM13 14h2v2h-2zM3 6h2v2H3zM11 9h2v2h-2z" fill="#ffffff" fill-opacity=".2"/>'),
        "espresso": svg(16, 16, '<path d="M2 1h2v2H2zM11 3h2v2h-2zM6 7h2v2H6zM14 9h2v2h-2zM1 12h2v2H1zM9 13h2v2H9z" fill="#ffffff" fill-opacity=".035"/>'
                                '<path d="M7 2h2v2H7zM13 14h2v2h-2zM3 6h2v2H3zM11 9h2v2h-2z" fill="#000000" fill-opacity=".25"/>'),
    },
    # Pocket monsters: the handheld screen's pixel grid
    "lcd": {
        "latte": svg(3, 3, '<path d="M2 0h1v3H2zM0 2h2v1H0z" fill="#202030" fill-opacity=".03"/>'),
        "espresso": svg(3, 3, '<path d="M2 0h1v3H2zM0 2h2v1H0z" fill="#000000" fill-opacity=".22"/>'),
    },
    # Power pellet: a pellet every few steps of the maze
    "pellets": {
        "latte": svg(16, 16, '<rect x="7" y="7" width="2" height="2" fill="#1f2fc8" fill-opacity=".16"/>'),
        "espresso": svg(16, 16, '<rect x="7" y="7" width="2" height="2" fill="#ffcfae" fill-opacity=".2"/>'),
    },
    # Gotta go roast: a big faint checker, a track rushing past
    "checker": {
        "latte": svg(32, 32, '<path d="M0 0h16v16H0zM16 16h16v16H16z" fill="#1a4fd8" fill-opacity=".04"/>'),
        "espresso": svg(32, 32, '<path d="M0 0h16v16H0zM16 16h16v16H16z" fill="#2a5cf0" fill-opacity=".1"/>'),
    },
    # ---- cyber ----
    # Light cycle: the grid, ruled in thin light
    "grid": {
        "latte": svg(24, 24, '<path d="M23 0h1v24h-1zM0 23h23v1H0z" fill="#006a84" fill-opacity=".07"/>'),
        "espresso": svg(24, 24, '<path d="M23 0h1v24h-1zM0 23h23v1H0z" fill="#3ae4ff" fill-opacity=".07"/>'),
    },
    # Light cycle's trim: a light ribbon along the foot of every popup
    "trail": {
        "latte": svg(16, 3, '<rect y="1" width="16" height="2" fill="#006a84"/>'),
        "espresso": svg(16, 3, '<rect y="1" width="16" height="2" fill="#3ae4ff"/>'),
    },
    # Neon rain: a fine slanting drizzle
    "drizzle": {
        "latte": svg(12, 24, '<path d="M9 2h1v3H9zM8 5h1v2H8zM3 13h1v3H3zM2 16h1v2H2z" fill="#3a3060" fill-opacity=".08"/>'),
        "espresso": svg(12, 24, '<path d="M9 2h1v3H9zM8 5h1v2H8zM3 13h1v3H3zM2 16h1v2H2z" fill="#9a8cff" fill-opacity=".13"/>'),
    },
    # Test chamber: big wall panels, a shadowed seam and a lit edge beside it
    "panels": {
        "latte": svg(48, 48, '<path d="M47 0h1v48h-1zM0 47h47v1H0z" fill="#1b1f24" fill-opacity=".07"/>'
                             '<path d="M0 0h47v1H0zM0 1h1v46H0z" fill="#ffffff" fill-opacity=".7"/>'),
        "espresso": svg(48, 48, '<path d="M47 0h1v48h-1zM0 47h47v1H0z" fill="#000000" fill-opacity=".35"/>'
                                '<path d="M0 0h47v1H0zM0 1h1v46H0z" fill="#ffffff" fill-opacity=".035"/>'),
    },
    # Eighty-eight: brushed steel, uneven horizontal grain
    "brushed": {
        "latte": svg(64, 8, '<path d="M0 1h40v1H0zM22 4h42v1H22zM0 6h18v1H0zM46 6h18v1H46z" fill="#14171b" fill-opacity=".04"/>'
                            '<path d="M8 2h50v1H8zM0 7h30v1H0z" fill="#ffffff" fill-opacity=".35"/>'),
        "espresso": svg(64, 8, '<path d="M0 1h40v1H0zM22 4h42v1H22zM0 6h18v1H0zM46 6h18v1H46z" fill="#ffffff" fill-opacity=".03"/>'
                               '<path d="M8 2h50v1H8zM0 7h30v1H0z" fill="#000000" fill-opacity=".18"/>'),
    },
    # Eighty-eight's trim: two burning tyre tracks with their tread
    "tracks": {
        "latte": svg(16, 7, '<path d="M0 1h16v1H0zM0 5h16v1H0z" fill="#a8420a"/><path d="M1 2h2v1H1zM9 2h2v1H9zM5 4h2v1H5zM13 4h2v1h-2z" fill="#c8201e"/>'),
        "espresso": svg(16, 7, '<path d="M0 1h16v1H0zM0 5h16v1H0z" fill="#ff8a1e"/><path d="M1 2h2v1H1zM9 2h2v1H9zM5 4h2v1H5zM13 4h2v1h-2z" fill="#ff3b2a"/>'),
    },
    # Trash planet: corrugated sheet, a lit ridge and a shaded trough
    "corrugated": {
        "latte": svg(8, 8, '<rect x="1" width="1" height="8" fill="#ffffff" fill-opacity=".4"/><rect x="5" width="2" height="8" fill="#2a2116" fill-opacity=".045"/>'),
        "espresso": svg(8, 8, '<rect x="1" width="1" height="8" fill="#ffffff" fill-opacity=".03"/><rect x="5" width="2" height="8" fill="#000000" fill-opacity=".2"/>'),
    },
    # Trash planet's trim: hazard stripes
    "hazard": {
        "latte": svg(12, 6, '<rect width="12" height="6" fill="#d8a020"/><path d="M0 6L6 0h3L3 6zM6 6l6-6v3L9 6z" fill="#2a2116"/>'),
        "espresso": svg(12, 6, '<rect width="12" height="6" fill="#e0b030"/><path d="M0 6L6 0h3L3 6zM6 6l6-6v3L9 6z" fill="#12100c"/>'),
    },
    # ---- space ----
    # Hyperspace: a sparse star field, a few stars brighter than the rest
    "stars": {
        "latte": svg(64, 64, '<path d="M7 9h1v1H7zM41 4h1v1h-1zM23 30h1v1h-1zM55 22h1v1h-1zM12 47h1v1h-1zM36 57h1v1h-1zM60 44h1v1h-1z" fill="#24190c" fill-opacity=".12"/>'
                             '<path d="M48 36h1v1h-1zM28 12h1v1h-1z" fill="#8a5200" fill-opacity=".25"/>'),
        "espresso": svg(64, 64, '<path d="M7 9h1v1H7zM41 4h1v1h-1zM23 30h1v1h-1zM55 22h1v1h-1zM12 47h1v1h-1zM36 57h1v1h-1zM60 44h1v1h-1z" fill="#ffffff" fill-opacity=".22"/>'
                                '<path d="M48 36h1v1h-1zM28 12h1v1h-1z" fill="#fff0b0" fill-opacity=".55"/>'),
    },
    # Dark side: a deck's vent grille, slats with a dark gap under each
    "vents": {
        "latte": svg(8, 6, '<rect y="4" width="8" height="1" fill="#111113" fill-opacity=".06"/><rect y="5" width="8" height="1" fill="#ffffff" fill-opacity=".5"/>'),
        "espresso": svg(8, 6, '<rect y="4" width="8" height="1" fill="#000000" fill-opacity=".45"/><rect y="5" width="8" height="1" fill="#ffffff" fill-opacity=".03"/>'),
    },
    # Final frontier's trim: pill bars in the console colours, a gap between each
    "console": {
        "latte": svg(96, 6, '<rect x="2" width="38" height="6" rx="3" fill="#a8603a"/><rect x="44" width="22" height="6" rx="3" fill="#2a5ab8"/><rect x="70" width="24" height="6" rx="3" fill="#9a5200"/>'),
        "espresso": svg(96, 6, '<rect x="2" width="38" height="6" rx="3" fill="#c77a5a"/><rect x="44" width="22" height="6" rx="3" fill="#8ab0ff"/><rect x="70" width="24" height="6" rx="3" fill="#f2a93a"/>'),
    },
    # Towel day: a terry weave, loops in rows, with a wide stripe now and then
    "towel": {
        "latte": svg(8, 40, '<path d="M0 1h1v1H0zM4 1h1v1H4zM2 3h1v1H2zM6 3h1v1H6zM0 5h1v1H0zM4 5h1v1H4z" fill="#1a2018" fill-opacity=".06"/>'
                            '<rect y="30" width="8" height="4" fill="#2f6e12" fill-opacity=".06"/>'),
        "espresso": svg(8, 40, '<path d="M0 1h1v1H0zM4 1h1v1H4zM2 3h1v1H2zM6 3h1v1H6zM0 5h1v1H0zM4 5h1v1H4z" fill="#ffffff" fill-opacity=".04"/>'
                               '<rect y="30" width="8" height="4" fill="#9ae05a" fill-opacity=".05"/>'),
    },
    # Police box: squares inside squares, each a little smaller, receding into the panel
    "recede": {
        "latte": svg(96, 96, '<path d="M8 8h80v80H8zM9 9v78h78V9zM22 22h52v52H22zM23 23v50h50V23zM34 34h28v28H34zM35 35v26h26V35z" fill="#1d3f9a" fill-opacity=".07" fill-rule="evenodd"/>'),
        "espresso": svg(96, 96, '<path d="M8 8h80v80H8zM9 9v78h78V9zM22 22h52v52H22zM23 23v50h50V23zM34 34h28v28H34zM35 35v26h26V35z" fill="#6a8ad8" fill-opacity=".09" fill-rule="evenodd"/>'),
    },
    # ---- spooky ----
    # The other side: motes adrift, never in rows
    "spores": {
        "latte": svg(40, 40, '<path d="M5 7h1v1H5zM29 3h1v1h-1zM17 21h2v1h-2zM34 27h1v1h-1zM9 33h1v1H9zM24 36h1v1h-1z" fill="#231a16" fill-opacity=".1"/>'),
        "espresso": svg(40, 40, '<path d="M5 7h1v1H5zM29 3h1v1h-1zM17 21h2v1h-2zM34 27h1v1h-1zM9 33h1v1H9zM24 36h1v1h-1z" fill="#ffc8b0" fill-opacity=".14"/>'),
    },
    # The other side's trim: a wire strung with coloured bulbs
    "lights": {
        "latte": svg(30, 8, '<path d="M0 1h30v1H0z" fill="#231a16" fill-opacity=".5"/><path d="M4 2h2v4H4z" fill="#d0302a"/><path d="M14 2h2v4h-2z" fill="#c89400"/><path d="M24 2h2v4h-2z" fill="#1a8ab8"/>'),
        "espresso": svg(30, 8, '<path d="M0 1h30v1H0z" fill="#5a2a28"/><path d="M4 2h2v4H4z" fill="#ff4a3a"/><path d="M14 2h2v4h-2z" fill="#ffd23a"/><path d="M24 2h2v4h-2z" fill="#3ad0ff"/>'),
    },
    # Woe: a fine pinstripe
    "pinstripe": {
        "latte": svg(10, 4, '<rect width="1" height="4" fill="#101012" fill-opacity=".05"/>'),
        "espresso": svg(10, 4, '<rect width="1" height="4" fill="#ffffff" fill-opacity=".04"/>'),
    },
    # Ghost tour: faded damask, a diamond with a dot inside
    "damask": {
        "latte": svg(24, 24, '<path d="M12 3l6 9-6 9-6-9zM12 7l-3 5 3 5 3-5z" fill="#5e2f8e" fill-opacity=".045" fill-rule="evenodd"/><rect x="11" y="11" width="2" height="2" fill="#5e2f8e" fill-opacity=".06"/>'),
        "espresso": svg(24, 24, '<path d="M12 3l6 9-6 9-6-9zM12 7l-3 5 3 5 3-5z" fill="#c8a6ff" fill-opacity=".05" fill-rule="evenodd"/><rect x="11" y="11" width="2" height="2" fill="#c8a6ff" fill-opacity=".07"/>'),
    },
    # Slime green: a few blobs of goo, faint
    "goo": {
        "latte": svg(48, 48, '<path d="M8 10h4v3H8zM31 22h5v4h-5zM16 37h3v3h-3z" fill="#2e7a0a" fill-opacity=".07"/>'),
        "espresso": svg(48, 48, '<path d="M8 10h4v3H8zM31 22h5v4h-5zM16 37h3v3h-3z" fill="#7aff3a" fill-opacity=".06"/>'),
    },
    # Slime green's trim: goo pooled along the foot, drips standing up out of it
    "ooze": {
        "latte": svg(20, 8, '<path d="M0 5h20v3H0zM3 2h3v3H3zM12 0h2v5h-2z" fill="#2e7a0a"/><path d="M4 2h1v1H4zM12 0h1v1h-1z" fill="#c8eaa8"/>'),
        "espresso": svg(20, 8, '<path d="M0 5h20v3H0zM3 2h3v3H3zM12 0h2v5h-2z" fill="#7aff3a"/><path d="M4 2h1v1H4zM12 0h1v1h-1z" fill="#d8ffb8"/>'),
    },
    # Damn fine coffee: the folds of a heavy curtain
    "drapes": {
        "latte": svg(24, 8, '<path d="M2 0h3v8H2zM14 0h4v8h-4z" fill="#a8141e" fill-opacity=".05"/><path d="M8 0h2v8H8zM20 0h1v8h-1z" fill="#ffffff" fill-opacity=".4"/>'),
        "espresso": svg(24, 8, '<path d="M2 0h3v8H2zM14 0h4v8h-4z" fill="#000000" fill-opacity=".3"/><path d="M8 0h2v8H8zM20 0h1v8h-1z" fill="#ff6a5a" fill-opacity=".05"/>'),
    },
    # ---- fantasy ----
    # Great hall: dressed stone, courses of uneven blocks
    "stone": {
        "latte": svg(48, 24, '<path d="M0 11h48v1H0zM0 23h48v1H0zM19 0h1v11h-1zM40 0h1v11h-1zM8 12h1v11H8zM31 12h1v11h-1z" fill="#241a10" fill-opacity=".06"/>'),
        "espresso": svg(48, 24, '<path d="M0 11h48v1H0zM0 23h48v1H0zM19 0h1v11h-1zM40 0h1v11h-1zM8 12h1v11H8zM31 12h1v11h-1z" fill="#000000" fill-opacity=".35"/>'),
    },
    # Dungeon potions: a serpent's scales, overlapping arcs
    "scales": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="8" viewBox="0 0 16 8"><path d="M0 8a8 8 0 0 1 16 0M-8 4a8 8 0 0 1 16 0M8 4a8 8 0 0 1 16 0" fill="none" stroke="#1a6a4a" stroke-opacity=".08"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="8" viewBox="0 0 16 8"><path d="M0 8a8 8 0 0 1 16 0M-8 4a8 8 0 0 1 16 0M8 4a8 8 0 0 1 16 0" fill="none" stroke="#5ae0a8" stroke-opacity=".07"/></svg>\n',
    },
    # Second breakfast: moss, soft clumps of green
    "moss": {
        "latte": svg(32, 32, '<path d="M4 5h3v2H4zM5 4h1v1H5zM21 13h3v2h-3zM12 25h4v2h-4zM13 24h2v1h-2zM27 28h2v2h-2z" fill="#3f6a1a" fill-opacity=".09"/>'),
        "espresso": svg(32, 32, '<path d="M4 5h3v2H4zM5 4h1v1H5zM21 13h3v2h-3zM12 25h4v2h-4zM13 24h2v1h-2zM27 28h2v2h-2z" fill="#a8d060" fill-opacity=".07"/>'),
    },
    # Spice harvest: wind-cut dunes, long shallow waves
    "dunes": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="20" viewBox="0 0 64 20"><path d="M0 8q16-6 32 0t32 0M0 18q16-5 32 0t32 0" fill="none" stroke="#2a1e0c" stroke-opacity=".06"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="20" viewBox="0 0 64 20"><path d="M0 8q16-6 32 0t32 0M0 18q16-5 32 0t32 0" fill="none" stroke="#e0a050" stroke-opacity=".07"/></svg>\n',
    },
    # Hero of the wilds: a map's contour lines
    "map": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><path d="M10 40c0-16 14-26 30-26s30 10 30 26-14 26-30 26S10 56 10 40zM24 40c0-8 7-14 16-14s16 6 16 14-7 14-16 14-16-6-16-14z" fill="none" stroke="#1c2014" stroke-opacity=".05"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><path d="M10 40c0-16 14-26 30-26s30 10 30 26-14 26-30 26S10 56 10 40zM24 40c0-8 7-14 16-14s16 6 16 14-7 14-16 14-16-6-16-14z" fill="none" stroke="#6ad07a" stroke-opacity=".06"/></svg>\n',
    },
    # ---- hand-painted nature ----
    # Spirit bathhouse: paper screens on a wooden lattice, tall panes
    "shoji": {
        "latte": svg(32, 48, '<path d="M31 0h1v48h-1zM0 47h31v1H0zM15 0h1v47h-1z" fill="#8a4a30" fill-opacity=".07"/>'),
        "espresso": svg(32, 48, '<path d="M31 0h1v48h-1zM0 47h31v1H0zM15 0h1v47h-1z" fill="#000000" fill-opacity=".3"/>'),
    },
    # Forest spirit: rain falling straight down, a few long drops
    "rain": {
        "latte": svg(20, 40, '<path d="M4 3h1v6H4zM13 18h1v7h-1zM8 31h1v5H8z" fill="#2a5a8a" fill-opacity=".1"/>'),
        "espresso": svg(20, 40, '<path d="M4 3h1v6H4zM13 18h1v7h-1zM8 31h1v5H8z" fill="#8ab8e0" fill-opacity=".1"/>'),
    },
    # Island life: sand with a few tiny shells
    "sand": {
        "latte": svg(32, 32, '<path d="M3 4h1v1H3zM17 9h1v1h-1zM26 3h1v1h-1zM9 19h1v1H9zM22 24h1v1h-1zM5 28h1v1H5zM29 16h1v1h-1z" fill="#8a6a30" fill-opacity=".14"/>'
                             '<path d="M13 13h3v1h-3zM14 12h1v1h-1z" fill="#f0a0a0" fill-opacity=".35"/>'),
        "espresso": svg(32, 32, '<path d="M3 4h1v1H3zM17 9h1v1h-1zM26 3h1v1h-1zM9 19h1v1H9zM22 24h1v1h-1zM5 28h1v1H5zM29 16h1v1h-1z" fill="#f2c860" fill-opacity=".09"/>'
                                '<path d="M13 13h3v1h-3zM14 12h1v1h-1z" fill="#f0a0a0" fill-opacity=".14"/>'),
    },
    # Valley farm: wooden planks, butted end to end, a nail at each join
    "planks": {
        "latte": svg(64, 16, '<path d="M0 15h64v1H0zM40 0h1v15h-1z" fill="#45382a" fill-opacity=".1"/><path d="M38 7h1v1h-1zM42 7h1v1h-1z" fill="#45382a" fill-opacity=".3"/>'
                             '<path d="M0 0h64v1H0z" fill="#ffffff" fill-opacity=".45"/>'),
        "espresso": svg(64, 16, '<path d="M0 15h64v1H0zM40 0h1v15h-1z" fill="#000000" fill-opacity=".4"/><path d="M38 7h1v1h-1zM42 7h1v1h-1z" fill="#d2c8ae" fill-opacity=".25"/>'
                                '<path d="M0 0h64v1H0z" fill="#ffffff" fill-opacity=".03"/>'),
    },
    # Island park: a fern frond, faint, now and then
    "fern": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path d="M14 58Q22 34 40 10M19 46l-8-3M21 41l-9-5M24 35l-8-7M27 29l-7-8M31 23l-5-8M23 44l8-1M26 38l9-2M29 32l8-3M33 26l7-4M36 20l6-5" fill="none" stroke="#3f7a2a" stroke-opacity=".08" stroke-linecap="round"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path d="M14 58Q22 34 40 10M19 46l-8-3M21 41l-9-5M24 35l-8-7M27 29l-7-8M31 23l-5-8M23 44l8-1M26 38l9-2M29 32l8-3M33 26l7-4M36 20l6-5" fill="none" stroke="#6ab04a" stroke-opacity=".08" stroke-linecap="round"/></svg>\n',
    },
    # ---- sea & snow ----
    # Cursed rum: tarred deck boards running fore and aft, a peg in each
    "deck": {
        "latte": svg(14, 48, '<path d="M13 0h1v48h-1zM0 30h13v1H0z" fill="#1e180e" fill-opacity=".08"/><path d="M6 14h1v1H6z" fill="#1e180e" fill-opacity=".2"/>'),
        "espresso": svg(14, 48, '<path d="M13 0h1v48h-1zM0 30h13v1H0z" fill="#000000" fill-opacity=".4"/><path d="M6 14h1v1H6z" fill="#d8a84a" fill-opacity=".2"/>'),
    },
    # Cursed rum's trim: a laid rope, its strands twisting along the foot of every popup
    "rope": {
        "latte": svg(8, 6, '<rect y="1" width="8" height="4" fill="#a8884a"/><path d="M0 5L4 1h2L2 5zM4 5l4-4v2L6 5z" fill="#6a4a1a"/>'),
        "espresso": svg(8, 6, '<rect y="1" width="8" height="4" fill="#8a6a3a"/><path d="M0 5L4 1h2L2 5zM4 5l4-4v2L6 5z" fill="#4a3418"/>'),
    },
    # Reef swim: sunlight through water, a loose net of bright lines
    "caustics": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48" viewBox="0 0 64 48"><path d="M0 14q10-6 18 2t20-2 26 4M6 48q4-14 16-18t22 2 20-8M30 0q-2 8 6 16" fill="none" stroke="#0f7a7a" stroke-opacity=".07" stroke-width="1.5"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48" viewBox="0 0 64 48"><path d="M0 14q10-6 18 2t20-2 26 4M6 48q4-14 16-18t22 2 20-8M30 0q-2 8 6 16" fill="none" stroke="#3ad0d0" stroke-opacity=".07" stroke-width="1.5"/></svg>\n',
    },
    # Wayfinder: the long swell of the open sea
    "swell": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="24" viewBox="0 0 96 24"><path d="M0 12q24-8 48 0t48 0" fill="none" stroke="#0f5a8a" stroke-opacity=".07"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="24" viewBox="0 0 96 24"><path d="M0 12q24-8 48 0t48 0" fill="none" stroke="#3aa0d8" stroke-opacity=".09"/></svg>\n',
    },
    # Let it snow: frost, small six-armed stars scattered
    "frost": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="M8 10h6M11 7v6M9 8l4 4M13 8l-4 4M32 30h8M36 26v8M33 27l6 6M39 27l-6 6M24 42h4M26 40v4" fill="none" stroke="#1a5aa8" stroke-opacity=".08"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="M8 10h6M11 7v6M9 8l4 4M13 8l-4 4M32 30h8M36 26v8M33 27l6 6M39 27l-6 6M24 42h4M26 40v4" fill="none" stroke="#e8f6ff" stroke-opacity=".1"/></svg>\n',
    },
    # ---- tv rooms ----
    # Donut town: a flat cartoon cloud drifting across a blue sky, now and then
    "clouds": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="64" viewBox="0 0 120 64"><path d="M20 30a8 8 0 0 1 14-6 10 10 0 0 1 18 2 7 7 0 0 1 2 14H22a6 6 0 0 1-2-10z" fill="#ffffff" fill-opacity=".55"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="64" viewBox="0 0 120 64"><path d="M20 30a8 8 0 0 1 14-6 10 10 0 0 1 18 2 7 7 0 0 1 2 14H22a6 6 0 0 1-2-10z" fill="#ffffff" fill-opacity=".035"/></svg>\n',
    },
    # Orange couch: a warm brick wall, the mortar lines only
    "brickwall": {
        "latte": svg(24, 12, '<path d="M0 5h24v1H0zM0 11h24v1H0zM11 0h1v5h-1zM23 6h1v5h-1z" fill="#a84a10" fill-opacity=".07"/>'),
        "espresso": svg(24, 12, '<path d="M0 5h24v1H0zM0 11h24v1H0zM11 0h1v5h-1zM23 6h1v5h-1z" fill="#000000" fill-opacity=".3"/>'),
    },
    # Paper company: drop-ceiling tiles, a grid with pinholes
    "ceiling": {
        "latte": svg(40, 40, '<path d="M39 0h1v40h-1zM0 39h39v1H0z" fill="#1e1c16" fill-opacity=".07"/><path d="M8 9h1v1H8zM22 15h1v1h-1zM14 27h1v1h-1zM30 31h1v1h-1z" fill="#1e1c16" fill-opacity=".1"/>'),
        "espresso": svg(40, 40, '<path d="M39 0h1v40h-1zM0 39h39v1H0z" fill="#000000" fill-opacity=".35"/><path d="M8 9h1v1H8zM22 15h1v1h-1zM14 27h1v1h-1zM30 31h1v1h-1z" fill="#ffffff" fill-opacity=".05"/>'),
    },
    # Dream house: polka dots
    "polka": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5" fill="#c8186e" fill-opacity=".06"/><circle cx="18" cy="18" r="2.5" fill="#c8186e" fill-opacity=".06"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5" fill="#ff6ab4" fill-opacity=".07"/><circle cx="18" cy="18" r="2.5" fill="#ff6ab4" fill-opacity=".07"/></svg>\n',
    },
    # ---- animated features ----
    # Pride rock: tall grass along the ground, faint
    "grass": {
        "latte": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M6 40q1-10-3-16M9 40q0-8 4-13M26 40q-1-12 3-18M29 40q1-7-3-11" fill="none" stroke="#5a7a2a" stroke-opacity=".09"/></svg>\n',
        "espresso": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M6 40q1-10-3-16M9 40q0-8 4-13M26 40q-1-12 3-18M29 40q1-7-3-11" fill="none" stroke="#ff9a3a" stroke-opacity=".07"/></svg>\n',
    },
    # Space ranger: a toy box's printed stripes, diagonal
    "chevrons": {
        "latte": svg(24, 24, '<path d="M0 24L24 0h4L4 24z" fill="#5a2aa8" fill-opacity=".04"/>'),
        "espresso": svg(24, 24, '<path d="M0 24L24 0h4L4 24z" fill="#7aea5a" fill-opacity=".04"/>'),
    },
    # Little chef: white tiles in a running bond, grout lines only
    "kitchen": {
        "latte": svg(32, 16, '<path d="M0 7h32v1H0zM0 15h32v1H0zM15 0h1v7h-1zM31 8h1v7h-1z" fill="#1e1612" fill-opacity=".06"/>'),
        "espresso": svg(32, 16, '<path d="M0 7h32v1H0zM0 15h32v1H0zM15 0h1v7h-1zM31 8h1v7h-1z" fill="#f2d47a" fill-opacity=".04"/>'),
    },
    # Uncle's tea shop: rice paper, a few long fibres and specks of bark in it, faint
    "ricepaper": {
        "latte": svg(64, 64, '<path d="M20 19h10v1H20zM4 12h9v1H4zM32 30h4v1h-4zM46 3h7v1h-7zM27 40h1v4h-1zM40 11h10v1H40zM6 52h6v1H6zM9 25h8v1H9zM43 37h5v1h-5zM50 47h9v1h-9zM31 56h9v1h-9zM14 41h8v1h-8zM56 22h1v5h-1zM33 63h9v1h-9z" fill="#5a4220" fill-opacity=".07"/>'
                             '<path d="M21 47h1v1h-1zM19 60h1v1h-1zM53 5h1v1h-1zM9 34h1v1H9zM43 26h1v1h-1zM61 58h1v1h-1zM36 15h1v1h-1zM2 2h1v1H2z" fill="#5a4220" fill-opacity=".14"/>'),
        "espresso": svg(64, 64, '<path d="M20 19h10v1H20zM4 12h9v1H4zM32 30h4v1h-4zM46 3h7v1h-7zM27 40h1v4h-1zM40 11h10v1H40zM6 52h6v1H6zM9 25h8v1H9zM43 37h5v1h-5zM50 47h9v1h-9zM31 56h9v1h-9zM14 41h8v1h-8zM56 22h1v5h-1zM33 63h9v1h-9z" fill="#f2e0b0" fill-opacity=".04"/>'
                                '<path d="M21 47h1v1h-1zM19 60h1v1h-1zM53 5h1v1h-1zM9 34h1v1H9zM43 26h1v1h-1zM61 58h1v1h-1zM36 15h1v1h-1zM2 2h1v1H2z" fill="#f2e0b0" fill-opacity=".08"/>'),
    },    # Cup and saucer: old film, a few specks of grain and two scratches down it
    "filmgrain": {
        "latte": svg(48, 48, '<path d="M31 4h1v18h-1zM9 26h1v16H9z" fill="#1a1210" fill-opacity=".06"/><path d="M5 7h1v1H5zM17 3h1v1h-1zM40 12h1v1h-1zM23 19h1v1h-1zM44 30h1v1h-1zM13 36h1v1h-1zM28 41h1v1h-1zM36 46h1v1h-1zM2 21h1v1H2zM20 29h2v1h-2zM38 24h1v2h-1zM7 45h1v1H7z" fill="#1a1210" fill-opacity=".14"/>'),
        "espresso": svg(48, 48, '<path d="M31 4h1v18h-1zM9 26h1v16H9z" fill="#f4e8cc" fill-opacity=".05"/><path d="M5 7h1v1H5zM17 3h1v1h-1zM40 12h1v1h-1zM23 19h1v1h-1zM44 30h1v1h-1zM13 36h1v1h-1zM28 41h1v1h-1zM36 46h1v1h-1zM2 21h1v1H2zM20 29h2v1h-2zM38 24h1v2h-1zM7 45h1v1H7z" fill="#f4e8cc" fill-opacity=".1"/>'),
    },
    # Dalgona game: the bubbles in honeycomb candy, rings of all sizes
    "honeycomb": {
        "latte": svg(32, 32, '<circle cx="6" cy="7" r="3" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/><circle cx="17" cy="5" r="2" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/><circle cx="26" cy="11" r="4" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/><circle cx="10" cy="18" r="2.5" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/><circle cx="21" cy="22" r="3.5" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/><circle cx="4" cy="27" r="2" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/><circle cx="29" cy="27" r="2.5" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/><circle cx="14" cy="29" r="1.5" fill="none" stroke="#8a5a1a" stroke-opacity=".1"/>'),
        "espresso": svg(32, 32, '<circle cx="6" cy="7" r="3" fill="none" stroke="#d8a85a" stroke-opacity=".08"/><circle cx="17" cy="5" r="2" fill="none" stroke="#d8a85a" stroke-opacity=".08"/><circle cx="26" cy="11" r="4" fill="none" stroke="#d8a85a" stroke-opacity=".08"/><circle cx="10" cy="18" r="2.5" fill="none" stroke="#d8a85a" stroke-opacity=".08"/><circle cx="21" cy="22" r="3.5" fill="none" stroke="#d8a85a" stroke-opacity=".08"/><circle cx="4" cy="27" r="2" fill="none" stroke="#d8a85a" stroke-opacity=".08"/><circle cx="29" cy="27" r="2.5" fill="none" stroke="#d8a85a" stroke-opacity=".08"/><circle cx="14" cy="29" r="1.5" fill="none" stroke="#d8a85a" stroke-opacity=".08"/>'),
    },
    # Small-town refill: flannel plaid, two wide bands crossing and a thin green line
    "plaid": {
        "latte": svg(24, 24, '<path d="M0 8h24v6H0zM8 0h6v8H8zM8 14h6v10H8z" fill="#8a3a2a" fill-opacity=".05"/><path d="M0 18h24v1H0zM18 0h1v18h-1zM18 19h1v5h-1z" fill="#3a5a3a" fill-opacity=".08"/>'),
        "espresso": svg(24, 24, '<path d="M0 8h24v6H0zM8 0h6v8H8zM8 14h6v10H8z" fill="#f0a070" fill-opacity=".04"/><path d="M0 18h24v1H0zM18 0h1v18h-1zM18 19h1v5h-1z" fill="#9ac08a" fill-opacity=".06"/>'),
    },
    # Phantom roast: a comic's halftone, dots on the diagonal
    "halftone": {
        "latte": svg(10, 10, '<circle cx="2.5" cy="2.5" r="1.2" fill="#0e0e0e" fill-opacity=".07"/><circle cx="7.5" cy="7.5" r="1.2" fill="#0e0e0e" fill-opacity=".07"/>'),
        "espresso": svg(10, 10, '<circle cx="2.5" cy="2.5" r="1.2" fill="#e8141e" fill-opacity=".12"/><circle cx="7.5" cy="7.5" r="1.2" fill="#e8141e" fill-opacity=".12"/>'),
    },
    # Ship's cat: hull plating, a rib across it every 24 px (a dark edge, a lit one under it) and a rivet pair on it
    "ribs": {
        "latte": svg(32, 24, '<path d="M0 0h32v1H0z" fill="#141a16" fill-opacity=".08"/><path d="M0 1h32v1H0z" fill="#ffffff" fill-opacity=".5"/>'
                             '<path d="M5 4h1v1H5zM21 4h1v1h-1z" fill="#141a16" fill-opacity=".14"/><path d="M0 12h32v1H0z" fill="#141a16" fill-opacity=".03"/>'),
        "espresso": svg(32, 24, '<path d="M0 0h32v1H0z" fill="#c9d8b4" fill-opacity=".06"/><path d="M0 1h32v1H0z" fill="#000000" fill-opacity=".35"/>'
                                '<path d="M5 4h1v1H5zM21 4h1v1h-1z" fill="#c9d8b4" fill-opacity=".1"/><path d="M0 12h32v1H0z" fill="#c9d8b4" fill-opacity=".025"/>'),
    },
    # Macrodata refill: the numbers on a refiner's screen, a few small digits scattered loose
    "numbers": {
        "latte": svg(48, 48, '<path d="%s" fill="#1e4a4a" fill-opacity=".1"/>' % NUMBERS),
        "espresso": svg(48, 48, '<path d="%s" fill="#e4ece8" fill-opacity=".06"/>' % NUMBERS),
    },
    # Twenty-two minutes: old spiral writing on the walls, two lines curling in, a branch off one
    "nomai": {
        "latte": svg(72, 72, '<path d="%s" fill="none" stroke="#1a1a2e" stroke-opacity=".07" stroke-width="1"/>' % SPIRALS),
        "espresso": svg(72, 72, '<path d="%s" fill="none" stroke="#e8d8a0" stroke-opacity=".06" stroke-width="1"/>' % SPIRALS),
    },
    # Hollow roast: hand-inked hatching, a few clumps of short strokes leaning together
    "hatch": {
        "latte": svg(40, 40, '<path d="%s" fill="none" stroke="#0c1018" stroke-opacity=".08" stroke-width=".8"/>' % HATCH),
        "espresso": svg(40, 40, '<path d="%s" fill="none" stroke="#e8ecf0" stroke-opacity=".06" stroke-width=".8"/>' % HATCH),
    },
}

# ---- the café looks' surfaces (Themes.js cafeLooks): a world's pattern, only ever lighter than a latte panel and darker
# than an espresso one, so it moves away from the ink and never costs text contrast ----
CAFE = {"fern": (.6, .3), "damask": (.45, .25), "polka": (.45, .25), "drapes": (.5, .25), "checker": (.25, .15),
        "pinstripe": (.7, .35), "brushed": (.5, .3)}
for tid, (light, dark) in CAFE.items():
    def tone(text, colour, alpha):
        text = re.sub(r'(fill|stroke)="#[0-9a-fA-F]{6}"', rf'\1="{colour}"', text)
        text = re.sub(r'(fill|stroke)-opacity="[.\d]+"', rf'\1-opacity="{alpha}"', text)
        return re.sub(r'<(path|rect|circle)(?![^>]*-opacity)([^>]*?)(/?)>', rf'<\1\2 fill-opacity="{alpha}"\3>', text)
    base = TEXTURES[tid]["latte"]
    TEXTURES[tid + "-cafe"] = {"latte": tone(base, "#ffffff", light), "espresso": tone(base, "#000000", dark)}


def main():
    for tid, modes in TEXTURES.items():
        for mode, text in modes.items():
            write(f"theme/textures/{tid}-{mode}.svg", text)


if __name__ == "__main__":
    main()
