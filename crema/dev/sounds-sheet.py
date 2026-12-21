#!/usr/bin/env python3
"""Proof for crema's sounds: dev/shots/review/q20/sounds.md (each sound, when it plays, length, peak, RMS) and
sounds-waves.webp (one row per family, one waveform per sound, 1.5 s a cell). Needs rsvg-convert and magick."""
import glob, math, os, re, struct, subprocess, tempfile, wave

H = os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.dirname(H))
R = "dev/shots/review/q20"
when = {"notification": "a notification arrives", "dismiss": "a ticket is dismissed", "lock": "the screen locks", "unlock": "the screen unlocks",
        "bell": "the counter's service bell", "quest": "a quest or achievement is done", "timer": "the brew timer ends", "error": "a wrong password",
        "plug": "the charger is plugged in", "shot": "a screenshot", "tick": "a volume or brightness step", "low": "battery low",
        "usb-in": "a USB device plugged in", "usb-out": "a USB device removed",
        "purr": "while the cat is stroked (re-plays every 2.2 s, fades out when you stop)",
        "meow": "the cat brings a gift, bangs the post for a treat, or wants its put-away toys",
        "chirp": "the cat catches a flung toy or the mouse", "click": "a panel (launcher, session, control centre …) opens or closes",
        "whoosh": "a workspace switch", "login": "once a login, when the shell first starts",
        "goodbye": "shut down, restart, log out or suspend from the session menu"}
new = {"purr", "meow", "chirp", "click", "whoosh", "login", "goodbye"}
fam = {"blip": "square-wave arpeggios, no tails", "synth": "soft detuned pads that bend", "spooky": "low organ minor thirds, wavering",
       "chime": "bright glassy chimes, long tails", "wood": "a round, dry marimba", "bubble": "bloops rising like air through water",
       "toy": "pops and springy boings"}


def load(f):
    w = wave.open(f); n = w.getnframes()
    return [x / 32767 for x in struct.unpack("<%dh" % n, w.readframes(n))]


def stats(d):
    return f"{len(d) / 44100:.2f} s | {max(map(abs, d)):.2f} | {math.sqrt(sum(x * x for x in d) / len(d)):.3f}"


md = ["# crema sounds (Queue 20.3)", "",
      "All synthesised by `crema/dev/make-sounds.py` from sine partials, envelopes and seeded noise; no samples. Peak is the loudest sample (full scale 1.0); RMS is the average loudness, which the world families match to the house sound of the same name. `Sounds.play` mutes everything with the Sounds toggle off or in Do not disturb, and rate-limits each sound (`Sounds.gaps`).", "",
      "## House set (and every sound a family has no take on)", "", "| sound | when it plays | length | peak | RMS | new |", "|---|---|---|---|---|---|"]
for f in sorted(glob.glob("assets/sounds/*.wav")):
    n = os.path.basename(f)[:-4]
    md.append(f"| {n} | {when.get(n, '')} | {stats(load(f))} | {'yes' if n in new else ''} |")
src = open("theme/Themes.js").read()
md += ["", "## World families", "", "Each plays its own notification, lock, unlock, dismiss, bell, quest, click and whoosh; a world's family is `soundOf()` in `theme/Themes.js`.", "",
       "| family | worlds | character |", "|---|---|---|"]
for k, v in fam.items():
    md.append(f"| {k} | {re.search(k + r': \[([^\]]*)\]', src).group(1).replace(chr(34), '')} | {v} |")
md += ["", "| family / sound | length | peak | RMS |", "|---|---|---|---|"]
for f in sorted(glob.glob("assets/sounds/*/*.wav")):
    md.append(f"| {f[14:-4]} | {stats(load(f))} |")
open(R + "/sounds.md", "w").write("\n".join(md) + "\n")

names = ["notification", "lock", "unlock", "dismiss", "bell", "quest", "click", "whoosh"]
rows = [("house", [f"assets/sounds/{n}.wav" for n in names])] + [(k, [f"assets/sounds/{k}/{n}.wav" for n in names]) for k in fam] \
    + [("house · new", [f"assets/sounds/{n}.wav" for n in ["purr", "meow", "chirp", "login", "goodbye"]])]
W, Hc, PAD, LAB = 200, 70, 8, 110
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{LAB + len(names) * (W + PAD)}" height="{40 + len(rows) * (Hc + PAD + 16)}"><rect width="100%" height="100%" fill="#1d1915"/>',
       '<text x="8" y="22" fill="#e8dcc8" font-family="sans-serif" font-size="14">crema sounds · each cell 1.5 s wide · amplitude to full scale</text>']
for r, (lab, fs) in enumerate(rows):
    y0 = 40 + r * (Hc + PAD + 16)
    svg.append(f'<text x="8" y="{y0 + Hc / 2 + 5}" fill="#e8dcc8" font-family="sans-serif" font-size="13">{lab}</text>')
    for c, f in enumerate(fs):
        x0 = LAB + c * (W + PAD); d = load(f)
        svg.append(f'<rect x="{x0}" y="{y0}" width="{W}" height="{Hc}" fill="#2a241e" rx="3"/><line x1="{x0}" y1="{y0 + Hc / 2}" x2="{x0 + W}" y2="{y0 + Hc / 2}" stroke="#4a4036"/>')
        pts = []
        for px in range(W):
            seg = d[int(px * 1.5 * 44100 / W):int((px + 1) * 1.5 * 44100 / W)]
            if not seg:
                break
            pts.append((x0 + px, max(map(abs, seg))))
        if pts:
            svg.append('<path fill="#d9a066" d="M' + " L".join(f"{x},{y0 + Hc / 2 - m * Hc / 2:.1f}" for x, m in pts) + " L"
                       + " L".join(f"{x},{y0 + Hc / 2 + m * Hc / 2:.1f}" for x, m in reversed(pts)) + 'Z"/>')
        svg.append(f'<text x="{x0 + 4}" y="{y0 + Hc + 13}" fill="#b8a890" font-family="sans-serif" font-size="11">{os.path.basename(f)[:-4]} · {len(d) / 44100:.2f}s · {max(map(abs, d)):.2f}</text>')
svg.append("</svg>")
tmp = tempfile.mkdtemp()
open(tmp + "/w.svg", "w").write("\n".join(svg))
env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
subprocess.run(["rsvg-convert", tmp + "/w.svg", "-o", tmp + "/w.png"], env=env, check=True)
subprocess.run(["magick", tmp + "/w.png", "-quality", "85", R + "/sounds-waves.webp"], env=env, check=True)
print("wrote", R + "/sounds.md", R + "/sounds-waves.webp")
