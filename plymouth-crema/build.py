#!/usr/bin/env python3
"""crema boot splash: a Plymouth script theme where the first shot of the day is pulled while the
system boots. Drops fall from a portafilter spout into a glass that fills with the boot progress.
Espresso palette (DESIGN.md), cel-shaded, drawn in code; no text.

    python3 build.py <theme dir>      # needs rsvg-convert (librsvg) on PATH
    python3 build.py --wallpaper <out.png>   # the Limine boot menu's backdrop, the same glass full

The theme dir is where the files end up (…/share/plymouth/themes/crema); its absolute path goes into
crema.plymouth, which NixOS rewrites when it copies the theme into the initrd.
"""
import os, subprocess, sys

OUT = sys.argv[1]
SCALE = 2  # px per design unit; the script scales to the screen
LEVELS = 24  # glass frames, empty to full

# espresso palette
BG = "#1c1410"
INK = "#ebdfcc"
INK_SOFT = "#cdb9a0"
INK_FAINT = "#9a8068"
RAISED = "#30231b"
LIQUID = "#7a4a24"
LIQUID_SHADE = "#5c3518"
CREMA = "#c48a4f"
FOAM = "#e8cfa8"
BRASS = "#d9a877"


def render(name, w, h, body):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>'
    subprocess.run(["rsvg-convert", "-w", str(w * SCALE), "-h", str(h * SCALE), "-o", os.path.join(OUT, name)],
                   input=svg.encode(), check=True)


# ---- the glass on its saucer: 200 x 230 units ----
TOP, FLOOR, BASE = 40, 192, 206  # rim, inside bottom, outside bottom
FULL = 58                         # highest the coffee gets

def wall(y, inset=0):
    """Left wall x at height y; the glass widens a little towards the rim."""
    return 40 + (BASE - y) * 10 / (BASE - TOP) + inset

def trapezoid(y0, y1, inset):
    return (f"M{wall(y0, inset):.2f} {y0} L{200 - wall(y0, inset):.2f} {y0} "
            f"L{200 - wall(y1, inset):.2f} {y1} L{wall(y1, inset):.2f} {y1} Z")

def glass(level):
    out = (f'<ellipse cx="100" cy="216" rx="92" ry="12" fill="{INK_FAINT}"/>'
           f'<ellipse cx="100" cy="211" rx="92" ry="11" fill="{INK_SOFT}"/>'
           f'<ellipse cx="100" cy="209" rx="60" ry="5" fill="{INK_FAINT}"/>'
           f'<path d="{trapezoid(TOP, FLOOR, 6)}" fill="{INK}" fill-opacity="0.07"/>')
    if level > 0:
        y = FLOOR - level * (FLOOR - FULL)
        mid = 100 + (200 - 2 * wall(y, 6)) * 0.18  # the shaded third starts here
        out += f'<path d="{trapezoid(y, FLOOR, 6)}" fill="{LIQUID}"/>'
        out += (f'<path d="M{mid:.2f} {y:.2f} L{200 - wall(y, 6):.2f} {y:.2f} L{200 - wall(FLOOR, 6):.2f} {FLOOR} '
                f'L{mid + 4:.2f} {FLOOR} Z" fill="{LIQUID_SHADE}"/>')
        band = min(10, FLOOR - y)
        out += f'<path d="{trapezoid(y, y + band, 6)}" fill="{CREMA}"/>'
        out += f'<path d="{trapezoid(y, y + min(3, band), 6)}" fill="{FOAM}"/>'
    out += f'<path d="{trapezoid(FLOOR, BASE, 0)}" fill="{INK}" fill-opacity="0.24"/>'
    out += f'<path d="M{wall(52) + 10:.2f} 52 l8 0 l3 128 l-8 0 Z" fill="{INK}" fill-opacity="0.26"/>'
    out += (f'<path d="{trapezoid(TOP, BASE, 0)}" fill="none" stroke="{INK}" stroke-width="3.2" '
            'stroke-linejoin="round"/>')
    out += f'<path d="M{wall(TOP) - 1:.2f} {TOP} H{201 - wall(TOP):.2f}" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
    return out


# ---- the spout above it: 140 x 70 units, nozzle tips at x 53 and 87, y 64 ----
SPOUT = (f'<g stroke="{INK_FAINT}" stroke-width="2.4" stroke-linejoin="round">'
         f'<path d="M4 10 H34 V20 H6 Q2 20 2 15 Q2 10 4 10 Z" fill="{RAISED}"/>'
         f'<rect x="30" y="2" width="80" height="28" rx="6" fill="{RAISED}"/>'
         f'<rect x="62" y="30" width="16" height="12" fill="{RAISED}"/>'
         f'<rect x="46" y="42" width="48" height="8" rx="3" fill="{RAISED}"/>'
         f'<path d="M48 50 H58 V60 Q58 64 53 64 Q48 64 48 60 Z" fill="{RAISED}"/>'
         f'<path d="M82 50 H92 V60 Q92 64 87 64 Q82 64 82 60 Z" fill="{RAISED}"/></g>'
         f'<rect x="34" y="6" width="72" height="5" rx="2" fill="{BRASS}"/>')

# ---- one drop: 12 x 18 units ----
DROP = (f'<path d="M6 0 Q12 9 12 12 A6 6 0 0 1 0 12 Q0 9 6 0 Z" fill="{LIQUID}"/>'
        f'<ellipse cx="4" cy="12" rx="1.6" ry="2.2" fill="{FOAM}" fill-opacity="0.55"/>')


SCRIPT = r"""# crema boot splash (built by plymouth-crema/build.py): a shot pulled into a glass.
Window.SetBackgroundTopColor(%(bg)s);
Window.SetBackgroundBottomColor(%(bg)s);

W = Window.GetWidth();
H = Window.GetHeight();
u = H * 0.3 / 230;                       # px per design unit: the glass is 30%% of the screen tall
cx = W / 2;
top = H / 2 - 160 * u;                   # spout, a gap, then the glass: 320 units tall in all

i = 0;
while (i < %(levels)d) {
    frames[i] = Image("glass-" + i + ".png").Scale(200 * u, 230 * u);
    i = i + 1;
}
glass = Sprite(frames[0]);
glass.SetPosition(cx - 100 * u, top + 90 * u, 2);

spout = Sprite(Image("spout.png").Scale(140 * u, 70 * u));
spout.SetPosition(cx - 70 * u, top, 3);

drop = Image("drop.png").Scale(12 * u, 18 * u);
drops[0] = Sprite(drop);
drops[1] = Sprite(drop);
drops[0].SetZ(1);
drops[1].SetZ(1);
tipx[0] = cx - 17 * u - 6 * u;
tipx[1] = cx + 17 * u - 6 * u;

target = 0;
level = 0;
shown = 0;
t = 0;
closing = Plymouth.GetMode() == "shutdown" || Plymouth.GetMode() == "reboot";
if (closing) {
    target = 1;
    level = 1;
}

fun progress(duration, p) {
    if (p > global.target) global.target = p;
}
Plymouth.SetBootProgressFunction(progress);

fun refresh() {
    global.t = global.t + 1 / 50;
    global.level = global.level + (global.target - global.level) * 0.08;
    f = Math.Int(global.level * (%(levels)d - 1) + 0.5);
    if (f != global.shown) {
        global.shown = f;
        glass.SetImage(frames[f]);
    }
    # the coffee surface, in screen px; a drop that reaches it is gone
    surface = top + 90 * u + (%(floor)d - global.level * %(span)d) * u;
    k = 0;
    while (k < 2) {
        period = 0.62;
        s = global.t + k * period / 2;
        s = s - Math.Int(s / period) * period;
        y = top + 60 * u + 0.5 * 2.4 * H * s * s;
        drops[k].SetX(tipx[k]);
        drops[k].SetY(y);
        if (y + 14 * u > surface || closing) drops[k].SetOpacity(0);
        else drops[k].SetOpacity(1);
        k = k + 1;
    }
}
Plymouth.SetRefreshFunction(refresh);
"""


def main():
    os.makedirs(OUT, exist_ok=True)
    for i in range(LEVELS):
        render(f"glass-{i}.png", 200, 230, glass(i / (LEVELS - 1)))
    render("spout.png", 140, 70, SPOUT)
    render("drop.png", 12, 18, DROP)
    rgb = ", ".join(f"{int(BG[j:j + 2], 16) / 255:.4f}" for j in (1, 3, 5))
    with open(os.path.join(OUT, "crema.script"), "w") as f:
        f.write(SCRIPT % dict(bg=rgb, levels=LEVELS, floor=FLOOR, span=FLOOR - FULL))
    with open(os.path.join(OUT, "crema.plymouth"), "w") as f:
        f.write("[Plymouth Theme]\nName=crema\nDescription=The first shot of the day, pulled while the system boots\n"
                f"ModuleName=script\n\n[script]\nImageDir={OUT}\nScriptFile={OUT}/crema.script\n")


def wallpaper(path):
    """The boot menu behind Limine's text: the espresso surface, a warm glow rising from below, and the glass,
    full, steaming on its saucer at the bottom, out of the way of the menu."""
    w, h, k = 1920, 1200, 1.3
    gx, gy = w / 2 - 100 * k, h - 40 - 230 * k
    steam = "".join(
        f'<path d="M{x} {gy + 20} c-14 -30 14 -50 0 -80 c-14 -30 14 -50 0 -80" fill="none" stroke="{INK_FAINT}" '
        f'stroke-width="5" stroke-linecap="round" stroke-opacity="{o}"/>'
        for x, o in ((w / 2 - 34, 0.32), (w / 2, 0.45), (w / 2 + 34, 0.32)))
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'
           f'<defs><radialGradient id="glow" cx="{w / 2}" cy="{h + 120}" r="{h * 0.8}" gradientUnits="userSpaceOnUse">'
           f'<stop offset="0" stop-color="{RAISED}"/><stop offset="1" stop-color="{BG}"/></radialGradient></defs>'
           f'<rect width="{w}" height="{h}" fill="url(#glow)"/>{steam}'
           f'<g transform="translate({gx} {gy}) scale({k})">{glass(1)}</g></svg>')
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), "-o", path], input=svg.encode(), check=True)


if OUT == "--wallpaper":
    wallpaper(sys.argv[2])
else:
    main()
