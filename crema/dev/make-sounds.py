#!/usr/bin/env python3
"""Synthesises crema's sounds into crema/assets/sounds (16-bit mono WAV). Standard library only.

Run from anywhere: python3 crema/dev/make-sounds.py. Every sound is made here from sine partials and envelopes,
so nothing third-party ships with the shell.
"""
import math
import os
import struct
import wave

RATE = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "sounds")


def tone(freq, dur, partials=((1, 1),), decay=6.0, attack=0.004, start=0.0, glide=0.0):
    """A struck tone: partials as (ratio, gain), exponential decay; glide bends the pitch by that ratio over dur."""
    n = int(dur * RATE)
    out = [0.0] * int((start + dur) * RATE + 1)
    phases = [0.0] * len(partials)
    for i in range(n):
        t = i / RATE
        env = min(1.0, t / attack) * math.exp(-decay * t)
        f = freq * (1 + glide * t / dur)
        s = 0.0
        for k, (ratio, gain) in enumerate(partials):
            phases[k] += 2 * math.pi * f * ratio / RATE
            # higher partials die faster, like metal and glass
            s += gain * math.sin(phases[k]) * math.exp(-decay * (ratio - 1) * 0.35 * t)
        out[int(start * RATE) + i] += s * env
    return out


def mix(*parts):
    n = max(len(p) for p in parts)
    return [sum(p[i] for p in parts if i < len(p)) for i in range(n)]


def write(name, samples, peak=0.7):
    top = max(abs(s) for s in samples) or 1
    fade = int(0.01 * RATE)  # no click at the end
    data = bytearray()
    for i, s in enumerate(samples):
        g = min(1.0, (len(samples) - i) / fade)
        data += struct.pack("<h", int(32767 * peak * g * s / top))
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(bytes(data))


glass = ((1, 1), (2.76, 0.35), (5.4, 0.12))  # a cup's clink: inharmonic overtones
bell = ((1, 1), (2.32, 0.5), (4.25, 0.25), (6.63, 0.12), (1.003, 0.6))  # the last one beats against the first

os.makedirs(OUT, exist_ok=True)

# unlock: two soft rising notes, the shutter going up
write("unlock", mix(tone(659.3, 0.35, glass, decay=9), tone(987.8, 0.45, glass, decay=7, start=0.09)))
# notification: one clink of a spoon on a cup
write("notification", tone(1568, 0.4, glass, decay=12), peak=0.55)
# timer done: three bright chimes, up the chord
write("timer", mix(*(tone(f, 0.9, bell, decay=4.5, start=i * 0.16) for i, f in enumerate((1046.5, 1318.5, 1568)))))
# error: a low, short, falling double knock, never harsh
write("error", mix(tone(311, 0.16, ((1, 1), (2, 0.2)), decay=22, glide=-0.12),
                   tone(262, 0.22, ((1, 1), (2, 0.2)), decay=18, start=0.13, glide=-0.12)), peak=0.6)
# charger plugged in: a rising pour, a short drop of liquid
write("plug", tone(330, 0.28, ((1, 1), (2, 0.15)), decay=9, attack=0.01, glide=1.2), peak=0.55)
# the counter's service bell: a bright ding with a long tail
write("bell", tone(2093, 1.3, bell, decay=3.2, attack=0.002), peak=0.6)

# Queue 3: all short (< 250 ms) and quieter, except the battery alert.
wood = ((1, 1), (1.58, 0.3), (2.43, 0.15))  # a light knock on a wooden counter
# lock: the unlock's two notes falling, the shutter coming down
write("lock", mix(tone(987.8, 0.14, glass, decay=22), tone(659.3, 0.16, glass, decay=20, start=0.07)), peak=0.45)
# screenshot: two dry clicks, a camera's shutter
write("shot", mix(tone(2400, 0.04, glass, decay=110, attack=0.001), tone(1900, 0.06, glass, decay=90, attack=0.001, start=0.06)), peak=0.4)
# volume / brightness step: one tiny wooden tick
write("tick", tone(1760, 0.035, wood, decay=140, attack=0.001), peak=0.3)
# notification dismissed: a soft falling blip, the ticket off the spike
write("dismiss", tone(880, 0.12, wood, decay=30, glide=-0.35), peak=0.35)
# quest or achievement done: two quick bright notes up a fifth
write("quest", mix(tone(1318.5, 0.11, bell, decay=26), tone(1975.5, 0.14, bell, decay=22, start=0.08)), peak=0.5)
# battery low (an alert): a slow falling pair, the cup running dry, twice as long as the rest
write("low", mix(tone(784, 0.35, glass, decay=7), tone(587.3, 0.45, glass, decay=6, start=0.22)), peak=0.6)
# USB device in / out: a short rising or falling pair of knocks
write("usb-in", mix(tone(523.3, 0.08, wood, decay=40), tone(784, 0.1, wood, decay=35, start=0.06)), peak=0.45)
write("usb-out", mix(tone(784, 0.08, wood, decay=40), tone(523.3, 0.1, wood, decay=35, start=0.06)), peak=0.45)

print("wrote", ", ".join(sorted(os.listdir(OUT))), "to", os.path.normpath(OUT))
