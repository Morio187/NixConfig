#!/usr/bin/env python3
"""Synthesises crema's six sounds into crema/assets/sounds (16-bit mono WAV). Standard library only.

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

print("wrote", ", ".join(sorted(os.listdir(OUT))), "to", os.path.normpath(OUT))
