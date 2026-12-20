#!/usr/bin/env python3
"""beforeafter.py <out.webp> <title> <before-root> <after-root> <look/kind-mode[@WxH+X+Y]>...
One sheet with a before | after pair per item, each cropped to the given box (default: the window, trimmed), labelled.
A root holds <look>/<kind>-<mode>.png; the look "house" may live at the root itself (batch.sh with the id "")."""
import os, subprocess, sys, tempfile

env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}


def find(root, look, name):
    for p in (os.path.join(root, look, name), os.path.join(root, name) if look == "house" else ""):
        if p and os.path.exists(p):
            return p
    return None


def main(out, title, before, after, items):
    with tempfile.TemporaryDirectory() as tmp:
        rows = []
        for n, item in enumerate(items):
            spec, _, box = item.partition("@")
            look, name = spec.split("/")
            pair = []
            for side, root in (("before", before), ("after", after)):
                src = find(root, look, name + ".png")
                t = os.path.join(tmp, f"{n}-{side}.png")
                if not src:
                    subprocess.run(["magick", "-size", "300x80", "xc:#888", t], env=env, check=True)
                else:
                    crop = ["-crop", box, "+repage"] if box else ["-trim", "+repage"]
                    subprocess.run(["magick", src, *crop, "-resize", "760x900>", t], env=env, check=True)
                pair += ["-label", f"{look} {name}: {side}", t]
            row = os.path.join(tmp, f"row{n}.png")
            subprocess.run(["magick", "montage", *pair, "-tile", "2x", "-geometry", "+10+10", "-background", "#2a2622",
                            "-fill", "#efe6d6", "-pointsize", "15", row], env=env, check=True)
            rows.append(row)
        subprocess.run(["magick", *rows, "-background", "#2a2622", "-gravity", "center", "-append",
                        "-gravity", "north", "-splice", "0x40", "-fill", "#efe6d6", "-pointsize", "22",
                        "-annotate", "+0+10", title, "-quality", "72", out], env=env, check=True)
    print(out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:])
