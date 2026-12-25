#!/usr/bin/env python3
"""Make each crema look's wallpaper at phone size for the Android launcher.

For every theme's first pick in ~/.config/crema/theme-walls.json:
  video -> <theme>.mp4 (portrait 1080x2424 centre crop, no audio, <= 20 s, H.264) + <theme>.jpg (first frame)
  scene -> <theme>.jpg rendered by linux-wallpaperengine in a hidden Xvfb screen at 1080x2424
  web   -> <theme>.jpg from the workshop preview
The phone adds slow drift to stills and applies the look's colour grade itself.
Output: ~/.cache/crema/phone-walls/ plus manifest.json {theme: {id, kind, jpg, mp4?, sha256}}.
A theme whose entry has kind "user" (the user's own picture, no id, no mp4) is left alone.
Workshop art is third-party: this cache is never committed.

Usage: phone-walls.py [theme ...]   (no args = all themes; existing files are kept unless --force)
"""
import hashlib, json, os, shutil, subprocess, sys, time

HOME = os.path.expanduser("~")
WS = HOME + "/.local/share/Steam/steamapps/workshop/content/431960"
OUT = HOME + "/.cache/crema/phone-walls"
W, H = 1080, 2424
# Where the subject sits across the landscape wallpaper (0 = left edge, 1 = right), picked by eye from
# the laptop renders. A pair (x, span) shows `span` of the width instead, full phone width, over a
# blurred fill: for subjects too wide for a portrait crop. Unlisted looks are cut from the centre.
FOCUS = {"balloonhouse": 0.12, "bathhouse": 0.82, "blueblur": 0.40, "breakfast": 0.80,
         "fluxtime": 0.72, "house": 0.74, "forestspirit": 0.72, "lavender": 0.32, "lightcycle": 0.63, "littlechef": 0.85,
         "mushroomkingdom": 0.72, "neonrain": (0.26, 0.52), "papercompany": (0.53, 0.5), "orangecouch": (0.5, 1.0), "policebox": 0.42, "pride": 0.2,
         "reef": 0.8, "trashplanet": (0.47, 0.62), "wayfinder": 0.85}
WIDE = (H * 16 // 9) // 2 * 2  # landscape render width at phone height
ENV = {k: v for k, v in os.environ.items() if k not in ("LD_LIBRARY_PATH", "WAYLAND_DISPLAY")}


def frame(focus):
    """ffmpeg filter: any landscape frame -> W x H portrait, per FOCUS."""
    fill = f"scale=-2:{H}:flags=lanczos"
    if focus is None:
        return f"{fill},crop={W}:{H}"
    if not isinstance(focus, tuple):
        return f"{fill},crop={W}:{H}:'min(max({focus}*iw-{W // 2},0),iw-{W})':0"
    x, span = focus
    # the fill is the shown part shrunk to 8x16 and blown up: its colours run on above and below, no shapes
    return (f"crop='iw*{span}':ih:'min(max({x}*iw-iw*{span}/2,0),iw-iw*{span})':0,split[a][b];"
            f"[a]scale=8:16:flags=area,scale={W}:{H}:flags=bicubic,gblur=sigma=30,eq=brightness=-0.1[bg];"
            f"[b]scale={W}:-2:flags=lanczos,format=rgba,"  # fade the band's top and bottom 140 px into the fill
            f"geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1,min(Y,H-1-Y)/140)'[fg];"
            f"[bg]{'drawbox=c=black:t=fill' if span >= 1 else 'null'}[bg2];[bg2][fg]overlay=0:(H-h)/2,format=yuv420p")


def sh(*cmd, **kw):
    return subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **kw)


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def video(src, mp4, jpg, focus=None):
    sh("nice", "-n", "19", "ffmpeg", "-y", "-i", src, "-t", "20", "-an", "-vf", frame(focus) + ",fps=30",
       "-c:v", "libx264", "-profile:v", "high", "-crf", "28", "-maxrate", "1200k", "-bufsize", "2400k", "-preset", "slow", "-pix_fmt", "yuv420p",
       "-movflags", "+faststart", mp4)
    sh("ffmpeg", "-y", "-i", mp4, "-frames:v", "1", "-q:v", "3", jpg)


def still(src, jpg, focus=None):
    # animated previews often fade in from black: take the frame a third of the way in (as the selector does)
    n = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
                        "stream=nb_read_frames", "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip()
    pick = int(n) // 3 if n.isdigit() else 0
    sh("ffmpeg", "-y", "-i", src, "-vf", f"select=eq(n\\,{pick}),{frame(focus)}", "-frames:v", "1", "-q:v", "3", jpg)


def scene(wid, jpg, display, focus=None):
    png = jpg[:-4] + ".png"
    w, h = (W, H) if focus is None else (WIDE, H)
    # shortcut: software GL in Xvfb, ~20-40 s and several cores per scene; fine for 39 one-off renders
    p = subprocess.Popen(["nice", "-n", "19", "linux-wallpaperengine", "--silent", "--fps", "30",
                          "--window", f"0x0x{w}x{h}", "--scaling", "fill", "--screenshot", png,
                          "--screenshot-delay", "60", wid],
                         env={**ENV, "DISPLAY": display, "XDG_SESSION_TYPE": "x11"},
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(90):  # the player keeps running after the shot: stop it once the file is complete
        time.sleep(1)
        if os.path.exists(png) and os.path.getsize(png) > 0:
            time.sleep(1)
            break
    p.terminate(); p.wait()
    if not os.path.exists(png):
        return False
    vf = "null" if focus is None else frame(focus)
    sh("ffmpeg", "-y", "-i", png, "-vf", vf, "-q:v", "3", jpg)
    os.remove(png)
    return True


def main(argv):
    force = "--force" in argv
    want = [a for a in argv if not a.startswith("--")]
    os.makedirs(OUT, exist_ok=True)
    walls = json.load(open(HOME + "/.config/crema/theme-walls.json"))
    mpath = OUT + "/manifest.json"
    manifest = json.load(open(mpath)) if os.path.exists(mpath) else {}
    xvfb, display = None, ":97"
    try:
        for theme, ids in walls.items():
            if want and theme not in want or not ids or manifest.get(theme, {}).get("kind") == "user":
                continue  # a "user" entry is the user's own picture, placed by hand: never replaced, not even with --force
            wid = ids[0]
            d = os.path.join(WS, wid)
            proj = json.load(open(d + "/project.json"))
            kind = proj.get("type", "").lower()
            jpg, mp4 = f"{OUT}/{theme}.jpg", f"{OUT}/{theme}.mp4"
            if not force and manifest.get(theme, {}).get("id") == wid and os.path.exists(jpg):
                continue
            for f in (jpg, mp4):
                if os.path.exists(f):
                    os.remove(f)
            ok = True
            if kind == "video":
                video(os.path.join(d, proj["file"]), mp4, jpg, FOCUS.get(theme))
            elif kind == "scene":
                if xvfb is None:
                    xvfb = subprocess.Popen(["Xvfb", display, "-screen", "0", f"{WIDE}x{H}x24"],
                                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    time.sleep(2)
                ok = scene(wid, jpg, display, FOCUS.get(theme))
            if kind == "web" or not ok:  # web pages and failed scenes fall back to the workshop preview
                still(os.path.join(d, proj.get("preview", "preview.jpg")), jpg, FOCUS.get(theme))
                kind = kind if ok else kind + "-preview"
            entry = {"id": wid, "kind": kind, "jpg": os.path.basename(jpg), "sha256": sha(jpg)}
            if os.path.exists(mp4):
                entry |= {"mp4": os.path.basename(mp4), "mp4_sha256": sha(mp4)}
            manifest[theme] = entry
            json.dump(manifest, open(mpath + ".tmp", "w"), indent=1)
            os.replace(mpath + ".tmp", mpath)
            print(theme, kind, *(f"{os.path.getsize(f) // 1024} KB" for f in (jpg, mp4) if os.path.exists(f)), flush=True)
    finally:
        if xvfb:
            xvfb.terminate()
    for theme, e in manifest.items():  # self-check: every listed file exists and matches its hash
        assert sha(f"{OUT}/{e['jpg']}") == e["sha256"], theme
        assert "mp4" not in e or sha(f"{OUT}/{e['mp4']}") == e["mp4_sha256"], theme


if __name__ == "__main__":
    main(sys.argv[1:])
