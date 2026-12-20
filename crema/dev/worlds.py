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
}


def main():
    for tid, modes in TEXTURES.items():
        for mode, text in modes.items():
            write(f"theme/textures/{tid}-{mode}.svg", text)


if __name__ == "__main__":
    main()
