#!/usr/bin/env python3
"""crema theme worlds: writes the still texture tiles (theme/textures/) and the icon sets (theme/glyphs/).

    python3 dev/worlds.py        # from crema/

Everything is drawn here as data, no outside art. Glyph sets are pixel bitmaps: '#' is a lit cell.
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def write(path, text):
    path = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">{body}</svg>\n'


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
}


def main():
    for tid, modes in TEXTURES.items():
        for mode, text in modes.items():
            write(f"theme/textures/{tid}-{mode}.svg", text)


if __name__ == "__main__":
    main()
