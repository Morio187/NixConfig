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


# ---- pixel worlds: crema-blocks-* (Falling blocks) and crema-rain-* (Green rain) ----
# Drawn on a 12x12 cell grid and painted straight into pixels at whole cells (2, 3, 4 or 6 px), so
# they stay hard-edged at every size. Cells: . clear, O outline, F fill, A accent, L light, D dim,
# 0-6 the seven piece colours. Blocks cast a hard one-cell shadow; rain by night draws every cell with
# a dimmer bottom pixel row, a scanline; by day it is plain printout ink.

PIXEL_SIZES = [24, 36, 48, 72]
N = 12
PIECES = ["#3cc6d8", "#f2c230", "#9b5de5", "#4cc26b", "#e5484d", "#3d6be0", "#f08a2c"]
PIXEL_THEMES = {
    "crema-blocks-latte": dict(world="blocks", O="#1d1838", F="#eceaf4", A="#5a2fc2", L="#ffffff", D="#c7b8f0"),
    "crema-blocks-espresso": dict(world="blocks", O="#ecebff", F="#15122b", A="#b48cff", L="#ffffff", D="#3b2d6b"),
    "crema-rain-latte": dict(world="rain", O="#18251c", F="#f3f6ec", A="#1d6b34", L="#18251c", D="#b9d9bf"),
    "crema-rain-espresso": dict(world="rain", scan=True, O="#5cff84", F="#040b06", A="#5cff84", L="#c8ffd3", D="#1f7a3c"),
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

def hexc(s):
    return tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

def paint(m, c, k):
    """Cells -> RGBA rows at k px a cell, plus one cell of room for the blocks' hard shadow."""
    W = (N + 1) * k
    px = [[(0, 0, 0, 0)] * W for _ in range(W)]
    pal = {ch: hexc(c[ch]) for ch in "OFALD"}
    pal.update({str(i): hexc(p) for i, p in enumerate(PIECES)})
    if c["world"] == "blocks":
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
                elif c["world"] == "blocks" and ch in "0123456" and y == 0 and k >= 3:  # a lit top edge on pieces
                    v = tuple(min(255, ch + 70) for ch in rgba[:3]) + (255,)
                for x in range(k):
                    px[r * k + y][col * k + x] = v
    return W, W, [bytearray(b for p in row for b in (p[0], p[1], p[2], p[3])) for row in px]

# (draw(f, frames) or a grid per world, hotspot in cells, frames, delay ms, names); names as CURSORS above
def pixel_cursors(world):
    b = world == "blocks"
    still = lambda m: (lambda f, n: m)
    return [
        (still(ARROW_WELL if b else ARROW), (0, 0), 1, 0, CURSORS[0][3]),
        (still(HAND), (4.5, 0), 1, 0, CURSORS[1][3]),
        (still(BEAM) if b else rain_text, (5.5, 6), 1 if b else 2, 0 if b else 530, CURSORS[2][3]),
        (still(rot(BEAM)) if b else (lambda f, n: rot(rain_text(f, n))), (6, 5.5), 1 if b else 2, 0 if b else 530, CURSORS[3][3]),
        (blocks_wait if b else rain_wait, (6, 6), 8 if b else 10, 110 if b else 90, CURSORS[4][3]),
        (blocks_progress if b else rain_progress, (0, 0), 7 if b else 2, 200 if b else 530, CURSORS[5][3]),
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
