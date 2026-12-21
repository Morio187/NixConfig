#!/usr/bin/env python3
"""crema cursors: crema-latte (cream, dark outline) and crema-espresso (dark, cream outline), drawn in
code, plus a smooth set in each café world's own colours (crema-<world>-latte / -espresso). Shapes a theme
lacks fall back to Bibata-Original-Amber.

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


# ---- worlds: crema-<world>-latte / -espresso, one set per café world with its own cursor ----
# Smooth like the house set (the owner: no pixel art anywhere), but none of the café's objects: a plain arrow with
# an accent heart, a pointing hand, an I-beam, a spinner of the world's piece colours, double arrows and an open hand,
# all in the world's own palette. O outline, F fill, A accent, L light, D dim.

WORLD_THEMES = {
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

def w_arrow(c):
    return silhouette([
        ("fill", '<path d="M6 3 V24.5 L11.2 19.7 L14.6 27.4 L18.3 25.8 L14.9 18.2 L21.8 18 Z"/>'),
        ("over", f'<path d="M8.2 8.2 V17.6 L10.8 15.3 L15.6 15.2 Z" fill="{c["A"]}"/>'),
    ], c)

def w_hand(c):
    return silhouette([
        ("fill", '<rect x="10.5" y="3" width="4.4" height="15" rx="2.2"/>'),
        ("fill", '<rect x="9" y="13" width="14" height="14" rx="4.5"/>'),
        ("fill", '<rect x="14.6" y="11" width="3.8" height="8" rx="1.9"/>'),
        ("fill", '<rect x="18" y="12" width="3.6" height="7" rx="1.8"/>'),
        ("fill", '<rect x="21" y="13.6" width="3.2" height="6" rx="1.6"/>'),
        ("fill", '<rect x="5" y="15.5" width="8" height="4.4" rx="2.2" transform="rotate(-20 11 18)"/>'),
        ("over", f'<g stroke="{c["O"]}" stroke-width="0.9" stroke-linecap="round" fill="none">'
                 '<path d="M14.8 13 V17"/><path d="M18.2 13.5 V17.5"/><path d="M21.3 15 V18"/></g>'),
        ("over", f'<circle cx="12.7" cy="6" r="1.3" fill="{c["A"]}"/>'),
    ], c)

def w_ibeam(c, turn=0):
    g = silhouette([
        ("fill", '<rect x="14.6" y="5" width="2.8" height="22" rx="1"/>'),
        ("fill", '<rect x="11" y="4" width="10" height="2.8" rx="1.4"/>'),
        ("fill", '<rect x="11" y="25.2" width="10" height="2.8" rx="1.4"/>'),
        ("over", f'<rect x="14.6" y="13.5" width="2.8" height="5" fill="{c["A"]}"/>'),
    ], c)
    return f'<g transform="rotate({turn} 16 16)">{g}</g>'

def w_spinner(c, f, frames, pieces):
    """Eight round beads in the world's colours, the lit one going round."""
    out = ""
    for i in range(8):
        a = 2 * math.pi * i / 8 - math.pi / 2
        x, y = 16 + 10 * math.cos(a), 16 + 10 * math.sin(a)
        lead = (i - f * 8 // frames) % 8
        r = 3.6 - 0.25 * lead
        col = pieces[i % len(pieces)]
        out += (f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r + OW:.2f}" fill="{c["O"]}"/>'
                f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r:.2f}" fill="{col}" opacity="{1 - 0.08 * lead:.2f}"/>')
    return out

def w_progress(c, f, frames, pieces):
    return (f'<g transform="translate(6 3) scale(0.8) translate(-6 -3)">{w_arrow(c)}</g>'
            f'<g transform="translate(16 15) scale(0.5)">{w_spinner(c, f, frames, pieces)}</g>')

def w_double(c, turn=0, scale=1.0):
    g = silhouette([
        ("fill", '<path d="M3 16 L10 9.5 V22.5 Z"/>'),
        ("fill", '<path d="M29 16 L22 9.5 V22.5 Z"/>'),
        ("fill", '<rect x="8" y="14.2" width="16" height="3.6" rx="1.8"/>'),
        ("over", f'<circle cx="16" cy="16" r="1.6" fill="{c["A"]}"/>'),
    ], c)
    return f'<g transform="rotate({turn} 16 16) translate(16 16) scale({scale}) translate(-16 -16)">{g}</g>'

def w_move(c):
    tips = "".join(f'<path d="M16 2 L21 8 H11 Z" transform="rotate({a} 16 16)"/>' for a in (0, 90, 180, 270))
    return silhouette([
        ("fill", tips),
        ("fill", '<rect x="14.2" y="6" width="3.6" height="20" rx="1.8"/>'),
        ("fill", '<rect x="6" y="14.2" width="20" height="3.6" rx="1.8"/>'),
        ("over", f'<circle cx="16" cy="16" r="2.4" fill="{c["A"]}"/>'),
    ], c)

def w_open(c, held=False):
    """Grab: an open hand, palm on; held, the fingers fold down."""
    fingers = [(9.6, 6, 15), (13.4, 4.5, 16), (17.2, 5, 15.5), (21, 7.5, 13)] if not held else [(9.6, 12, 9), (13.4, 11, 10), (17.2, 11.5, 9.5), (21, 12.5, 8)]
    parts = [("fill", f'<rect x="{x}" y="{y}" width="3.6" height="{h}" rx="1.8"/>') for x, y, h in fingers]
    parts += [("fill", '<rect x="8.5" y="15" width="17" height="12.5" rx="5"/>'),
              ("fill", '<rect x="4.5" y="15.5" width="7.5" height="4" rx="2" transform="rotate(35 8 17.5)"/>'),
              ("over", f'<circle cx="17" cy="21.5" r="1.6" fill="{c["A"]}"/>')]
    return silhouette(parts, c)

def world_cursors(world):
    pieces = WORLD_PIECES.get(world, PIECES)
    return [
        (w_arrow, (6, 3), 1, CURSORS[0][3]),
        (w_hand, (12.7, 3), 1, CURSORS[1][3]),
        (w_ibeam, (16, 16), 1, CURSORS[2][3]),
        (lambda c: w_ibeam(c, 90), (16, 16), 1, CURSORS[3][3]),
        (lambda c, f, n: w_spinner(c, f, n, pieces), (16, 16), WAIT_FRAMES, CURSORS[4][3]),
        (lambda c, f, n: w_progress(c, f, n, pieces), (6, 3), WAIT_FRAMES, CURSORS[5][3]),
        (w_double, (16, 16), 1, CURSORS[6][3]),
        (lambda c: w_double(c, 90), (16, 16), 1, CURSORS[7][3]),
        (lambda c: w_double(c, 45, 0.85), (16, 16), 1, CURSORS[8][3]),
        (lambda c: w_double(c, -45, 0.85), (16, 16), 1, CURSORS[9][3]),
        (w_move, (16, 16), 1, CURSORS[10][3]),
        (w_open, (16, 16), 1, CURSORS[11][3]),
        (lambda c: w_open(c, True), (16, 16), 1, CURSORS[12][3]),
    ]

PIECES = ["#3cc6d8", "#f2c230", "#9b5de5", "#4cc26b", "#e5484d", "#3d6be0", "#f08a2c"]

def build_worlds(out):
    for theme, c in WORLD_THEMES.items():
        d = os.path.join(out, theme, "cursors")
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(out, theme, "index.theme"), "w") as f:
            f.write(f"[Icon Theme]\nName={theme}\nComment=crema: drawn in code\nInherits=Bibata-Original-Amber\n")
        for draw, (hx, hy), frames, names in world_cursors(c["world"]):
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

if __name__ == "__main__":
    build(sys.argv[1])
    build_worlds(sys.argv[1])
