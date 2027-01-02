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


def write(name, samples, peak=0.7, rms=None):
    """peak: the loudest sample; rms: the average loudness instead (held tones sound louder at one peak), at most 0.9 peak."""
    top = max(abs(s) for s in samples) or 1
    if rms:
        peak = min(0.9, rms / math.sqrt(sum((s / top) ** 2 for s in samples) / len(samples)))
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


# ---- Queue 20.3: the cat, the desk, the session, and each world's own set ----
import random

rng = random.Random(20)  # fixed seed: the same files every run


def noise(dur, smooth=0.9, start=0.0):
    """Soft noise: white through a one-pole low-pass (smooth near 1 is darker)."""
    out = [0.0] * int((start + dur) * RATE + 1)
    y = 0.0
    for i in range(int(dur * RATE)):
        y = smooth * y + (1 - smooth) * rng.uniform(-1, 1)
        out[int(start * RATE) + i] = y
    return out


def shape(samples, env):
    """Multiplies by env(t, dur)."""
    d = len(samples) / RATE
    return [x * env(i / RATE, d) for i, x in enumerate(samples)]


def glide(f0, f1, dur, partials=((1, 1),), attack=0.01, release=0.05, start=0.0, vib=0.0, vibf=0.0):
    """A held, voiced tone whose pitch moves f0 -> f1 (eased), with an optional vibrato depth/rate."""
    n = int(dur * RATE)
    out = [0.0] * int((start + dur) * RATE + 1)
    ph = [0.0] * len(partials)
    for i in range(n):
        t = i / RATE
        u = t / dur
        f = f0 + (f1 - f0) * (u * u * (3 - 2 * u)) + vib * math.sin(2 * math.pi * vibf * t)
        env = min(1.0, t / attack) * min(1.0, (dur - t) / release)
        s_ = 0.0
        for k, (ratio, gain) in enumerate(partials):
            ph[k] += 2 * math.pi * f * ratio / RATE
            s_ += gain * math.sin(ph[k])
        out[int(start * RATE) + i] += s_ * env
    return out


# purr: a 26 Hz rumble of soft noise and low partials, breathing in and out; it fades at its tail, so a cat
# stroked on keeps it going (Sounds.gaps re-plays it just before the end) and one let go fades on its own
def purr():
    dur = 2.6
    rumble = mix(noise(dur, 0.985), [0.6 * x for x in tone(52, dur, ((1, 1), (2, 0.6), (3, 0.3)), decay=0.0, attack=0.15)])
    def env(t, d):
        pulse = 0.55 + 0.45 * max(0.0, math.sin(2 * math.pi * 26 * t)) ** 2
        breath = 0.65 + 0.35 * math.sin(2 * math.pi * t / 1.3 - math.pi / 2) ** 2
        fade = min(1.0, t / 0.25) * min(1.0, (d - t) / 0.9)
        return pulse * breath * fade
    return shape(rumble, env)


voice = ((1, 1), (2, 0.55), (3, 0.35), (4, 0.2), (5, 0.1))  # a small throat's harmonics
write("purr", purr(), peak=0.32)
# meow: a short rise and fall through the cat's range, a little vibrato at the top
write("meow", mix(glide(520, 820, 0.18, voice, attack=0.03, release=0.01), glide(820, 560, 0.3, voice, attack=0.005, release=0.12, start=0.18, vib=12, vibf=7)), rms=0.11)
# chirp: the trill a cat makes on a catch, two quick rising flicks
write("chirp", mix(glide(1100, 1700, 0.07, voice[:3], attack=0.005, release=0.02), glide(1250, 1900, 0.08, voice[:3], attack=0.005, release=0.03, start=0.085)), rms=0.09)
# whoosh: a breath of dark air swelling and gone, the quietest thing in the set
write("whoosh", shape(noise(0.28, 0.93), lambda t, d: math.sin(math.pi * t / d) ** 2), peak=0.16)
# click: a soft dry tick for a panel opening or closing, lower than the volume tick
write("click", tone(1250, 0.03, wood, decay=160, attack=0.001), peak=0.24)
# login: a warm rise up the chord to the octave, under two seconds
write("login", mix(*(tone(f, 1.1, glass, decay=4, start=i * 0.13) for i, f in enumerate((523.3, 659.3, 784, 1046.5)))), peak=0.5)
# goodbye: the same chord falling, softer, ending low
write("goodbye", mix(*(tone(f, 1.0, glass, decay=4.5, start=i * 0.15) for i, f in enumerate((1046.5, 784, 659.3, 523.3)))), peak=0.45)

# Each world family plays its own notification, lock, unlock, dismiss, bell, quest, click and whoosh
# (assets/sounds/<family>/); a world without a family, and the house, play the café's own.
square = ((1, 1), (3, 0.33), (5, 0.2), (7, 0.14), (9, 0.11))  # an 8-bit pulse, rounded off at the top
saw = ((1, 1), (2, 0.5), (3, 0.33), (4, 0.25), (1.006, 0.6))  # a synth pad, slightly detuned
organ = ((1, 1), (2, 0.5), (4, 0.25), (1.5, 0.2))
marimba = ((1, 1), (3.9, 0.25), (9.2, 0.06))
chimes = ((1, 1), (2.76, 0.5), (5.4, 0.3), (8.9, 0.12))


def blip(notes, step=0.07, length=0.06, partials=square):
    return mix(*(glide(f, f, length, partials, attack=0.002, release=0.01, start=i * step) for i, f in enumerate(notes)))


def struck(notes, partials, decay, step, length=0.5):
    return mix(*(tone(f, length, partials, decay=decay, start=i * step) for i, f in enumerate(notes)))


def tremolo(samples, rate=6, depth=0.4):
    return shape(samples, lambda t, d: 1 - depth * (0.5 + 0.5 * math.sin(2 * math.pi * rate * t)))


STR = ((1, 1), (2, 0.6), (3, 0.35), (4, 0.2), (5, 0.1))  # a gut string
PNO = ((1, 1), (2, 0.45), (3, 0.25), (4, 0.12), (6, 0.05))  # a small piano
REED = ((1, 1), (1.006, 0.8), (2, 0.5), (3, 0.4), (4, 0.2))  # two reeds a hair apart
families = {
    "blip": {  # the pixel games: square-wave arpeggios, no tails
        "notification": blip((988, 1319)), "unlock": blip((523, 659, 784, 1047), 0.05),
        "lock": blip((1047, 784, 659, 523), 0.05), "dismiss": blip((660, 440), 0.05, 0.045),
        "bell": blip((1568, 2093, 1568, 2093), 0.06), "quest": blip((784, 988, 1175, 1568), 0.06),
        "click": blip((1500,), 0.02, 0.018), "whoosh": blip((220, 262, 330, 392, 523), 0.025, 0.025),
    },
    "synth": {  # the screens and starships: soft detuned pads that bend
        "notification": glide(660, 880, 0.3, saw, attack=0.02, release=0.15), "unlock": glide(330, 660, 0.4, saw, attack=0.03, release=0.18),
        "lock": glide(660, 330, 0.35, saw, attack=0.02, release=0.15), "dismiss": glide(520, 300, 0.14, saw, attack=0.005, release=0.08),
        "bell": mix(glide(880, 880, 0.7, saw, attack=0.01, release=0.5), glide(1320, 1320, 0.6, saw, attack=0.01, release=0.45, start=0.05)),
        "quest": mix(glide(660, 990, 0.18, saw, attack=0.01, release=0.08), glide(990, 1320, 0.22, saw, attack=0.01, release=0.12, start=0.12)),
        "click": glide(1800, 1200, 0.03, saw[:2], attack=0.001, release=0.015),
        "whoosh": shape(mix(noise(0.3, 0.95), [0.4 * x for x in glide(180, 90, 0.3, ((1, 1),), attack=0.05, release=0.15)]), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "spooky": {  # the haunted and the strange: low organ minor thirds, wavering
        "notification": tremolo(struck((392, 466.2), organ, 5, 0.12, 0.6)), "unlock": tremolo(struck((261.6, 311.1, 392), organ, 5, 0.12, 0.6)),
        "lock": tremolo(struck((392, 311.1, 261.6), organ, 6, 0.1, 0.5)), "dismiss": glide(300, 200, 0.18, organ, attack=0.01, release=0.1),
        "bell": tremolo(tone(523.3, 1.2, chimes, decay=3), 5, 0.5), "quest": tremolo(struck((392, 466.2, 587.3), organ, 6, 0.1, 0.5)),
        "click": tone(700, 0.04, organ, decay=120, attack=0.001),
        "whoosh": shape(noise(0.35, 0.97), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(2 * math.pi * 9 * t))),
    },
    "chime": {  # magic and ice: bright glassy chimes with long, shimmering tails
        "notification": struck((1760, 2637), chimes, 7, 0.07, 0.6), "unlock": struck((1319, 1760, 2093), chimes, 6, 0.08, 0.6),
        "lock": struck((2093, 1760, 1319), chimes, 8, 0.07, 0.4), "dismiss": tone(1760, 0.15, chimes, decay=25, glide=-0.2),
        "bell": struck((2093, 2637, 3136, 4186), chimes, 3.5, 0.1, 1.2), "quest": struck((1568, 2093, 2637), chimes, 9, 0.07, 0.4),
        "click": tone(3000, 0.03, chimes, decay=150, attack=0.001),
        "whoosh": mix(shape(noise(0.3, 0.9), lambda t, d: math.sin(math.pi * t / d) ** 2), [0.15 * x for x in struck((2637, 3136, 3520), chimes, 12, 0.05, 0.25)]),
    },
    "wood": {  # forests and farms: a marimba, round and dry
        "notification": struck((784, 1047), marimba, 14, 0.09, 0.35), "unlock": struck((523, 659, 784), marimba, 12, 0.08, 0.35),
        "lock": struck((784, 659, 523), marimba, 14, 0.08, 0.3), "dismiss": tone(523, 0.12, marimba, decay=30, glide=-0.15),
        "bell": struck((1047, 1319, 1568, 2093), marimba, 8, 0.09, 0.6), "quest": struck((659, 784, 1047), marimba, 18, 0.07, 0.25),
        "click": tone(900, 0.035, marimba, decay=140, attack=0.001),
        "whoosh": shape(noise(0.3, 0.96), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(2 * math.pi * 3 * t))),
    },
    "bubble": {  # the sea: bloops rising like air through water
        "notification": mix(glide(500, 1100, 0.1, ((1, 1),), attack=0.005, release=0.05), glide(700, 1500, 0.1, ((1, 1),), attack=0.005, release=0.05, start=0.1)),
        "unlock": mix(*(glide(f, f * 2, 0.09, ((1, 1),), attack=0.005, release=0.04, start=i * 0.07) for i, f in enumerate((400, 500, 650)))),
        "lock": mix(*(glide(f * 2, f, 0.09, ((1, 1),), attack=0.005, release=0.04, start=i * 0.07) for i, f in enumerate((650, 500, 400)))),
        "dismiss": glide(900, 400, 0.1, ((1, 1),), attack=0.005, release=0.05),
        "bell": mix(*(glide(f, f * 1.6, 0.12, ((1, 1), (2, 0.2)), attack=0.005, release=0.06, start=i * 0.09) for i, f in enumerate((800, 1000, 1200, 1600)))),
        "quest": mix(glide(600, 1300, 0.1, ((1, 1),), attack=0.005, release=0.05), glide(900, 1900, 0.12, ((1, 1),), attack=0.005, release=0.06, start=0.09)),
        "click": glide(900, 1500, 0.025, ((1, 1),), attack=0.002, release=0.012),
        "whoosh": shape(noise(0.32, 0.975), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "toy": {  # cartoons and sitcom couches: pops and springy boings
        "notification": mix(glide(900, 600, 0.06, ((1, 1),), attack=0.002, release=0.03), glide(700, 1400, 0.18, ((1, 1), (2, 0.2)), attack=0.005, release=0.08, start=0.06, vib=40, vibf=14)),
        "unlock": glide(400, 1000, 0.3, ((1, 1), (2, 0.2)), attack=0.01, release=0.1, vib=30, vibf=12),
        "lock": glide(1000, 400, 0.3, ((1, 1), (2, 0.2)), attack=0.01, release=0.1, vib=30, vibf=12),
        "dismiss": glide(800, 300, 0.08, ((1, 1),), attack=0.002, release=0.04),
        "bell": glide(1200, 1200, 0.6, ((1, 1), (2.5, 0.3)), attack=0.002, release=0.5, vib=60, vibf=9),
        "quest": mix(glide(600, 900, 0.1, ((1, 1),), attack=0.005, release=0.04), glide(900, 1350, 0.15, ((1, 1),), attack=0.005, release=0.07, start=0.1, vib=25, vibf=12)),
        "click": glide(1400, 700, 0.03, ((1, 1),), attack=0.001, release=0.015),
        "whoosh": glide(200, 900, 0.25, ((1, 1),), attack=0.05, release=0.12),
    },
    # the shaped looks (themes-next10.md), each its own: their open is the unlock, their close the lock
    "stone": {  # Temple of crumb: stone grinding on stone, a low knock of rock, a hollow carved tone
        "notification": struck((294, 392), ((1, 1), (2.3, 0.3), (3.7, 0.1)), 16, 0.11, 0.35),
        "unlock": mix(shape(noise(0.45, 0.985), lambda t, d: min(1, t / 0.05) * (1 - t / d) * (0.75 + 0.25 * math.sin(2 * math.pi * 23 * t))), [0.6 * x for x in tone(98, 0.25, wood, decay=18, start=0.38)]),
        "lock": mix(shape(noise(0.3, 0.985), lambda t, d: (1 - t / d) ** 2), [0.8 * x for x in tone(82, 0.3, wood, decay=16, start=0.22)]),
        "dismiss": tone(196, 0.14, wood, decay=30, glide=-0.2),
        "bell": struck((392, 523, 659), ((1, 1), (2.3, 0.3), (3.7, 0.1)), 10, 0.14, 0.5),
        "quest": struck((294, 392, 587), ((1, 1), (2.3, 0.3), (3.7, 0.1)), 14, 0.1, 0.35),
        "click": tone(600, 0.035, wood, decay=150, attack=0.001),
        "whoosh": shape(noise(0.3, 0.99), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "deck": {  # Bigger boat: two low notes a fourth apart, taken in turn, a ship's bell, water
        "notification": tone(587, 0.9, bell, decay=5),
        "unlock": mix(*(glide(f, f, 0.16, ((1, 1), (2, 0.35), (3, 0.12)), attack=0.01, release=0.06, start=i * 0.19) for i, f in enumerate((98, 131, 98, 131)))),
        "lock": mix(shape(noise(0.4, 0.9), lambda t, d: min(1, t / 0.01) * math.exp(-7 * t)), [0.3 * x for x in glide(400, 900, 0.12, ((1, 1),), attack=0.005, release=0.05, start=0.05)]),
        "dismiss": shape(noise(0.18, 0.92), lambda t, d: math.exp(-14 * t)),
        "bell": struck((587, 587), bell, 4, 0.35, 1.0),
        "quest": mix(*(glide(f, f, 0.14, ((1, 1), (2, 0.35)), attack=0.01, release=0.05, start=i * 0.15) for i, f in enumerate((131, 175, 262)))),
        "click": tone(900, 0.03, marimba, decay=150, attack=0.001),
        "whoosh": shape(noise(0.35, 0.97), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(2 * math.pi * 4 * t))),
    },
    "platform": {  # Marmalade platform: one soft whistle note, a suitcase latch's two clicks, a station chime
        "notification": struck((659, 523), chimes, 8, 0.2, 0.6),
        "unlock": glide(1175, 1175, 0.45, ((1, 1), (2, 0.08)), attack=0.06, release=0.15, vib=6, vibf=5),
        "lock": mix(tone(1800, 0.04, glass, decay=140, attack=0.001), tone(1500, 0.05, glass, decay=120, attack=0.001, start=0.09)),
        "dismiss": tone(1400, 0.05, glass, decay=110, attack=0.001),
        "bell": struck((784, 659, 523), chimes, 5, 0.3, 0.9),
        "quest": struck((523, 659, 784), chimes, 9, 0.12, 0.5),
        "click": tone(2000, 0.03, glass, decay=160, attack=0.001),
        "whoosh": shape(noise(0.4, 0.95), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "lobby": {  # Pastry box pink: the desk bell's ding, a box lid set down, a soft paper rustle
        "notification": tone(2093, 0.8, bell, decay=5),
        "unlock": struck((1568, 2093), bell, 5, 0.12, 0.8),
        "lock": mix(tone(220, 0.12, wood, decay=40, attack=0.002), shape(noise(0.08, 0.8), lambda t, d: math.exp(-40 * t))),
        "dismiss": shape(noise(0.15, 0.7), lambda t, d: math.sin(math.pi * t / d) ** 2),
        "bell": struck((2093, 2093), bell, 4, 0.3, 1.0),
        "quest": struck((1568, 2093, 2637), bell, 7, 0.1, 0.6),
        "click": tone(2600, 0.025, glass, decay=180, attack=0.001),
        "whoosh": shape(noise(0.3, 0.85), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "booth": {  # Border stamp: a stamp's thud, a drawer sliding shut, a flat buzzer
        "notification": glide(440, 440, 0.22, ((1, 1), (3, 0.3), (5, 0.15)), attack=0.005, release=0.04),
        "unlock": mix(tone(70, 0.2, wood, decay=25, attack=0.002), shape(noise(0.06, 0.6), lambda t, d: math.exp(-50 * t))),
        "lock": mix(shape(noise(0.35, 0.96), lambda t, d: min(1, t / 0.05) * (1 - t / d) * 0.7), [0.7 * x for x in tone(110, 0.15, wood, decay=30, start=0.3)]),
        "dismiss": tone(90, 0.12, wood, decay=35, attack=0.002),
        "bell": mix(glide(440, 440, 0.18, ((1, 1), (3, 0.3)), attack=0.005, release=0.04), glide(440, 440, 0.18, ((1, 1), (3, 0.3)), attack=0.005, release=0.04, start=0.26)),
        "quest": mix(*(tone(f, 0.15, wood, decay=30, start=i * 0.12) for i, f in enumerate((70, 70, 90)))),
        "click": tone(400, 0.03, wood, decay=160, attack=0.001),
        "whoosh": shape(noise(0.3, 0.95), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    # group two (themes-g2-design.md)
    "grove": {  # Golden tree: a low horn over a held fifth, leaves stirring, a small bright bell far off
        "notification": struck((587, 880), chimes, 5, 0.16, 0.8),
        "unlock": mix(glide(147, 147, 0.9, ((1, 1), (2, 0.4), (3, 0.15)), attack=0.15, release=0.35), [0.6 * x for x in glide(220, 220, 0.75, ((1, 1), (2, 0.3)), attack=0.15, release=0.35, start=0.15)]),
        "lock": mix(glide(220, 147, 0.7, ((1, 1), (2, 0.35)), attack=0.08, release=0.35), [0.15 * x for x in shape(noise(0.7, 0.9), lambda t, d: math.sin(math.pi * t / d) ** 2)]),
        "dismiss": shape(noise(0.22, 0.85), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(2 * math.pi * 11 * t))),
        "bell": struck((880, 1175), chimes, 3.5, 0.3, 1.1),
        "quest": struck((294, 440, 587, 880), chimes, 5, 0.12, 0.8),
        "click": tone(1200, 0.03, wood, decay=150, attack=0.001),
        "whoosh": shape(noise(0.45, 0.92), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(2 * math.pi * 7 * t))),
    },
    "styx": {  # Underworld espresso: a plucked string, a stone door, water under it
        "notification": struck((330, 494, 659), ((1, 1), (2, 0.5), (3, 0.3), (4, 0.15)), 7, 0.09, 0.6),
        "unlock": mix(struck((165, 247, 330, 494), ((1, 1), (2, 0.5), (3, 0.3)), 6, 0.1, 0.7), [0.3 * x for x in shape(noise(0.6, 0.98), lambda t, d: math.sin(math.pi * t / d) ** 2)]),
        "lock": mix(shape(noise(0.45, 0.985), lambda t, d: min(1, t / 0.05) * (1 - t / d)), [0.9 * x for x in tone(73, 0.35, wood, decay=14, start=0.38)]),
        "dismiss": tone(330, 0.16, ((1, 1), (2, 0.5), (3, 0.3)), decay=24),
        "bell": struck((494, 330, 247), ((1, 1), (2, 0.5), (3, 0.3), (4, 0.15)), 4, 0.22, 1.0),
        "quest": struck((247, 330, 494, 659, 988), ((1, 1), (2, 0.5), (3, 0.3)), 6, 0.08, 0.7),
        "click": tone(740, 0.035, ((1, 1), (2, 0.4)), decay=140, attack=0.001),
        "whoosh": shape(noise(0.45, 0.975), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(2 * math.pi * 3 * t))),
    },
    "bunker": {  # Vault brew: a relay, a hiss of air, a steel door rolling home, a tinny tune
        "notification": mix(*(glide(f, f, 0.13, ((1, 1), (3, 0.25)), attack=0.005, release=0.05, start=i * 0.13) for i, f in enumerate((784, 988)))),
        "unlock": mix([0.8 * x for x in shape(noise(0.5, 0.6), lambda t, d: min(1, t / 0.02) * math.exp(-7 * t))], tone(98, 0.3, glass, decay=14, start=0.35), tone(147, 0.25, glass, decay=16, start=0.45)),
        "lock": mix(shape(noise(0.5, 0.98), lambda t, d: min(1, t / 0.08) * (0.7 + 0.3 * math.sin(2 * math.pi * 14 * t))), tone(82, 0.4, glass, decay=12, start=0.45)),
        "dismiss": mix(tone(1100, 0.03, glass, decay=160, attack=0.001), tone(800, 0.04, glass, decay=140, attack=0.001, start=0.05)),
        "bell": struck((988, 988, 784), glass, 7, 0.18, 0.6),
        "quest": mix(*(glide(f, f, 0.12, ((1, 1), (3, 0.25)), attack=0.005, release=0.04, start=i * 0.12) for i, f in enumerate((523, 659, 784, 1047)))),
        "click": tone(1500, 0.025, glass, decay=180, attack=0.001),
        "whoosh": shape(noise(0.35, 0.7), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "cavern": {  # Orange power suit: a sonar note and its echoes, a hatch, a low hum
        "notification": mix(*([g * x for x in tone(880, 0.5, ((1, 1), (2, 0.1)), decay=8, start=i * 0.22)] for i, g in enumerate((1, 0.4, 0.15)))),
        "unlock": mix(glide(110, 330, 0.6, ((1, 1), (2, 0.3)), attack=0.08, release=0.2), [0.4 * x for x in tone(880, 0.5, ((1, 1), (2, 0.1)), decay=8, start=0.45)]),
        "lock": mix(glide(330, 110, 0.5, ((1, 1), (2, 0.3)), attack=0.03, release=0.2), [0.7 * x for x in tone(65, 0.25, wood, decay=18, start=0.42)]),
        "dismiss": glide(660, 440, 0.12, ((1, 1), (2, 0.15)), attack=0.005, release=0.05),
        "bell": mix(*([g * x for x in tone(f, 0.8, ((1, 1), (2, 0.1)), decay=5, start=t)] for f, g, t in ((880, 1, 0), (1175, 0.9, 0.25), (880, 0.35, 0.5), (1175, 0.3, 0.75)))),
        "quest": mix(*(glide(f, f, 0.18, ((1, 1), (2, 0.2)), attack=0.01, release=0.08, start=i * 0.14) for i, f in enumerate((440, 587, 740, 880)))),
        "click": tone(1320, 0.03, ((1, 1), (2, 0.1)), decay=150, attack=0.001),
        "whoosh": mix(shape(noise(0.4, 0.97), lambda t, d: math.sin(math.pi * t / d) ** 2), [0.2 * x for x in glide(90, 140, 0.4, ((1, 1),), attack=0.1, release=0.15)]),
    },
    "blips": {  # Determination drip: a speaker that knows one shape of wave
        "notification": mix(*(glide(f, f, 0.07, ((1, 1), (3, 0.33), (5, 0.2), (7, 0.14)), attack=0.002, release=0.01, start=i * 0.09) for i, f in enumerate((523, 523, 784)))),
        "unlock": mix(*(glide(f, f, 0.08, ((1, 1), (3, 0.33), (5, 0.2), (7, 0.14)), attack=0.002, release=0.01, start=i * 0.09) for i, f in enumerate((262, 392, 523)))),
        "lock": mix(*(glide(f, f, 0.08, ((1, 1), (3, 0.33), (5, 0.2), (7, 0.14)), attack=0.002, release=0.01, start=i * 0.09) for i, f in enumerate((523, 392, 262)))),
        "dismiss": glide(392, 262, 0.08, ((1, 1), (3, 0.33), (5, 0.2)), attack=0.002, release=0.01),
        "bell": mix(*(glide(f, f, 0.1, ((1, 1), (3, 0.33), (5, 0.2), (7, 0.14)), attack=0.002, release=0.02, start=i * 0.16) for i, f in enumerate((784, 659, 784, 659)))),
        "quest": mix(*(glide(f, f, 0.07, ((1, 1), (3, 0.33), (5, 0.2), (7, 0.14)), attack=0.002, release=0.01, start=i * 0.08) for i, f in enumerate((392, 523, 659, 784, 1047)))),
        "click": glide(784, 784, 0.025, ((1, 1), (3, 0.33), (5, 0.2)), attack=0.001, release=0.005),
        "whoosh": shape(noise(0.2, 0.5), lambda t, d: (1 - t / d) ** 2),
    },
    "slosh": {  # Ink turf: drops falling into paint, a wet slap, a roller
        "notification": mix(*(glide(f, f * 1.7, 0.09, ((1, 1), (2, 0.15)), attack=0.004, release=0.04, start=i * 0.1) for i, f in enumerate((420, 560)))),
        "unlock": mix(shape(noise(0.3, 0.93), lambda t, d: min(1, t / 0.01) * math.exp(-12 * t)), *(glide(f, f * 1.7, 0.08, ((1, 1), (2, 0.15)), attack=0.004, release=0.04, start=0.1 + i * 0.09) for i, f in enumerate((330, 440, 590)))),
        "lock": mix(*(glide(f, f * 0.6, 0.1, ((1, 1), (2, 0.15)), attack=0.004, release=0.05, start=i * 0.1) for i, f in enumerate((590, 440))), shape(noise(0.45, 0.96), lambda t, d: 0 if t < 0.2 else math.exp(-14 * (t - 0.2)))),
        "dismiss": glide(700, 380, 0.09, ((1, 1), (2, 0.15)), attack=0.003, release=0.04),
        "bell": mix(*(glide(f, f * 1.5, 0.12, ((1, 1), (2, 0.2)), attack=0.004, release=0.05, start=i * 0.15) for i, f in enumerate((520, 700, 520, 700)))),
        "quest": mix(*(glide(f, f * 1.7, 0.08, ((1, 1), (2, 0.15)), attack=0.004, release=0.04, start=i * 0.08) for i, f in enumerate((330, 440, 550, 660, 880)))),
        "click": glide(900, 1400, 0.03, ((1, 1), (2, 0.1)), attack=0.001, release=0.01),
        "whoosh": shape(noise(0.35, 0.94), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.75 + 0.25 * math.sin(2 * math.pi * 9 * t))),
    },
    "koto": {  # Sumi-e sunrise: one silk string plucked, a wood block, a sheet of paper
        "notification": struck((587, 880), ((1, 1), (2, 0.6), (3, 0.35), (5, 0.15)), 6, 0.16, 0.8),
        "unlock": struck((294, 392, 440, 587), ((1, 1), (2, 0.6), (3, 0.35), (5, 0.15)), 5, 0.11, 0.9),
        "lock": mix(struck((440, 294), ((1, 1), (2, 0.6), (3, 0.35), (5, 0.15)), 6, 0.16, 0.8), tone(520, 0.08, wood, decay=50, start=0.42)),
        "dismiss": shape(noise(0.16, 0.8), lambda t, d: math.sin(math.pi * t / d) ** 2),
        "bell": mix(*(tone(620, 0.09, wood, decay=45, start=s) for s in (0, 0.28, 0.48, 0.62))),
        "quest": struck((294, 440, 587, 784, 880), ((1, 1), (2, 0.6), (3, 0.35), (5, 0.15)), 5, 0.09, 0.9),
        "click": tone(700, 0.04, wood, decay=110, attack=0.001),
        "whoosh": shape(noise(0.4, 0.88), lambda t, d: (t / d) ** 0.5 * (1 - t / d) * 2),
    },
    "isle": {  # Impossible pour: soft bells going up a stair, a stone turning into place
        "notification": struck((659, 831), ((1, 1), (2, 0.2), (4, 0.08)), 4, 0.15, 0.9),
        "unlock": mix(shape(noise(0.4, 0.985), lambda t, d: math.sin(math.pi * t / d)), struck((415, 554, 659, 831), ((1, 1), (2, 0.2), (4, 0.08)), 4, 0.12, 0.9)),
        "lock": mix(struck((831, 659, 554), ((1, 1), (2, 0.2), (4, 0.08)), 5, 0.12, 0.7), [0.8 * x for x in tone(110, 0.25, wood, decay=18, start=0.4)]),
        "dismiss": tone(554, 0.18, ((1, 1), (2, 0.2)), decay=20),
        "bell": struck((831, 1109, 831, 1109), ((1, 1), (2, 0.2), (4, 0.08)), 4, 0.24, 1.0),
        "quest": struck((415, 554, 659, 831, 1109, 1319), ((1, 1), (2, 0.2), (4, 0.08)), 4, 0.09, 0.9),
        "click": tone(1109, 0.04, ((1, 1), (2, 0.15)), decay=110, attack=0.001),
        "whoosh": mix(shape(noise(0.45, 0.98), lambda t, d: math.sin(math.pi * t / d) ** 2), [0.15 * x for x in glide(330, 440, 0.45, ((1, 1),), attack=0.15, release=0.2)]),
    },
    "yard": {  # Garden honk: a rubber bulb horn, a latch, a gate on its hinge, water out of a hose
        "notification": mix(*(glide(f, f * 0.94, 0.12, ((1, 1), (2, 0.8), (3, 0.6), (4, 0.35), (5, 0.2)), attack=0.012, release=0.05, start=s) for f, s in ((311, 0), (349, 0.17)))),
        "unlock": mix(tone(1200, 0.04, glass, decay=140, attack=0.001), glide(240, 420, 0.35, ((1, 1), (2, 0.5), (3, 0.3)), attack=0.05, release=0.12, start=0.08), tone(180, 0.15, wood, decay=30, start=0.42)),
        "lock": mix(glide(420, 240, 0.3, ((1, 1), (2, 0.5), (3, 0.3)), attack=0.05, release=0.1), tone(170, 0.18, wood, decay=26, start=0.3), tone(1200, 0.04, glass, decay=140, attack=0.001, start=0.42)),
        "dismiss": tone(260, 0.1, wood, decay=40),
        "bell": struck((1175, 1175, 1175), glass, 9, 0.13, 0.5),
        "quest": mix(*(glide(f, f * 0.96, 0.11, ((1, 1), (2, 0.8), (3, 0.6), (4, 0.35)), attack=0.01, release=0.04, start=i * 0.12) for i, f in enumerate((262, 330, 392, 523)))),
        "click": tone(1000, 0.03, wood, decay=150, attack=0.001),
        "whoosh": shape(noise(0.4, 0.55), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.85 + 0.15 * math.sin(2 * math.pi * 17 * t))),
    },
    "abyss": {  # Rapture deco: a ship's bell through deep water, a wheel turned, a pipe filling
        "notification": mix(tone(440, 0.9, glass, decay=5), [0.3 * x for x in tone(440, 0.6, ((1, 1), (2, 0.2)), decay=6, start=0.3)]),
        "unlock": mix(*(tone(196, 0.07, glass, decay=60, start=i * 0.09) for i in range(4)), [0.6 * x for x in shape(noise(0.7, 0.97), lambda t, d: 0 if t < 0.3 else math.sin(math.pi * (t - 0.3) / (d - 0.3)) ** 2)]),
        "lock": mix([0.7 * x for x in shape(noise(0.4, 0.97), lambda t, d: min(1, t / 0.02) * (1 - t / d))], tone(98, 0.5, glass, decay=9, start=0.3)),
        "dismiss": glide(300, 520, 0.12, ((1, 1), (2, 0.15)), attack=0.01, release=0.05),
        "bell": struck((440, 440, 330), glass, 4, 0.3, 1.1),
        "quest": struck((220, 330, 440, 554, 659), ((1, 1), (2, 0.3), (3, 0.2)), 5, 0.12, 0.9),
        "click": tone(880, 0.035, glass, decay=130, attack=0.001),
        "whoosh": shape(noise(0.5, 0.985), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(2 * math.pi * 5 * t))),
    },
    "pans": {  # Kitchen on fire: a pass bell, pan lids, a knife on the board, gas catching
        "notification": mix(tone(1480, 0.5, glass, decay=9, attack=0.001), [0.5 * x for x in tone(2220, 0.3, glass, decay=14, attack=0.001)]),
        "unlock": mix(*(tone(880, 0.03, glass, decay=130, attack=0.001, start=i * 0.07) for i in range(3)), shape(noise(0.55, 0.9), lambda t, d: 0 if t < 0.22 else math.exp(-7 * (t - 0.22)))),
        "lock": mix(tone(330, 0.5, glass, decay=10, attack=0.001), [0.8 * x for x in tone(220, 0.5, glass, decay=9, attack=0.001, start=0.14)]),
        "dismiss": tone(480, 0.07, wood, decay=60, attack=0.001),
        "bell": struck((1480, 1480, 1480), glass, 9, 0.16, 0.6),
        "quest": mix(*(tone(f, 0.06, wood, decay=60, attack=0.001, start=i * 0.07) for i, f in enumerate((420, 420, 480, 480))), tone(1480, 0.6, glass, decay=7, start=0.32)),
        "click": tone(620, 0.03, wood, decay=140, attack=0.001),
        "whoosh": shape(noise(0.4, 0.82), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(2 * math.pi * 14 * t))),
    },
    "toybox": {  # Roll the roast: wooden blocks tumbling up a scale, a round thing rolling, a small pop
        "notification": struck((523, 784, 659), wood, 16, 0.09, 0.3),
        "unlock": struck((392, 440, 523, 659, 784), wood, 14, 0.07, 0.35),
        "lock": struck((784, 659, 523, 392), wood, 14, 0.08, 0.35),
        "dismiss": glide(520, 900, 0.06, ((1, 1), (2, 0.15)), attack=0.002, release=0.02),
        "bell": struck((784, 1047, 784, 1047, 784), wood, 12, 0.11, 0.35),
        "quest": struck((392, 523, 659, 784, 1047, 1319), wood, 11, 0.08, 0.45),
        "click": tone(880, 0.03, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.45, 0.97), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.6 + 0.4 * abs(math.sin(math.pi * 8 * t * (1 + t))))),
    },
    "glacier": {  # Summit strawberry: ice that rings, thin wind, a peg going in
        "notification": struck((1319, 1976), ((1, 1), (2.76, 0.4), (5.4, 0.15)), 7, 0.12, 0.6),
        "unlock": mix(struck((880, 1175, 1480, 1760), ((1, 1), (2.76, 0.35), (5.4, 0.1)), 6, 0.09, 0.7), [0.4 * x for x in shape(noise(0.6, 0.9), lambda t, d: math.sin(math.pi * t / d) ** 2)]),
        "lock": mix(struck((1480, 988), ((1, 1), (2.76, 0.35)), 8, 0.12, 0.5), tone(200, 0.12, wood, decay=32, start=0.34)),
        "dismiss": tone(1760, 0.12, ((1, 1), (2.76, 0.4)), decay=28, attack=0.001),
        "bell": struck((1480, 1976, 1480, 1976), ((1, 1), (2.76, 0.3)), 6, 0.2, 0.7),
        "quest": struck((880, 1109, 1319, 1760, 2217), ((1, 1), (2.76, 0.3), (5.4, 0.1)), 5, 0.09, 0.9),
        "click": tone(2093, 0.03, ((1, 1), (2.76, 0.3)), decay=140, attack=0.001),
        "whoosh": shape(noise(0.5, 0.86), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(2 * math.pi * 3 * t))),
    },
    "ridge": {  # Fire lookout: a hand radio keyed, a woodpecker far off, wind in the firs, a hatch
        "notification": mix(shape(noise(0.1, 0.5), lambda t, d: 0.5), tone(740, 0.12, ((1, 1), (3, 0.2)), decay=6, attack=0.004, start=0.1), tone(988, 0.16, ((1, 1), (3, 0.2)), decay=8, attack=0.004, start=0.24)),
        "unlock": mix(*(tone(560, 0.03, wood, decay=110, attack=0.001, start=i * 0.055) for i in range(5)), struck((330, 440), ((1, 1), (2, 0.4), (3, 0.2)), 6, 0.14, 0.6)),
        "lock": mix(tone(440, 0.14, ((1, 1), (3, 0.2)), decay=9), shape(noise(0.24, 0.5), lambda t, d: 0 if t < 0.12 else 0.4 * (1 - t / d)), tone(130, 0.25, wood, decay=20, start=0.26)),
        "dismiss": shape(noise(0.08, 0.5), lambda t, d: (1 - t / d) * 0.8),
        "bell": mix(*(tone(f, 0.14, ((1, 1), (3, 0.2)), decay=5, attack=0.004, start=s) for f, s in ((988, 0), (740, 0.17), (988, 0.5), (740, 0.67)))),
        "quest": mix(*(tone(560, 0.03, wood, decay=110, attack=0.001, start=i * 0.05) for i in range(4)), struck((330, 440, 554, 659), ((1, 1), (2, 0.4), (3, 0.2)), 5, 0.12, 0.8)),
        "click": tone(560, 0.03, wood, decay=140, attack=0.001),
        "whoosh": shape(noise(0.6, 0.93), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "cobble": {  # Gaslamp hunt: a church bell across wet roofs, an iron bolt, gas hissing
        "notification": mix(tone(311, 1.0, glass, decay=4), [0.4 * x for x in tone(622, 0.5, ((1, 1), (2.4, 0.4)), decay=8)]),
        "unlock": mix(tone(240, 0.09, glass, decay=45, attack=0.001), tone(180, 0.12, glass, decay=34, attack=0.001, start=0.13), [0.5 * x for x in shape(noise(0.7, 0.7), lambda t, d: 0 if t < 0.28 else (1 - t / d) * min(1, (t - 0.28) / 0.05))]),
        "lock": mix(tone(180, 0.1, glass, decay=40, attack=0.001), tone(120, 0.45, glass, decay=11, attack=0.001, start=0.14)),
        "dismiss": shape(noise(0.14, 0.75), lambda t, d: (1 - t / d) ** 2),
        "bell": struck((311, 311, 233), glass, 4, 0.36, 1.1),
        "quest": struck((156, 233, 311, 370, 466), ((1, 1), (2, 0.4), (3, 0.25)), 4, 0.14, 1.0),
        "click": tone(300, 0.04, glass, decay=110, attack=0.001),
        "whoosh": shape(noise(0.55, 0.96), lambda t, d: (t / d) ** 0.7 * (1 - t / d) * 2.4),
    },
    "bulkhead": {  # Emergency meeting: a hull panel's two-note beeps, a sliding door, wires joined
        "notification": mix(tone(880, 0.12, ((1, 1), (3, 0.3)), decay=6, attack=0.002), tone(1175, 0.2, ((1, 1), (3, 0.3)), decay=9, attack=0.002, start=0.13)),
        "unlock": mix(shape(noise(0.35, 0.9), lambda t, d: math.sin(math.pi * t / d)), struck((587, 880, 1175), ((1, 1), (3, 0.25)), 9, 0.09, 0.4)),
        "lock": mix(shape(noise(0.3, 0.92), lambda t, d: math.sin(math.pi * t / d)), tone(147, 0.3, wood, decay=18, attack=0.001, start=0.28)),
        "dismiss": tone(660, 0.07, ((1, 1), (3, 0.3)), decay=45, attack=0.001),
        "bell": mix(*(tone(f, 0.16, ((1, 1), (3, 0.35)), decay=5, attack=0.002, start=i * 0.2) for i, f in enumerate((880, 660, 880, 660)))),
        "quest": struck((587, 740, 880, 1175, 1480), ((1, 1), (3, 0.25)), 8, 0.09, 0.5),
        "click": tone(1175, 0.03, ((1, 1), (3, 0.3)), decay=140, attack=0.001),
        "whoosh": shape(noise(0.4, 0.94), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "seabed": {  # Deep base: bubbles rising, a far sonar, a hatch wheel
        "notification": mix(tone(784, 0.9, ((1, 1), (2, 0.15)), decay=5, attack=0.01), [0.35 * x for x in tone(784, 0.6, ((1, 1),), decay=7, attack=0.01, start=0.34)]),
        "unlock": mix(*([0.8 * x for x in glide(f, f * 1.7, 0.09, ((1, 1),), attack=0.004, release=0.04, start=i * 0.075)] for i, f in enumerate((330, 440, 392, 523, 587)))),
        "lock": mix(*(tone(f, 0.12, wood, decay=30, attack=0.002, start=i * 0.13) for i, f in enumerate((220, 196))), tone(98, 0.5, ((1, 1), (2, 0.3)), decay=9, start=0.3)),
        "dismiss": glide(420, 760, 0.07, ((1, 1),), attack=0.003, release=0.03),
        "bell": struck((784, 784, 587), ((1, 1), (2, 0.15)), 4, 0.4, 0.9),
        "quest": struck((294, 392, 494, 587, 784), ((1, 1), (2, 0.25)), 4, 0.13, 0.9),
        "click": glide(700, 1000, 0.03, ((1, 1),), attack=0.002, release=0.015),
        "whoosh": shape(noise(0.6, 0.97), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(2 * math.pi * 7 * t))),
    },
    "spurs": {  # Frontier town: spurs jingling, a dinner triangle, doors swinging to
        "notification": mix(*([0.7 * x for x in tone(f, 0.18, glass, decay=22, attack=0.001, start=i * 0.05)] for i, f in enumerate((2637, 2349, 2794))), tone(587, 0.4, wood, decay=14, attack=0.001, start=0.17)),
        "unlock": mix(tone(196, 0.1, wood, decay=30, attack=0.002), tone(165, 0.1, wood, decay=30, attack=0.002, start=0.16), struck((392, 494, 587), ((1, 1), (2, 0.5), (3, 0.3)), 8, 0.1, 0.5)),
        "lock": mix(*([k * x for x in tone(f, 0.1, wood, decay=30, attack=0.002, start=s)] for f, s, k in ((196, 0, 1), (185, 0.17, 0.7), (175, 0.31, 0.45))), tone(110, 0.3, wood, decay=18, start=0.42)),
        "dismiss": tone(2349, 0.09, glass, decay=40, attack=0.001),
        "bell": struck((1760, 1760, 1760, 1760), glass, 9, 0.11, 0.8),
        "quest": struck((392, 494, 587, 784, 988), ((1, 1), (2, 0.5), (3, 0.3)), 7, 0.1, 0.6),
        "click": tone(392, 0.03, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.55, 0.9), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "carton": {  # Cardboard box: a knock on cardboard, tape pulled off the roll, a flap
        "notification": mix(tone(233, 0.09, wood, decay=38, attack=0.001), tone(311, 0.12, wood, decay=30, attack=0.001, start=0.11)),
        "unlock": mix(shape(noise(0.28, 0.45), lambda t, d: 0.5 * (0.55 + 0.45 * math.sin(2 * math.pi * 55 * t)) * (1 - t / d)), tone(175, 0.14, wood, decay=26, attack=0.001, start=0.3)),
        "lock": mix(tone(175, 0.12, wood, decay=28, attack=0.001), tone(131, 0.2, wood, decay=20, attack=0.001, start=0.15)),
        "dismiss": shape(noise(0.07, 0.6), lambda t, d: (1 - t / d) ** 2),
        "bell": struck((233, 233, 311, 233), wood, 24, 0.13, 0.2),
        "quest": mix(*(tone(f, 0.12, wood, decay=26, attack=0.001, start=i * 0.09) for i, f in enumerate((233, 262, 311, 349, 466)))),
        "click": tone(262, 0.03, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.35, 0.8), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.6 + 0.4 * math.sin(2 * math.pi * 24 * t))),
    },
    "neonwave": {  # Sunset city: a warm old synthesiser, a tape deck's key, surf
        "notification": struck((659, 988), ((1, 1), (1.005, 0.6), (2, 0.4), (3, 0.2)), 5, 0.13, 0.7),
        "unlock": struck((330, 494, 659, 831), ((1, 1), (1.005, 0.6), (2, 0.4), (3, 0.2)), 4, 0.1, 0.8),
        "lock": struck((659, 494, 330), ((1, 1), (1.005, 0.6), (2, 0.4), (3, 0.2)), 5, 0.12, 0.7),
        "dismiss": mix(tone(180, 0.05, wood, decay=70, attack=0.001), tone(988, 0.08, ((1, 1), (2, 0.3)), decay=36, start=0.01)),
        "bell": struck((831, 659, 831, 988), ((1, 1), (1.005, 0.6), (2, 0.4)), 5, 0.17, 0.7),
        "quest": struck((330, 415, 494, 659, 831, 988), ((1, 1), (1.005, 0.6), (2, 0.4), (3, 0.2)), 4, 0.1, 0.9),
        "click": tone(210, 0.03, wood, decay=140, attack=0.001),
        "whoosh": shape(noise(0.7, 0.96), lambda t, d: (t / d) * (1 - t / d) * 4),
    },
    "arcade": {  # Invaders: four low steps of a march, square waves
        "notification": mix(tone(988, 0.07, square, decay=8, attack=0.001), tone(1319, 0.22, square, decay=11, attack=0.001, start=0.08)),
        "unlock": mix(*(tone(f, 0.08, square, decay=9, attack=0.001, start=i * 0.07) for i, f in enumerate((262, 330, 392, 523, 659)))),
        "lock": mix(*(tone(f, 0.1, square, decay=14, attack=0.001, start=i * 0.14) for i, f in enumerate((147, 131, 117, 110)))),
        "dismiss": glide(740, 370, 0.07, square, attack=0.001, release=0.02),
        "bell": mix(*(tone(f, 0.11, square, decay=8, attack=0.001, start=i * 0.13) for i, f in enumerate((784, 988, 784, 988, 784, 988)))),
        "quest": mix(*(tone(f, 0.12, square, decay=8, attack=0.001, start=i * 0.09) for i, f in enumerate((392, 523, 659, 784, 659, 1047)))),
        "click": tone(523, 0.025, square, decay=150, attack=0.001),
        "whoosh": shape(noise(0.3, 0.5), lambda t, d: (1 - t / d) ** 2 * (0.6 + 0.4 * (1 if math.sin(2 * math.pi * 40 * t) > 0 else -1))),
    },
    "creepers": {  # Overgrown city: leaves brushed aside, a knock on wood, a low plucked string
        "notification": mix(tone(196, 0.6, STR, decay=7, attack=0.002), tone(294, 0.6, STR, decay=7, attack=0.002, start=0.15)),
        "unlock": mix(shape(noise(0.4, 0.7), lambda t, d: 0.35 * math.sin(math.pi * t / d) * (0.6 + 0.4 * math.sin(2 * math.pi * 19 * t))), struck((147, 220, 294), STR, 6, 0.14, 0.7)),
        "lock": mix(struck((220, 147), STR, 7, 0.16, 0.6), tone(98, 0.25, wood, decay=20, attack=0.001, start=0.36)),
        "dismiss": shape(noise(0.12, 0.55), lambda t, d: (1 - t / d) ** 2 * (0.5 + 0.5 * math.sin(2 * math.pi * 30 * t))),
        "bell": struck((294, 294, 220), STR, 6, 0.3, 0.7),
        "quest": struck((147, 196, 220, 294, 392), STR, 5, 0.13, 0.9),
        "click": tone(330, 0.03, wood, decay=140, attack=0.001),
        "whoosh": shape(noise(0.6, 0.75), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.65 + 0.35 * math.sin(2 * math.pi * 13 * t))),
    },
    "parlour": {  # Puzzle top hat: two notes on a parlour piano, a clock's tick, a wooden piece pushed home
        "notification": struck((784, 1047), PNO, 6, 0.14, 0.7),
        "unlock": mix(tone(262, 0.06, wood, decay=50, attack=0.001), struck((523, 659, 784, 1047), PNO, 6, 0.1, 0.7)),
        "lock": mix(struck((784, 523), PNO, 7, 0.15, 0.5), tone(196, 0.09, wood, decay=36, attack=0.001, start=0.38)),
        "dismiss": tone(1568, 0.05, wood, decay=70, attack=0.001),
        "bell": mix(*(tone(f, 0.05, wood, decay=70, attack=0.001, start=i * 0.25) for i, f in enumerate((1568, 1319, 1568, 1319))), tone(523, 0.8, PNO, decay=5, attack=0.002, start=1.0)),
        "quest": struck((523, 587, 659, 784, 988, 1047), PNO, 6, 0.1, 0.8),
        "click": tone(1319, 0.02, wood, decay=170, attack=0.001),
        "whoosh": shape(noise(0.32, 0.88), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "windbell": {  # Pampas wind: a glass bell touched by its clapper, breath in the grass, a wooden block
        "notification": mix(tone(2093, 1.0, glass, decay=5, attack=0.001), [0.4 * x for x in tone(2093, 0.8, glass, decay=6, attack=0.001, start=0.21)]),
        "unlock": mix(shape(noise(0.6, 0.94), lambda t, d: 0.5 * math.sin(math.pi * t / d) ** 2), struck((1568, 2093), glass, 5, 0.18, 0.8)),
        "lock": mix(tone(330, 0.1, wood, decay=34, attack=0.001), tone(294, 0.16, wood, decay=26, attack=0.001, start=0.24)),
        "dismiss": tone(2794, 0.12, glass, decay=30, attack=0.001),
        "bell": mix(*([k * x for x in tone(2093, 0.9, glass, decay=5, attack=0.001, start=s)] for s, k in ((0, 1), (0.27, 0.6), (0.47, 0.8), (0.86, 0.5)))),
        "quest": struck((1175, 1397, 1568, 2093, 2349), glass, 5, 0.12, 0.9),
        "click": tone(660, 0.03, wood, decay=140, attack=0.001),
        "whoosh": shape(noise(0.8, 0.95), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.75 + 0.25 * math.sin(2 * math.pi * 3.5 * t))),
    },
    "squeezebox": {  # Tavern at sea: a squeezebox chord, a rope drawn tight, coins on a table
        "notification": mix(*(tone(f, 0.3, REED, decay=5, attack=0.03, start=s) for f, s in ((587, 0), (740, 0), (880, 0.14)))),
        "unlock": mix(*(tone(f, 0.55, REED, decay=3, attack=0.05, start=s) for f, s in ((294, 0), (440, 0), (587, 0.16), (740, 0.3)))),
        "lock": mix(*(tone(f, 0.4, REED, decay=5, attack=0.04, start=s) for f, s in ((440, 0), (294, 0.18), (220, 0.18))), tone(98, 0.2, wood, decay=22, attack=0.001, start=0.52)),
        "dismiss": mix(tone(3136, 0.07, glass, decay=45, attack=0.001), tone(2637, 0.08, glass, decay=40, attack=0.001, start=0.05)),
        "bell": mix(*(tone(f, 0.3, glass, decay=12, attack=0.001, start=i * 0.2) for i, f in enumerate((1760, 1760, 1760, 1760)))),
        "quest": mix(*(tone(f, 0.24, REED, decay=5, attack=0.02, start=i * 0.13) for i, f in enumerate((294, 370, 440, 587, 740, 880)))),
        "click": tone(233, 0.03, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.75, 0.96), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "claylute": {  # Leap of faith: a lute's gut strings, a far bell, air rushing past and straw
        "notification": struck((440, 587), STR, 6, 0.13, 0.7),
        "unlock": struck((294, 440, 587, 698), STR, 5, 0.09, 0.8),
        "lock": mix(struck((587, 440, 294), STR, 6, 0.13, 0.6), tone(147, 0.4, STR, decay=8, attack=0.002, start=0.4)),
        "dismiss": shape(noise(0.11, 0.5), lambda t, d: (1 - t / d) ** 2 * (0.6 + 0.4 * math.sin(2 * math.pi * 47 * t))),
        "bell": mix(*(tone(587, 0.9, glass, decay=4, attack=0.002, start=i * 0.42) for i in range(3))),
        "quest": struck((294, 349, 440, 587, 698, 880), STR, 5, 0.11, 0.8),
        "click": tone(880, 0.03, STR, decay=110, attack=0.001),
        "whoosh": shape(noise(0.6, 0.93), lambda t, d: (t / d) ** 2 * (1 if t < d * 0.85 else (d - t) / (d * 0.15))),
    },
    "menuglass": {  # Crystal menu: a cursor's two quick notes, a harp of glass
        "notification": mix(tone(1568, 0.09, square, decay=22, attack=0.001), tone(2093, 0.5, glass, decay=7, attack=0.001, start=0.07)),
        "unlock": struck((523, 698, 880, 1047, 1397, 1760), glass, 5, 0.06, 0.7),
        "lock": struck((1397, 1047, 880, 523), glass, 6, 0.08, 0.6),
        "dismiss": tone(1047, 0.06, square, decay=40, attack=0.001),
        "bell": struck((1760, 1397, 1760, 1397), glass, 6, 0.2, 0.6),
        "quest": struck((698, 880, 1047, 1319, 1397, 1760, 2093), glass, 5, 0.08, 0.9),
        "click": tone(1568, 0.025, square, decay=130, attack=0.001),
        "whoosh": mix(shape(noise(0.45, 0.8), lambda t, d: 0.6 * math.sin(math.pi * t / d) ** 2), [0.2 * x for x in struck((2093, 2349, 2794), glass, 9, 0.1, 0.25)]),
    },
    "huntdrum": {  # Hunt camp: a skin drum, a horn over the valley, a crackling fire
        "notification": mix(tone(110, 0.2, wood, decay=18, attack=0.001), tone(165, 0.3, wood, decay=14, attack=0.001, start=0.13)),
        "unlock": mix(tone(98, 0.2, wood, decay=18, attack=0.001), *(tone(f, 0.45, REED, decay=4, attack=0.05, start=s) for f, s in ((196, 0.12), (294, 0.34)))),
        "lock": mix(*(tone(f, 0.24, wood, decay=15, attack=0.001, start=i * 0.17) for i, f in enumerate((147, 123, 98)))),
        "dismiss": shape(noise(0.14, 0.4), lambda t, d: (1 - t / d) * (1 if math.sin(2 * math.pi * 33 * t) * math.sin(2 * math.pi * 21 * t) > 0.35 else 0.08)),
        "bell": mix(*(tone(f, 0.34, REED, decay=4, attack=0.03, start=i * 0.36) for i, f in enumerate((294, 294, 392)))),
        "quest": mix(*(tone(f, 0.3, REED, decay=4, attack=0.03, start=i * 0.17) for i, f in enumerate((196, 294, 392, 440, 587))), tone(98, 0.3, wood, decay=14, attack=0.001, start=0.85)),
        "click": tone(165, 0.04, wood, decay=110, attack=0.001),
        "whoosh": shape(noise(0.5, 0.85), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(2 * math.pi * 8 * t))),
    },
    "sparkgap": {  # Crowbar: a knock on a steel plate, a relay, a short buzz of current
        "notification": mix(tone(1245, 0.05, square, decay=60, attack=0.001), tone(622, 0.35, glass, decay=12, attack=0.001, start=0.06)),
        "unlock": mix(tone(208, 0.3, glass, decay=14, attack=0.001), tone(120, 0.22, square, decay=6, attack=0.01, start=0.16), tone(831, 0.3, glass, decay=12, attack=0.001, start=0.36)),
        "lock": mix(tone(831, 0.05, square, decay=60, attack=0.001), tone(156, 0.4, glass, decay=12, attack=0.001, start=0.1), tone(78, 0.3, wood, decay=14, attack=0.001, start=0.12)),
        "dismiss": tone(932, 0.05, glass, decay=70, attack=0.001),
        "bell": mix(*(tone(f, 0.16, square, decay=7, attack=0.002, start=i * 0.22) for i, f in enumerate((466, 622, 466, 622)))),
        "quest": struck((311, 415, 466, 622, 831), glass, 8, 0.1, 0.5),
        "click": mix(tone(1245, 0.012, square, decay=200, attack=0.001), tone(415, 0.03, wood, decay=130, attack=0.001, start=0.008)),
        "whoosh": shape(noise(0.4, 0.7), lambda t, d: math.sin(math.pi * t / d) * (0.55 + 0.45 * math.sin(2 * math.pi * 50 * t))),
    },
    "creakdeck": {  # Hungry ship: boards that creak, a drop of water, a small music box running down
        "notification": struck((1319, 1245), glass, 7, 0.19, 0.6),
        "unlock": mix(glide(180, 260, 0.34, REED, attack=0.05, release=0.08), struck((988, 1319), glass, 6, 0.2, 0.6)),
        "lock": mix(glide(250, 150, 0.42, REED, attack=0.05, release=0.08), tone(92, 0.3, wood, decay=16, attack=0.001, start=0.44)),
        "dismiss": glide(700, 1300, 0.07, attack=0.004, release=0.03),
        "bell": struck((1319, 1245, 988, 1047), glass, 5, 0.27, 0.7),
        "quest": struck((659, 784, 988, 1245, 1319), glass, 5, 0.15, 0.8),
        "click": tone(277, 0.03, wood, decay=140, attack=0.001),
        "whoosh": shape(noise(0.7, 0.96), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(2 * math.pi * 2.5 * t))),
    },
    "matwood": {  # Street dojo: two wooden clappers, a big drum, a gong far off
        "notification": mix(tone(880, 0.05, wood, decay=70, attack=0.001), tone(880, 0.07, wood, decay=60, attack=0.001, start=0.11)),
        "unlock": mix(tone(82, 0.3, wood, decay=12, attack=0.001), tone(988, 0.05, wood, decay=70, attack=0.001, start=0.22), tone(131, 0.7, glass, decay=5, attack=0.002, start=0.3)),
        "lock": mix(tone(988, 0.05, wood, decay=70, attack=0.001), tone(82, 0.34, wood, decay=12, attack=0.001, start=0.14)),
        "dismiss": shape(noise(0.1, 0.6), lambda t, d: (1 - t / d) ** 3),
        "bell": mix(*(tone(f, 0.12, wood, decay=26, attack=0.001, start=s) for f, s in ((98, 0), (98, 0.3), (98, 0.5), (131, 0.64), (98, 0.9)))),
        "quest": mix(*(tone(f, 0.1, wood, decay=30, attack=0.001, start=i * 0.1) for i, f in enumerate((98, 110, 131, 147))), tone(196, 0.9, glass, decay=4, attack=0.002, start=0.42)),
        "click": tone(784, 0.025, wood, decay=140, attack=0.001),
        "whoosh": shape(noise(0.3, 0.75), lambda t, d: (t / d) ** 3 if t < d * 0.8 else ((d - t) / (d * 0.2))),
    },
    "fogradio": {  # Ash fog: a radio between stations, a siren very far off
        "notification": mix(shape(noise(0.3, 0.2), lambda t, d: 0.4 * (1 - t / d) * (1 if math.sin(2 * math.pi * 19 * t) > 0 else 0.2)), tone(466, 0.3, ((1, 1),), decay=6, attack=0.02, start=0.1)),
        "unlock": mix(shape(noise(0.5, 0.3), lambda t, d: 0.35 * (1 - t / d) ** 2), glide(330, 440, 0.6, ((1, 1),), attack=0.15, release=0.2)),
        "lock": mix(glide(440, 220, 0.6, ((1, 1),), attack=0.05, release=0.25), [0.3 * x for x in shape(noise(0.5, 0.3), lambda t, d: (t / d) * (1 - t / d))]),
        "dismiss": shape(noise(0.09, 0.15), lambda t, d: 0.6 * (1 - t / d)),
        "bell": mix(glide(220, 392, 0.8, ((1, 1),), attack=0.2, release=0.1), glide(392, 220, 0.9, ((1, 1),), attack=0.05, release=0.3, start=0.75)),
        "quest": mix(shape(noise(0.24, 0.2), lambda t, d: 0.9 * (1 - t / d)), *(tone(f, 0.5, ((1, 1),), decay=4, attack=0.03, start=0.16 + i * 0.16) for i, f in enumerate((294, 349, 440, 523)))),
        "click": mix(tone(1200, 0.01, square, decay=240, attack=0.001), shape(noise(0.02, 0.3), lambda t, d: 0.3 * (1 - t / d))),
        "whoosh": shape(noise(0.8, 0.97), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "shaftpick": {  # Mine shaft: a pick on rock and its echo, gold that rings, stones rolling
        "notification": mix(tone(1397, 0.2, glass, decay=20, attack=0.001), tone(1397, 0.2, glass, decay=22, attack=0.001, start=0.2), tone(1760, 0.3, glass, decay=14, attack=0.001, start=0.09)),
        "unlock": mix(*(tone(f, 0.22, STR, decay=12, attack=0.001, start=i * 0.1) for i, f in enumerate((220, 262, 330, 440)))),
        "lock": mix(tone(1047, 0.06, glass, decay=50, attack=0.001), tone(110, 0.3, wood, decay=16, attack=0.001, start=0.03), *(tone(f, 0.05, wood, decay=60, attack=0.001, start=s) for f, s in ((247, 0.26), (196, 0.35), (165, 0.47)))),
        "dismiss": mix(*(tone(f, 0.03, wood, decay=90, attack=0.001, start=s) for f, s in ((330, 0), (277, 0.05), (233, 0.09)))),
        "bell": mix(*(tone(988, 0.4, glass, decay=9, attack=0.001, start=i * 0.3) for i in range(3)), *([0.35 * x for x in tone(988, 0.3, glass, decay=12, attack=0.001, start=i * 0.3 + 0.15)] for i in range(3))),
        "quest": struck((440, 554, 659, 880, 1109, 1319), glass, 6, 0.08, 0.8),
        "click": tone(1175, 0.02, glass, decay=170, attack=0.001),
        "whoosh": shape(noise(0.5, 0.92), lambda t, d: math.sin(math.pi * t / d) * (0.6 + 0.4 * math.sin(2 * math.pi * 13 * t))),
    },
    "oilkeys": {  # Paint on the wall: a piano through a wall, a low clarinet, a knife over canvas
        "notification": struck((311, 466), PNO, 5, 0.16, 0.7),
        "unlock": struck((208, 311, 392, 466), PNO, 4, 0.11, 0.8),
        "lock": mix(struck((392, 311, 208), PNO, 5, 0.15, 0.6), tone(104, 0.6, REED, decay=4, attack=0.08, start=0.3)),
        "dismiss": shape(noise(0.13, 0.7), lambda t, d: math.sin(math.pi * t / d)),
        "bell": struck((466, 392, 311, 392), PNO, 4, 0.26, 0.7),
        "quest": struck((208, 262, 311, 392, 466, 622), PNO, 4, 0.13, 0.9),
        "click": tone(311, 0.035, PNO, decay=100, attack=0.001),
        "whoosh": shape(noise(0.5, 0.82), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.75 + 0.25 * math.sin(2 * math.pi * 27 * t))),
    },
    "hallorgan": {  # Whip and candle: a small organ, a chapel bell, the crack of a whip
        "notification": mix(tone(587, 0.7, glass, decay=6, attack=0.001), tone(880, 0.5, glass, decay=8, attack=0.001, start=0.02)),
        "unlock": mix(*(tone(f, 0.9, organ, decay=2.4, attack=0.04, start=i * 0.08) for i, f in enumerate((147, 220, 294, 349)))),
        "lock": mix(*(tone(f, 0.7, organ, decay=3, attack=0.04, start=i * 0.12) for i, f in enumerate((294, 233, 147)))),
        "dismiss": shape(noise(0.05, 0.05), lambda t, d: (1 - t / d) ** 4),
        "bell": mix(*(tone(294, 1.0, glass, decay=3.4, attack=0.002, start=i * 0.55) for i in range(3))),
        "quest": mix(*(tone(f, 0.34, organ, decay=3, attack=0.02, start=i * 0.13) for i, f in enumerate((147, 175, 220, 294, 349, 440)))),
        "click": tone(587, 0.03, glass, decay=120, attack=0.001),
        "whoosh": mix(shape(noise(0.34, 0.85), lambda t, d: 0.5 * (t / d) ** 3), shape(noise(0.36, 0.05), lambda t, d: 0 if t < 0.32 else (1 - (t - 0.32) / 0.04) ** 2)),
    },
    "steamhorn": {  # Heat generator: a steam horn, iron on iron, a shovel in coal
        "notification": mix(tone(233, 0.4, organ, decay=4, attack=0.04), shape(noise(0.3, 0.3), lambda t, d: 0.25 * (1 - t / d))),
        "unlock": mix(tone(156, 0.8, organ, decay=2.4, attack=0.06), tone(233, 0.8, organ, decay=2.4, attack=0.06, start=0.12), shape(noise(0.7, 0.4), lambda t, d: 0.25 * (1 - t / d) ** 2)),
        "lock": mix(tone(131, 0.4, wood, decay=9, attack=0.001), tone(784, 0.14, glass, decay=26, attack=0.001, start=0.02), tone(98, 0.4, wood, decay=10, attack=0.001, start=0.2)),
        "dismiss": shape(noise(0.12, 0.35), lambda t, d: (1 - t / d) ** 2),
        "bell": mix(*(tone(196, 0.5, organ, decay=1.6, attack=0.05, start=i * 0.62) for i in range(3))),
        "quest": mix(*(tone(f, 0.5, organ, decay=2.6, attack=0.03, start=i * 0.17) for i, f in enumerate((156, 196, 233, 311))), tone(622, 0.4, glass, decay=9, attack=0.001, start=0.7)),
        "click": tone(622, 0.03, glass, decay=130, attack=0.001),
        "whoosh": shape(noise(0.6, 0.6), lambda t, d: (1 - t / d) ** 1.5 * min(1, t / 0.05)),
    },
    "wetpipes": {  # Industrial rain: drops that fall in a pipe, a low hum, rain on tin
        "notification": mix(glide(740, 1110, 0.09, ((1, 1),), attack=0.002, release=0.05), glide(554, 880, 0.1, ((1, 1),), attack=0.002, release=0.06, start=0.17)),
        "unlock": mix(tone(110, 0.8, REED, decay=3, attack=0.12), *(glide(f, f * 1.45, 0.08, ((1, 1),), attack=0.002, release=0.05, start=0.1 + i * 0.13) for i, f in enumerate((440, 587, 740)))),
        "lock": mix(tone(82, 0.7, REED, decay=4, attack=0.05), *(glide(f, f * 1.4, 0.08, ((1, 1),), attack=0.002, release=0.05, start=i * 0.15) for i, f in enumerate((740, 554, 415)))),
        "dismiss": glide(660, 990, 0.06, ((1, 1),), attack=0.002, release=0.04),
        "bell": mix(*(glide(f, f * 1.5, 0.12, ((1, 1),), attack=0.002, release=0.08, start=s) for f, s in ((587, 0), (587, 0.34), (440, 0.5), (587, 0.86)))),
        "quest": mix(tone(147, 1.0, REED, decay=2.4, attack=0.08), *(glide(f, f * 1.3, 0.1, ((1, 1),), attack=0.002, release=0.07, start=i * 0.11) for i, f in enumerate((440, 554, 660, 880, 1108)))),
        "click": glide(880, 1250, 0.022, ((1, 1),), attack=0.001, release=0.015),
        "whoosh": shape(noise(0.8, 0.35), lambda t, d: math.sin(math.pi * t / d) * (0.55 + 0.45 * math.sin(2 * math.pi * 31 * t))),
    },
    "lowchoir": {  # Ash and bonfire: low voices, a bell in a tower, wood that cracks
        "notification": mix(tone(220, 0.8, glass, decay=5, attack=0.002), tone(110, 0.6, organ, decay=4, attack=0.08)),
        "unlock": mix(shape(noise(0.4, 0.55), lambda t, d: 0.5 * (t / d) * (1 - t / d)), *(tone(f, 1.0, organ, decay=2, attack=0.2, start=0.1) for f in (110, 165, 220))),
        "lock": mix(*(tone(f, 0.9, organ, decay=2.6, attack=0.12, start=s) for f, s in ((165, 0), (131, 0.12), (110, 0.24)))),
        "dismiss": mix(*(shape(noise(0.03, 0.1), lambda t, d: (1 - t / d) ** 3) for _ in range(1)), tone(196, 0.05, wood, decay=70, attack=0.001, start=0.05)),
        "bell": mix(*(tone(165, 1.3, glass, decay=2.4, attack=0.002, start=i * 0.8) for i in range(2)), *(tone(247, 0.8, glass, decay=4, attack=0.002, start=i * 0.8) for i in range(2))),
        "quest": mix(*(tone(f, 1.1, organ, decay=1.8, attack=0.1, start=i * 0.2) for i, f in enumerate((110, 131, 165, 220))), tone(440, 1.0, glass, decay=3, attack=0.002, start=0.8)),
        "click": tone(262, 0.03, wood, decay=110, attack=0.001),
        "whoosh": shape(noise(0.7, 0.9), lambda t, d: (t / d) * (1 - t / d) * 4 * (0.7 + 0.3 * math.sin(2 * math.pi * 7 * t))),
    },
    "windflute": {  # Floating garden ruin: a wooden flute, wind over grass, a small music box
        "notification": mix(tone(587, 0.3, ((1, 1), (2, 0.18), (3, 0.06)), decay=5, attack=0.03), tone(880, 0.45, ((1, 1), (2, 0.18), (3, 0.06)), decay=5, attack=0.03, start=0.16)),
        "unlock": mix(*(tone(f, 0.5, ((1, 1), (2, 0.18), (3, 0.06)), decay=4, attack=0.03, start=i * 0.13) for i, f in enumerate((440, 587, 659, 880)))),
        "lock": mix(*(tone(f, 0.5, ((1, 1), (2, 0.18), (3, 0.06)), decay=4, attack=0.03, start=i * 0.15) for i, f in enumerate((880, 659, 440)))),
        "dismiss": shape(noise(0.14, 0.88), lambda t, d: math.sin(math.pi * t / d)),
        "bell": struck((1175, 988, 880, 1175), glass, 5, 0.2, 0.8),
        "quest": mix(*(tone(f, 0.45, ((1, 1), (2, 0.18), (3, 0.06)), decay=4, attack=0.02, start=i * 0.12) for i, f in enumerate((440, 554, 659, 880, 988))), tone(1760, 0.7, glass, decay=5, attack=0.002, start=0.62)),
        "click": tone(1175, 0.025, ((1, 1), (2, 0.18), (3, 0.06)), decay=150, attack=0.002),
        "whoosh": shape(noise(0.9, 0.94), lambda t, d: math.sin(math.pi * t / d) ** 1.5),
    },
    "airhiss": {  # Potato farm: an air lock, a soft beep, a glove on canvas
        "notification": mix(tone(698, 0.12, ((1, 1),), decay=14, attack=0.004), tone(698, 0.2, ((1, 1),), decay=12, attack=0.004, start=0.19)),
        "unlock": mix(shape(noise(0.6, 0.45), lambda t, d: 0.5 * (1 - t / d) ** 2), tone(523, 0.16, ((1, 1),), decay=12, attack=0.004, start=0.34), tone(784, 0.3, ((1, 1),), decay=9, attack=0.004, start=0.5)),
        "lock": mix(tone(784, 0.14, ((1, 1),), decay=12, attack=0.004), tone(523, 0.16, ((1, 1),), decay=12, attack=0.004, start=0.15), shape(noise(0.5, 0.45), lambda t, d: 0.5 * (t / d) ** 2), tone(98, 0.24, wood, decay=16, attack=0.001, start=0.48)),
        "dismiss": shape(noise(0.1, 0.8), lambda t, d: (1 - t / d) * (0.6 + 0.4 * math.sin(2 * math.pi * 60 * t))),
        "bell": mix(*(tone(f, 0.16, ((1, 1),), decay=9, attack=0.004, start=s) for f, s in ((659, 0), (659, 0.24), (659, 0.48), (880, 0.8)))),
        "quest": mix(*(tone(f, 0.3, ((1, 1),), decay=7, attack=0.004, start=i * 0.13) for i, f in enumerate((349, 440, 523, 698, 880)))),
        "click": mix(tone(1047, 0.018, ((1, 1),), decay=170, attack=0.001), tone(196, 0.02, wood, decay=150, attack=0.001)),
        "whoosh": shape(noise(0.7, 0.5), lambda t, d: min(1, t / 0.04) * (1 - t / d) ** 2),
    },
    "icehorn": {  # Frost axe: a low horn over snow, an axe in wood, ice that gives
        "notification": mix(tone(147, 0.6, REED, decay=4, attack=0.06), tone(220, 0.5, glass, decay=7, attack=0.002, start=0.14)),
        "unlock": mix(tone(98, 1.0, REED, decay=2.2, attack=0.14), tone(147, 0.9, REED, decay=2.4, attack=0.12, start=0.16)),
        "lock": mix(tone(131, 0.3, wood, decay=14, attack=0.001), shape(noise(0.3, 0.2), lambda t, d: 0.4 * (1 - t / d) ** 3), tone(87, 0.5, wood, decay=8, attack=0.001, start=0.2)),
        "dismiss": mix(*(tone(f, 0.05, glass, decay=60, attack=0.001, start=i * 0.03) for i, f in enumerate((1865, 1480, 1245)))),
        "bell": mix(*(tone(f, 0.9, REED, decay=2, attack=0.1, start=i * 0.7) for i, f in enumerate((131, 175)))),
        "quest": mix(*(tone(f, 0.8, REED, decay=2.4, attack=0.07, start=i * 0.2) for i, f in enumerate((98, 147, 196, 220))), tone(587, 0.8, glass, decay=5, attack=0.002, start=0.78)),
        "click": mix(tone(1480, 0.02, glass, decay=160, attack=0.001), tone(165, 0.02, wood, decay=150, attack=0.001)),
        "whoosh": mix(*(shape(noise(0.16, 0.7, start=i * 0.17), lambda t, d: math.sin(math.pi * t / d)) for i in range(4))),
    },
    "lanewood": {  # White Russian lane: a ball on boards, pins, an electric organ in the next room
        "notification": mix(*(tone(f, 0.16, wood, decay=26, attack=0.001, start=s) for f, s in ((523, 0), (659, 0.05), (587, 0.09), (784, 0.15)))),
        "unlock": mix(shape(noise(0.5, 0.96), lambda t, d: 0.9 * (t / d)), *(tone(f, 0.2, wood, decay=22, attack=0.001, start=0.5 + i * 0.035) for i, f in enumerate((494, 740, 587, 880, 659)))),
        "lock": mix(*(tone(f, 0.7, organ, decay=3, attack=0.02, start=s) for f, s in ((294, 0), (233, 0.16), (196, 0.32)))),
        "dismiss": shape(noise(0.16, 0.93), lambda t, d: (1 - t / d) ** 1.5),
        "bell": mix(*(tone(f, 0.5, organ, decay=3, attack=0.01, start=i * 0.24) for i, f in enumerate((392, 494, 587, 494)))),
        "quest": mix(*(tone(f, 0.45, organ, decay=3.4, attack=0.01, start=i * 0.13) for i, f in enumerate((294, 370, 440, 587))), *(tone(f, 0.2, wood, decay=22, attack=0.001, start=0.62 + i * 0.04) for i, f in enumerate((740, 587, 880, 659)))),
        "click": tone(587, 0.03, wood, decay=110, attack=0.001),
        "whoosh": shape(noise(0.8, 0.95), lambda t, d: (t / d) ** 0.6 * (1 - t / d) * (0.8 + 0.2 * math.sin(2 * math.pi * 14 * t))),
    },
    "emptyhall": {  # Hedge maze roast: typewriter keys in a large room, a lift bell, wheels on carpet and wood
        "notification": mix(tone(1319, 0.5, glass, decay=7, attack=0.001), tone(185, 0.3, organ, decay=6, attack=0.05)),
        "unlock": mix(*(tone(f, 1.0, organ, decay=1.8, attack=0.22, start=s) for f, s in ((139, 0), (147, 0.08), (208, 0.2)))),
        "lock": mix(tone(208, 0.8, organ, decay=2.6, attack=0.1), tone(139, 0.9, organ, decay=2.4, attack=0.12, start=0.2), tone(92, 0.3, wood, decay=14, attack=0.001, start=0.5)),
        "dismiss": mix(*(shape(noise(0.025, 0.15, start=i * 0.06), lambda t, d: (1 - t / d) ** 2) for i in range(2))),
        "bell": mix(*(tone(1319, 0.9, glass, decay=4, attack=0.001, start=i * 0.55) for i in range(2)), *(tone(1976, 0.5, glass, decay=7, attack=0.001, start=i * 0.55) for i in range(2))),
        "quest": mix(*(shape(noise(0.025, 0.15, start=i * 0.08), lambda t, d: (1 - t / d) ** 2) for i in range(5)), tone(1319, 1.0, glass, decay=3.4, attack=0.001, start=0.48), tone(208, 0.8, organ, decay=2.6, attack=0.1, start=0.48)),
        "click": mix(tone(1047, 0.016, wood, decay=190, attack=0.001), tone(262, 0.02, wood, decay=150, attack=0.001)),
        "whoosh": shape(noise(0.8, 0.85), lambda t, d: math.sin(math.pi * t / d) * (1 if t < d * 0.45 else 0.5)),
    },
    "harbourbell": {  # Bakery by the sea: a shop bell, an accordion at the quay, a broom on tiles
        "notification": struck((1568, 1319), glass, 9, 0.09, 0.4),
        "unlock": mix(tone(392, 0.5, REED, decay=4, attack=0.04), tone(494, 0.5, REED, decay=4, attack=0.04, start=0.12), tone(587, 0.6, REED, decay=3.6, attack=0.04, start=0.24)),
        "lock": mix(tone(587, 0.4, REED, decay=5, attack=0.04), tone(440, 0.5, REED, decay=4.4, attack=0.04, start=0.14), tone(1568, 0.3, glass, decay=12, attack=0.001, start=0.34)),
        "dismiss": shape(noise(0.15, 0.5), lambda t, d: math.sin(math.pi * t / d) * (0.6 + 0.4 * math.sin(2 * math.pi * 45 * t))),
        "bell": struck((1319, 1568, 1319, 1976), glass, 6, 0.19, 0.7),
        "quest": mix(*(tone(f, 0.4, REED, decay=4, attack=0.03, start=i * 0.12) for i, f in enumerate((392, 494, 587, 784))), tone(1976, 0.7, glass, decay=5, attack=0.002, start=0.5)),
        "click": tone(1319, 0.025, glass, decay=140, attack=0.001),
        "whoosh": mix(*(shape(noise(0.34, 0.6, start=i * 0.36), lambda t, d: (t / d) * (1 - t / d) * 4) for i in range(2))),
    },
    "brothgong": {  # Noodle-shop dojo: a small gong, a wooden spoon on a pot, a bowed string slide
        "notification": mix(glide(587, 659, 0.16, attack=0.01, release=0.05), glide(784, 880, 0.24, attack=0.01, release=0.1, start=0.17)),
        "unlock": mix(tone(165, 1.1, glass, decay=2.4, attack=0.004), tone(248, 0.9, glass, decay=3, attack=0.004), glide(440, 587, 0.3, attack=0.03, release=0.1, start=0.3)),
        "lock": mix(glide(587, 392, 0.3, attack=0.02, release=0.1), tone(165, 0.9, glass, decay=3.4, attack=0.003, start=0.26)),
        "dismiss": mix(*(tone(f, 0.05, wood, decay=60, attack=0.001, start=i * 0.05) for i, f in enumerate((784, 587)))),
        "bell": mix(*(tone(165, 1.2, glass, decay=2.2, attack=0.003, start=i * 0.75) for i in range(2)), *(tone(417, 0.6, glass, decay=5, attack=0.003, start=i * 0.75) for i in range(2))),
        "quest": mix(*(tone(f, 0.24, wood, decay=14, attack=0.001, start=i * 0.1) for i, f in enumerate((440, 494, 587, 659, 880))), tone(165, 1.0, glass, decay=2.6, attack=0.003, start=0.55), tone(248, 0.9, glass, decay=3, attack=0.003, start=0.55)),
        "click": tone(784, 0.025, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.5, 0.7), lambda t, d: (t / d) ** 2 * (1 - t / d) * 6),
    },
    "hearthlute": {  # Northern crest: a plucked lute by a fire, a tankard on oak, a low hum
        "notification": mix(tone(294, 0.4, REED, decay=9, attack=0.002), tone(440, 0.45, REED, decay=8, attack=0.002, start=0.12)),
        "unlock": mix(*(tone(f, 0.7, REED, decay=5, attack=0.002, start=i * 0.09) for i, f in enumerate((147, 220, 294, 349)))),
        "lock": mix(tone(110, 0.3, wood, decay=18, attack=0.001), tone(147, 0.6, REED, decay=6, attack=0.002, start=0.12)),
        "dismiss": tone(196, 0.1, wood, decay=40, attack=0.001),
        "bell": mix(*(tone(f, 0.9, REED, decay=3.4, attack=0.002, start=i * 0.6) for i, f in enumerate((220, 196)))),
        "quest": mix(*(tone(f, 0.5, REED, decay=6, attack=0.002, start=i * 0.13) for i, f in enumerate((294, 349, 440, 523, 587))), tone(147, 1.0, REED, decay=2.6, attack=0.02, start=0.5)),
        "click": tone(330, 0.03, wood, decay=110, attack=0.001),
        "whoosh": shape(noise(0.5, 0.95), lambda t, d: 0.8 * math.sin(math.pi * t / d) ** 2),
    },
    "attichum": {  # Dust bowl: a slow organ chord, a book falling flat, a clock tick
        "notification": mix(tone(440, 0.5, glass, decay=5, attack=0.03), tone(659, 0.5, glass, decay=5, attack=0.03, start=0.16)),
        "unlock": mix(*(tone(f, 1.1, REED, decay=1.6, attack=0.2, start=i * 0.05) for i, f in enumerate((110, 165, 247)))),
        "lock": mix(shape(noise(0.12, 0.9), lambda t, d: (1 - t / d) ** 4), tone(98, 0.5, wood, decay=10, attack=0.001)),
        "dismiss": mix(tone(1245, 0.03, wood, decay=120, attack=0.001), tone(1109, 0.03, wood, decay=120, attack=0.001, start=0.1)),
        "bell": mix(*(tone(f, 1.0, REED, decay=1.8, attack=0.12, start=i * 0.65) for i, f in enumerate((220, 262)))),
        "quest": mix(*(tone(f, 0.9, REED, decay=2, attack=0.09, start=i * 0.17) for i, f in enumerate((165, 220, 262, 330, 440)))),
        "click": tone(1109, 0.02, wood, decay=170, attack=0.001),
        "whoosh": shape(noise(0.6, 0.85), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.7 + 0.3 * math.sin(t * 50))),
    },
    "basementtape": {  # The truth is in there: a whistled third, a drawer on its rails, a tape button
        "notification": mix(glide(659, 784, 0.22, attack=0.03, release=0.06), glide(784, 740, 0.3, attack=0.02, release=0.14, start=0.24)),
        "unlock": mix(shape(noise(0.34, 0.8), lambda t, d: 0.6 * math.sin(math.pi * t / d)), tone(220, 0.8, glass, decay=3.4, attack=0.05, start=0.26), tone(330, 0.8, glass, decay=3.4, attack=0.05, start=0.32)),
        "lock": mix(shape(noise(0.24, 0.8), lambda t, d: 0.6 * (t / d) ** 2), tone(123, 0.4, wood, decay=14, attack=0.001, start=0.24)),
        "dismiss": mix(tone(330, 0.03, wood, decay=110, attack=0.001), tone(247, 0.04, wood, decay=90, attack=0.001, start=0.05)),
        "bell": mix(*(tone(f, 0.16, glass, decay=12, attack=0.002, start=i * 0.17) for i, f in enumerate((880, 740, 880, 740)))),
        "quest": mix(glide(440, 659, 0.3, attack=0.03, release=0.06), glide(659, 784, 0.24, attack=0.02, release=0.06, start=0.32), glide(784, 988, 0.5, attack=0.02, release=0.24, start=0.58)),
        "click": tone(523, 0.022, wood, decay=150, attack=0.001),
        "whoosh": shape(noise(0.4, 0.6), lambda t, d: (1 - t / d) ** 2 * min(1, t * 30)),
    },
    "tubewhoosh": {  # Delivery city: air in a glass tube, a cheap robot chirp, a dock buzzer
        "notification": mix(glide(880, 1319, 0.1, attack=0.004, release=0.03), glide(988, 1480, 0.12, attack=0.004, release=0.04, start=0.13)),
        "unlock": mix(shape(noise(0.36, 0.6), lambda t, d: (t / d) ** 2), glide(330, 988, 0.34, attack=0.02, release=0.08), tone(1319, 0.5, glass, decay=6, attack=0.002, start=0.36)),
        "lock": mix(glide(988, 262, 0.34, attack=0.01, release=0.08), shape(noise(0.3, 0.6), lambda t, d: 0.7 * (1 - t / d) ** 2)),
        "dismiss": glide(1175, 784, 0.07, attack=0.003, release=0.02),
        "bell": mix(*(tone(f, 0.22, REED, decay=7, attack=0.005, start=i * 0.3) for i, f in enumerate((349, 349, 262)))),
        "quest": mix(*(glide(f, f * 1.26, 0.1, attack=0.004, release=0.03, start=i * 0.1) for i, f in enumerate((523, 659, 784, 1047))), tone(1568, 0.6, glass, decay=5, attack=0.002, start=0.44)),
        "click": tone(1760, 0.018, glass, decay=180, attack=0.001),
        "whoosh": mix(shape(noise(0.44, 0.45), lambda t, d: math.sin(math.pi * t / d)), glide(262, 784, 0.4, attack=0.08, release=0.16)),
    },
    "porchchime": {  # Wax on: a small wind chime, a bamboo flute, a cloth on paint
        "notification": mix(*(tone(f, 0.6, glass, decay=6, attack=0.002, start=s) for f, s in ((988, 0), (1319, 0.07), (1175, 0.19)))),
        "unlock": mix(glide(440, 494, 0.3, attack=0.06, release=0.08), glide(659, 587, 0.5, attack=0.05, release=0.2, start=0.3)),
        "lock": mix(glide(587, 440, 0.4, attack=0.04, release=0.16), tone(988, 0.5, glass, decay=7, attack=0.002, start=0.34)),
        "dismiss": shape(noise(0.12, 0.75), lambda t, d: math.sin(math.pi * t / d)),
        "bell": mix(*(tone(f, 0.9, glass, decay=3.6, attack=0.002, start=i * 0.4) for i, f in enumerate((784, 988, 880)))),
        "quest": mix(glide(440, 494, 0.18, attack=0.03, release=0.04), glide(587, 659, 0.2, attack=0.03, release=0.05, start=0.2), glide(784, 880, 0.5, attack=0.03, release=0.24, start=0.42), tone(1319, 0.7, glass, decay=5, attack=0.002, start=0.7)),
        "click": tone(1175, 0.022, wood, decay=150, attack=0.001),
        "whoosh": mix(*(shape(noise(0.2, 0.75, start=i * 0.2), lambda t, d: math.sin(math.pi * t / d)) for i in range(2))),
    },
    "yardgong": {  # Temple gong: a struck gong, a board breaking, a low drum
        "notification": mix(tone(165, 0.9, glass, decay=4, attack=0.004), tone(247, 0.8, glass, decay=4.4, attack=0.004, start=0.02)),
        "unlock": mix(*(tone(f, 1.5, glass, decay=2.2, attack=0.006, start=i * 0.012) for i, f in enumerate((98, 147, 233, 311)))),
        "lock": mix(tone(82, 0.5, wood, decay=10, attack=0.001), tone(82, 0.6, wood, decay=9, attack=0.001, start=0.2)),
        "dismiss": mix(shape(noise(0.05, 0.8), lambda t, d: (1 - t / d) ** 3), tone(440, 0.05, wood, decay=70, attack=0.001)),
        "bell": mix(*(tone(f, 1.2, glass, decay=2.6, attack=0.005, start=i * 0.7) for i, f in enumerate((131, 131)))),
        "quest": mix(*(tone(f, 0.24, wood, decay=18, attack=0.001, start=i * 0.13) for i, f in enumerate((110, 110, 147, 196))), tone(147, 1.4, glass, decay=2.2, attack=0.006, start=0.54)),
        "click": tone(262, 0.03, wood, decay=120, attack=0.001),
        "whoosh": shape(noise(0.3, 0.6), lambda t, d: math.sin(math.pi * t / d) ** 3),
    },
    "loungevibes": {  # Casino heist: soft vibraphone chords, a chip on felt, a dial's click
        "notification": mix(tone(587, 0.7, glass, decay=5, attack=0.006), tone(740, 0.7, glass, decay=5, attack=0.006, start=0.1)),
        "unlock": mix(*(tone(1480, 0.02, wood, decay=170, attack=0.001, start=i * 0.06) for i in range(4)), *(tone(f, 1.0, glass, decay=3, attack=0.01, start=0.3) for f in (294, 370, 440))),
        "lock": mix(tone(220, 0.1, wood, decay=34, attack=0.001), tone(147, 0.7, glass, decay=5, attack=0.006, start=0.1)),
        "dismiss": mix(tone(1568, 0.03, wood, decay=110, attack=0.001), tone(1319, 0.03, wood, decay=110, attack=0.001, start=0.045)),
        "bell": mix(*(tone(f, 0.8, glass, decay=3.6, attack=0.006, start=i * 0.4) for i, f in enumerate((440, 554)))),
        "quest": mix(*(tone(f, 0.6, glass, decay=4.4, attack=0.006, start=i * 0.1) for i, f in enumerate((294, 370, 440, 554, 659))), *(tone(f, 0.05, wood, decay=70, attack=0.001, start=0.6 + i * 0.05) for i, f in enumerate((1568, 1760, 1976)))),
        "click": tone(1480, 0.02, wood, decay=170, attack=0.001),
        "whoosh": shape(noise(0.26, 0.5), lambda t, d: (1 - t / d) ** 1.5 * min(1, t * 40)),
    },
    "roadslide": {  # Desert blue: a slide on a steel string, glass breaking small, an engine turning over
        "notification": mix(glide(294, 330, 0.3, attack=0.004, release=0.16), tone(440, 0.5, REED, decay=7, attack=0.003, start=0.14)),
        "unlock": mix(shape(noise(0.4, 0.9), lambda t, d: 0.6 * (0.5 + 0.5 * math.sin(t * 90)) * (t / d)), tone(147, 0.9, REED, decay=4, attack=0.004, start=0.34), tone(220, 0.9, REED, decay=4, attack=0.004, start=0.38)),
        "lock": mix(glide(294, 220, 0.4, attack=0.006, release=0.2), tone(110, 0.5, wood, decay=12, attack=0.001, start=0.26)),
        "dismiss": mix(*(tone(f, 0.05, glass, decay=60, attack=0.001, start=i * 0.022) for i, f in enumerate((2093, 2637, 2349)))),
        "bell": mix(*(glide(f, f * 1.12, 0.5, attack=0.006, release=0.26, start=i * 0.6) for i, f in enumerate((220, 196)))),
        "quest": mix(*(tone(f, 0.5, REED, decay=6, attack=0.003, start=i * 0.14) for i, f in enumerate((147, 220, 294, 330))), glide(392, 440, 0.7, attack=0.01, release=0.4, start=0.58)),
        "click": tone(2093, 0.018, glass, decay=180, attack=0.001),
        "whoosh": shape(noise(0.5, 0.9), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(t * 70))),
    },
    "squadradio": {  # Precinct nine: a radio's two beeps, a cuff's ratchet, a short brass stab
        "notification": mix(tone(1047, 0.09, glass, decay=14, attack=0.002), tone(1047, 0.09, glass, decay=14, attack=0.002, start=0.13), shape(noise(0.1, 0.4), lambda t, d: 0.3 * (1 - t / d))),
        "unlock": mix(*(tone(880, 0.02, wood, decay=150, attack=0.001, start=i * 0.035) for i in range(6)), tone(262, 0.5, REED, decay=6, attack=0.01, start=0.26), tone(392, 0.5, REED, decay=6, attack=0.01, start=0.26)),
        "lock": mix(*(tone(740, 0.02, wood, decay=150, attack=0.001, start=i * 0.04) for i in range(4)), tone(165, 0.16, wood, decay=30, attack=0.001, start=0.17)),
        "dismiss": shape(noise(0.07, 0.4), lambda t, d: 0.7 * (1 - t / d) ** 2),
        "bell": mix(*(glide(a, b, 0.34, attack=0.02, release=0.06, start=i * 0.36) for i, (a, b) in enumerate(((587, 784), (784, 587))))),
        "quest": mix(*(tone(f, 0.28, REED, decay=9, attack=0.008, start=s) for f, s in ((262, 0), (330, 0), (330, 0.14), (392, 0.14), (392, 0.34), (523, 0.34), (659, 0.34)))),
        "click": tone(880, 0.02, wood, decay=160, attack=0.001),
        "whoosh": shape(noise(0.28, 0.4), lambda t, d: (t / d) * (1 - t / d) * 4),
    },
    "deckhorn": {  # Flight deck: steam off the rail, a low deck horn, a headset's chirp
        "notification": mix(tone(784, 0.14, glass, decay=12, attack=0.004), tone(1175, 0.3, glass, decay=9, attack=0.004, start=0.1)),
        "unlock": mix(shape(noise(0.6, 0.7), lambda t, d: (t / d) ** 2 * 0.8), glide(196, 587, 0.6, attack=0.06, release=0.2)),
        "lock": mix(glide(440, 147, 0.5, attack=0.02, release=0.2), shape(noise(0.4, 0.7), lambda t, d: 0.5 * (1 - t / d) ** 2)),
        "dismiss": tone(1175, 0.05, glass, decay=50, attack=0.002),
        "bell": mix(*(tone(f, 0.8, REED, decay=1.6, attack=0.06, start=i * 0.02) for i, f in enumerate((147, 185)))),
        "quest": mix(*(tone(f, 0.5, glass, decay=5, attack=0.01, start=i * 0.13) for i, f in enumerate((392, 587, 784, 880))), shape(noise(0.8, 0.7), lambda t, d: 0.4 * math.sin(math.pi * t / d))),
        "click": tone(1175, 0.018, glass, decay=170, attack=0.001),
        "whoosh": shape(noise(0.7, 0.75), lambda t, d: (1 - t / d) ** 1.4 * min(1, t * 14)),
    },
    "tavernroll": {  # Natural twenty: dice on a table, a lute's low strings, a heavy door
        "notification": mix(*(tone(f, 0.05, wood, decay=70, attack=0.001, start=s) for f, s in ((620, 0), (540, 0.07), (590, 0.12), (500, 0.155))), tone(330, 0.5, REED, decay=7, attack=0.003, start=0.2)),
        "unlock": mix(tone(98, 0.2, wood, decay=22, attack=0.001), *(tone(f, 0.9, REED, decay=4.4, attack=0.003, start=0.16 + i * 0.07) for i, f in enumerate((165, 247, 330)))),
        "lock": mix(tone(110, 0.12, wood, decay=28, attack=0.001), tone(73, 0.6, wood, decay=10, attack=0.001, start=0.13)),
        "dismiss": mix(tone(560, 0.04, wood, decay=80, attack=0.001), tone(480, 0.05, wood, decay=70, attack=0.001, start=0.05)),
        "bell": mix(*(tone(f, 0.9, REED, decay=4, attack=0.003, start=i * 0.45) for i, f in enumerate((247, 220)))),
        "quest": mix(*(tone(f, 0.04, wood, decay=75, attack=0.001, start=i * 0.05) for i, f in enumerate((620, 510, 580, 470))), *(tone(f, 0.8, REED, decay=4.6, attack=0.003, start=0.26 + i * 0.11) for i, f in enumerate((220, 277, 330, 440, 554)))),
        "click": tone(590, 0.025, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.34, 0.5), lambda t, d: math.sin(math.pi * t / d) ** 2 * 0.8),
    },
    "liftbell": {  # Tower on Christmas Eve: a lift's bell, air in a duct, a bolt going home
        "notification": tone(1319, 0.9, glass, decay=5, attack=0.002),
        "unlock": mix(tone(988, 0.6, glass, decay=6, attack=0.002), shape(noise(0.5, 0.35), lambda t, d: 0.5 * math.sin(math.pi * t / d)), tone(1319, 0.8, glass, decay=5, attack=0.002, start=0.22)),
        "lock": mix(shape(noise(0.3, 0.3), lambda t, d: 0.5 * (t / d)), tone(123, 0.3, wood, decay=18, attack=0.001, start=0.28), tone(92, 0.4, wood, decay=14, attack=0.001, start=0.34)),
        "dismiss": tone(988, 0.07, glass, decay=40, attack=0.002),
        "bell": mix(*(tone(f, 0.9, glass, decay=4, attack=0.002, start=i * 0.5) for i, f in enumerate((1319, 1047)))),
        "quest": mix(*(tone(f, 0.7, glass, decay=5, attack=0.002, start=i * 0.12) for i, f in enumerate((659, 784, 988, 1175, 1568)))),
        "click": tone(1760, 0.018, wood, decay=180, attack=0.001),
        "whoosh": shape(noise(0.6, 0.35), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "draindrip": {  # We all float: drips in a drain, a music box gone slow, far thunder
        "notification": mix(glide(880, 1320, 0.07, attack=0.002, release=0.04), glide(700, 1100, 0.08, attack=0.002, release=0.05, start=0.16)),
        "unlock": mix(*(tone(f, 0.9, glass, decay=4, attack=0.003, start=i * 0.17) for i, f in enumerate((587, 698, 880)))),
        "lock": mix(glide(900, 520, 0.12, attack=0.002, release=0.07), shape(noise(0.8, 0.15), lambda t, d: 0.7 * (1 - t / d) ** 2 * min(1, t * 9))),
        "dismiss": glide(760, 1180, 0.06, attack=0.002, release=0.03),
        "bell": mix(*(tone(f, 1.1, glass, decay=3, attack=0.003, start=i * 0.55) for i, f in enumerate((698, 659)))),
        "quest": mix(*(tone(f, 0.8, glass, decay=4, attack=0.003, start=i * 0.16) for i, f in enumerate((440, 587, 698, 659, 880))), glide(900, 1400, 0.07, attack=0.002, release=0.04, start=0.95)),
        "click": glide(1000, 1300, 0.025, attack=0.001, release=0.015),
        "whoosh": shape(noise(0.7, 0.3), lambda t, d: math.sin(math.pi * t / d) * (0.7 + 0.3 * math.sin(t * 38))),
    },
    "sandhorn": {  # Arena sand: a long low horn, hands on a frame drum, sand running
        "notification": mix(tone(131, 0.3, wood, decay=14, attack=0.001), tone(196, 0.24, wood, decay=18, attack=0.001, start=0.15)),
        "unlock": mix(glide(147, 220, 0.9, attack=0.08, release=0.4), tone(98, 0.5, wood, decay=9, attack=0.001)),
        "lock": mix(tone(98, 0.4, wood, decay=12, attack=0.001), tone(98, 0.4, wood, decay=12, attack=0.001, start=0.22), tone(65, 0.7, wood, decay=8, attack=0.001, start=0.44)),
        "dismiss": shape(noise(0.12, 0.7), lambda t, d: 0.7 * (1 - t / d) ** 2),
        "bell": mix(*(tone(f, 0.9, REED, decay=1.8, attack=0.08, start=i * 0.6) for i, f in enumerate((147, 220)))),
        "quest": mix(*(tone(131, 0.2, wood, decay=20, attack=0.001, start=s) for s in (0, 0.14, 0.21, 0.35)), *(tone(f, 0.9, REED, decay=2.4, attack=0.05, start=0.46) for f in (147, 220, 294))),
        "click": tone(196, 0.03, wood, decay=110, attack=0.001),
        "whoosh": shape(noise(0.6, 0.8), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(t * 25))),
    },
    "matchday": {  # Biscuits with the boss: a whistle, a ball struck, clapping in time
        "notification": mix(glide(2093, 2217, 0.09, attack=0.006, release=0.03), glide(2093, 2217, 0.2, attack=0.006, release=0.08, start=0.13)),
        "unlock": mix(tone(110, 0.14, wood, decay=30, attack=0.001), *(tone(f, 0.6, glass, decay=5, attack=0.006, start=0.12 + i * 0.08) for i, f in enumerate((392, 494, 587)))),
        "lock": mix(glide(2217, 1976, 0.3, attack=0.01, release=0.14), tone(98, 0.3, wood, decay=16, attack=0.001, start=0.3)),
        "dismiss": tone(123, 0.1, wood, decay=40, attack=0.001),
        "bell": mix(*(glide(2093, 2217, 0.16, attack=0.008, release=0.06, start=i * 0.26) for i in range(3))),
        "quest": mix(shape(noise(0.4, 0.5), lambda t, d: max(0, 1 - (t % 0.13) / 0.045) ** 2), *(tone(f, 0.5, glass, decay=6, attack=0.006, start=0.1 + i * 0.13) for i, f in enumerate((392, 494, 587, 784))), glide(2093, 2217, 0.3, attack=0.01, release=0.14, start=0.66)),
        "click": tone(147, 0.03, wood, decay=110, attack=0.001),
        "whoosh": shape(noise(0.45, 0.85), lambda t, d: (1 - t / d) ** 1.3 * min(1, t * 12)),
    },
    "chessclock": {  # Mate in two: a piece set down on felt, a clock's button, an old hall clock
        "notification": mix(tone(392, 0.07, wood, decay=55, attack=0.001), tone(523, 0.5, glass, decay=7, attack=0.002, start=0.09)),
        "unlock": mix(tone(330, 0.06, wood, decay=60, attack=0.001), tone(392, 0.06, wood, decay=60, attack=0.001, start=0.13), tone(523, 0.7, glass, decay=5.5, attack=0.002, start=0.26)),
        "lock": mix(tone(196, 0.1, wood, decay=34, attack=0.001), tone(147, 0.4, wood, decay=14, attack=0.001, start=0.16)),
        "dismiss": tone(440, 0.05, wood, decay=75, attack=0.001),
        "bell": mix(*(tone(f, 1.1, glass, decay=3.2, attack=0.003, start=i * 0.55) for i, f in enumerate((523, 392)))),
        "quest": mix(*(tone(f, 0.05, wood, decay=65, attack=0.001, start=i * 0.14) for i, f in enumerate((330, 392, 440))), *(tone(f, 0.8, glass, decay=4.6, attack=0.003, start=0.46 + i * 0.12) for i, f in enumerate((392, 523, 659)))),
        "click": tone(466, 0.025, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.3, 0.4), lambda t, d: 0.7 * math.sin(math.pi * t / d) ** 2),
    },
    "islandtrade": {  # Wood for wheat: sticks laid on a table, a small pipe tune, surf
        "notification": mix(tone(587, 0.16, REED, decay=12, attack=0.01), tone(784, 0.4, REED, decay=7, attack=0.01, start=0.14)),
        "unlock": mix(*(tone(f, 0.4, REED, decay=7, attack=0.012, start=i * 0.13) for i, f in enumerate((392, 494, 587)))),
        "lock": mix(tone(294, 0.08, wood, decay=45, attack=0.001), tone(247, 0.1, wood, decay=40, attack=0.001, start=0.11), shape(noise(0.7, 0.3), lambda t, d: 0.5 * math.sin(math.pi * t / d) ** 2)),
        "dismiss": mix(tone(523, 0.04, wood, decay=80, attack=0.001), tone(587, 0.04, wood, decay=80, attack=0.001, start=0.06)),
        "bell": mix(*(tone(f, 0.7, REED, decay=4, attack=0.015, start=i * 0.42) for i, f in enumerate((784, 587)))),
        "quest": mix(*(tone(f, 0.45, REED, decay=7, attack=0.012, start=i * 0.13) for i, f in enumerate((392, 440, 494, 587, 784)))),
        "click": tone(554, 0.025, wood, decay=125, attack=0.001),
        "whoosh": shape(noise(0.7, 0.4), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.85 + 0.15 * math.sin(t * 17))),
    },
    "wardrum": {  # Chrome and coffee: big drums, an engine catching, a spray can
        "notification": mix(tone(82, 0.3, wood, decay=14, attack=0.001), tone(82, 0.3, wood, decay=14, attack=0.001, start=0.17), tone(330, 0.3, REED, decay=10, attack=0.004, start=0.17)),
        "unlock": mix(glide(55, 98, 0.7, attack=0.03, release=0.3), *(tone(98, 0.14, wood, decay=30, attack=0.001, start=i * 0.11) for i in range(4))),
        "lock": mix(glide(98, 49, 0.6, attack=0.01, release=0.35), tone(65, 0.5, wood, decay=10, attack=0.001, start=0.34)),
        "dismiss": shape(noise(0.16, 0.9), lambda t, d: 0.8 * (1 - t / d) ** 1.5),
        "bell": mix(*(tone(f, 0.6, REED, decay=5, attack=0.006, start=i * 0.36) for i, f in enumerate((220, 220, 165)))),
        "quest": mix(*(tone(82, 0.22, wood, decay=18, attack=0.001, start=s) for s in (0, 0.16, 0.24, 0.4)), *(tone(f, 0.9, REED, decay=3.2, attack=0.01, start=0.5) for f in (165, 247, 330))),
        "click": tone(123, 0.035, wood, decay=100, attack=0.001),
        "whoosh": shape(noise(0.5, 0.9), lambda t, d: min(1, t * 20) * (1 - t / d) ** 0.8),
    },
    "forgeyard": {  # By order of the barista: a hammer on an anvil, a works bell, steam
        "notification": mix(tone(880, 0.35, glass, decay=11, attack=0.001), tone(220, 0.1, wood, decay=40, attack=0.001)),
        "unlock": mix(tone(880, 0.25, glass, decay=14, attack=0.001), tone(880, 0.5, glass, decay=8, attack=0.001, start=0.24), tone(220, 0.1, wood, decay=40, attack=0.001, start=0.24)),
        "lock": mix(shape(noise(0.5, 0.6), lambda t, d: 0.45 * (1 - t / d)), tone(110, 0.5, wood, decay=12, attack=0.001, start=0.12)),
        "dismiss": tone(740, 0.06, glass, decay=46, attack=0.001),
        "bell": mix(*(tone(587, 0.6, glass, decay=4.5, attack=0.002, start=i * 0.3) for i in range(3))),
        "quest": mix(*(tone(880, 0.2, glass, decay=16, attack=0.001, start=s) for s in (0, 0.22)), *(tone(f, 0.8, REED, decay=4, attack=0.01, start=0.44 + i * 0.1) for i, f in enumerate((294, 349, 440, 587)))),
        "click": tone(988, 0.02, glass, decay=150, attack=0.001),
        "whoosh": shape(noise(0.5, 0.7), lambda t, d: math.sin(math.pi * t / d) ** 1.4),
    },
    "bambooknock": {  # Yellow and black: a bamboo spout falling on its stone, water, a bowed low note
        "notification": mix(tone(415, 0.12, wood, decay=32, attack=0.001), tone(831, 0.06, wood, decay=60, attack=0.001)),
        "unlock": mix(glide(1100, 1500, 0.06, attack=0.002, release=0.03), glide(900, 1300, 0.07, attack=0.002, release=0.04, start=0.13), tone(415, 0.14, wood, decay=28, attack=0.001, start=0.36)),
        "lock": mix(shape(noise(0.22, 0.9), lambda t, d: 0.6 * math.sin(math.pi * t / d) ** 2), tone(208, 0.3, wood, decay=18, attack=0.001, start=0.24)),
        "dismiss": shape(noise(0.1, 0.95), lambda t, d: 0.6 * (1 - t / d) ** 2),
        "bell": mix(*(tone(415, 0.14, wood, decay=28, attack=0.001, start=i * 0.5) for i in range(2)), tone(208, 0.9, REED, decay=3, attack=0.05, start=0.5)),
        "quest": mix(tone(415, 0.12, wood, decay=30, attack=0.001), *(tone(f, 0.8, REED, decay=4, attack=0.02, start=0.2 + i * 0.14) for i, f in enumerate((277, 311, 415, 554)))),
        "click": tone(440, 0.025, wood, decay=120, attack=0.001),
        "whoosh": shape(noise(0.28, 0.95), lambda t, d: math.sin(math.pi * t / d) ** 3),
    },
    "cardtable": {  # Full house roast: a card flicked on felt, chips set down, a soft lamp-lit chord
        "notification": mix(shape(noise(0.05, 0.3), lambda t, d: 0.5 * (1 - t / d) ** 2), tone(1180, 0.05, glass, decay=70, attack=0.001, start=0.07), tone(1320, 0.07, glass, decay=55, attack=0.001, start=0.13)),
        "unlock": mix(*(tone(f, 0.05, glass, decay=70, attack=0.001, start=i * 0.06) for i, f in enumerate((1100, 1180, 1250, 1320))), tone(349, 0.6, REED, decay=5, attack=0.02, start=0.26)),
        "lock": mix(shape(noise(0.12, 0.5), lambda t, d: 0.5 * (1 - t / d)), tone(174, 0.35, wood, decay=14, attack=0.001, start=0.12)),
        "dismiss": shape(noise(0.07, 0.4), lambda t, d: 0.6 * (1 - t / d) ** 2),
        "bell": mix(*(tone(f, 0.8, REED, decay=4, attack=0.01, start=i * 0.4) for i, f in enumerate((523, 440)))),
        "quest": mix(*(tone(1180 + i * 40, 0.05, glass, decay=70, attack=0.001, start=i * 0.05) for i in range(6)), *(tone(f, 0.8, REED, decay=4, attack=0.015, start=0.36 + i * 0.1) for i, f in enumerate((349, 440, 523, 698)))),
        "click": tone(1240, 0.02, glass, decay=150, attack=0.001),
        "whoosh": shape(noise(0.24, 0.35), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "luteroad": {  # Toss a coin: plucked gut strings, a coin on a table, wind over the bog
        "notification": mix(tone(294, 0.45, REED, decay=9, attack=0.002), tone(440, 0.45, REED, decay=8, attack=0.002, start=0.12)),
        "unlock": mix(*(tone(f, 0.5, REED, decay=7, attack=0.002, start=i * 0.09) for i, f in enumerate((220, 294, 349, 440)))),
        "lock": mix(*(tone(f, 0.45, REED, decay=8, attack=0.002, start=i * 0.13) for i, f in enumerate((294, 220))), tone(110, 0.3, wood, decay=16, attack=0.001, start=0.26)),
        "dismiss": tone(349, 0.1, REED, decay=34, attack=0.001),
        "bell": mix(*(tone(f, 0.9, REED, decay=4.5, attack=0.002, start=i * 0.3) for i, f in enumerate((440, 349, 294)))),
        "quest": mix(tone(1760, 0.3, glass, decay=14, attack=0.001), *(tone(f, 0.6, REED, decay=6, attack=0.002, start=0.2 + i * 0.1) for i, f in enumerate((220, 294, 349, 440, 587)))),
        "click": tone(587, 0.03, REED, decay=110, attack=0.001),
        "whoosh": shape(noise(0.6, 0.8), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(t * 13))),
    },
    "stillship": {  # Pod bay brew: clean sine notes in a quiet room, a seal closing, air
        "notification": mix(tone(660, 0.3, ((1, 1),), decay=8, attack=0.01), tone(660, 0.4, ((1, 1),), decay=7, attack=0.01, start=0.24)),
        "unlock": mix(glide(220, 330, 0.5, attack=0.08, release=0.2), tone(660, 0.5, ((1, 1),), decay=6, attack=0.02, start=0.34)),
        "lock": mix(shape(noise(0.4, 0.8), lambda t, d: 0.5 * (1 - t / d)), tone(98, 0.4, wood, decay=12, attack=0.002, start=0.36)),
        "dismiss": tone(495, 0.08, ((1, 1),), decay=38, attack=0.003),
        "bell": mix(*(tone(f, 0.9, ((1, 1), (2, 0.15)), decay=3.6, attack=0.01, start=i * 0.5) for i, f in enumerate((660, 495)))),
        "quest": mix(*(tone(f, 0.9, ((1, 1), (2, 0.2)), decay=3.4, attack=0.03, start=i * 0.2) for i, f in enumerate((262, 392, 523, 659)))),
        "click": tone(880, 0.025, ((1, 1),), decay=120, attack=0.002),
        "whoosh": shape(noise(0.45, 0.8), lambda t, d: min(1, t * 9) * (1 - t / d) ** 1.2),
    },
    "whistlewind": {  # Three-way standoff: a whistled pair of notes, a spur, a far bell, hot wind
        "notification": mix(glide(880, 1175, 0.14, attack=0.02, release=0.04), glide(1175, 880, 0.3, attack=0.02, release=0.12, start=0.16)),
        "unlock": mix(*(tone(2350, 0.08, glass, decay=46, attack=0.001, start=i * 0.17) for i in range(2)), tone(330, 0.7, glass, decay=5, attack=0.003, start=0.34)),
        "lock": mix(tone(147, 0.16, wood, decay=26, attack=0.001), tone(165, 0.9, glass, decay=4, attack=0.004, start=0.14)),
        "dismiss": tone(2100, 0.05, glass, decay=70, attack=0.001),
        "bell": mix(*(tone(330, 1.1, glass, decay=3, attack=0.004, start=i * 0.6) for i in range(2))),
        "quest": mix(glide(880, 1175, 0.14, attack=0.02, release=0.04), glide(1175, 1320, 0.14, attack=0.02, release=0.04, start=0.17), glide(1320, 1175, 0.4, attack=0.02, release=0.2, start=0.34), tone(294, 0.9, glass, decay=4, attack=0.004, start=0.34)),
        "click": tone(1900, 0.02, glass, decay=140, attack=0.001),
        "whoosh": shape(noise(0.7, 0.7), lambda t, d: math.sin(math.pi * t / d) ** 1.6),
    },
    "copperarc": {  # Lab spark: a switch blade seating, a low hum, a dry spark
        "notification": mix(shape(noise(0.05, 0.1), lambda t, d: 0.6 * (1 - t / d)), tone(740, 0.35, glass, decay=10, attack=0.001, start=0.05)),
        "unlock": mix(tone(196, 0.1, wood, decay=40, attack=0.001), glide(60, 120, 0.6, attack=0.1, release=0.25, start=0.1), shape(noise(0.06, 0.1, start=0.5), lambda t, d: 0.5 if t > 0.5 else 0)),
        "lock": mix(glide(120, 55, 0.5, attack=0.02, release=0.25), tone(147, 0.14, wood, decay=32, attack=0.001, start=0.4)),
        "dismiss": shape(noise(0.05, 0.15), lambda t, d: 0.6 * (1 - t / d) ** 2),
        "bell": mix(*(tone(740, 0.5, glass, decay=6, attack=0.001, start=i * 0.26) for i in range(3))),
        "quest": mix(glide(60, 180, 0.6, attack=0.05, release=0.2), *(tone(f, 0.8, glass, decay=4.5, attack=0.002, start=0.5 + i * 0.1) for i, f in enumerate((370, 554, 740)))),
        "click": tone(330, 0.025, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.35, 0.5), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "cardtable": {  # Full house roast: a card flicked on felt, chips set down, a soft lamp-lit chord
        "notification": mix(shape(noise(0.05, 0.3), lambda t, d: 0.5 * (1 - t / d) ** 2), tone(1180, 0.05, glass, decay=70, attack=0.001, start=0.07), tone(1320, 0.07, glass, decay=55, attack=0.001, start=0.13)),
        "unlock": mix(*(tone(f, 0.05, glass, decay=70, attack=0.001, start=i * 0.06) for i, f in enumerate((1100, 1180, 1250, 1320))), tone(349, 0.6, REED, decay=5, attack=0.02, start=0.26)),
        "lock": mix(shape(noise(0.12, 0.5), lambda t, d: 0.5 * (1 - t / d)), tone(174, 0.35, wood, decay=14, attack=0.001, start=0.12)),
        "dismiss": shape(noise(0.07, 0.4), lambda t, d: 0.6 * (1 - t / d) ** 2),
        "bell": mix(*(tone(f, 0.8, REED, decay=4, attack=0.01, start=i * 0.4) for i, f in enumerate((523, 440)))),
        "quest": mix(*(tone(1180 + i * 40, 0.05, glass, decay=70, attack=0.001, start=i * 0.05) for i in range(6)), *(tone(f, 0.8, REED, decay=4, attack=0.015, start=0.36 + i * 0.1) for i, f in enumerate((349, 440, 523, 698)))),
        "click": tone(1240, 0.02, glass, decay=150, attack=0.001),
        "whoosh": shape(noise(0.24, 0.35), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
    "luteroad": {  # Toss a coin: plucked gut strings, a coin on a table, wind over the bog
        "notification": mix(tone(294, 0.45, REED, decay=9, attack=0.002), tone(440, 0.45, REED, decay=8, attack=0.002, start=0.12)),
        "unlock": mix(*(tone(f, 0.5, REED, decay=7, attack=0.002, start=i * 0.09) for i, f in enumerate((220, 294, 349, 440)))),
        "lock": mix(*(tone(f, 0.45, REED, decay=8, attack=0.002, start=i * 0.13) for i, f in enumerate((294, 220))), tone(110, 0.3, wood, decay=16, attack=0.001, start=0.26)),
        "dismiss": tone(349, 0.1, REED, decay=34, attack=0.001),
        "bell": mix(*(tone(f, 0.9, REED, decay=4.5, attack=0.002, start=i * 0.3) for i, f in enumerate((440, 349, 294)))),
        "quest": mix(tone(1760, 0.3, glass, decay=14, attack=0.001), *(tone(f, 0.6, REED, decay=6, attack=0.002, start=0.2 + i * 0.1) for i, f in enumerate((220, 294, 349, 440, 587)))),
        "click": tone(587, 0.03, REED, decay=110, attack=0.001),
        "whoosh": shape(noise(0.6, 0.8), lambda t, d: math.sin(math.pi * t / d) ** 2 * (0.8 + 0.2 * math.sin(t * 13))),
    },
    "stillship": {  # Pod bay brew: clean sine notes in a quiet room, a seal closing, air
        "notification": mix(tone(660, 0.3, ((1, 1),), decay=8, attack=0.01), tone(660, 0.4, ((1, 1),), decay=7, attack=0.01, start=0.24)),
        "unlock": mix(glide(220, 330, 0.5, attack=0.08, release=0.2), tone(660, 0.5, ((1, 1),), decay=6, attack=0.02, start=0.34)),
        "lock": mix(shape(noise(0.4, 0.8), lambda t, d: 0.5 * (1 - t / d)), tone(98, 0.4, wood, decay=12, attack=0.002, start=0.36)),
        "dismiss": tone(495, 0.08, ((1, 1),), decay=38, attack=0.003),
        "bell": mix(*(tone(f, 0.9, ((1, 1), (2, 0.15)), decay=3.6, attack=0.01, start=i * 0.5) for i, f in enumerate((660, 495)))),
        "quest": mix(*(tone(f, 0.9, ((1, 1), (2, 0.2)), decay=3.4, attack=0.03, start=i * 0.2) for i, f in enumerate((262, 392, 523, 659)))),
        "click": tone(880, 0.025, ((1, 1),), decay=120, attack=0.002),
        "whoosh": shape(noise(0.45, 0.8), lambda t, d: min(1, t * 9) * (1 - t / d) ** 1.2),
    },
    "whistlewind": {  # Three-way standoff: a whistled pair of notes, a spur, a far bell, hot wind
        "notification": mix(glide(880, 1175, 0.14, attack=0.02, release=0.04), glide(1175, 880, 0.3, attack=0.02, release=0.12, start=0.16)),
        "unlock": mix(*(tone(2350, 0.08, glass, decay=46, attack=0.001, start=i * 0.17) for i in range(2)), tone(330, 0.7, glass, decay=5, attack=0.003, start=0.34)),
        "lock": mix(tone(147, 0.16, wood, decay=26, attack=0.001), tone(165, 0.9, glass, decay=4, attack=0.004, start=0.14)),
        "dismiss": tone(2100, 0.05, glass, decay=70, attack=0.001),
        "bell": mix(*(tone(330, 1.1, glass, decay=3, attack=0.004, start=i * 0.6) for i in range(2))),
        "quest": mix(glide(880, 1175, 0.14, attack=0.02, release=0.04), glide(1175, 1320, 0.14, attack=0.02, release=0.04, start=0.17), glide(1320, 1175, 0.4, attack=0.02, release=0.2, start=0.34), tone(294, 0.9, glass, decay=4, attack=0.004, start=0.34)),
        "click": tone(1900, 0.02, glass, decay=140, attack=0.001),
        "whoosh": shape(noise(0.7, 0.7), lambda t, d: math.sin(math.pi * t / d) ** 1.6),
    },
    "copperarc": {  # Lab spark: a switch blade seating, a low hum, a dry spark
        "notification": mix(shape(noise(0.05, 0.1), lambda t, d: 0.6 * (1 - t / d)), tone(740, 0.35, glass, decay=10, attack=0.001, start=0.05)),
        "unlock": mix(tone(196, 0.1, wood, decay=40, attack=0.001), glide(60, 120, 0.6, attack=0.1, release=0.25, start=0.1), shape(noise(0.06, 0.1, start=0.5), lambda t, d: 0.5 if t > 0.5 else 0)),
        "lock": mix(glide(120, 55, 0.5, attack=0.02, release=0.25), tone(147, 0.14, wood, decay=32, attack=0.001, start=0.4)),
        "dismiss": shape(noise(0.05, 0.15), lambda t, d: 0.6 * (1 - t / d) ** 2),
        "bell": mix(*(tone(740, 0.5, glass, decay=6, attack=0.001, start=i * 0.26) for i in range(3))),
        "quest": mix(glide(60, 180, 0.6, attack=0.05, release=0.2), *(tone(f, 0.8, glass, decay=4.5, attack=0.002, start=0.5 + i * 0.1) for i, f in enumerate((370, 554, 740)))),
        "click": tone(330, 0.025, wood, decay=130, attack=0.001),
        "whoosh": shape(noise(0.35, 0.5), lambda t, d: math.sin(math.pi * t / d) ** 2),
    },
}
# the house set's average loudness (RMS), kept per sound in every family
levels = {"notification": 0.095, "unlock": 0.145, "lock": 0.108, "dismiss": 0.082, "bell": 0.082, "quest": 0.108, "click": 0.051, "whoosh": 0.03}
base = OUT
for fam, sounds in families.items():
    OUT = os.path.join(base, fam)
    os.makedirs(OUT, exist_ok=True)
    for name, samples in sounds.items():
        write(name, samples, rms=levels[name])
OUT = base

print("wrote", ", ".join(sorted(f for f in os.listdir(OUT) if f.endswith(".wav"))), "to", os.path.normpath(OUT))
