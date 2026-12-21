#!/usr/bin/env python3
"""filmstrip.py <filmdir> <window> <out.webp>: filmprobe.qml's frames (<window>-<ms>-<WxH>-<i>+<x>+<y>.png) composed per
grab, cropped to the box every frame shares, identical neighbours dropped, laid out in time order with "+ms" labels."""
import collections, hashlib, os, re, subprocess, sys, tempfile

env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}


def main(src, window, out):
    pat = re.compile(rf"^{re.escape(window)}-(\d+)-(\d+)x(\d+)-(\d+)\+(-?\d+)\+(-?\d+)\.png$")
    grabs = collections.defaultdict(list)
    size = None
    for f in os.listdir(src):
        m = pat.match(f)
        if m:
            t, w, h, i, x, y = map(int, m.groups())
            grabs[t].append((i, x, y, os.path.join(src, f)))
            size = (w, min(h, 1200))
    if not grabs:
        sys.exit(f"no frames for {window} in {src}")
    with tempfile.TemporaryDirectory() as tmp:
        frames, last, t0 = [], None, None
        for t in sorted(grabs):
            args = []
            for i, x, y, p in sorted(grabs[t]):
                args += [p, "-geometry", f"+{x}+{y}", "-composite"]
            f = os.path.join(tmp, f"{t}.png")
            if subprocess.run(["magick", "-size", f"{size[0]}x{size[1]}", "xc:#3a3532", *args, f], env=env, capture_output=True).returncode:
                continue  # a frame caught half-written: skip it
            h = hashlib.md5(subprocess.run(["magick", f, "-depth", "8", "rgb:-"], env=env, capture_output=True).stdout).hexdigest()
            if h == last:
                continue
            last = h
            t0 = t if t0 is None else t0
            frames.append((t - t0, f))
        frames = frames[:36]
        # the box every frame shares: the union of each frame's trimmed content
        boxes = []
        for _, f in frames:
            g = subprocess.run(["magick", f, "-fuzz", "2%", "-format", "%@", "info:"], env=env, capture_output=True, text=True).stdout
            m = re.match(r"(\d+)x(\d+)\+(\d+)\+(\d+)", g)
            if m:
                w, h, x, y = map(int, m.groups())
                boxes.append((x, y, x + w, y + h))
        x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
        x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
        tiles = []
        for ms, f in frames:
            c = f + ".c.png"
            subprocess.run(["magick", f, "-crop", f"{x1 - x0}x{y1 - y0}+{x0}+{y0}", "+repage", "-resize", "360x360>", c], env=env, check=True)
            tiles += ["-label", f"+{ms} ms", c]
        subprocess.run(["magick", "montage", *tiles, "-tile", "8x", "-geometry", "+4+4", "-background", "#2a2622",
                        "-fill", "#efe6d6", "-pointsize", "13", "-quality", "70", out], env=env, check=True)
    print(f"{out}: {len(frames)} frames")


if __name__ == "__main__":
    main(*sys.argv[1:4])
