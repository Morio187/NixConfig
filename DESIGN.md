---
name: crema
description: A coffee-house desktop shell for Hyprland, built in Quickshell. Latte by day, espresso by night.
colors:
  latte-glass: "#f2e8dac8"
  latte-glass-strong: "#f2e8daeb"
  latte-surface: "#f2e8da"
  latte-raised: "#e6d8c4"
  latte-sunken: "#d8c7af"
  latte-ink: "#3a271a"
  latte-ink-soft: "#5e4632"
  latte-ink-faint: "#735c43"
  latte-roast: "#784620"
  latte-roast-ink: "#f6efe4"
  latte-roast-soft: "#dcbd98"
  latte-liquid: "#9a6433"
  latte-foam: "#f7efe3"
  latte-brass: "#b08a559c"
  latte-cherry: "#a1221a"
  latte-sage: "#445b20"
  espresso-glass: "#1c1410b8"
  espresso-glass-strong: "#1c1410e6"
  espresso-surface: "#1c1410"
  espresso-raised: "#30231b"
  espresso-sunken: "#140e0a"
  espresso-ink: "#ebdfcc"
  espresso-ink-soft: "#cdb9a0"
  espresso-ink-faint: "#9a8068"
  espresso-crema: "#d9a877"
  espresso-crema-ink: "#2a1a0e"
  espresso-crema-soft: "#5a3a1c"
  espresso-liquid: "#7a4a24"
  espresso-foam: "#e8cfa8"
  espresso-brass: "#c9a26b73"
  espresso-cherry: "#e8796b"
  espresso-sage: "#a8bf7e"
  desktop-milk: "#f6ecda"
  desktop-foam: "#e6d5b8"
typography:
  clock:
    fontFamily: "Besley, serif"
    fontSize: "112px"
    fontWeight: 500
  display:
    fontFamily: "Besley, serif"
    fontSize: "44px"
  headline:
    fontFamily: "Besley, serif"
    fontSize: "24px"
  title:
    fontFamily: "Besley, serif"
    fontSize: "17px"
  label:
    fontFamily: "Literata, serif"
    fontSize: "14px"
  body:
    fontFamily: "Literata, serif"
    fontSize: "13px"
  small:
    fontFamily: "Literata, serif"
    fontSize: "11px"
rounded:
  sm: "4px"
  md: "6px"
spacing:
  gap: "8px"
  pad: "12px"
  bar-height: "38px"
components:
  glass-panel:
    backgroundColor: "{colors.latte-glass}"
    textColor: "{colors.latte-ink}"
    rounded: "{rounded.md}"
    padding: "12px"
  glass-panel-strong:
    backgroundColor: "{colors.latte-glass-strong}"
    textColor: "{colors.latte-ink}"
    rounded: "{rounded.md}"
  tile-lit:
    backgroundColor: "{colors.latte-roast}"
    textColor: "{colors.latte-roast-ink}"
    rounded: "{rounded.md}"
  tile-idle:
    backgroundColor: "{colors.latte-raised}"
    textColor: "{colors.latte-ink}"
    rounded: "{rounded.md}"
---

# Design System: crema

## Overview

**Creative North Star: The Café Counter.** The desktop is one café counter, not a dashboard. Every panel is a coffee object with a fill level: the battery is a cup, workspaces are beans on a roast scale, notifications are order tickets printed from a receipt printer, the power menu is "Closing time". The system refuses the full-width status strip and the generic rounded-card control centre.

The source of truth is `crema/theme/Theme.qml` (tokens) and `crema/components/` (Glass, Tap, CremaFill, CoffeeIcon, Txt, MIcon, Anim). The SDDM login in `sddm-crema/` repeats the same palette and type by hand, because the greeter cannot import the shell.

The first viewport has two glass islands in the top corners: beans and the focused window title on the left; tray, network, cup battery and clock on the right. The desktop clock sits lower left on the wallpaper in large Besley. Nothing else is on screen.

## Colors

Two palettes with the same roles. `Theme.dark` picks one: espresso before 07:00 and from 19:00, latte otherwise. The control centre's Latte/Espresso chip overrides this until the next scheduled change. Each switch also runs `caelestia scheme set -n coffee -f latte|espresso`, so GTK, Qt, Chrome and Hyprland borders follow. The scheme files live in `caelestia-schemes/coffee/`.

QML writes alpha first (`#AARRGGBB`). The frontmatter uses CSS order (`#RRGGBBAA`).

### Primary
- **Roast** (`latte-roast` #784620) / **Crema** (`espresso-crema` #d9a877): lit tiles, the selected launcher row, active beans. The text on them uses the matching `*-ink` token.

### Neutral
- **Milk foam glass** (`latte-glass`, 78%) / **Espresso glass** (`espresso-glass`, 72%): every panel body. The `-strong` variant (92%) is for popups that hold blocks of text (tickets, lock cards).
- **Ink** (`*-ink`, `*-ink-soft`, `*-ink-faint`): text, secondary text, and disabled or hint text. All three pass 4.5:1 on their own palette's glass.
- **Brass** (`*-brass`): the 1px hairline border on every glass panel.

### Tertiary
- **Coffee cherry** (`*-cherry`): errors, critical tickets, failed password beans.
- **Green bean sage** (`*-sage`): success and charging.
- **Liquid and foam** (`*-liquid`, `*-foam`): only in CremaFill and the pour, as the coffee body and the crema line on top. The pour derives its darker coffee tones from `*-liquid` with `Qt.darker`.

### Named Rules
- **Wallpaper text is always milk.** The desktop clock uses `desktop-milk` and `desktop-foam` with a drop shadow in both modes, because the bonfire wallpaper is dark at every hour.

## Typography

Besley (display serif) sets numerals, clocks and headings; Literata (UI serif) sets labels and body text. Material Symbols Rounded supplies system glyphs (volume, Wi-Fi, media). Coffee objects (cups, beans, tickets) are hand-drawn `CoffeeIcon` paths, not font glyphs.

### Hierarchy
- clock 112 (lock screen and desktop clock), display 44, headline 24, title 17, label 14, body 13, small 11. Sizes are logical pixels at scale 1.

## Layout

- Bar islands are 38px tall and float with a gap from the screen edge, so they never span the full width.
- Panels use 12px inner padding and 8px gaps. The control centre drops down from the right island. The launcher opens from the left island. Tickets print from a receipt printer under the right island, newest on top.
- The desktop clock is anchored 60px from the left and 80px from the bottom, on the Bottom layer (behind windows).

## Elevation & Depth

Depth comes from glass and blur, not stacked shadows. Hyprland blurs each glass panel through layer rules on the `crema-*` namespaces: `blur = true` with `ignore_alpha = 0.4`, so the soft shadows and the clear areas around panels stay sharp. Panels carry one soft offset shadow (`*-shadow`). The session menu dims the screen with a scrim (ink at 50% in latte, sunken at 62% in espresso); it is above the 0.4 threshold, so it blurs too.

## Shapes

- Corners are 6px (`md`), with 4px (`sm`) on small chips. There are no pills and no large radii.
- Every glass panel has a 1px brass inner border on all four sides, never a one-sided stripe.
- **Signature: the crema line.** CremaFill shows any value (volume, brightness, battery, progress) as a liquid level with a pale foam line on top. The level rises with a slight overshoot and settles.

## Components

- **Glass**: the panel body. Colour and border colour cross-fade when the palette switches.
- **Tap**: press and hover feedback in 70 ms.
- **Beans (workspaces)**: one bean per workspace. The focused bean is roast/crema and occupied beans are half-tone.
- **Cup battery**: a cup filled by CremaFill; it turns sage while charging and cherry when low.
- **Order ticket (notification)**: a strong-glass receipt torn in a zigzag at both ends, with an app line, a dashed rule, a summary and a body. It feeds out of a receipt printer under the right island: a glass body with a dark slot, a serrated tear bar and an LED that is lit while it prints. The printer stays parked off the screen's right edge between tickets.
- **Closing time (session)**: five tiles (Lock, Suspend, Log out, Reboot, Shut down), each with a coffee note under its label.
- **The pour**: a portafilter in milk metal shaded like a cylinder, with a grained wood grip, drawn in code, hangs over each new window and fills it like a cup (see Motion). The coffee is cel-shaded like a cartoon: a lit wavy surface band with swirl strokes and a foam rim, three flat tones that darken with depth, wobbling ribbon streams and hopping splash drops. The coffee has no gradients and no noise.
- **Lock**: a frozen, blurred snapshot of the desktop, the clock, a row of password beans (cherry and a shake on failure), and media and notification cards.

### Motion
Motion is fast and never delays input. The tokens are tap 70 ms, fast 120, normal 200 (panel open, matching Hyprland windows) and slow 280, the ceiling. Entrances use easeOutQuint `[0.23, 1, 0.32, 1]`, exits a quick accelerate `[0.5, 0, 0.75, 0]`, and fills a small overshoot `[0.34, 1.56, 0.64, 1]`. Hyprland's own layer animation is off for `crema-*` (`no_anim`), because crema animates its own panels.

**Named exception: the pour.** Every new window is brewed once, in slow motion over 6 s. A portafilter drops in above the window and two streams fill the window frame like a cup. Then the coffee fades to show the window. The timeline runs in 10 ms units: drop 0–120, streams fall 60–200, fill 160–460, cut-off and lift 440–560, clear 460–600. It is a click-through overlay (`crema-pour`, Overlay layer), so the window takes clicks and keys from its first frame, but its content stays hidden under the coffee for about 4.6 s. Windows under 240×160, fullscreen windows and windows on hidden workspaces are not poured. Source: `crema/modules/pour/Pour.qml`.

**Named exception: the print.** The printer slides in from the right screen edge over 600 ms (`Theme.anim.printerSlide`). A new ticket then feeds out of the slot in slow motion over 4.2 s (`Theme.anim.printTime`), as five line feeds on a stepped curve (`Theme.anim.feed`). The older tickets move down on the same curve, and the bell rings once the ticket is out. A beat later the printer slides back out on the exit curve and tears the ticket off: the paper is dragged a few pixels after it, then springs back. A ticket that arrives while the printer is still in prints at once. Only the newest ticket prints; one that fills a gap lower in the stack fades in. An order's timeout counts from the end of the print, slide included, so every ticket is readable for its full time. Source: `crema/modules/notifs/`.

## Windows & apps

App windows stand on the same counter as the shell panels. They all follow `caelestia scheme set`, so the latte/espresso switch reaches them too.

- **Hyprland windows** (`~/.config/caelestia/hypr-vars.lua`, `hypr-user.lua`): 6px corners. The 1px border is roast/crema when focused and brass otherwise. Windows are 92% opaque over a 10px, 3-pass blur and carry one warm shadow (range 20, offset 0 4). Windows open in 200 ms (easeOutQuint) and close in 120 ms; workspaces slide in 280 ms. Group tabs use Literata 13.
- **Type and cursor**: GTK and libadwaita apps get Literata 11 from dconf defaults in `configuration.nix`. Qt apps get it from the patched caelestia qtengine template. Terminals and code stay JetBrains Mono. The cursor is Bibata-Original-Amber.
- **foot**: `~/.config/foot/foot.ini` includes `~/.local/state/caelestia/theme/foot.ini`, rendered from `~/.config/caelestia/templates/foot.ini`. Palette slots 16–18 hold primary, secondary and tertiary.
- **fastfetch**: the fish greeting draws a coffee mug (`~/.config/fastfetch/mug.txt`) in palette slots 16–18.
- **Firefox**: the default profile's `chrome/userChrome.css` links to the rendered `firefox-userChrome.css`. The toolbox is surfaceContainer, the toolbar and selected tab are surface, and the URL field gets a 6px radius and a primary focus border. Firefox reads it only at startup.
- **VS Code**: `vscode-crema/build.py` builds Crema Latte and Crema Espresso from `caelestia-schemes/coffee/` and asserts 4.5:1 for every code colour. VS Code picks one through the portal colour scheme. Active tabs and activity-bar items get a fill, not a stripe.

## Do's and Don'ts

- **Do** express any level or progress as a CremaFill.
- **Do** keep copy in the café voice, but short and literal enough to act on ("Wrong password. Try again.").
- **Don't** add a full-width bar, eyebrow labels, emoji or unicode-glyph icons, or one-sided stripe borders.
- **Don't** put glass where nothing sits behind it to blur; plain surfaces use `*-surface`.
- **Don't** exceed 280 ms for any animation. The pour and the print are the two named exceptions (see Motion).

## Assets and provenance

- `sddm-crema/bonfire.gif` is a byte-for-byte copy of `preview.gif` from Steam Workshop item 2325500626 (the owner's Wallpaper Engine bonfire wallpaper). It is third-party art: keep it out of any public copy of this repo. The live desktop plays the same item through `linux-wallpaperengine`.
- `crema/dev/Swatch.qml` loads that preview straight from the Steam folder, for development only.
- Every icon is drawn in code (CoffeeIcon / Icon paths, Material Symbols). No other raster ships.
