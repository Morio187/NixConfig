#!/usr/bin/env python3
"""crema cursors: two XCursor themes, crema-latte (cream, dark outline) and crema-espresso (dark,
cream outline), drawn in code. Shapes a theme lacks fall back to Bibata-Original-Amber.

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

if __name__ == "__main__":
    build(sys.argv[1])
