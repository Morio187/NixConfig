#!/usr/bin/env python3
"""crema cursors: crema-latte (cream, dark outline) and crema-espresso (dark, cream outline), drawn in
code, plus pixel sets for two café themes: crema-blocks-* and crema-rain-*. Shapes a theme lacks fall
back to Bibata-Original-Amber.

    python3 build.py <icons dir>      # needs rsvg-convert (librsvg) on PATH

Every shape is SVG on a 32-unit canvas, rendered at each size by rsvg-convert; the PNGs are decoded
here and written as XCursor files by hand, since xcursorgen is not around.
"""
import math, os, struct, subprocess, sys, zlib

SIZES = [24, 32, 48, 64]
THEMES = {
    "crema-latte": dict(F="#f3e6cf", O="#3b2417", D="#8a5a32", K="#d9a066"),
    "crema-espresso": dict(F="#3b2417", O="#e8c9a0", D="#c8874a", K="#f0c890"),
}
OW = 1.6  # outline width, each side


# ---- drawing ----
# A shape is a list of parts: ("fill", svg) parts make up the silhouette, drawn first in the outline
# colour with a fat stroke, then filled; ("over", svg) parts are drawn on top as they are.

def silhouette(parts, c):
    sil = "".join(s for k, s in parts if k == "fill")
    out = f'<g fill="{c["O"]}" stroke="{c["O"]}" stroke-width="{2 * OW}" stroke-linejoin="round">{sil}</g>'
    out += f'<g fill="{c["F"]}">{sil}</g>'
    return out + "".join(s for k, s in parts if k == "over")

def svg(body):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs>'
            '<filter id="s" x="-30%" y="-30%" width="160%" height="160%">'
            '<feDropShadow dx="0.4" dy="0.9" stdDeviation="0.7" flood-color="#000" flood-opacity="0.35"/></filter>'
            f'</defs><g filter="url(#s)">{body}</g></svg>')

def stirrer(c):
    """The pointer: a wooden stirrer whose head is the arrow, its far end dipped in coffee."""
    stick = 'transform="translate(10.5 15) rotate(-35.3)"'
    return silhouette([
        ("fill", '<path d="M5 3 L5 21 L9.8 16.6 L17.8 16.2 Z"/>'),
        ("fill", f'<rect x="-1.7" y="0" width="3.4" height="14.7" rx="1.7" {stick}/>'),
        ("over", f'<rect x="-1.7" y="10" width="3.4" height="4.7" rx="1.7" fill="{c["D"]}" {stick}/>'),
    ], c)

def hand(c):
    """The link hand, pointing, with a coffee bean held against the palm."""
    bean = 'transform="rotate(-30 8.4 22)"'
    return silhouette([
        ("fill", '<rect x="10.5" y="3" width="4.4" height="15" rx="2.2"/>'),
        ("fill", '<rect x="9" y="13" width="14" height="14" rx="4.5"/>'),
        ("fill", '<rect x="14.6" y="11" width="3.8" height="8" rx="1.9"/>'),
        ("fill", '<rect x="18" y="12" width="3.6" height="7" rx="1.8"/>'),
        ("fill", '<rect x="21" y="13.6" width="3.2" height="6" rx="1.6"/>'),
        ("fill", '<rect x="5" y="15.5" width="8" height="4.4" rx="2.2" transform="rotate(-20 11 18)"/>'),
        ("fill", f'<ellipse cx="8.4" cy="22" rx="2.6" ry="3.4" {bean}/>'),
        ("over", f'<g stroke="{c["O"]}" stroke-width="0.9" stroke-linecap="round" fill="none">'
                 '<path d="M14.8 13 V17"/><path d="M18.2 13.5 V17.5"/><path d="M21.3 15 V18"/></g>'),
        ("over", f'<ellipse cx="8.4" cy="22" rx="2.6" ry="3.4" fill="{c["D"]}" {bean}/>'),
        ("over", f'<path d="M8.4 18.8 Q7.2 22 8.4 25.2" stroke="{c["O"]}" stroke-width="0.8" fill="none" {bean}/>'),
    ], c)

def sugar(c, turn=0):
    """The text I-beam: a stick of sugar with crimped paper ends and a coffee band."""
    up = "".join(f" l0.85 {-0.9 if i % 2 == 0 else 0.9}" for i in range(8))
    down = "".join(f" l0.85 {0.9 if i % 2 == 0 else -0.9}" for i in range(8))
    g = silhouette([
        ("fill", '<rect x="14.3" y="6" width="3.4" height="20" rx="0.8"/>'),
        ("fill", f'<path d="M12.6 6.5 V4.4{up} V6.5 Z"/>'),
        ("fill", f'<path d="M12.6 25.5 V27.6{down} V25.5 Z"/>'),
        ("over", f'<rect x="14.3" y="14" width="3.4" height="4" fill="{c["D"]}"/>'),
        ("over", f'<g stroke="{c["O"]}" stroke-width="0.6"><path d="M12.6 5.7 H19.4"/><path d="M12.6 26.3 H19.4"/></g>'),
    ], c)
    return f'<g transform="rotate({turn} 16 16)">{g}</g>'

def cup(c, f, frames):
    """The wait cursor, frame f: coffee pours into a cup until it is full, then it steams."""
    fill_frames = frames - 6
    full = f >= fill_frames - 1
    level = 26 - 11.5 * min(1, (f + 1) / fill_frames)
    body = "M7 13 H22 V20 Q22 26.5 15.5 26.5 H13.5 Q7 26.5 7 20 Z"
    out = ""
    if not full:  # the stream, under the rim
        out += (f'<rect x="13.5" y="1.5" width="2.8" height="{level - 0.5}" rx="1.4" fill="{c["O"]}"/>'
                f'<rect x="14.2" y="2" width="1.4" height="{level - 1}" rx="0.7" fill="{c["D"]}"/>')
    out += f'<path d="M22 15.2 h1.2 a2.8 2.8 0 0 1 0 5.6 H22" fill="none" stroke="{c["O"]}" stroke-width="{1.8 + 2 * OW}"/>'
    out += f'<path d="M22 15.2 h1.2 a2.8 2.8 0 0 1 0 5.6 H22" fill="none" stroke="{c["F"]}" stroke-width="1.8"/>'
    out += silhouette([
        ("fill", f'<path d="{body}"/>'),
        ("fill", '<rect x="4.5" y="26.5" width="20" height="2.2" rx="1.1"/>'),
        ("over", f'<clipPath id="in"><path d="{body}"/></clipPath><g clip-path="url(#in)">'
                 f'<rect x="0" y="{level}" width="32" height="20" fill="{c["D"]}"/>'
                 f'<rect x="0" y="{level}" width="32" height="1" fill="{c["K"]}"/></g>'),
    ], c)
    if full:  # two wisps of steam rise and fade
        k = (f - fill_frames + 1) / 6
        op = math.sin(math.pi * min(1, k + 0.15))
        for x, ph in ((12, 0), (17, 1.2)):
            y = 11 - 2.5 * k
            d = f"M{x} {y} q-1.6 -1.8 0 -3.6 q1.6 -1.8 0 -3.6"
            out += (f'<g opacity="{op:.2f}" fill="none" stroke-linecap="round">'
                    f'<path d="{d}" stroke="{c["O"]}" stroke-width="2.8"/><path d="{d}" stroke="{c["F"]}" stroke-width="1.2"/></g>')
    return out

def progress(c, f, frames):
    """Busy but usable: the pointer with a small cup brewing beside it."""
    return (f'<g transform="translate(5 3) scale(0.8) translate(-5 -3)">{stirrer(c)}</g>'
            f'<g transform="translate(15.5 14.5) scale(0.52)">{cup(c, f, frames)}</g>')

def tongs(c, turn=0, scale=1.0):
    """The resize cursors: sugar tongs, two arms joined at a hinge, a claw at each end."""
    g = silhouette([
        ("fill", '<path d="M3 16 L9 10.5 V21.5 Z"/>'),
        ("fill", '<path d="M29 16 L23 10.5 V21.5 Z"/>'),
        ("fill", '<rect x="8" y="13.4" width="16" height="1.9" rx="0.9"/>'),
        ("fill", '<rect x="8" y="16.7" width="16" height="1.9" rx="0.9"/>'),
        ("fill", '<circle cx="16" cy="16" r="2.6"/>'),
        ("over", f'<circle cx="16" cy="16" r="2.6" fill="{c["D"]}"/>'),
    ], c)
    return f'<g transform="rotate({turn} 16 16) translate(16 16) scale({scale}) translate(-16 -16)">{g}</g>'

def tray_top(c):
    """Move: a round tray seen from above with a cup on it, arrows out to the four sides."""
    tips = "".join(f'<path d="M16 2 L20.5 7 H11.5 Z" transform="rotate({a} 16 16)"/>' for a in (0, 90, 180, 270))
    return silhouette([
        ("fill", tips),
        ("fill", '<circle cx="16" cy="16" r="6.5"/>'),
        ("over", f'<circle cx="16" cy="16" r="4.9" fill="none" stroke="{c["O"]}" stroke-width="0.8"/>'),
        ("over", f'<circle cx="16" cy="16" r="2.6" fill="{c["D"]}" stroke="{c["O"]}" stroke-width="0.7"/>'),
    ], c)

def tray_side(c, held=False):
    """Grab: a serving tray with a cup on it; lifted a little lower and flatter while held."""
    s = 0.9 if held else 1.0
    g = silhouette([
        ("fill", '<ellipse cx="16" cy="21" rx="12" ry="3.8"/>'),
        ("fill", '<path d="M11.5 10 H20.5 V15 Q20.5 19.5 16 19.5 Q11.5 19.5 11.5 15 Z"/>'),
        ("fill", '<path d="M20.4 11.5 a2.4 2.4 0 0 1 0 4.4"/>'),
        ("over", f'<ellipse cx="16" cy="20.6" rx="9.6" ry="2.6" fill="none" stroke="{c["O"]}" stroke-width="0.8"/>'),
        ("over", f'<ellipse cx="16" cy="10.6" rx="4.1" ry="1.1" fill="{c["D"]}"/>'),
    ], c)
    return f'<g transform="translate(16 17) scale({s} {s * (0.85 if held else 1)}) translate(-16 -17)">{g}</g>'


# ---- the cursors: (draw, hotspot, frames, names); the first name is the file, the rest link to it ----
WAIT_FRAMES, WAIT_DELAY = 16, 90
CURSORS = [
    (stirrer, (5, 3), 1, ["left_ptr", "default", "arrow", "top_left_arrow"]),
    (hand, (12.7, 3), 1, ["pointer", "hand1", "hand2", "pointing_hand", "hand",
                          "e29285e634086352946a0e7090d73106", "9d800788f1b08800ae810202380a0822"]),
    (sugar, (16, 16), 1, ["text", "xterm", "ibeam"]),
    (lambda c: sugar(c, 90), (16, 16), 1, ["vertical-text"]),
    (cup, (16, 16), WAIT_FRAMES, ["wait", "watch"]),
    (progress, (5, 3), WAIT_FRAMES, ["progress", "left_ptr_watch", "half-busy",
                                     "08e8e1c95fe2fc01f976f1e063a24ccd", "3ecb610c1bf2410f44200f48c40d3599"]),
    (tongs, (16, 16), 1, ["ew-resize", "e-resize", "w-resize", "col-resize", "sb_h_double_arrow", "h_double_arrow",
                          "left_side", "right_side", "split_h", "size_hor",
                          "14fef782d02440884392942c11205230", "028006030e0e7ebffc7f7070c0600140"]),
    (lambda c: tongs(c, 90), (16, 16), 1, ["ns-resize", "n-resize", "s-resize", "row-resize", "sb_v_double_arrow",
                                           "v_double_arrow", "top_side", "bottom_side", "split_v", "size_ver",
                                           "2870a09082c103050810ffdffffe0204", "00008160000006810000408080010102"]),
    (lambda c: tongs(c, 45, 0.85), (16, 16), 1, ["nwse-resize", "nw-resize", "se-resize", "top_left_corner",
                                                 "bottom_right_corner", "size_fdiag", "bd_double_arrow",
                                                 "c7088f0f3e6c8088236ef8e1e3e70000"]),
    (lambda c: tongs(c, -45, 0.85), (16, 16), 1, ["nesw-resize", "ne-resize", "sw-resize", "top_right_corner",
                                                  "bottom_left_corner", "size_bdiag", "fd_double_arrow",
                                                  "fcf1c3c7cd4491d801f1e1c78f100000"]),
    (tray_top, (16, 16), 1, ["move", "fleur", "all-scroll", "size_all",
                             "4498f0e0c1937ffe01fd06f973665830", "9081237383d90e509aa00f00170e968f"]),
    (tray_side, (16, 16), 1, ["grab", "openhand", "5aca4d189052212118709018842178c0", "9141b49c8149039304290b508d208c40"]),
    (lambda c: tray_side(c, True), (16, 16), 1, ["grabbing", "closedhand", "208530c400c041818281048008011002"]),
]


# ---- rendering and the XCursor format ----

def render(svg_text, size):
    """SVG -> (width, height, RGBA rows) via rsvg-convert and a small PNG decoder (8-bit RGBA only)."""
    png = subprocess.run(["rsvg-convert", "-w", str(size), "-h", str(size)], input=svg_text.encode(),
                         capture_output=True, check=True).stdout
    assert png[:8] == b"\x89PNG\r\n\x1a\n"
    pos, idat = 8, b""
    while pos < len(png):
        n, kind = struct.unpack(">I4s", png[pos:pos + 8])
        data = png[pos + 8:pos + 8 + n]
        if kind == b"IHDR":
            w, h, depth, ctype, _, _, interlace = struct.unpack(">IIBBBBB", data)
            assert (depth, ctype, interlace) == (8, 6, 0), "rsvg-convert gave an unexpected PNG"
        elif kind == b"IDAT":
            idat += data
        pos += 12 + n
    raw, stride, rows, prev = zlib.decompress(idat), w * 4, [], bytearray(w * 4)
    for y in range(h):
        ftype, line = raw[y * (stride + 1)], bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        for i in range(stride):
            a = line[i - 4] if i >= 4 else 0
            b, cc = prev[i], prev[i - 4] if i >= 4 else 0
            if ftype == 1: line[i] = (line[i] + a) & 255
            elif ftype == 2: line[i] = (line[i] + b) & 255
            elif ftype == 3: line[i] = (line[i] + (a + b) // 2) & 255
            elif ftype == 4:
                p = a + b - cc
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - cc)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else cc)) & 255
        rows.append(line)
        prev = line
    return w, h, rows

def argb(rows):
    """RGBA rows -> premultiplied ARGB, little-endian uint32 per pixel, as XCursor wants."""
    out = bytearray()
    for line in rows:
        for i in range(0, len(line), 4):
            r, g, b, a = line[i:i + 4]
            out += bytes((b * a // 255, g * a // 255, r * a // 255, a))
    return bytes(out)

def xcursor(images):
    """images: (nominal size, w, h, xhot, yhot, delay ms, pixels)."""
    head = struct.pack("<4sIII", b"Xcur", 16, 0x10000, len(images))
    pos, toc, chunks = 16 + 12 * len(images), b"", b""
    for size, w, h, xh, yh, delay, px in images:
        toc += struct.pack("<III", 0xFFFD0002, size, pos)
        chunk = struct.pack("<9I", 36, 0xFFFD0002, size, 1, w, h, xh, yh, delay) + px
        chunks += chunk
        pos += len(chunk)
    return head + toc + chunks

def build(out):
    for theme, c in THEMES.items():
        d = os.path.join(out, theme, "cursors")
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(out, theme, "index.theme"), "w") as f:
            f.write(f"[Icon Theme]\nName={theme}\nComment=crema: drawn in code\nInherits=Bibata-Original-Amber\n")
        for draw, (hx, hy), frames, names in CURSORS:
            images = []
            for size in SIZES:
                for fr in range(frames):
                    w, h, rows = render(svg(draw(c, fr, frames) if frames > 1 else draw(c)), size)
                    images.append((size, w, h, round(hx * size / 32), round(hy * size / 32),
                                   WAIT_DELAY if frames > 1 else 0, argb(rows)))
            with open(os.path.join(d, names[0]), "wb") as f:
                f.write(xcursor(images))
            for alias in names[1:]:
                link = os.path.join(d, alias)
                if os.path.lexists(link):
                    os.remove(link)
                os.symlink(names[0], link)


# ---- pixel worlds: crema-<world>-latte / -espresso, one set per café world with its own cursor ----
# blocks (Falling blocks), rain (Green rain), overworld (Mushroom kingdom), voxel (Blocks), handheld (Pocket),
# maze (Power pellet), rings (Blue blur), cycle (Light cycle), neon (Neon rain), lab (Test chamber),
# flux (Eighty-eight), scrap (Trash planet), stars (Hyperspace), saber (Dark side), comm (Final frontier),
# towel (Towel day), nest (Police box), bulbs (The other side), candle (Woe), ghost (Ghost tour), goo (Slime green),
# pie (Damn fine coffee), wand (Great hall), cauldron (Dungeon potions), pipe (Second breakfast), hourglass (Spice
# harvest), compass (Hero of the wilds), lantern (Spirit bathhouse), raindrop (Forest spirit), shovel (Island life),
# can (Valley farm), egg (Island park), spyglass (Cursed rum), fish (Reef swim), canoe (Wayfinder), snowflake (Let it snow),
# donut (Donut town), pour (Orange couch), stapler (Paper company), hearts (Dream house), sunrise (Pride rock),
# rocket (Space ranger), balloons (Balloon house), whisk (Little chef). Drawn on a 12x12 cell grid and painted straight into pixels at whole
# cells (2, 3, 4 or 6 px), so they stay hard-edged at every size. Cells: . clear, O outline, F fill, A accent,
# L light, D dim, 0-6 the world's piece colours. KITS says which drawings a world uses and how it paints:
# shadow, a hard one-cell drop shadow; lit, a lighter top pixel row on piece cells; rain by night draws every
# cell with a dimmer bottom pixel row, a scanline; by day it is plain printout ink.

PIXEL_SIZES = [24, 36, 48, 72]
N = 12
PIECES = ["#3cc6d8", "#f2c230", "#9b5de5", "#4cc26b", "#e5484d", "#3d6be0", "#f08a2c"]
PIXEL_THEMES = {
    "crema-blocks-latte": dict(world="blocks", O="#1d1838", F="#eceaf4", A="#5a2fc2", L="#ffffff", D="#c7b8f0"),
    "crema-blocks-espresso": dict(world="blocks", O="#ecebff", F="#15122b", A="#b48cff", L="#ffffff", D="#3b2d6b"),
    "crema-rain-latte": dict(world="rain", O="#18251c", F="#f3f6ec", A="#1d6b34", L="#18251c", D="#b9d9bf"),
    "crema-rain-espresso": dict(world="rain", scan=True, O="#5cff84", F="#040b06", A="#5cff84", L="#c8ffd3", D="#1f7a3c"),
    "crema-overworld-latte": dict(world="overworld", O="#2a1a12", F="#ffffff", A="#b52e1a", L="#fff4c8", D="#f2b8a8"),
    "crema-overworld-espresso": dict(world="overworld", O="#f2eee0", F="#0e1630", A="#f5b324", L="#ffe6a0", D="#4a3a10"),
    "crema-voxel-latte": dict(world="voxel", O="#1c1c1c", F="#f2f2f2", A="#235412", L="#ffffff", D="#9fc48c"),
    "crema-voxel-espresso": dict(world="voxel", O="#f0f0f0", F="#1e1e1e", A="#7fd65a", L="#ffffff", D="#2e4a22"),
    "crema-handheld-latte": dict(world="handheld", O="#202030", F="#fbfaf4", A="#bf2a24", L="#ffffff", D="#f6c8bc"),
    "crema-handheld-espresso": dict(world="handheld", O="#f4f2e8", F="#141a34", A="#ffd23a", L="#fff0a8", D="#4a3e0c"),
    "crema-maze-latte": dict(world="maze", O="#10102a", F="#f4f2ea", A="#1f2fc8", L="#ffffff", D="#c0c6f4"),
    "crema-maze-espresso": dict(world="maze", O="#f2f2ff", F="#05050f", A="#ffd400", L="#ffe680", D="#3a3200"),
    "crema-rings-latte": dict(world="rings", O="#0e1a3a", F="#eef3ff", A="#1a4fd8", L="#ffffff", D="#b8ccfa"),
    "crema-rings-espresso": dict(world="rings", O="#eef2ff", F="#0a1030", A="#ffc62a", L="#ffe9a0", D="#3e3410"),
    "crema-cycle-latte": dict(world="cycle", O="#06141c", F="#ffffff", A="#006a84", L="#00a8cc", D="#b6e2ec"),
    "crema-cycle-espresso": dict(world="cycle", O="#e4fbff", F="#03070b", A="#3ae4ff", L="#ffffff", D="#0a3a44"),
    "crema-neon-latte": dict(world="neon", O="#17121f", F="#ffffff", A="#b0145e", L="#ff4fa3", D="#f2c0d8"),
    "crema-neon-espresso": dict(world="neon", O="#f1ecff", F="#0a0916", A="#ff4fa3", L="#ffd0e8", D="#4a1230"),
    "crema-lab-latte": dict(world="lab", O="#1b1f24", F="#ffffff", A="#1460c8", L="#ffffff", D="#c4d8f4"),
    "crema-lab-espresso": dict(world="lab", O="#eef1f4", F="#16191d", A="#ff9a2e", L="#ffe2c0", D="#4a2e0c"),
    "crema-flux-latte": dict(world="flux", O="#14171b", F="#eef0f2", A="#a8420a", L="#ffffff", D="#3a2a20"),
    "crema-flux-espresso": dict(world="flux", O="#eceef1", F="#1a1c20", A="#ff8a1e", L="#ffd8a8", D="#2a1a10"),
    "crema-scrap-latte": dict(world="scrap", O="#2a2116", F="#fff8e8", A="#94400f", L="#ffffff", D="#ecc8a8"),
    "crema-scrap-espresso": dict(world="scrap", O="#f0e8d8", F="#1c1914", A="#e8954a", L="#ffe0b8", D="#4a2c12"),
    "crema-stars-latte": dict(world="stars", O="#24190c", F="#faf3e2", A="#8a5200", L="#24190c", D="#e0c890"),
    "crema-stars-espresso": dict(world="stars", O="#f2f0e6", F="#05060d", A="#ffd84a", L="#ffffff", D="#6a5a20"),
    "crema-saber-latte": dict(world="saber", O="#111113", F="#f8f8fa", A="#b0141a", L="#ff8080", D="#f2c0c0"),
    "crema-saber-espresso": dict(world="saber", O="#eeeeee", F="#0a0a0b", A="#ff3030", L="#ffd0d0", D="#4a0c0c"),
    "crema-comm-latte": dict(world="comm", O="#161820", F="#fbfaf5", A="#9a5200", L="#2a5ab8", D="#f2d6a8"),
    "crema-comm-espresso": dict(world="comm", O="#f4eee0", F="#07080e", A="#f2a93a", L="#ffffff", D="#4a3410"),
    "crema-towel-latte": dict(world="towel", O="#1a2018", F="#fdfcf4", A="#2f6e12", L="#ffffff", D="#cde8b8"),
    "crema-towel-espresso": dict(world="towel", O="#eef4ea", F="#0b1416", A="#9ae05a", L="#e0ffc0", D="#2c4a14"),
    "crema-nest-latte": dict(world="nest", O="#0e1a3a", F="#f8f9fd", A="#1d3f9a", L="#ffffff", D="#9aaee0"),
    "crema-nest-espresso": dict(world="nest", O="#f0f2fa", F="#0a1430", A="#ffe08a", L="#fff4c8", D="#3a5090"),
    "crema-bulbs-latte": dict(world="bulbs", O="#231a16", F="#faf6ee", A="#a82a14", L="#ffffff", D="#8a7a70"),
    "crema-bulbs-espresso": dict(world="bulbs", O="#f4e8e4", F="#0e0608", A="#ff4a2a", L="#ffffff", D="#4a3a38"),
    "crema-candle-latte": dict(world="candle", O="#101012", F="#ffffff", A="#ff8a2a", L="#ffc24a", D="#c8c8cc"),
    "crema-candle-espresso": dict(world="candle", O="#f2f2f2", F="#0c0c0e", A="#ff8a2a", L="#ffd27a", D="#2e2e33"),
    "crema-ghost-latte": dict(world="ghost", O="#1e1428", F="#f8f4fa", A="#5e2f8e", L="#ffffff", D="#dcc8f0"),
    "crema-ghost-espresso": dict(world="ghost", O="#f0eaf6", F="#150f1e", A="#c8a6ff", L="#e8dcff", D="#3e2a5a"),
    "crema-goo-latte": dict(world="goo", O="#142010", F="#f8fbf2", A="#2e7a0a", L="#c8eaa8", D="#c8eaa8"),
    "crema-goo-espresso": dict(world="goo", O="#eaf6e6", F="#0a120a", A="#7aff3a", L="#d8ffb8", D="#234a10"),
    "crema-pie-latte": dict(world="pie", O="#241612", F="#fffaf2", A="#a8141e", L="#ffffff", D="#f2c0bc"),
    "crema-pie-espresso": dict(world="pie", O="#f6e8e0", F="#26090b", A="#ff6a5a", L="#ffe8d0", D="#4a1210"),
    "crema-wand-latte": dict(world="wand", O="#241a10", F="#faf4e6", A="#8a2a1c", L="#ffc24a", D="#e4d8bf"),
    "crema-wand-espresso": dict(world="wand", O="#f4ead8", F="#16110d", A="#e8b84a", L="#ffe6b0", D="#4a3810"),
    "crema-cauldron-latte": dict(world="cauldron", O="#10201a", F="#f8faf9", A="#1a6a4a", L="#bfe6d4", D="#5a6a70"),
    "crema-cauldron-espresso": dict(world="cauldron", O="#e6f0ec", F="#0b1412", A="#5ae0a8", L="#c8ffe6", D="#3a4644"),
    "crema-pipe-latte": dict(world="pipe", O="#1e1e12", F="#faf9f0", A="#3f6a1a", L="#7a7a70", D="#8a7450"),
    "crema-pipe-espresso": dict(world="pipe", O="#f0eee0", F="#121610", A="#a8d060", L="#d8d8d0", D="#6a5a3a"),
    "crema-hourglass-latte": dict(world="hourglass", O="#2a1e0c", F="#f8eed6", A="#1450a8", L="#e0a050", D="#c8a060"),
    "crema-hourglass-espresso": dict(world="hourglass", O="#f2e8d4", F="#17130c", A="#4aa8ff", L="#f0a030", D="#6a5a3a"),
    "crema-compass-latte": dict(world="compass", O="#1c2014", F="#f9f6ea", A="#2a6e30", L="#e04a4a", D="#9a9070"),
    "crema-compass-espresso": dict(world="compass", O="#eef2e4", F="#0d1410", A="#6ad07a", L="#ff5a5a", D="#6a7466"),
    "crema-lantern-latte": dict(world="lantern", O="#22150e", F="#fcf8f0", A="#b0261a", L="#f0c060", D="#e8dece"),
    "crema-lantern-espresso": dict(world="lantern", O="#f6ebe0", F="#160c0a", A="#ff6a4a", L="#ffd27a", D="#4a1a10"),
    "crema-raindrop-latte": dict(world="raindrop", O="#142018", F="#f7faf6", A="#2f6a2a", L="#2a5a8a", D="#c4e2bc"),
    "crema-raindrop-espresso": dict(world="raindrop", O="#e8f2ea", F="#0c140f", A="#8ad08a", L="#8ab8e0", D="#20441f"),
    "crema-shovel-latte": dict(world="shovel", O="#182418", F="#fbfcf4", A="#1f7a4a", L="#c8a070", D="#8a9a70"),
    "crema-shovel-espresso": dict(world="shovel", O="#eef6f0", F="#0e1618", A="#7ad8a8", L="#c8a070", D="#4a6a60"),
    "crema-can-latte": dict(world="can", O="#241a0e", F="#fbf6e8", A="#5a6a10", L="#3a7ac8", D="#a8743a"),
    "crema-can-espresso": dict(world="can", O="#f2ead6", F="#15120c", A="#c8d050", L="#7ab8e0", D="#7a5a36"),
    "crema-egg-latte": dict(world="egg", O="#1a1e10", F="#f8f9f0", A="#9a5200", L="#f0ead8", D="#8a8060"),
    "crema-egg-espresso": dict(world="egg", O="#eef0e2", F="#0c120b", A="#f0a030", L="#f0ead8", D="#5a5a3a"),
    "crema-spyglass-latte": dict(world="spyglass", O="#1e180e", F="#f8f2e4", A="#a87a2a", L="#ffffff", D="#6a4a1a"),
    "crema-spyglass-espresso": dict(world="spyglass", O="#f0e6d2", F="#12100c", A="#d8a84a", L="#ffffff", D="#8a6a3a"),
    "crema-fish-latte": dict(world="fish", O="#0c1e26", F="#f6fbfc", A="#b0401a", L="#ffffff", D="#3a9aa8"),
    "crema-fish-espresso": dict(world="fish", O="#eaf6fa", F="#06141e", A="#ff8a5a", L="#ffffff", D="#3ad0d0"),
    "crema-canoe-latte": dict(world="canoe", O="#0e1a24", F="#fbf8f2", A="#0f5a8a", L="#ffb46a", D="#3aa0d8"),
    "crema-canoe-espresso": dict(world="canoe", O="#eef4f8", F="#071420", A="#ffb46a", L="#ffe4c4", D="#3aa0d8"),
    "crema-snowflake-latte": dict(world="snowflake", O="#0e1a30", F="#fafcff", A="#1a5aa8", L="#8ad0ff", D="#c4daf4"),
    "crema-snowflake-espresso": dict(world="snowflake", O="#eef4ff", F="#0a1222", A="#8ad0ff", L="#ffffff", D="#16344e"),
    "crema-donut-latte": dict(world="donut", O="#121a28", F="#f4f9fd", A="#b0306a", L="#ffffff", D="#d8a060"),
    "crema-donut-espresso": dict(world="donut", O="#f4f2ea", F="#101626", A="#ff7ab0", L="#ffffff", D="#d8a060"),
    "crema-pour-latte": dict(world="pour", O="#22160e", F="#fcf6ee", A="#a84a10", L="#ffffff", D="#6a3a1e"),
    "crema-pour-espresso": dict(world="pour", O="#f6ece0", F="#1a120c", A="#f28a3a", L="#ffd8b8", D="#9a5a30"),
    "crema-stapler-latte": dict(world="stapler", O="#1e1c16", F="#faf8f2", A="#3a5a8a", L="#ffffff", D="#a8a090"),
    "crema-stapler-espresso": dict(world="stapler", O="#f0ece2", F="#1a1814", A="#e8c060", L="#ffffff", D="#5a5448"),
    "crema-hearts-latte": dict(world="hearts", O="#2a0e1e", F="#fff8fb", A="#c8186e", L="#ff9ac8", D="#f8c4de"),
    "crema-hearts-espresso": dict(world="hearts", O="#fff0f8", F="#1e0c18", A="#ff6ab4", L="#ffd0e8", D="#5a1a40"),
    "crema-sunrise-latte": dict(world="sunrise", O="#24180a", F="#fcf4e4", A="#a8460a", L="#f8b030", D="#5a4630"),
    "crema-sunrise-espresso": dict(world="sunrise", O="#f8ead6", F="#1a100a", A="#ff9a3a", L="#f8d050", D="#7a4a26"),
    "crema-rocket-latte": dict(world="rocket", O="#1a1028", F="#faf8fd", A="#5a2aa8", L="#ffd23a", D="#e8402a"),
    "crema-rocket-espresso": dict(world="rocket", O="#f2eefa", F="#120c1c", A="#7aea5a", L="#ffd23a", D="#e8402a"),
    "crema-balloons-latte": dict(world="balloons", O="#121a28", F="#fafcfe", A="#2a5ab8", L="#ffffff", D="#8a9ab8"),
    "crema-balloons-espresso": dict(world="balloons", O="#f2f4fa", F="#0e1424", A="#ffb84a", L="#ffffff", D="#8a9ab8"),
    "crema-whisk-latte": dict(world="whisk", O="#1e1612", F="#fcfaf6", A="#a24a1a", L="#e8e0d0", D="#c8743a"),
    "crema-whisk-espresso": dict(world="whisk", O="#f4eee6", F="#0e0c1c", A="#e8945a", L="#ffffff", D="#c8743a"),
}
# each world's piece colours (Themes.js pieces), for cells 0-6
WORLD_PIECES = {
    "overworld": ["#f5b324", "#c4321c", "#2f9a3a", "#4a8ef0", "#f4e2c0", "#e86a1e", "#8a5cd0"],
    "voxel": ["#5a9a34", "#8a5a3a", "#8a8a8a", "#3e66d8", "#a07a48", "#3fc8c0", "#c8281e"],
    "maze": ["#ff3b3b", "#ff9ad8", "#3ae0f0", "#ffa83a", "#ffd400", "#2a3ae8"],
    "rings": ["#ffc62a", "#2a5cf0", "#e8302a", "#2fbf5a", "#ff8a2a", "#9a5cf0", "#22c8e0"],
    "cycle": ["#3ae4ff", "#ff8a1e", "#f4f4f4", "#2a6cff", "#ffd23a", "#ff4a8a", "#5ce08a"],
    "neon": ["#ff4fa3", "#2ee6e6", "#ffb23a", "#9a6aff", "#ff5a3a", "#5aff9a"],
    "lab": ["#ff9a2e", "#3aa0ff", "#e8ecef", "#5a626c", "#ffd23a", "#c8d0d8"],
    "flux": ["#ff8a1e", "#ff3b2a", "#4aff6a", "#ffb000", "#c8ccd2", "#3a8aff"],
    "scrap": ["#c8642a", "#e0b030", "#8ad06a", "#7a6a50", "#a8a090", "#5a8aa8"],
    "stars": ["#ffd84a", "#4ab0ff", "#6ae07a", "#ff5a4a", "#f2f0e6", "#c8a0ff"],
    "saber": ["#ff3030", "#4a4a50", "#5ad07a", "#4a8aff", "#ffd23a", "#eeeeee"],
    "comm": ["#f2a93a", "#8ab0ff", "#c77a5a", "#cc99cc", "#ffcc66", "#7ad0a0"],
    "towel": ["#9ae05a", "#ff8a3a", "#4ac8e0", "#ffd23a", "#e05a8a", "#eef4ea"],
    "nest": ["#ffe08a", "#3a64d8", "#f0f2fa", "#6a8ad8", "#ff6a6a", "#6ad08a"],
    "bulbs": ["#ff4a3a", "#ffd23a", "#3ad0ff", "#5aff8a", "#ff8ad8", "#ffffff"],
    "candle": ["#e8e8ec", "#101012", "#6a3a8a", "#8a1a24", "#9a9aa0"],
    "ghost": ["#c8a6ff", "#7ae0c8", "#d8b04a", "#ff9ab8", "#9ac8ff", "#f0eaf6", "#1e1428"],
    "goo": ["#7aff3a", "#ff7a1a", "#3ad0ff", "#ff3a5a", "#d8d8d8", "#ffd23a"],
    "pie": ["#c8141e", "#2a1a12", "#f2e4c8", "#5a8a3a", "#e8a040", "#7a4a2a"],
    "wand": ["#a8262a", "#2a4a9a", "#2f7a3a", "#d8a830", "#e8b84a", "#6a5038"],
    "cauldron": ["#5ae0a8", "#b8c4c8", "#c86aff", "#ffb03a", "#ff5a6a", "#3ac8ff"],
    "pipe": ["#3f7a2a", "#e0a040", "#8a5a30", "#c8a060", "#5a8a3a", "#b0442a"],
    "hourglass": ["#f0a030", "#ffd27a", "#4aa8ff", "#c87a3a", "#e8d0a0", "#1450a8"],
    "compass": ["#2f8a3a", "#e8c040", "#e04a4a", "#4a8ad8", "#8a6a3a", "#f2ecd8"],
    "lantern": ["#c8301e", "#f0c060", "#2a2a2a", "#8ac8c0", "#e8e0d0", "#7a3a28"],
    "raindrop": ["#4a9a3a", "#8ab8e0", "#8a6a4a", "#c8a040", "#2f6a2a", "#e8e0c8"],
    "shovel": ["#6ac08a", "#f2c860", "#7ab8e8", "#f0a0a0", "#c8a070", "#f0f0e0"],
    "can": ["#6aa83a", "#e8c060", "#a8743a", "#d86a3a", "#7ab8e0", "#f0e8d0"],
    "egg": ["#e89020", "#3f7a2a", "#c83a1e", "#e8d050", "#6a5a3a", "#f0ead8"],
    "spyglass": ["#d8a84a", "#8a3a1a", "#3a3a32", "#c8b890", "#6a4a2a", "#a8a8a0"],
    "fish": ["#ff8a5a", "#f2c84a", "#3ad0d0", "#ff5a8a", "#8a6ad8", "#f4f4f0"],
    "canoe": ["#0f6aa0", "#ffb46a", "#e8d8b8", "#3aa0d8", "#c8603a", "#f4f4ee"],
    "snowflake": ["#8ad0ff", "#ffffff", "#d8b4ff", "#4a8ad8", "#c8e8ff", "#ff9ab0"],
    "donut": ["#ff7ab0", "#ffd83a", "#7ac8ff", "#7ad07a", "#ff8a3a", "#f4f2ea"],
    "pour": ["#f28a3a", "#6a3a1e", "#7a2a5a", "#3a7a8a", "#e8c070", "#f6ece0"],
    "stapler": ["#e8c060", "#3a5a8a", "#d8d2c2", "#a8261e", "#5a8a3a", "#ffe080"],
    "hearts": ["#ff6ab4", "#ffffff", "#ffb4d8", "#c8186e", "#ffd0e8", "#e8c060"],
    "sunrise": ["#ff9a3a", "#e8402a", "#f8d050", "#3a2a1a", "#a8c06a", "#7a4a26"],
    "rocket": ["#7aea5a", "#a86aff", "#ffffff", "#e8402a", "#3a8aff", "#ffd23a"],
    "balloons": ["#ff5a6a", "#ffb84a", "#5ac8ff", "#a86ae8", "#7ad06a", "#ffe04a", "#ff8ad0"],
    "whisk": ["#c8743a", "#f2d47a", "#2a2a5a", "#e8e0d0", "#6a8a3a", "#a8261e"],
}

def g(*rows):
    assert len(rows) == N and all(len(r) == N for r in rows), rows
    return list(rows)

ARROW = g("O...........", "OO..........", "OFO.........", "OFFO........", "OFFFO.......", "OFFFFO......",
          "OFFFFFO.....", "OFFFFFFO....", "OFFFOOOO....", "OFOOFO......", "OO..OFO.....", ".....OO.....")
# Falling blocks fills the bottom of its arrow like a well with two rows down
ARROW_WELL = g("O...........", "OO..........", "OFO.........", "OFFO........", "OFFFO.......", "OFFFFO......",
               "OAAAAAO.....", "OAAAAAAO....", "OFFFOOOO....", "OFOOFO......", "OO..OFO.....", ".....OO.....")
HAND = g("....OO......", "...OFFO.....", "...OFFO.....", "...OFFOOO...", "...OFFOFFOO.", ".OOOFFOFFOFO",
         "OFFOFFFFFFFO", "OFFFFFFFFFFO", ".OFFFFFFFFFO", "..OFFFFFFFO.", "...OFFFFFFO.", "...OOOOOOOO.")
OPEN = g("....O.O.O...", "...OFOFOFO..", "...OFOFOFOO.", ".O.OFOFOFOFO", "OFOOFFFFFOFO", "OFFOFFFFFFFO",
         ".OFFFFFFFFFO", "..OFFFFFFFFO", "..OFFFFFFFO.", "...OFFFFFFO.", "...OFFFFFFO.", "...OOOOOOOO.")
FIST = g("............", "............", "............", "....O.O.O...", "...OFOFOFOO.", "..OOFOFOFOFO",
         ".OFOFFFFFOFO", ".OFFFFFFFFFO", "..OFFFFFFFFO", "...OFFFFFFO.", "...OFFFFFFO.", "...OOOOOOOO.")
BEAM = g("..OOO.OOO...", "..OFFOFFO...", "..OOOFOOO...", "....OFO.....", "....OFO.....", "....OFO.....",
         "....OFO.....", "....OFO.....", "....OFO.....", "..OOOFOOO...", "..OFFOFFO...", "..OOO.OOO...")
EW = g("............", "............", "............", "...O....O...", "..OO....OO..", ".OFOOOOOOFO.",
       "OFFFFFFFFFFO", ".OFOOOOOOFO.", "..OO....OO..", "...O....O...", "............", "............")
NWSE = g("OOOOO.......", "OFFFO.......", "OFFO........", "OFOFO.......", "OO.OFO......", "....OFO.....",
         ".....OFO....", "......OFO.OO", ".......OFOFO", "........OFFO", ".......OFFFO", ".......OOOOO")
ARM = g(".....OO.....", "....OFFO....", "...OFFFFO...", "...OOFFOO...", "....OFFO....", "....OFFO....",
        "............", "............", "............", "............", "............", "............")

def rot(m):  # a quarter turn clockwise
    return ["".join(m[N - 1 - c][r] for c in range(N)) for r in range(N)]

def mirror(m):
    return [r[::-1] for r in m]

def union(*ms):  # fill beats outline beats clear
    rank = lambda ch: 0 if ch == "." else 1 if ch == "O" else 2
    return ["".join(max((m[r][c] for m in ms), key=rank) for c in range(N)) for r in range(N)]

def put(m, cells, ch):
    m = [list(r) for r in m]
    for r, c in cells:
        if 0 <= r < N and 0 <= c < N:
            m[r][c] = ch
    return ["".join(r) for r in m]

MOVE = union(ARM, rot(ARM), rot(rot(ARM)), rot(rot(rot(ARM))))

def blocks_wait(f, frames):
    """A square piece drops into the well's two-wide gap, the rows flash and clear, the well refills."""
    well = ["O" + "F" * 10 + "O" for _ in range(11)] + ["O" * N]
    stack = [(r, c) for r in (9, 10) for c in range(1, 11) if c not in (5, 6)]
    if f < 5:
        m = put(well, stack, "x")
        m = ["".join(str((r * 3 + c) % 7) if ch == "x" else ch for c, ch in enumerate(row)) for r, row in enumerate(m)]
        y = 1 + 2 * f
        return put(m, [(y, 5), (y, 6), (y + 1, 5), (y + 1, 6)], "1")
    if f == 5:
        return put(well, [(r, c) for r in (9, 10) for c in range(1, 11)], "L")
    return well

def blocks_progress(f, frames):
    """Busy but usable: the arrow with a small block beside it, cycling through the seven colours."""
    return put(ARROW_WELL, [(9, 9), (9, 10), (10, 9), (10, 10)], str(f % 7))

def rain_wait(f, frames):
    """A dark screen with three columns of code falling at their own pace: bright head, dimming tail."""
    m = ["O" * N] + ["O" + "F" * 10 + "O" for _ in range(10)] + ["O" * N]
    for col, off, speed in ((2, 0, 1), (5, 4, 2), (9, 7, 1)):
        head = (off + f * speed) % 10
        m = put(m, [(1 + (head - 2) % 10, col)], "D")
        m = put(m, [(1 + (head - 1) % 10, col)], "A")
        m = put(m, [(1 + head, col)], "L")
    return m

def rain_progress(f, frames):
    """The arrow with a terminal's block caret blinking beside it."""
    return put(ARROW, [(r, c) for r in (8, 9, 10) for c in (9, 10)], "A" if f % 2 == 0 else "D")

CARET = g("...OOOOOO...", "...OFFFFO...", "...OFFFFO...", "...OFFFFO...", "...OFFFFO...", "...OFFFFO...",
          "...OFFFFO...", "...OFFFFO...", "...OFFFFO...", "...OFFFFO...", "...OFFFFO...", "...OOOOOO...")

def rain_text(f, frames):
    """Text: the terminal's block caret, solid then hollow, like a prompt waiting for a key."""
    return CARET if f == 0 else put(CARET, [(r, c) for r in range(1, 11) for c in range(4, 8)], "D")

BLANK = ["." * N] * N

def box(m, r0, c0, r1, c1, fill, edge="O"):
    """An outlined rectangle, rows r0-r1 and columns c0-c1 inclusive, filled inside."""
    rim = [(r, c) for r in range(r0, r1 + 1) for c in range(c0, c1 + 1) if r in (r0, r1) or c in (c0, c1)]
    return put(put(m, rim, edge), [(r, c) for r in range(r0 + 1, r1) for c in range(c0 + 1, c1)], fill)

def blob(m, cells, ch):
    """Cells in one colour with an outline on every clear cell around them, so they read on any background."""
    m = put(m, cells, ch)
    rim = [(r + dr, c + dc) for r, c in cells for dr in (-1, 0, 1) for dc in (-1, 0, 1)]
    return put(m, [(r, c) for r, c in rim if 0 <= r < N and 0 <= c < N and m[r][c] == "."], "O")

def coin(m, y, c0, thin=False):
    """A coin four rows tall from row y, edge-on when thin (half turned)."""
    if thin:
        return box(m, y, c0 + 1, y + 4, c0 + 3, "0")
    return put(box(m, y, c0, y + 4, c0 + 3, "0"), [(y + 1, c0 + 1)], "L")

def overworld_wait(f, frames):
    """A riveted gold block is bumped from below; a coin hops out, turns once at the top and drops back in."""
    top, y, thin = [(6, None, 0), (5, 1, 0), (6, 0, 0), (6, 0, 1), (6, 1, 0), (6, None, 0)][f]
    m = BLANK if y is None else coin(BLANK, y, 4, thin)
    m = box(m, top, 2, top + 5, 9, "0")
    m = put(m, [(top + 1, c) for c in range(4, 8)], "L")
    return put(m, [(top + 1, 3), (top + 1, 8), (top + 4, 3), (top + 4, 8)], "O")

def overworld_progress(f, frames):
    """The arrow with a coin beside it, turning."""
    return coin(ARROW, 7, 8, f % 2 == 1)

CRACKS = [[], [(5, 5), (6, 6)], [(4, 4), (7, 7), (5, 7)], [(3, 3), (8, 8), (4, 8), (7, 4)], [(8, 3), (3, 8), (9, 7), (2, 5)]]

def voxel_wait(f, frames):
    """A grass-topped cube cracks from the middle out, a stage a frame, then breaks into four pieces."""
    if f == len(CRACKS):
        m = box(box(BLANK, 0, 0, 2, 2, "0"), 0, 9, 2, 11, "0")
        return box(box(m, 9, 0, 11, 2, "1"), 9, 9, 11, 11, "1")
    m = put(box(BLANK, 1, 1, 10, 10, "1"), [(r, c) for r in (2, 3) for c in range(2, 10)], "0")
    return put(m, [cell for stage in CRACKS[:f + 1] for cell in stage], "O")

def voxel_progress(f, frames):
    """The arrow with a small cube beside it, a crack showing and going."""
    m = put(box(ARROW, 8, 8, 11, 11, "1"), [(9, 9), (9, 10)], "0")
    return put(m, [(10, 10)], "O") if f % 2 else m

# a menu's selection triangle, pointing at what it picks
MENU = g("O...........", "OO..........", "OAO.........", "OAAO........", "OAAAO.......", "OAAAAO......",
         "OAAAO.......", "OAAO........", "OAO.........", "OO..........", "O...........", "............")
LINES = [[], [(3, 2, 4)], [(3, 2, 8)], [(3, 2, 8), (5, 2, 5)], [(3, 2, 8), (5, 2, 8)], [(3, 2, 8), (5, 2, 8), (7, 2, 5)]]

def handheld_wait(f, frames):
    """A dialog box types its lines out, then a down triangle blinks for the next page."""
    m = put(box(BLANK, 1, 0, 10, 11, "F"), [(1, 0), (1, 11), (10, 0), (10, 11)], ".")
    for r, c0, c1 in LINES[min(f, 5)]:
        m = put(m, [(r, c) for c in range(c0, c1 + 1)], "O")
    return put(m, [(7, 8), (7, 9), (7, 10), (8, 9)], "A") if f == 6 else m

def handheld_progress(f, frames):
    """The arrow with the next-page triangle blinking beside it."""
    return blob(ARROW, [(8, 9), (8, 10), (8, 11), (9, 10)], "A") if f % 2 == 0 else ARROW

PELLETS = [(5, 1), (5, 3), (5, 5), (5, 7)]
POWER = [(4, 9), (5, 8), (5, 9), (5, 10), (6, 9)]

def maze_wait(f, frames):
    """A corridor between two walls: the dots go one by one from the left, the big one at the end blinks."""
    m = box(BLANK, 1, 0, 9, 11, "F")
    m = put(m, [(r, c) for r in (2, 8) for c in range(1, 11)], "5")
    m = put(m, PELLETS[f:], "A")
    return put(m, POWER, "A") if f % 2 == 0 else m

def maze_progress(f, frames):
    """The arrow with a big dot blinking beside it."""
    return blob(ARROW, [(9, 10), (10, 9), (10, 10), (10, 11), (11, 10)], "A" if f % 2 == 0 else "D")

def ring(w):
    """A gold ring w cells across and ten tall, on the 12-cell grid: narrower as it turns edge-on."""
    a, b, t = w / 2, 5.0, 1.7
    def inside(r, c, a, b):
        return a > 0 and b > 0 and ((c - 5.5) / a) ** 2 + ((r - 5.5) / b) ** 2 <= 1
    cells = [(r, c) for r in range(N) for c in range(N) if inside(r, c, a, b) and not inside(r, c, a - t, b - t)]
    m = blob(BLANK, cells, "0")
    return put(m, [(r, c) for r, c in cells if r <= 3 and c <= 5], "L")

RINGS = [ring(w) for w in (10, 6, 2, 6)]

def rings_wait(f, frames):
    """A gold ring spinning on its axis: full face, half, edge-on, half."""
    return RINGS[f % 4]

def rings_progress(f, frames):
    """The arrow with a small ring beside it, face-on then edge-on."""
    cells = [(8, 10), (9, 9), (9, 11), (10, 10)] if f % 2 == 0 else [(8, 10), (9, 10), (10, 10)]
    return blob(ARROW, cells, "0")

def recolour(m, a, b):
    return [r.replace(a, b) for r in m]

# the light cycle's loop: just inside the rim of the 12x12 square, walked clockwise from its top left corner
LOOP = [(1, c) for c in range(1, 11)] + [(r, 10) for r in range(2, 11)] + [(10, c) for c in range(9, 0, -1)] + [(r, 1) for r in range(9, 1, -1)]

def cycle_wait(f, frames):
    """A light cycle runs the rim of a dark square: a white head, its trail fading out behind it."""
    m = box(BLANK, 0, 0, 11, 11, "F")
    h = f * 4
    m = put(m, [LOOP[(h - i) % len(LOOP)] for i in range(5, 12)], "D")
    m = put(m, [LOOP[(h - i) % len(LOOP)] for i in range(1, 5)], "A")
    return put(m, [LOOP[h % len(LOOP)]], "L")

SMALL_LOOP = [(8, 9), (8, 10), (8, 11), (9, 11), (10, 11), (10, 10), (10, 9), (9, 9)]

def cycle_progress(f, frames):
    """The trail-drawn arrow with a tiny loop beside it, a light running round it."""
    m = put(recolour(ARROW, "O", "A"), SMALL_LOOP, "D")
    return put(m, [SMALL_LOOP[f % 8]], "L")

UMBRELLA = [(2, c) for c in range(4, 8)] + [(3, c) for c in range(3, 9)] + [(4, c) for c in range(2, 10)] + [(5, c) for c in range(2, 10, 2)]
HANDLE = [(r, 6) for r in range(5, 10)] + [(10, 5), (9, 4)]

def neon_wait(f, frames):
    """A neon umbrella in the rain: drops run past it, a column at a time, and drip off its edge."""
    m = blob(BLANK, UMBRELLA + HANDLE, "A")
    for col, off in ((0, 0), (11, 3), (1, 5)):
        r = (off + 2 * f) % 12
        m = put(m, [(r, col), ((r + 1) % 12, col)], "1")
    return put(m, [(6 + f % 3, 2), (6 + (f + 1) % 3, 9)], "1")

def neon_progress(f, frames):
    """A tube-pink arrow with a small sign beside it, flickering."""
    return blob(recolour(ARROW, "F", "A"), [(r, c) for r in (9, 10) for c in (9, 10, 11)], "L" if f % 3 else "D")

def portal(m, c0, ch):
    """An upright oval ring three cells wide, rows 2-9."""
    return put(m, [(2, c0 + 1), (9, c0 + 1)] + [(r, c) for r in range(3, 9) for c in (c0, c0 + 2)], ch)

def lab_wait(f, frames):
    """A cube leaves the orange portal on the left, slides across and goes into the blue one on the right."""
    m = portal(portal(BLANK, 0, "0"), 9, "1")
    m = put(m, [(r, c) for r in range(3, 9) for c in (1, 10)], "O")
    x = [2, 3, 5, 7, 8, None][f]
    return m if x is None else box(m, 5, x, 6, x + 1, "F", "O") if x in (2, 8) else box(m, 4, x - 1, 7, x + 2, "F")

def lab_progress(f, frames):
    """The arrow with an orange and a blue portal beside it, lit in turn."""
    m = put(ARROW, [(r, 9) for r in (8, 9, 10)], "0" if f % 2 == 0 else "O")
    return put(m, [(r, 11) for r in (8, 9, 10)], "1" if f % 2 else "O")

DIGITS = {"6": ["###", "#..", "###", "#.#", "###"], "7": ["###", "..#", "..#", "..#", "..#"], "8": ["###", "#.#", "###", "#.#", "###"]}

def flux_wait(f, frames):
    """A dashboard counter rolls 86, 87, 88; at 88 the digits go white for a beat."""
    m = box(BLANK, 2, 0, 9, 11, "F")
    m = put(m, [(r, c) for r in range(3, 9) for c in range(1, 11)], "D")
    text = ["86", "87", "88", "88"][f]
    for i, ch in enumerate(text):
        m = put(m, [(3 + r, 2 + 5 * i + c) for r in range(5) for c in range(3) if DIGITS[ch][r][c] == "#"], "L" if f == 3 else "1")
    return m

def flux_progress(f, frames):
    """The arrow trailing two burning tyre tracks that flicker."""
    a = "0" if f % 2 == 0 else "1"
    return put(ARROW, [(10, c) for c in range(7, 12, 2 - f % 2)] + [(11, c) for c in range(8, 12, 2)], a)

SPROUT = [(3, 5), (4, 5), (2, 4), (2, 3), (3, 6), (2, 7)]

def scrap_wait(f, frames):
    """A load of scrap is crushed flat, then from the sides into a cube, and a green sprout comes up from it."""
    r0, c0, c1 = [(2, 1, 10), (5, 1, 10), (6, 3, 8), (7, 4, 8), (7, 4, 8), (7, 4, 8)][f]
    m = box(BLANK, r0, c0, 11, c1, "0")
    m = put(m, [(r, c) for r in range(r0 + 2, 11, 2) for c in range(c0 + 1, c1)], "3")
    return blob(m, SPROUT[:2 * (f - 3)], "2") if f > 3 else m

def scrap_progress(f, frames):
    """A rust arrow with a sprout beside it, one leaf and then two."""
    m = recolour(ARROW, "F", "0")
    return blob(m, [(11, 10), (10, 10), (9, 9)] + ([(9, 11)] if f % 2 else []), "2")

DIRS = [(0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, 1), (1, -1), (-1, -1)]

def stars_wait(f, frames):
    """A viewscreen at the jump: stars race out from the middle, each a dot that stretches into a streak."""
    m = box(BLANK, 0, 0, 11, 11, "F")
    for i, (dr, dc) in enumerate(DIRS):
        d = (f + i * 2) % 6
        if d == 0:
            continue
        cells = [(int(5.5 + dr * k), int(5.5 + dc * k)) for k in range(max(1, d - 2), d + 1)]
        cells = [(r, c) for r, c in cells if 1 <= r <= 10 and 1 <= c <= 10]
        m = put(m, cells[:-1], "A")
        m = put(m, cells[-1:], "L")
    return m

def stars_progress(f, frames):
    """The arrow with a star beside it, twinkling small and big."""
    cells = [(9, 10)] if f % 2 else [(8, 10), (9, 9), (9, 10), (9, 11), (10, 10)]
    return blob(ARROW, cells, "0")

def saber_wait(f, frames):
    """A blade ignites out of its hilt to full length, holds, and goes back in."""
    n = [0, 3, 5, 7, 7, 5, 3, 0][f]
    m = box(BLANK, 8, 4, 11, 7, "1")
    m = put(m, [(9, 5), (9, 6)], "O")
    blade = [(r, c) for r in range(7 - n + 1, 8) for c in (5, 6)]
    return blob(put(m, [(r, 5) for r, c in blade if c == 5], "L"), [(r, 6) for r, c in blade if c == 6], "A") if n else m

def saber_progress(f, frames):
    """The arrow with a small blade beside it, lit and out."""
    m = put(ARROW, [(11, 10)], "1")
    return blob(m, [(r, 10) for r in (8, 9, 10)], "A") if f % 2 == 0 else m

def comm_wait(f, frames):
    """A column of sparkle, twinkling on and off where something is being beamed in."""
    m = BLANK
    for c in (3, 5, 7, 9):
        for r in range(1, 11):
            k = (r * 7 + c * 3 + f * 5) % 6
            if k == 0:
                m = blob(m, [(r, c)], "L")
            elif k == 3:
                m = blob(m, [(r, c)], "A")
    return m

def comm_progress(f, frames):
    """The arrow with a console pill bar beside it, its two halves lit in turn."""
    m = put(ARROW, [(10, 8), (10, 9)], "0" if f % 2 == 0 else "D")
    return put(m, [(10, 10), (10, 11)], "1" if f % 2 else "D")

def towel_wait(f, frames):
    """A striped towel waving, a ripple running down it, its fringe swinging."""
    m = BLANK
    for r in range(2, 10):
        off = [0, 1, 1, 0, -1, -1][(f + r) % 6]
        m = put(m, [(r, c + off) for c in range(3, 9)], "1" if r == 7 else "0")
    m = put(m, [(10, c + [0, 1, 1, 0, -1, -1][(f + 10) % 6]) for c in range(3, 9, 2)], "O")
    return put(m, [(1, c) for c in range(2, 10)], "O")  # the rail it hangs from

def towel_progress(f, frames):
    """The arrow with a small towel beside it, its fringe swinging."""
    m = put(ARROW, [(r, c) for r in (8, 9) for c in range(8, 12)], "0")
    m = put(m, [(9, c) for c in range(8, 12)], "1")
    return put(m, [(10, c) for c in range(8 + f % 2, 12, 2)], "O")

def nest_wait(f, frames):
    """Squares inside squares, each moving one step in, like falling into something bigger on the inside."""
    m = box(BLANK, 0, 0, 11, 11, "F")
    for j in range(2):
        d = 1 + (f + 2 * j) % 5
        if d > 5:
            continue
        rim = [(r, c) for r in range(d, 12 - d) for c in range(d, 12 - d) if r in (d, 11 - d) or c in (d, 11 - d)]
        m = put(m, rim, "A" if d < 3 else "D")
    return m

def nest_progress(f, frames):
    """The arrow with a small nest of squares beside it, its middle lit and out."""
    m = put(ARROW, [(r, c) for r in (8, 9, 10) for c in (9, 10, 11) if (r, c) != (9, 10)], "O")
    return put(m, [(9, 10)], "A" if f % 2 == 0 else "F")

BULBS = [0, 5, 10]

def bulbs_wait(f, frames):
    """A wire of three bulbs lighting one at a time along it, then all at once, then all out."""
    m = put(BLANK, [(2, c) for c in range(N)], "O")
    for i, c in enumerate(BULBS):
        lit = f == 3 or f == i
        m = blob(m, [(r, cc) for r in (4, 5, 6, 7) for cc in (c, c + 1)], str(i) if lit else "D")
        m = put(m, [(3, c), (3, c + 1)], "O")
    return m

def bulbs_progress(f, frames):
    """The arrow with a bulb beside it, changing colour."""
    return blob(ARROW, [(9, 10), (10, 10)], str(f % 4))

FLAMES = [[(1, 5), (2, 5), (2, 6), (3, 5), (3, 6)], [(1, 6), (2, 5), (2, 6), (3, 5), (3, 6)], [(2, 5), (2, 6), (3, 5), (3, 6)]]

def candle_wait(f, frames):
    """A candle, its flame leaning one way and the other and shrinking for a moment."""
    m = box(BLANK, 5, 4, 11, 7, "F")
    m = put(m, [(4, 5)], "O")
    m = blob(m, FLAMES[f % 3], "L")
    return put(m, [(3, 5)], "A")

def candle_progress(f, frames):
    """The arrow with a small candle beside it, its flame flickering."""
    m = box(ARROW, 9, 9, 11, 11, "F")
    return blob(m, [(7, 10), (8, 10)] if f % 2 == 0 else [(8, 10)], "L")

def ghost(top, hem):
    """A sheet ghost from row `top`, eight rows tall; its hem notched on even or odd columns."""
    cells = [(top, c) for c in range(4, 8)] + [(r, c) for r in range(top + 1, top + 7) for c in range(3, 9)]
    cells += [(top + 7, c) for c in range(3, 9) if c % 2 == hem]
    return put(blob(BLANK, cells, "L"), [(top + 2, 4), (top + 2, 7), (top + 3, 4), (top + 3, 7)], "6")

def ghost_wait(f, frames):
    """A sheet ghost bobbing on the air, its hem rippling."""
    return ghost([1, 2, 2, 1][f], f % 2)

def ghost_progress(f, frames):
    """The arrow with a faint ghost beside it, fading in and out."""
    return blob(ARROW, [(8, 10), (9, 9), (9, 10), (9, 11), (10, 9), (10, 11)], "L" if f % 2 == 0 else "D")

def goo_wait(f, frames):
    """Goo along a ledge: a drip runs down, swells, lets go and falls."""
    m = blob(BLANK, [(0, c) for c in range(2, 10)] + [(1, c) for c in range(3, 9)], "A")
    n = [1, 2, 3, 4, 3, 1, 1][f]
    m = blob(m, [(r, 6) for r in range(2, 2 + n)] + ([(1 + n, 5), (1 + n, 7)] if f == 3 else []), "A")
    if f >= 4:
        y = [0, 0, 0, 0, 6, 8, 10][f]
        m = blob(m, [(y, 6), (y + 1, 6), (y + 1, 5), (y + 1, 7)][: 4 if y < 10 else 2], "A")
    return m

def goo_progress(f, frames):
    """The arrow with a drop of goo beside it, swelling and shrinking."""
    return blob(ARROW, [(8, 10), (9, 10), (10, 9), (10, 10), (10, 11)] if f % 2 == 0 else [(9, 10), (10, 10)], "A")

def pie_wait(f, frames):
    """A cherry pie with a lattice top, eaten a quarter at a time, then a clean plate, then a fresh pie."""
    m = BLANK
    gone = [[], [(-1, 1)], [(-1, 1), (1, 1)], [(-1, 1), (1, 1), (1, -1)], [(-1, 1), (1, 1), (1, -1), (-1, -1)]][f]
    for r in range(N):
        for c in range(N):
            d = ((r - 5.5) ** 2 + (c - 5.5) ** 2) ** 0.5
            if d > 5.9:
                continue
            quad = (1 if r > 5.5 else -1, 1 if c > 5.5 else -1)
            if d > 5.0:
                ch = "O"
            elif quad in gone:
                ch = "F"
            elif d > 4.0 or (r + c) % 3 == 0 or (r - c) % 3 == 0:
                ch = "4"
            else:
                ch = "0"
            m = put(m, [(r, c)], ch)
    return m

def pie_progress(f, frames):
    """The arrow with a cherry beside it, on its stem, swinging."""
    m = blob(ARROW, [(9, 9), (9, 10), (10, 9), (10, 10)], "0")
    return put(m, [(8, 11 if f % 2 == 0 else 10), (7, 11)], "3")

def wand_wait(f, frames):
    """Three candles floating in the air, each bobbing at its own time."""
    m = BLANK
    for i, c in enumerate((0, 5, 10)):
        y = 4 + [0, 1, 1, 0][(f + i) % 4]
        m = box(m, y, c, y + 5, c + 1, "F")
        m = blob(m, [(y - 2, c), (y - 1, c), (y - 1, c + 1)] if (f + i) % 2 else [(y - 2, c + 1), (y - 1, c), (y - 1, c + 1)], "L")
    return m

def wand_progress(f, frames):
    """The arrow with a spark beside it, twinkling."""
    return blob(ARROW, [(9, 10)] if f % 2 else [(8, 10), (9, 9), (9, 10), (9, 11), (10, 10)], "L")

def cauldron_wait(f, frames):
    """A cauldron on the boil: bubbles rise from it one after another and pop."""
    m = box(BLANK, 7, 1, 11, 10, "D")
    m = put(m, [(6, c) for c in range(0, 12)], "O")
    m = put(m, [(7, c) for c in range(2, 10)], "A")
    for i, c in enumerate((3, 6, 8)):
        r = 5 - (f + 2 * i) % 6
        if r >= 1:
            m = blob(m, [(r, c)], "A" if r > 2 else "L")
    return m

def cauldron_progress(f, frames):
    """The arrow with a bubble rising beside it."""
    return blob(ARROW, [(10 - 2 * (f % 2), 10)], "A")

def smoke_ring(m, r, c):
    return put(m, [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)], "L")

def pipe_wait(f, frames):
    """A pipe on its side, puffing smoke rings that rise and drift."""
    m = box(BLANK, 7, 0, 11, 3, "D")
    m = put(m, [(9, c) for c in range(4, 11)] + [(10, 10), (10, 11)], "O")
    for k in range(2):
        r = 5 - ((f + 2 * k) % 4) * 1 - 2 * k
        if r >= 1:
            m = smoke_ring(m, r, 2 + k * 3 + (f % 2))
    return m

def pipe_progress(f, frames):
    """The arrow with a small smoke ring rising beside it."""
    return smoke_ring(ARROW, 9 - f % 2, 10)

def hourglass_wait(f, frames):
    """An hourglass running: the top empties down the stream into the bottom."""
    top = [(r, c) for r in range(1, 6) for c in range(r, 12 - r)]
    bottom = [(r, c) for r in range(6, 11) for c in range(11 - r, r + 1)]
    m = blob(BLANK, top + bottom, "F")
    m = put(m, [(0, c) for c in range(1, 11)] + [(11, c) for c in range(1, 11)], "O")
    m = put(m, [(r, c) for r, c in top if r >= 1 + f], "L")
    m = put(m, [(r, c) for r, c in bottom if r >= 10 - f], "L")
    return put(m, [(r, 5) for r in range(5, 10 - f)], "L") if f < 4 else m

def hourglass_progress(f, frames):
    """The arrow with a small hourglass beside it, its sand top then bottom."""
    m = box(ARROW, 7, 9, 11, 11, "F")
    return put(m, [(8 if f % 2 == 0 else 10, 10)], "L")

def compass_wait(f, frames):
    """A compass, its needle swinging round, the red end leading."""
    cells = [(r, c) for r in range(N) for c in range(N) if 4.6 <= ((r - 5.5) ** 2 + (c - 5.5) ** 2) ** 0.5 <= 5.9]
    m = put(BLANK, [(r, c) for r in range(N) for c in range(N) if ((r - 5.5) ** 2 + (c - 5.5) ** 2) ** 0.5 < 4.6], "F")
    m = put(m, cells, "O")
    dr, dc = DIRS[[2, 6, 1, 4, 0, 5, 3, 7][f % 8]]
    m = put(m, [(int(5.5 + dr * k), int(5.5 + dc * k)) for k in (1, 2, 3)], "L")
    m = put(m, [(int(5.5 - dr * k), int(5.5 - dc * k)) for k in (1, 2)], "D")
    return put(m, [(5, 5), (5, 6), (6, 5), (6, 6)], "O")

def compass_progress(f, frames):
    """The arrow with a small needle beside it, swinging."""
    return put(ARROW, [(8, 10), (9, 10)] if f % 2 == 0 else [(9, 9), (9, 10)], "L")

def shift(m, dc):
    """The whole drawing moved dc columns, what falls off the edge lost."""
    return ["".join(row[c - dc] if 0 <= c - dc < N else "." for c in range(N)) for row in m]

def lantern_wait(f, frames):
    """A paper lantern on its string, swinging a little, its light inside it."""
    m = put(BLANK, [(0, 5), (1, 5)], "O")
    body = [(r, c) for r in range(3, 10) for c in range(3, 9) if not ((r in (3, 9)) and c in (3, 8))]
    m = blob(m, body, "0")
    m = put(m, [(5, c) for c in range(3, 9)] + [(7, c) for c in range(3, 9)], "A")
    m = put(m, [(2, c) for c in range(4, 8)] + [(10, c) for c in range(4, 8)], "O")
    m = put(m, [(6, 5), (6, 6)], "1")
    return shift(m, [-1, 0, 1, 0][f % 4])

def lantern_progress(f, frames):
    """The arrow with a small lantern beside it, its light going up and down."""
    m = blob(ARROW, [(r, c) for r in (8, 9, 10) for c in (9, 10)], "0")
    return put(m, [(9, 9), (9, 10)], "1" if f % 2 == 0 else "0")

LEAF = [(9 - i, 1 + i) for i in range(9)] + [(10 - i, 1 + i) for i in range(9)] + [(8 - i, 1 + i) for i in range(1, 8)]

def raindrop_wait(f, frames):
    """A raindrop slides down a big leaf, gathers at its tip, and drops off."""
    m = blob(BLANK, LEAF, "0")
    m = put(m, [(9 - i, 1 + i) for i in range(1, 9)], "A")
    path = [(1, 8), (3, 6), (5, 4), (7, 2), (9, 0), (11, 0)]
    r, c = path[f]
    return put(m, [(r - 1, c), (r, c)], "1")

def raindrop_progress(f, frames):
    """The arrow with a drop falling beside it."""
    return blob(ARROW, [(8 + 2 * (f % 2), 10)], "L")

def shovel_wait(f, frames):
    """A spade biting into the sand and flicking it up, over and over."""
    m = put(BLANK, [(r, c) for r in (10, 11) for c in range(N)], "L")
    d = [0, 1, 2, 1][f]
    m = blob(m, [(r - 1 + d, 9 - r // 2) for r in range(1, 6)], "D")
    m = blob(m, [(r + d, c) for r in (6, 7, 8) for c in (5, 6, 7)], "O")
    return put(m, [(4, 2), (3, 3)] if f == 3 else [], "L")

def shovel_progress(f, frames):
    """The arrow with a little sand flicked up beside it."""
    return put(ARROW, [(10, 9), (10, 10), (10, 11)] + ([(8, 10)] if f % 2 else [(9, 11)]), "L")

def can_wait(f, frames):
    """A watering can tipped over a seedling, drops falling from its spout."""
    m = box(BLANK, 3, 1, 7, 6, "0")
    m = put(m, [(2, 2), (2, 3), (2, 4), (2, 5)], "O")
    m = put(m, [(5, 7), (4, 8), (3, 9), (3, 10)], "O")
    m = put(m, [(r, 10) for r in range(4 + f % 2, 9, 2)] + [(r, 11) for r in range(5 - f % 2, 9, 2)], "L")
    return put(m, [(11, c) for c in range(8, 12)] + [(10, 10), (9, 10)] + ([(9, 9), (9, 11)] if f >= 2 else []), "4")

def can_progress(f, frames):
    """The arrow with drops falling beside it."""
    return put(ARROW, [(8 + f % 2, 10), (10 + f % 2, 11)], "L")

EGG = [(r, c) for r in range(1, 11) for c in range(N) if ((c - 5.5) / 3.6) ** 2 + ((r - 6.2) / 5.2) ** 2 <= 1]

def egg_wait(f, frames):
    """An egg that rocks, and a crack spreads across it."""
    m = blob(BLANK, EGG, "L")
    cracks = [[], [(5, 5), (6, 6)], [(5, 5), (6, 6), (5, 7), (6, 4)], [(5, 5), (6, 6), (5, 7), (6, 4), (6, 8), (5, 3)]][min(f, 3)]
    m = put(m, cracks, "D")
    return shift(m, [0, -1, 0, 1, 0][f % 5])

def egg_progress(f, frames):
    """The arrow with a small egg beside it, a crack showing and going."""
    m = blob(ARROW, [(r, c) for r in (8, 9, 10) for c in (9, 10)], "L")
    return put(m, [(9, 9)], "D") if f % 2 else m

def spyglass_wait(f, frames):
    """A spyglass drawn out a tube at a time, its lens catching the light, then closed up again."""
    n = [1, 2, 3, 3, 2, 1][f]
    tubes = [[(r, c) for r in range(3, 9) for c in range(0, 4)], [(r, c) for r in range(4, 8) for c in range(4, 8)],
             [(r, c) for r in range(5, 7) for c in range(8, 12)]]
    m = BLANK
    for i in range(n):
        m = blob(m, tubes[i], "A" if i % 2 == 0 else "D")
    end = [3, 7, 11][n - 1]
    return put(m, [(5, end), (6, end)] if f == 3 else [], "L")

FISH = [(5, 4), (5, 5), (5, 6), (5, 7), (6, 3), (6, 4), (6, 5), (6, 6), (6, 7), (6, 8), (7, 4), (7, 5), (7, 6), (7, 7),
        (5, 1), (6, 2), (7, 1), (4, 2), (8, 2)]

def fish_wait(f, frames):
    """A fish swims across, a bubble rising from it."""
    m = shift(put(blob(BLANK, FISH, "0"), [(6, 7)], "O"), -6 + 3 * f)
    b = 3 * f - 2
    return put(m, [(3 - f % 2, b)] if 0 <= b < N else [], "D")

def fish_progress(f, frames):
    """The arrow with a small fish beside it, its tail flicking."""
    return blob(ARROW, [(9, 10), (9, 11), (10, 10), (10, 11)] + ([(8, 9), (11, 9)] if f % 2 else [(9, 9), (10, 9)]), "0")

def canoe_wait(f, frames):
    """A canoe with a small sail rocking on the swell."""
    lift = [0, 1, 0, -1][f % 4]
    hull = [(7 + lift, c) for c in range(1, 11)] + [(8 + lift, c) for c in range(2, 10)]
    m = blob(BLANK, hull, "A")
    m = blob(m, [(r + lift, c) for r in range(2, 7) for c in range(6, 6 + (r - 1)) if c < 10], "L")
    m = put(m, [(r + lift, 5) for r in range(1, 7)], "O")
    return put(m, [(10 + (c + f) % 2, c) for c in range(N)], "D")

def canoe_progress(f, frames):
    """The arrow riding a little swell."""
    return put(ARROW, [(11 - (c + f) % 2, c) for c in range(7, 12)], "D")

def snowflake_wait(f, frames):
    """A snowflake turning: its arms catch the light, upright and then crossed."""
    plus = [(r, 5) for r in range(1, 11)] + [(r, 6) for r in range(1, 11)] + [(5, c) for c in range(1, 11)] + [(6, c) for c in range(1, 11)]
    cross = [(i, i) for i in range(2, 10)] + [(i, 11 - i) for i in range(2, 10)]
    ticks = [(2, 4), (2, 7), (9, 4), (9, 7), (4, 2), (7, 2), (4, 9), (7, 9)]
    cells = [plus, plus + cross, cross + ticks, plus + cross][f % 4]
    m = blob(BLANK, cells, "A")
    return put(m, [(5, 5), (5, 6), (6, 5), (6, 6)], "L")

def snowflake_progress(f, frames):
    """The arrow with a small snowflake beside it, twinkling."""
    return blob(ARROW, [(9, 10), (8, 10), (10, 10), (9, 9), (9, 11)] if f % 2 == 0 else [(9, 10), (8, 9), (8, 11), (10, 9), (10, 11)], "L")

def donut_wait(f, frames):
    """An iced donut with sprinkles, a bite out of it, then two, then half of it, then a fresh one."""
    bites = [[], [(5.5, 11.5)], [(5.5, 11.5), (10, 9)], [(5.5, 11.5), (10, 9), (2, 9), (5.5, 8)]][f % 4]
    m = BLANK
    for r in range(N):
        for c in range(N):
            d = ((r - 5.5) ** 2 + (c - 5.5) ** 2) ** 0.5
            if d > 5.9 or d < 1.5 or any((r - br) ** 2 + (c - bc) ** 2 < 6.5 for br, bc in bites):
                continue
            ch = "O" if d > 5.2 or d < 2.2 else "D" if d > 4.5 or r > 7 else ("1", "2", "3")[(r * 5 + c * 3) % 3] if (r * 7 + c) % 5 == 0 else "0"
            m = put(m, [(r, c)], ch)
    return m

def donut_progress(f, frames):
    """The arrow with a small donut beside it."""
    m = put(ARROW, [(8, 9), (8, 10), (8, 11), (9, 9), (9, 11), (10, 9), (10, 10), (10, 11)], "0" if f % 2 == 0 else "D")
    return put(m, [(9, 10)], ".")

def pour_wait(f, frames):
    """A coffee pot tipped over a mug, the coffee running in and rising."""
    m = box(BLANK, 6, 0, 11, 6, "F", "A")
    m = put(m, [(7, 7), (8, 8), (9, 8), (10, 7)], "A")
    m = put(m, [(r, c) for r in range(11 - f, 11) for c in range(1, 6)], "D")
    m = box(m, 0, 6, 3, 11, "F")
    m = put(m, [(3, 5), (4, 4)], "O")
    return put(m, [(r, 3) for r in range(5, 11 - f)], "D")

def pour_progress(f, frames):
    """The arrow with a small mug beside it, steaming."""
    m = box(ARROW, 9, 8, 11, 11, "A")
    return put(m, [(7 + f % 2, 9), (8 - f % 2, 10)], "D")

def stapler_wait(f, frames):
    """A stapler on the desk clacking down, a staple under it after each press."""
    m = put(BLANK, [(r, c) for r in (10, 11) for c in range(0, 11)], "D")
    m = put(m, [(11, c) for c in range(0, 11)], "O")
    if f == 0:
        m = blob(m, [(4 + (10 - c) // 4, c) for c in range(1, 11)] + [(5 + (10 - c) // 4, c) for c in range(1, 11)], "A")
    else:
        m = blob(m, [(r, c) for r in (7, 8) for c in range(1, 11)], "A")
    m = put(m, [(9, 0), (8, 0), (9, 1)], "O")
    return put(m, [(9, 7), (9, 8), (9, 9)], "L") if f == 2 else m

def stapler_progress(f, frames):
    """The arrow with a staple beside it."""
    return put(ARROW, [(10, 9), (10, 10), (10, 11), (11, 9), (11, 11)] if f % 2 == 0 else [(10, 9), (10, 10), (10, 11)], "A")

HEART = [(0, 0), (0, 2), (1, 0), (1, 1), (1, 2), (2, 1)]

def hearts_wait(f, frames):
    """Hearts float up from the bottom, one after another, each its own pink."""
    m = BLANK
    for i, (c, ch) in enumerate(((1, "A"), (5, "L"), (8, "A"))):
        r = 9 - (f * 2 + i * 3) % 12
        m = blob(m, [(r + dr, c + dc) for dr, dc in HEART if 0 <= r + dr < N], ch)
    return m

def hearts_progress(f, frames):
    """The arrow with a small heart beside it, beating."""
    return blob(ARROW, [(8 + dr, 9 + dc) for dr, dc in HEART] if f % 2 == 0 else [(9, 9), (9, 11), (10, 10)], "A")

def sunrise_wait(f, frames):
    """The sun coming up over the plain a step at a time, its rays out once it is up."""
    m = put(BLANK, [(8, c) for c in range(N)], "O")
    m = put(m, [(r, c) for r in (9, 10, 11) for c in range(N)], "D")
    cy = 9 - 1.2 * f
    m = put(m, [(r, c) for r in range(0, 8) for c in range(N) if ((r - cy) ** 2 + (c - 5.5) ** 2) ** 0.5 <= 3.6], "L")
    return put(m, [(0, 5), (0, 6), (2, 1), (2, 10), (5, 0), (5, 11)], "A") if f == 4 else m

def sunrise_progress(f, frames):
    """The arrow with a small sun beside it, rising over a line."""
    m = put(ARROW, [(11, c) for c in range(8, 12)], "O")
    return put(m, [(10 - f % 2, 9), (10 - f % 2, 10), (9 - f % 2, 9), (9 - f % 2, 10)], "L")

def rocket_wait(f, frames):
    """A toy rocket on the pad, its engine firing, rattling as it waits to go."""
    dc = [0, 1, 0, -1][f % 4]
    body = [(r, c) for r in range(2, 8) for c in (4, 5, 6, 7)] + [(1, 5), (1, 6), (0, 5)]
    m = blob(BLANK, body, "A")
    m = put(m, [(3, 5), (3, 6)], "F")
    m = blob(m, [(7, 3), (8, 3), (7, 8), (8, 8)], "D")
    n = 2 + f % 2
    m = put(m, [(8 + k, c) for k in range(n) for c in (5, 6)], "L")
    m = put(m, [(8, 5), (8, 6)], "D")
    return shift(m, dc)

def rocket_progress(f, frames):
    """The arrow with a little flame under it."""
    return put(ARROW, [(11, 9), (11, 10)] + ([(10, 10)] if f % 2 else []), "L")

def balloons_wait(f, frames):
    """Three balloons on their strings, each bobbing at its own time."""
    m = BLANK
    for i, c in enumerate((1, 5, 9)):
        y = [0, 1, 1, 0][(f + i) % 4]
        m = put(m, [(r, (c + 1) if r < 9 else 5 + (c - 5) * (11 - r) // 4) for r in range(y + 4, 12)], "O")
        m = blob(m, [(y + r, c + k) for r in range(0, 4) for k in (0, 1, 2) if not (r in (0, 3) and k != 1)], str(i))
    return m

def balloons_progress(f, frames):
    """The arrow with a balloon beside it, bobbing."""
    y = 7 + f % 2
    m = put(ARROW, [(y + 3, 10), (y + 4, 10)], "O")
    return blob(m, [(y, 10), (y + 1, 9), (y + 1, 10), (y + 1, 11), (y + 2, 10)], "0")

def whisk_wait(f, frames):
    """A whisk beating round in a copper bowl."""
    m = put(BLANK, [(r, c) for r in range(8, 12) for c in range(N) if ((r - 7) ** 2 / 16 + (c - 5.5) ** 2 / 36) <= 1 and r >= 8], "D")
    m = put(m, [(8, c) for c in range(0, 12)], "O")
    lean = [-2, 0, 2, 0][f % 4]
    handle = [(r, 5 + (lean * (6 - r)) // 6) for r in range(0, 5)]
    loop = [(r, c + lean // 2) for r in range(5, 9) for c in (4, 7)] + [(9, 5 + lean // 2), (9, 6 + lean // 2)]
    return blob(blob(m, handle, "A"), loop, "L")

def whisk_progress(f, frames):
    """The arrow with a little whisk beside it, tilting."""
    return blob(ARROW, [(8, 10), (9, 10), (10, 9 + f % 2), (10, 11 - f % 2), (11, 10)], "L")

def still(m):
    return lambda f, n: m

# per world: arrow, hand (grid, hotspot), text, wait and progress as (draw, frames, delay ms), and how it paints
KITS = {
    "blocks": dict(arrow=ARROW_WELL, text=(still(BEAM), 1, 0), wait=(blocks_wait, 8, 110),
                   progress=(blocks_progress, 7, 200), shadow=True, lit=True),
    "rain": dict(text=(rain_text, 2, 530), wait=(rain_wait, 10, 90), progress=(rain_progress, 2, 530)),
    "overworld": dict(wait=(overworld_wait, 6, 120), progress=(overworld_progress, 2, 260), shadow=True),
    "voxel": dict(wait=(voxel_wait, 6, 120), progress=(voxel_progress, 2, 300), shadow=True, lit=True),
    "handheld": dict(hand=(MENU, (5.5, 5.5)), wait=(handheld_wait, 8, 130), progress=(handheld_progress, 2, 400)),
    "maze": dict(wait=(maze_wait, 6, 140), progress=(maze_progress, 2, 280), shadow=True),
    "rings": dict(wait=(rings_wait, 4, 90), progress=(rings_progress, 2, 180), shadow=True),
    "cycle": dict(arrow=recolour(ARROW, "O", "A"), wait=(cycle_wait, 9, 60), progress=(cycle_progress, 8, 80)),
    "neon": dict(arrow=recolour(ARROW, "F", "A"), wait=(neon_wait, 6, 100), progress=(neon_progress, 3, 160)),
    "lab": dict(wait=(lab_wait, 6, 140), progress=(lab_progress, 2, 300)),
    "flux": dict(wait=(flux_wait, 4, 260), progress=(flux_progress, 2, 120), shadow=True),
    "stars": dict(wait=(stars_wait, 6, 80), progress=(stars_progress, 2, 300)),
    "saber": dict(arrow=recolour(ARROW, "O", "A"), wait=(saber_wait, 8, 90), progress=(saber_progress, 2, 300), shadow=True),
    "comm": dict(wait=(comm_wait, 6, 100), progress=(comm_progress, 2, 320)),
    "towel": dict(wait=(towel_wait, 6, 120), progress=(towel_progress, 2, 300)),
    "nest": dict(wait=(nest_wait, 5, 130), progress=(nest_progress, 2, 320), shadow=True),
    "bulbs": dict(wait=(bulbs_wait, 5, 200), progress=(bulbs_progress, 4, 260)),
    "candle": dict(wait=(candle_wait, 3, 160), progress=(candle_progress, 2, 220)),
    "ghost": dict(wait=(ghost_wait, 4, 200), progress=(ghost_progress, 2, 360)),
    "goo": dict(arrow=recolour(ARROW, "F", "A"), wait=(goo_wait, 7, 120), progress=(goo_progress, 2, 300)),
    "pie": dict(wait=(pie_wait, 5, 240), progress=(pie_progress, 2, 300), shadow=True),
    "wand": dict(wait=(wand_wait, 4, 180), progress=(wand_progress, 2, 300)),
    "cauldron": dict(wait=(cauldron_wait, 6, 130), progress=(cauldron_progress, 2, 300), shadow=True),
    "pipe": dict(wait=(pipe_wait, 4, 200), progress=(pipe_progress, 2, 320)),
    "hourglass": dict(wait=(hourglass_wait, 5, 220), progress=(hourglass_progress, 2, 400)),
    "compass": dict(wait=(compass_wait, 8, 90), progress=(compass_progress, 2, 300), shadow=True),
    "lantern": dict(wait=(lantern_wait, 4, 200), progress=(lantern_progress, 2, 360)),
    "raindrop": dict(wait=(raindrop_wait, 6, 150), progress=(raindrop_progress, 2, 300)),
    "shovel": dict(wait=(shovel_wait, 4, 160), progress=(shovel_progress, 2, 300)),
    "can": dict(wait=(can_wait, 4, 180), progress=(can_progress, 2, 260), shadow=True),
    "egg": dict(wait=(egg_wait, 5, 200), progress=(egg_progress, 2, 360), shadow=True),
    "spyglass": dict(wait=(spyglass_wait, 6, 150), progress=(still(put(ARROW, [(9, 9), (9, 10), (9, 11)], "A")), 1, 0), shadow=True),
    "fish": dict(wait=(fish_wait, 6, 140), progress=(fish_progress, 2, 200)),
    "canoe": dict(wait=(canoe_wait, 4, 220), progress=(canoe_progress, 2, 300)),
    "snowflake": dict(wait=(snowflake_wait, 4, 200), progress=(snowflake_progress, 2, 360)),
    "donut": dict(wait=(donut_wait, 4, 220), progress=(donut_progress, 2, 320), shadow=True),
    "pour": dict(wait=(pour_wait, 5, 180), progress=(pour_progress, 2, 300)),
    "stapler": dict(wait=(stapler_wait, 3, 160), progress=(stapler_progress, 2, 300)),
    "hearts": dict(arrow=recolour(ARROW, "F", "L"), wait=(hearts_wait, 6, 130), progress=(hearts_progress, 2, 300)),
    "sunrise": dict(wait=(sunrise_wait, 5, 220), progress=(sunrise_progress, 2, 360)),
    "rocket": dict(wait=(rocket_wait, 4, 90), progress=(rocket_progress, 2, 160), shadow=True),
    "balloons": dict(wait=(balloons_wait, 4, 220), progress=(balloons_progress, 2, 360)),
    "whisk": dict(wait=(whisk_wait, 4, 110), progress=(whisk_progress, 2, 220)),
    "scrap": dict(arrow=recolour(ARROW, "F", "0"), wait=(scrap_wait, 6, 170), progress=(scrap_progress, 2, 400), shadow=True),
}

def hexc(s):
    return tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

def paint(m, c, k):
    """Cells -> RGBA rows at k px a cell, plus one cell of room for the blocks' hard shadow."""
    W = (N + 1) * k
    px = [[(0, 0, 0, 0)] * W for _ in range(W)]
    pal = {ch: hexc(c[ch]) for ch in "OFALD"}
    kit = KITS[c["world"]]
    pal.update({str(i): hexc(p) for i, p in enumerate(WORLD_PIECES.get(c["world"], PIECES))})
    if kit.get("shadow"):
        for r in range(N):
            for col in range(N):
                if m[r][col] != ".":
                    for y in range(k):
                        for x in range(k):
                            px[(r + 1) * k + y][(col + 1) * k + x] = (0, 0, 0, 80)
    for r in range(N):
        for col in range(N):
            ch = m[r][col]
            if ch == ".":
                continue
            rgba = pal[ch]
            for y in range(k):
                v = rgba
                if c.get("scan") and y == k - 1:  # the scanline, on the night screen only
                    v = tuple(int(ch * 0.62) for ch in rgba[:3]) + (255,)
                elif kit.get("lit") and ch in "0123456" and y == 0 and k >= 3:  # a lit top edge on pieces
                    v = tuple(min(255, ch + 70) for ch in rgba[:3]) + (255,)
                for x in range(k):
                    px[r * k + y][col * k + x] = v
    return W, W, [bytearray(b for p in row for b in (p[0], p[1], p[2], p[3])) for row in px]

# (draw(f, frames), hotspot in cells, frames, delay ms, names); names as CURSORS above
def pixel_cursors(world):
    kit = KITS[world]
    hand, hot = kit.get("hand", (HAND, (4.5, 0)))
    text, tn, td = kit.get("text", (still(BEAM), 1, 0))
    return [
        (still(kit.get("arrow", ARROW)), (0, 0), 1, 0, CURSORS[0][3]),
        (still(hand), hot, 1, 0, CURSORS[1][3]),
        (text, (5.5, 6), tn, td, CURSORS[2][3]),
        (lambda f, n: rot(text(f, n)), (6, 5.5), tn, td, CURSORS[3][3]),
        (kit["wait"][0], (6, 6), kit["wait"][1], kit["wait"][2], CURSORS[4][3]),
        (kit["progress"][0], (0, 0), kit["progress"][1], kit["progress"][2], CURSORS[5][3]),
        (still(EW), (6, 6), 1, 0, CURSORS[6][3]),
        (still(rot(EW)), (6, 6), 1, 0, CURSORS[7][3]),
        (still(NWSE), (6, 6), 1, 0, CURSORS[8][3]),
        (still(mirror(NWSE)), (6, 6), 1, 0, CURSORS[9][3]),
        (still(MOVE), (6, 6), 1, 0, CURSORS[10][3]),
        (still(OPEN), (6, 6), 1, 0, CURSORS[11][3]),
        (still(FIST), (6, 6), 1, 0, CURSORS[12][3]),
    ]

def build_pixel(out):
    for theme, c in PIXEL_THEMES.items():
        d = os.path.join(out, theme, "cursors")
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(out, theme, "index.theme"), "w") as f:
            f.write(f"[Icon Theme]\nName={theme}\nComment=crema: drawn in code, cell by cell\nInherits=Bibata-Original-Amber\n")
        for draw, (hx, hy), frames, delay, names in pixel_cursors(c["world"]):
            images = []
            for size in PIXEL_SIZES:
                k = size // N
                for fr in range(frames):
                    w, h, rows = paint(draw(fr, frames), c, k)
                    images.append((size, w, h, round(hx * k), round(hy * k), delay, argb(rows)))
            with open(os.path.join(d, names[0]), "wb") as f:
                f.write(xcursor(images))
            for alias in names[1:]:
                link = os.path.join(d, alias)
                if os.path.lexists(link):
                    os.remove(link)
                os.symlink(names[0], link)

if __name__ == "__main__":
    build(sys.argv[1])
    build_pixel(sys.argv[1])
