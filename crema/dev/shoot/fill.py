#!/usr/bin/env python3
"""fill.py <outroot>: shoot only the (look, kind) cells COVERAGE.md still misses, each with the recipe the pass that
makes that kind uses (full.sh, extras.sh, signs.sh), one shell per look and mode, into <outroot>/<look>/. Run sheet.py
and coverage.py after. Uses the caller's SHOT/DEV slot."""
import os, subprocess, sys

H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(H))
import coverage  # noqa: E402

SIGNS = {"windows": ">", "clip": ";", "shell": "!", "web": "?", "pantry": "/", "nix": "+", "walls": "#", "orders": "@",
         "translate": "=", "photos": "*"}
TYPED = {"sum": "12*7+5", "setting": "bluetooth", "empty": "zqxjv"}


def recipe(kind):
    """IPC steps that leave the kind on screen, and the window whose parts it keeps"""
    w, _, page = kind.partition(".")
    if w == "office":
        return (["toggle", "control"] if not page else ["page", f"control|{page}"]) + ["wait", "5" if not page else ("5" if page == "office" else "3"), "keep", f"office:{kind}", "close", "-", "wait", "1"], "control"
    if w == "club":
        return ["club", page, "wait", "3", "keep", f"club:{kind}", "close", "-", "wait", "1"], "club"
    if w == "settings":
        return ["settings", page, "wait", "3", "keep", f"settings:{kind}", "close", "-", "wait", "1"], "settings"
    if w == "launcher":
        if not page:
            return ["toggle", "launcher", "wait", "5", "keep", "launcher:launcher", "close", "-", "wait", "1"], "launcher"  # first in a session: the shell may still be settling
        return ["sign", SIGNS.get(page) or TYPED[page], "wait", "3", "keep", f"launcher:{kind}", "close", "-", "wait", "1"], "launcher"
    if w == "notif":
        return ["notify", "Build finished|nixos-rebuild switched to generation 412", "wait", "5", "keep", "notif:notif"], "notifs"
    if w == "osd":
        return ["scale", "true", "wait", "1", "scale", "false", "wait", "0", "keep", "osd:osd", "wait", "1"], "osd"
    if w == "guide":
        return ["guide", "start", "wait", "3", "keep", "guide:guide", "close", "-", "wait", "1"], "guide"
    if w == "catplace":
        return ["cat", "-", "wait", "3", "keep", "catplace:catplace", "cat", "-", "wait", "2"], "catplace,bar"
    if w == "lock":
        return ["lock", "-", "wait", "8", "keep", "lock:lock"], "lock"  # the probe writes ~6 s after the lock (its fade, then a 1.5 s beat)
    if w == "rail":  # needs FAKE_RAIL=1 (prep.py): four made-up windows, shown 6 s after start
        return ["wait", "10", "keep", "rail:rail"], "rail"
    if w == "bar":
        return ["wait", "3", "keep", "bar:bar"], "bar"
    return ["toggle", w, "wait", "3", "keep", f"{w}:{w}", "close", "-", "wait", "1"], w


def main(out):
    looks, (rows, _), ev = coverage.looks(), coverage.rows(), coverage.evidence()
    want = {}
    for _, kinds, _ in rows:
        for k in kinds:
            if k == "cursor":
                continue
            for l in looks:
                if not all((l, k, m) in ev for m in ("latte", "espresso")):
                    want.setdefault(l, set()).add(k)
    print(sum(len(v) for v in want.values()), "cells in", len(want), "looks", flush=True)
    only = set(os.environ.get("LOOKS", "").split())  # LOOKS="a b": just these looks
    if only:
        want = {l: k for l, k in want.items() if l in only}
    shot = os.environ.get("SHOT", "/tmp/crema-shots")
    for look, kinds in sorted(want.items()):
        steps, parts = [], set()
        for k in sorted(kinds, key=lambda k: (k == "lock", k)):  # the lock last: it stays up
            s, p = recipe(k)
            steps += s
            parts.update(p.split(","))
        for k in kinds:  # a grab that misses must leave a gap, not last run's picture
            for m in ("latte", "espresso"):
                f = os.path.join(out, look, f"{k}-{m}.png")
                if os.path.exists(f):
                    os.remove(f)
        subprocess.run(["rm", "-rf", shot + "/parts", shot + "/kept"])
        subprocess.run(["python3", H + "/prep.py"], check=True)
        lid = "" if look == "house" else look
        for light in (False, True):
            subprocess.run(["bash", H + "/shoot.sh", ",".join(sorted(parts | {"bar"})), "1"] + (["theme", "-"] if light else [])
                           + ["pref", f'cafeTheme|"{lid}"', "wait", "3"] + steps, capture_output=True)
        subprocess.run(["rm", "-rf", shot + "/parts"])
        if os.path.isdir(shot + "/kept"):
            os.rename(shot + "/kept", shot + "/parts")
        env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
        subprocess.run(["bash", H + "/compose.sh", os.path.join(out, look)], env=env, capture_output=True)
        print(look, len(kinds), "kinds", flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
