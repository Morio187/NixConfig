#!/usr/bin/env python3
# The scrolling screenshot's stitcher on synthetic pages only (never the real screen):
# python3 crema/dev/tests/scrollshot-test.py
import os, random, struct, sys, zlib

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../../services"))
from scrollshot import png, rows_of, shift, stitch

random.seed(7)
W, H, VIEW = 320, 3000, 400


def page():
    """A fake page: lines of 'text' (random ink on paper) with blank gaps and margins, like a document."""
    paper, rows, y = bytes([245, 238, 226]) * W, [], 0
    while len(rows) < H:
        rows += [paper] * random.randint(2, 14)  # gaps repeat a lot: the stitcher must not trust them
        for _ in range(random.randint(6, 18)):
            rows.append(bytes(random.choice((245, 60, 120)) if 16 <= x // 3 < W - 16 else 245 for x in range(W * 3)))
    return rows[:H]


tall = page()

# A steady scroll with uneven steps, pauses (the same frame twice) and one step back up.
tops, t = [0], 0
for step in [37, 0, 120, 3, 250, 0, -60, 60, 199, 1, 380] + [random.randint(20, 300) for _ in range(30)]:
    t = max(0, min(H - VIEW, t + step))
    tops.append(t)
tops.append(H - VIEW)
frames = [tall[t:t + VIEW] for t in tops]

assert shift(frames[0], frames[0]) == 0
assert shift(tall[0:VIEW], tall[37:37 + VIEW]) == 37
assert shift(tall[0:VIEW], tall[VIEW + 50:2 * VIEW + 50]) is None, "frames that share no rows must not stitch"

out = stitch(frames)
assert len(out) == H, f"stitched {len(out)} rows, want {H}"
assert out == tall, "the stitch must equal the original page"

# Overlay scrollbar: the right-hand edge changes between frames, the rest still matches.
bar = lambda rows, on: [r[:-24] + (bytes([90, 90, 90]) if on else r[-3:]) * 8 for r in rows]
assert shift(bar(tall[0:VIEW], False), bar(tall[80:80 + VIEW], True)) == 80

# The PNG decodes back to the same rows (filter 0 on every row).
blob = png(out, W)
assert blob[:8] == b"\x89PNG\r\n\x1a\n"
w, h = struct.unpack(">II", blob[16:24])
idat = blob.index(b"IDAT")
n = struct.unpack(">I", blob[idat - 4:idat])[0]
raw = zlib.decompress(blob[idat + 4:idat + 4 + n])
assert (w, h) == (W, H)
assert [raw[i * (W * 3 + 1) + 1:(i + 1) * (W * 3 + 1)] for i in range(H)] == tall

# grim's PPM is read back row by row.
ppm = b"P6\n%d %d\n255\n" % (W, 3) + b"".join(tall[:3])
assert rows_of(ppm) == (W, 3, tall[:3])

print("scrollshot ok:", len(frames), "frames ->", len(out), "rows")
