# crema sounds (Queue 20.3)

All synthesised by `crema/dev/make-sounds.py` from sine partials, envelopes and seeded noise; no samples. Peak is the loudest sample (full scale 1.0); RMS is the average loudness, which the world families match to the house sound of the same name. `Sounds.play` mutes everything with the Sounds toggle off or in Do not disturb, and rate-limits each sound (`Sounds.gaps`).

## House set (and every sound a family has no take on)

| sound | when it plays | length | peak | RMS | new |
|---|---|---|---|---|---|
| bell | the counter's service bell | 1.30 s | 0.60 | 0.082 |  |
| chirp | the cat catches a flung toy or the mouse | 0.17 s | 0.20 | 0.090 | yes |
| click | a panel (launcher, session, control centre …) opens or closes | 0.03 s | 0.24 | 0.051 | yes |
| dismiss | a ticket is dismissed | 0.12 s | 0.35 | 0.082 |  |
| error | a wrong password | 0.35 s | 0.60 | 0.163 |  |
| goodbye | shut down, restart, log out or suspend from the session menu | 1.45 s | 0.45 | 0.087 | yes |
| lock | the screen locks | 0.23 s | 0.45 | 0.108 |  |
| login | once a login, when the shell first starts | 1.49 s | 0.50 | 0.096 | yes |
| low | battery low | 0.67 s | 0.60 | 0.147 |  |
| meow | the cat brings a gift, bangs the post for a treat, or wants its put-away toys | 0.48 s | 0.23 | 0.110 | yes |
| notification | a notification arrives | 0.40 s | 0.55 | 0.095 |  |
| plug | the charger is plugged in | 0.28 s | 0.55 | 0.175 |  |
| purr | while the cat is stroked (re-plays every 2.2 s, fades out when you stop) | 2.60 s | 0.32 | 0.111 | yes |
| quest | a quest or achievement is done | 0.22 s | 0.50 | 0.108 |  |
| shot | a screenshot | 0.12 s | 0.40 | 0.064 |  |
| tick | a volume or brightness step | 0.04 s | 0.30 | 0.066 |  |
| timer | the brew timer ends | 1.22 s | 0.70 | 0.127 |  |
| unlock | the screen unlocks | 0.54 s | 0.70 | 0.145 |  |
| usb-in | a USB device plugged in | 0.16 s | 0.45 | 0.113 |  |
| usb-out | a USB device removed | 0.16 s | 0.45 | 0.115 |  |
| whoosh | a workspace switch | 0.28 s | 0.16 | 0.030 | yes |

## World families

Each plays its own notification, lock, unlock, dismiss, bell, quest, click and whoosh; a world's family is `soundOf()` in `theme/Themes.js`.

| family | worlds | character |
|---|---|---|
| blip | fallingblocks, mushroomkingdom, blocks, pocket, powerpellet, blueblur | square-wave arpeggios, no tails |
| synth | greenrain, lightcycle, neonrain, testchamber, fluxtime, trashplanet, hyperspace, darkside, frontier, towelday, policebox, spaceranger | soft detuned pads that bend |
| spooky | upsidedown, woe, ghosttour, slimer, cherrypie | low organ minor thirds, wavering |
| chime | greathall, potions, letitsnow | bright glassy chimes, long tails |
| wood | wilds, bathhouse, forestspirit, islandlife, valleyfarm, islandpark, breakfast, spice, cursedrum | a round, dry marimba |
| bubble | reef, wayfinder | bloops rising like air through water |
| toy | donutyellow, orangecouch, papercompany, dreamhouse, pride, balloonhouse, littlechef | pops and springy boings |

| family / sound | length | peak | RMS |
|---|---|---|---|
| blip/bell | 0.24 s | 0.11 | 0.082 |
| blip/click | 0.02 s | 0.08 | 0.047 |
| blip/dismiss | 0.10 s | 0.11 | 0.081 |
| blip/lock | 0.21 s | 0.22 | 0.108 |
| blip/notification | 0.13 s | 0.13 | 0.094 |
| blip/quest | 0.24 s | 0.14 | 0.108 |
| blip/unlock | 0.21 s | 0.29 | 0.145 |
| blip/whoosh | 0.13 s | 0.04 | 0.030 |
| bubble/bell | 0.39 s | 0.19 | 0.082 |
| bubble/click | 0.03 s | 0.09 | 0.049 |
| bubble/dismiss | 0.10 s | 0.15 | 0.082 |
| bubble/lock | 0.23 s | 0.22 | 0.108 |
| bubble/notification | 0.20 s | 0.17 | 0.095 |
| bubble/quest | 0.21 s | 0.20 | 0.108 |
| bubble/unlock | 0.23 s | 0.31 | 0.145 |
| bubble/whoosh | 0.32 s | 0.14 | 0.030 |
| chime/bell | 1.50 s | 0.51 | 0.082 |
| chime/click | 0.03 s | 0.26 | 0.051 |
| chime/dismiss | 0.15 s | 0.47 | 0.082 |
| chime/lock | 0.54 s | 0.59 | 0.108 |
| chime/notification | 0.67 s | 0.56 | 0.095 |
| chime/quest | 0.54 s | 0.54 | 0.108 |
| chime/unlock | 0.76 s | 0.80 | 0.145 |
| chime/whoosh | 0.35 s | 0.15 | 0.030 |
| spooky/bell | 1.20 s | 0.53 | 0.082 |
| spooky/click | 0.04 s | 0.22 | 0.051 |
| spooky/dismiss | 0.18 s | 0.18 | 0.082 |
| spooky/lock | 0.70 s | 0.47 | 0.108 |
| spooky/notification | 0.72 s | 0.56 | 0.095 |
| spooky/quest | 0.70 s | 0.54 | 0.108 |
| spooky/unlock | 0.84 s | 0.69 | 0.145 |
| spooky/whoosh | 0.35 s | 0.23 | 0.030 |
| synth/bell | 0.70 s | 0.36 | 0.082 |
| synth/click | 0.03 s | 0.10 | 0.050 |
| synth/dismiss | 0.14 s | 0.20 | 0.082 |
| synth/lock | 0.35 s | 0.32 | 0.108 |
| synth/notification | 0.30 s | 0.29 | 0.095 |
| synth/quest | 0.34 s | 0.36 | 0.108 |
| synth/unlock | 0.40 s | 0.42 | 0.145 |
| synth/whoosh | 0.30 s | 0.11 | 0.030 |
| toy/bell | 0.60 s | 0.21 | 0.082 |
| toy/click | 0.03 s | 0.09 | 0.050 |
| toy/dismiss | 0.08 s | 0.14 | 0.082 |
| toy/lock | 0.30 s | 0.18 | 0.108 |
| toy/notification | 0.24 s | 0.17 | 0.095 |
| toy/quest | 0.25 s | 0.19 | 0.108 |
| toy/unlock | 0.30 s | 0.25 | 0.145 |
| toy/whoosh | 0.25 s | 0.06 | 0.030 |
| wood/bell | 0.87 s | 0.39 | 0.082 |
| wood/click | 0.04 s | 0.22 | 0.051 |
| wood/dismiss | 0.12 s | 0.34 | 0.082 |
| wood/lock | 0.46 s | 0.45 | 0.108 |
| wood/notification | 0.44 s | 0.49 | 0.095 |
| wood/quest | 0.39 s | 0.47 | 0.108 |
| wood/unlock | 0.51 s | 0.64 | 0.145 |
| wood/whoosh | 0.30 s | 0.16 | 0.030 |
