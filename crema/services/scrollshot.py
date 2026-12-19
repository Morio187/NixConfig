#!/usr/bin/env python3
"""crema's scrolling screenshot: grab one screen area again and again while the user scrolls, then stitch
the frames by their overlapping rows into one tall PNG.

    scrollshot.py "X,Y WxH" OUTDIR   grabs with grim until SIGTERM, prints the saved file's path
Stdlib only: grim hands over PPM frames, the PNG is written with zlib.
"""
import os, signal, struct, subprocess, sys, time, zlib
from collections import Counter, defaultdict

EDGE = 24  # right-hand columns left out of the row match: overlay scrollbars fade in and out while scrolling


def rows_of(ppm):
    """(width, height, rows) of a binary P6 PPM with maxval 255."""
    parts, i = [], 0
    while len(parts) < 4:
        while ppm[i:i + 1].isspace():
            i += 1
        j = i
        while not ppm[j:j + 1].isspace():
            j += 1
        parts.append(ppm[i:j])
        i = j
    i += 1
    assert parts[0] == b"P6" and parts[3] == b"255", "grim must hand over 8-bit P6"
    w, h = int(parts[1]), int(parts[2])
    return w, h, [ppm[i + r * w * 3:i + (r + 1) * w * 3] for r in range(h)]


def shift(prev, new):
    """How many rows `new` scrolled down past `prev`: 0 for no change, None when they share no rows."""
    width = len(prev[0]) // 3  # physical pixels: grim grabs at the screen's scale
    cut = (width - EDGE) * 3 if width > 4 * EDGE else width * 3
    a = [r[:cut] for r in prev]
    b = [r[:cut] for r in new]
    if a == b:
        return 0
    seen = defaultdict(list)
    for p, r in enumerate(a):
        seen[r].append(p)
    votes = Counter()
    for k, r in enumerate(b):
        ps = seen.get(r, ())
        if len(ps) <= 4:  # plain rows (a blank margin) match everywhere and say nothing
            votes.update(p - k for p in ps if p - k > 0)
    if not votes:
        return None
    d, n = votes.most_common(1)[0]
    # shortcut: needs 8 matching rows, so a frame of almost only blank rows is dropped; fine for text and pages.
    return d if n >= max(8, (len(a) - d) // 4) else None


def stitch(frames):
    """frames: lists of rows in grab order, any iterable (main feeds it straight from grim). Returns the tall image's rows."""
    out, last = [], None
    for f in frames:
        if last is None:
            out, last = list(f), f
            continue
        d = shift(last, f)
        if not d:  # unchanged, or scrolled up or too far to match: keep comparing against the last good frame
            continue
        out += f[len(f) - d:]
        last = f
    return out


def png(rows, width):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    raw = b"".join(b"\0" + r for r in rows)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, len(rows), 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b""))


def main(geometry, outdir):
    stop = []
    signal.signal(signal.SIGTERM, lambda *_: stop.append(1))
    def grab():
        prev, n = None, 0
        while not stop and n < 600:  # about a minute of steady scrolling
            shot = subprocess.run(["grim", "-t", "ppm", "-g", geometry, "-"], capture_output=True).stdout
            if shot and shot != prev:  # a pause costs nothing
                prev, n = shot, n + 1
                yield rows_of(shot)[2]
            time.sleep(0.12)

    rows = stitch(grab())
    if not rows:
        return
    os.makedirs(outdir, exist_ok=True)
    path = os.path.join(outdir, time.strftime("%Y-%m-%d_%H-%M-%S") + "_scroll.png")
    with open(path, "wb") as f:
        f.write(png(rows, len(rows[0]) // 3))
    print(path, flush=True)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
