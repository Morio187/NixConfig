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
  bar-top: "14px"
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

The first viewport has two glass islands in the top corners: beans and the focused window title on the left; tray, network, cup battery and clock on the right. Nothing else is on screen: the wallpaper stays bare.

## Colors

Two palettes with the same roles. `Theme.dark` picks one: espresso before 07:00 and from 19:00, latte otherwise. The control centre's Latte/Espresso chip overrides this until the next scheduled change. Each switch also runs `caelestia scheme set -n coffee -f latte|espresso`, so GTK, Qt, Chrome and Hyprland borders follow. The scheme files live in `caelestia-schemes/coffee/`.

QML writes alpha first (`#AARRGGBB`). The frontmatter uses CSS order (`#RRGGBBAA`).

### Primary
- **Roast** (`latte-roast` #784620) / **Crema** (`espresso-crema` #d9a877): lit tiles, the selected launcher row, active beans. The text on them uses the matching `*-ink` token.
- **Seasonal blend**: the shell's accent shifts a little each month (`Theme.blends`, by `Time.now.getMonth()`), always inside the roast browns. The table above is the House roast (January). The others, from February to December: Mocha, Hazelnut, Honey, Vanilla, Cold brew, Caramel, Peach, Maple, Pumpkin spice, Chestnut and Gingerbread. Each is a latte and espresso pair kept clear of cherry, so an accent never reads as an error. The blend's name is printed on the stamp card. Only the shell follows it: the caelestia scheme, GTK and the Hyprland borders keep the House roast.

### Neutral
- **Milk foam glass** (`latte-glass`, 78%) / **Espresso glass** (`espresso-glass`, 72%): every panel body. The `-strong` variant (92%) is for popups that hold blocks of text (tickets, lock cards).
- **Ink** (`*-ink`, `*-ink-soft`, `*-ink-faint`): text, secondary text, and disabled or hint text. All three pass 4.5:1 on their own palette's glass.
- **Brass** (`*-brass`): the 1px hairline border on every glass panel.

### Tertiary
- **Coffee cherry** (`*-cherry`): errors, critical tickets, failed password beans.
- **Green bean sage** (`*-sage`): success and charging.
- **Liquid and foam** (`*-liquid`, `*-foam`): only in CremaFill and the pour, as the coffee body and the crema line on top. The pour derives its darker coffee tones from `*-liquid` with `Qt.darker`.

### Named Rules
- **Objects keep their colours.** The shutter's rail, the pour's coffee and the slate's chalk are drawn in fixed, real-world colours and do not change with latte or espresso.

## Typography

Besley (display serif) sets numerals, clocks and headings; Literata (UI serif) sets labels and body text. Material Symbols Rounded supplies system glyphs (volume, Wi-Fi, media). Coffee objects (cups, beans, tickets) are hand-drawn `CoffeeIcon` paths, not font glyphs.

### Hierarchy
- clock 112 (lock screen), display 44, headline 24, title 17, label 14, body 13, small 11. Sizes are logical pixels at scale 1.

## Layout

- Bar islands are 38px tall and float 14px below the screen's top edge and 10px in from its sides, so they never span the full width. Windows start below them; everything that clears the bar uses `Theme.barTop + Theme.barHeight`.
- Panels use 12px inner padding and 8px gaps. The control centre drops down from the right island. The launcher opens from the left island. Tickets print from a receipt printer under the right island, newest on top.
- The barista sheet is 420px wide down the right edge, under the bar. In tablet mode everything is drawn at 1.25×.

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
- **Mug battery** (`crema/components/Mug.qml`): a mug with a CremaFill level clipped inside its outline; the percentage beside it in small DemiBold `inkSoft` with tabular figures (`modules/bar/Battery.qml`); mug and number turn cherry below 15% (the number only while not charging). While charging, two coffee beans hop out of the mug (`crema/components/BeanPop.qml`). At 15% and 5% it prints a ticket; the 5% ticket is critical and stays until dismissed. A click opens **Coffee level**.
- **Bar cup**: left-click opens the launcher. Right-click offers brew-timer chips (5, 25, 50 min); a running brew turns the cup into a draining mug with the minutes left, and prints a ticket when done (`crema/services/Brew.qml`). While music plays, beans hop out of the cup.
- **Specials board (media)** (`crema/modules/bar/MediaBoard.qml`): a raw slate slab, not a framed chalkboard: chipped irregular outline, a lighter cleaved rim, a darker underside as its thickness and a few flat flakes. It hangs on two ropes threaded through drilled holes under the music slot, with the track in chalk, outline prev/play/next and a chalk progress line. The slate colours are fixed in both themes, like any real object. It drops while the pointer is on the music slot or the board, and for 4 s on a track change, never while a panel or ticket is open.
- **Roast level and Double shot** (control centre): power profile as 1 to 3 filled beans (light roast = power saver, medium = balanced, dark = performance). Double shot pauses the idle lock and screen-off until switched off or the shell reloads; a filled cup badge sits in the right island while it is on.
- **Control-centre pages** (`crema/modules/control/`): set out like a phone's settings and pushed in over the main page. A PageHeader has a back arrow, a title and any controls. Each PageRow is set like a café menu: the name, a dotted leader, then the details where the price would be; the one in use gets a roast icon. On/off is a **BeanSwitch**: a bean knob that rolls across to the roast-filled side.
  - **Wi-Fi**: the network tile and the bar's network icon open it. Saved networks first, then the rest in range. A password is typed as a row of beans, with an eye to show the text; a wrong one shakes.
  - **Bluetooth**: your devices, then devices in range (searched for only while the page is open); each device's battery is a small Mug.
  - **Sound**: outputs, inputs, then a LevelSlider per app with its icon. The app that has the microphone open is marked there.
  - The Wi-Fi and Bluetooth tiles are split: the icon toggles the radio and the rest opens the page.
- **Paper** (`crema/modules/control/Paper.qml`): a sheet lying on the glass, with a soft shadow, a dotted border printed just inside the edge and, with `fold`, a turned-over corner.
- **Stamp card (calendar)**: the date in the control centre, or the calendar icon beside the back office sliders, opens the month as a café loyalty card on Paper. Past days carry a sideways bean stamp, each a little crooked; today is the fresh stamp, an accent disc in a broken ring at -6°; days to come are dashed brass rings. Weeks start on Monday and the labels are English, not the system locale.
- **Napkin**: a folded Paper napkin with a faint cup ring, for one note. It saves 600 ms after typing stops, to `napkin.txt` in the shell's state dir and to crema-win's copy on the Windows disk (`/mnt/windows/Users/drago/AppData/Local/crema/napkin.txt`), so both systems share one napkin; whichever copy was written last is read. Escape puts the pen down first; the next Escape closes the panel.
- **Counter gauges**: a box mill for CPU, a bean jar for memory and a milk thermometer for the processor's heat, standing on a brass shelf. Each one is a button: the first three open Orders, the knock box opens Grounds. The mill and jar fill with coffee like CremaFill; the thermometer's needle sweeps 30–100 °C. Values past the safe mark turn cherry (memory over 90%, heat from 85 °C). They read every 2 s, only while the main page is showing.
- **Listening bean**: a cherry bean in the bar while any app records from the microphone, like a phone's recording dot. Click it for the Sound page.
- **Menu board (launcher)**: apps rank by match, then by how often they were launched (`regulars.json` in the shell's state dir). `>` lists open windows, `;` lists clipboard history (cliphist); Enter focuses the window or copies the entry back. `!` runs the rest with `sh` (no terminal window); `?` looks it up in a new Firefox tab; `#` lists the downloaded Wallpaper Engine items as postcards with a brass edge, and Enter plays one and keeps it for the next login. Plain typing also finds settings by name ("dark mode", "wifi off", "work mode"), three at most above the apps, and converts measures and currencies through qalc ("250 ml to oz"): the answer is the top row and Enter copies it.
- **Smart clipboard** (launcher, `;`): links, email addresses, paths and colours are recognised; Shift+Enter opens the link or path, writes to the address, or copies the colour as rgb(). A copied colour shows a swatch.
- **Order ticket (notification)**: a strong-glass receipt torn in a zigzag at both ends, with an app line, a dashed rule, a summary and a body. It feeds out of a receipt printer under the right island: a glass body with a dark slot, a serrated tear bar and an LED that is lit while it prints. The printer stays parked off the screen's right edge between tickets.
- **Ticket stubs**: a ticket's actions sit under a dotted perforation as stubs side by side, the first in accent. Tapping a stub tears it off and runs the action; the ticket goes after it. Tapping the ticket itself runs the default action.
- **Reply line**: when the app supports inline replies, the first stub is Reply. It opens a dotted write-in line (pencil, italic placeholder) and the stub becomes Send, dimmed while the line is empty. While the line is open, the ticket window takes the keyboard; Enter sends, Escape gives the keyboard back.
- **Halftone print**: a notification's picture prints the way a thermal printer would print it: 56 px, levels stretched, Floyd–Steinberg dots in one ink. On espresso paper the light parts get the dots, so the picture stays a positive.
- **Bulldog clip**: tickets from one app share a ticket. The newest shows on top in a brass bulldog clip with the older sheets peeking out underneath, and the app line reads "Signal · 3 orders". Tapping the clip unclips them into separate tickets until the last one goes.
- **Closing time (session)**: six tiles (Lock, Suspend, Log out, Reboot, Windows, Shut down), each with a coffee note under its label. Windows ("next door", a door icon) reboots once into Windows through systemd-boot's `auto-windows` entry; Ctrl + Alt + Super + W does the same.
- **Day receipt**: under the tiles, past a dashed perforation, "Open 3 h 12 min today" and the day's three busiest apps. Unlocked minutes and the focused app are sampled once a minute into `receipt.json`; it starts fresh each day.
- **The pour**: a portafilter in milk metal shaded like a cylinder, with a grained wood grip, drawn in code, hangs over each new window and fills it like a cup (see Motion). The coffee is cel-shaded like a cartoon: a lit wavy surface band with swirl strokes and a foam rim, three flat tones that darken with depth, wobbling ribbon streams and hopping splash drops. The coffee has no gradients and no noise.
- **Lock**: a frozen, blurred snapshot of the desktop, the clock, a row of password beans (cherry and a shake on failure), and media and notification cards.
- **Latte cup** (`crema/components/LatteCup.qml`): the bar cup seen from above, with latte art in foam. The art changes daily: heart, tulip, rosetta, and a fresh one is poured each time the café opens after a lock. A full loyalty card adds the swan and pours it at once. A running brew still swaps it for the draining mug.
- **Price tag (keyboard layout)**: a string-hole tag in the right island with the layout code ("DE"). Click it for the next layout.
- **Slate** (`crema/components/Slate.qml`): a small chalk slate in the media board's fixed colours, used for tags and signs.
- **Lock-key OSD**: Caps and Num Lock show a chalk slate tag ("CAPS", "NUM"; faded when off) with the state in words. Mic mute shows a cup with its lid on. Do not disturb says "Do not disturb on/off" beside a bell.
- **On air**: while any screen is being shared, a 3px cherry frame runs round every screen with an "On air" tab top-centre.
- **Knock box (disk gauge)**: the fourth counter gauge, for `/home`; cherry past 90%.
- **Keyboard backlight**: a keyboard button at the end of the brightness slider; each tap steps the backlight, with one dot per step.
- **Time card and roast date** (calendar page): "On shift 2 h 49 min" since boot, and "Roasted N days ago" since the last system rebuild. After 14 days the roast line and its bean turn cherry.
- **Door sign** (lock): a slate sign hangs from a nail on two strings and swings in once. It reads "Sorry, we're Closed" and flips to "Come in, we're Open" while unlocking.
- **Morning menu**: the first unlock of each day prints a greeting with the opening time, the date, the weather, the battery and how fresh the roast is.
- **Missed orders**: notifications that arrive while the screen is locked get one ticket on unlock ("3 orders while you were away"), so none go unseen.
- **Leave a note** (lock): "Leave a note" at the foot of the lock opens a napkin (Paper with a folded corner, tilted −1.5°) where the cards were: anyone at the counter can write for the owner in Besley. Enter pins it, Shift+Enter breaks the line, Esc puts it away; while it is out, keys go to the napkin, not the password. Nothing can be pasted onto it, so the clipboard never shows on the lock. Each pinned note is a ticket after unlock ("A note was left for you").
- **Who knocked** (lock): the third wrong password in one lock takes one photo with the camera (`/dev/video0`, after 8 frames to settle the exposure). It stays on this machine in the shell's state folder (`knocks/`) and comes back after unlock as a ticket with the photo in halftone: "Someone knocked", the time, and an Open photo stub. The lock preview photographs a test pattern, never the camera.
- **Order board clock** (`crema/components/FlapDigit.qml`): the bar clock's digits are split-flap cards in the slate's fixed colours, 12 px Besley on cards 1.6× as tall, with the date under them on a fixed 12 px line, so both fit inside the 38 px island. When a digit changes, the old card's top half folds down over the hinge and the new bottom half drops into place (280 ms, exit curve).
- **Sugar caddy (tray)**: the tray icons stand in a sugar caddy that folds shut to save room; the shut lid shows how many are inside. Click the caddy to open or shut it. In the open caddy, right click quits an app through its own Quit entry; middle click (or right click when there is no Quit) opens its menu.
- **Pour rate**: hovering the network icon shows the speed in and out as two streams, coffee falling and steam rising, each thicker the faster it flows, with the numbers beside them (`/proc/net/dev`, once a second while hovered).
- **Orders** (control-centre page, from the CPU, memory or heat gauge): your busiest programs, a program's helpers counted as one order, with CPU and memory. End turns cherry ("End?") and stops the program on the second tap. The parts the session runs on (Hyprland, the shell, PipeWire, systemd, D-Bus, portals) have no End.
- **Grounds** (control-centre page, from the knock box): the Nix store's size, the system and home generations, and a button that knocks out generations older than 14 days. It asks once more, then opens a terminal for sudo and weighs again when that closes.
- **Coffee level** (control-centre page, from the bar mug; `crema/modules/control/BatteryPage.qml`): the battery's last 24 hours, from UPower's own history, drawn as coffee standing in a sunken glass with half and full marks. The level is a 2 px liquid line over a 55% liquid fill; time on the charger is an accent band along the foot. Above it, the percentage large and "About 5 h 10 left" or "Charging · full in …"; under it, Health: "Holds 98% of what it held new", with the capacity in Wh (cherry under 70%).
- **Back office** (control-centre page, from the sliders icon by the date; `crema/modules/control/OfficePage.qml`, `crema/services/Prefs.qml`): crema's own settings, saved at once to `prefs.json`. Opening hours (when latte turns to espresso, by the hour), the idle lock and screen-off in minutes (screen-off never before the lock), the pour, the drain and the print as BeanSwitches (off: windows open and close plainly, tickets just appear), and which bar chips show (Stale beans, Now playing, Pressure gauge, Pour rate, Keyboard tag). Section headings are small DemiBold `inkSoft` capitals; numbers sit between − and + in tabular Besley.
- **Brass pin**: a floating or pinned window has a brass pin through the middle of its top edge. While the window moves, the pin lifts out; it is pressed back in once the window rests (`crema/modules/desktop/Pins.qml`) Click the pin for the **cup sizes**: a paper card under it with four cups growing left to right, Small, Medium, Large and Fill (the Fill cup is filled to the brim). A size resizes the window to 40×45 %, 55×62 %, 70×78 % or all of the screen's free area inside a 20 px gap and centres it; a click anywhere else or Esc puts the card away.
- **Deli label**: the focused window wears a slip of paper on its top edge, 18 px in from the left, turned -2°, with its app's name in Besley 12 DemiBold. Paper `#f5ede1` with a `#e2d5c2` edge and ink `#3b2a1e`, so it keeps its colours day and night. A newly focused window gets its label pressed on from 1.14× (200 ms, OutBack); a moving window has it lifted until it rests. Windows under 240×160 and fullscreen windows get none (`Pins.qml`).
- **Demitasse**: Super + Shift + H shrinks a window to a small live cup in the bottom-right corner, above everything: the window, 190 px wide, sits in a porcelain cup (`#f4ede3`, radius 10) with a handle on the right and a saucer under it, filled with coffee `#2a1c13` so a see-through window still reads as full. The cup lifts 3 px on hover; a click brings the window back to the current table. The window waits on the named workspace `demitasse`, because Hyprland will not copy a window off a hidden special workspace (`crema/modules/desktop/Demitasse.qml`).
- **Cooling cup**: 30 s before the idle lock, a card drops in under the bar: "Your coffee is getting cold", with the seconds left. The cup's steam fades as it cools. Any input keeps working and the card goes.
- **House blends** (`crema/modules/launcher/Blend.qml`): up to five pinned apps stand on a shelf above the launcher list as kraft coffee bags: a crimped top, a brass tin tie and a foam label with the app's icon. The bag lifts off the shelf under the pointer and its shadow narrows. Right-click to pin or unpin; an empty shelf shows one dashed ghost bag. Bags are live: unread tickets from the app put a crooked accent price sticker with the count on the bag's shoulder, and while the app plays music its tag shows the track after a note glyph.
- **Sign legend (launcher)**: with nothing typed, the launcher's foot lists its signs as keycaps (`>` windows, `;` clipboard, `!` run, `?` web, `/` pantry, `+` nix shelf, `#` wallpapers, `@` tickets). The sign in use lights up in accent.
- **Pantry and Nix Shelf (launcher)**: `/` finds files and folders in home by name and opens them; `+` searches nixpkgs and opens the package in Nix Shelf.
- **Find an order (launcher)**: `@` searches the tickets on the spike, newest first, by app and text. The chosen row says what Enter does at its right edge: "Enter runs it again" (the ticket's default action) or "Enter copies it"; Shift+Enter always copies the text.
- **Pastry case** (`crema/modules/launcher/Case.qml`): with nothing typed, Tab swaps the list for a glass display case in a brass frame, every app on a cream paper doily (`Doily.qml`, scalloped with a ring of punched holes, fixed colours like the cat), one glass shelf per kind (Internet, Office, Graphics, Sound and video, Games, Development, Learning, Accessories, System, Other) with its name in accent small caps. Two faint foam streaks cross the glass. Arrows walk the case, Enter or a click orders, right-click pins to the house blends; Tab, Escape or typing closes it.
- **Taste spoon** (`crema/modules/launcher/Taste.qml`): among `/` results, after an arrow key picks one, Space lays a sheet of Paper beside the menu with a taste of the file: a picture, a PDF's first page (pdftoppm), the first 21 lines of text in the mono face, or a line saying why there is nothing to taste. It follows the chosen row; Space or Escape puts it down.
- **Menu card (keyboard shortcuts)** (`crema/modules/control/CheatCard.qml`, Super + ß): every Hyprland bind with a description, set on Paper like a café menu: "Menu" in Besley, a bean between two rules, four columns of sections in accent small caps, each row a label, a dotted leader and keycaps where the price would be. A keycap is a raised cap on a darker lip. Escape or a click outside closes it.
- **Order spike** (`crema/modules/control/NotifRow.qml`): the control centre's history is a brass spindle with a point on top and a round foot. Each notification is a paper slip punched onto the rod, turned up to 0.9° around its hole. A critical slip gets a cherry edge and a cherry ticket icon.
- **Polaroid** (`crema/modules/capture/Polaroid.qml`): an area screenshot (Super + Shift + S) is saved to `~/Pictures/Screenshots`, copied, and ejects at the bottom right as an instant print (while picking, the screen dims under a roast veil with a crema edge): foam paper with a deep lower margin, the photo cropped to between 4:3 and 3:4, the time in Besley over "Saved and copied", and a pencil at the right. It hangs 2° off true; under the pointer it straightens, lifts 4 px and waits. Click opens it in swappy, right-click puts it away, otherwise it goes after 8 s. The paper stays latte at night: it is a print.
- **Taste card** (`crema/modules/capture/TasteCard.qml`): a picked colour (Super + Shift + C) is served as a cup seen from above on a glass card: a china saucer, rim and handle, the colour as the coffee with a glint, beside its hex in Besley 24 and "rgb … · copied". It stays 5 s. The china stays light at night.
- **Reader** (`crema/services/Capture.qml`): a dragged area (Super + Shift + T) is read for a QR or bar code first (zbar), then for text (OCR, English and German). Either is copied and arrives as a "Reader" ticket: "Copied the code" (with Open link when it is one), "Copied 13 words" over the start of the text, or "No text found".
- **Café floor (workspace overview)** (`crema/modules/tables/Tables.qml`, Super + Tab): every workspace is a wooden table seen from above, with a faint grain, a lighter bevel and a soft shadow, its windows lying on it live where they sit on screen. The first free number is an empty table with a dashed outline. Each table has its number on a brass token. Click a window to go to it, click a table to sit there, or drag a window onto another table to move it there; the carried window tilts 1.5° in the hand. The room behind is blurred. Double-click a table's brass token to **name the table**: a field with an accent border opens on the caption (Enter saves, Esc cancels, an empty name clears it). The name stands before the window count in Besley DemiBold, and the bar's peek of that table carries it as a header (`crema/services/State.qml`, saved to `tables.json`).
- **Ticket rail (Alt + Tab)** (`crema/modules/rail/Rail.qml`): the windows on this workspace hang as order tickets from a brass kitchen rail on two screwed brackets, in the order Alt + Tab walks them. Each ticket has a straight top and a torn zigzag foot. The focused one is pulled down off the rail. Hyprland still does the cycling; letting go of Alt takes the rail away.
- **The drain**: a closed window is a cup emptied. The cup is full for a moment, then the coffee runs out through the middle of the bottom in a whirlpool, in the pour's cel-shaded tones, and the cup is gone (see Motion). Super + Q drains first: the window turns invisible with no border, shadow or pin (the `crema-drain` window tag in `rules.lua`), its cup drains over it, and only then does it close, so the other tiles move after the drain. A window closed from inside the app drains after it is gone. Source: `crema/modules/pour/Drain.qml`.
- **Roller shutter** (`crema/components/Shutter.qml`): the café's shutter, drawn in code: corrugated slats in `*-raised` (a dark seam, a lit upper bend, then the face curving into shade) hanging from a heavier bottom rail with a pull handle and two padlock tabs, with a shadow under it. It comes down over the lock screen, carrying the door sign with it, and goes up on unlock and once at login.
- **Weather on the glass** (`crema/modules/bar/WeatherGlass.qml`, data from `crema/services/Weather.qml`): while it rains in Berlin, water beads sit on both bar islands, each a darker body with a pale glint (sparser for drizzle); while it snows, white rime gathers in the islands' corners and thins towards the middle. The drops are seeded, so they stay put as an island grows. It never takes clicks. Open-Meteo is asked every 30 minutes.
- **Live cup**: the left island grows for the one thing going on now, as a dot and a word: Sharing screen (cherry) outranks Rebuilding (a pulsing accent dot), which outranks a barista mode. Click a mode to end it.
- **Barista modes**: Work mode turns on Do not disturb. Game mode adds performance power, pauses the idle lock and turns the hot corner off; it switches itself on in fullscreen and off when that ends, unless set by hand. Both are found by name in the launcher, and each gives back what it changed.
- **Steam**: while music plays, six wisps of steam rise beside the bar's music note, as tall as the music is loud (cava, six bars at 30 fps, only while playing).
- **Sugar cubes and peek** (`crema/modules/bar/Workspaces.qml`): up to three app icons sit beside each bean as sugar cubes, one per app, in the order the windows opened. Hovering a bean shows that table live on a card under the bar, its windows where they sit.
- **Hot corners**: resting the pointer on a screen's very corner pixel for 120 ms opens a panel: top-left the café floor, top-right the control centre, bottom-right the barista, bottom-left the menu card (keyboard shortcuts). Passing through does not count. The three new ones live on the cup-rim corners (`crema/modules/desktop/Corner.qml`), so they go away in game mode with the rims.
- **Dashboard** (`crema/modules/desktop/Dashboard.qml`, Super + I): resting the pointer on the top edge's middle for 120 ms slides a sheet of Paper down out of the edge (its top corners stay above it) in the gap between the islands, 480 px wide. Its head is the menu card's: the weekday in Besley, the bean rule, the date in italics. It goes back up 250 ms after the pointer leaves it; opened by the key, it stays until the key or another panel. Down in 200 ms on the entrance curve, up in 120 ms on the exit. Gone in game mode. The sheet is 764 px wide, two 330 px columns 40 px apart, laid out like the menu card: small-caps accent headings, dotted leaders between a label and its right-aligned value (MenuHeading, MenuLeader, MenuLine). Left: the temperature in huge Besley, high and low, the next rain or "Dry for the next 12 hours" and the sun times; a DWD warning in cherry with a warning glyph; 12 hours and 5 days of glyphs; the next three Berlin/Brandenburg holidays. Right: the next trip first, as the hub's planner: "Leave in 7 min" with the leave time on the leader (accent under 6 min), then bus · train · arrival in small inkSoft; offline the saved trips stay, with "Saved at 14:12, 5 more until 16:40" in faint italics. Then the S-Bahn legs ("on time" in sage, late or cancelled trains in cherry), the bus, a disruption notice in small italics; the Mensa menu with student prices; Claude's 5-hour and 7-day usage as thin bars that turn cherry at 90 %. A footer in small italics names the network and the battery. Empty states are sentences ("No trains while offline.", "Closed for the next days.").
- **Settings** (`crema/modules/settings/Settings.qml`, Super + O, or the gear beside the calendar and sliders in the control centre header): an ordinary floating window, 920 × 700, on Steamed Milk, laid out as on macOS. Down the left a 232 px sunken sidebar: "Settings" in Besley, then small-caps Heading groups (Essentials, Input, System, Privacy) of 32 px rows with an outlined icon and a name; the open pane's row is an accent pill with accentInk text and a filled icon. On the right one pane, at most 560 px wide, its title in Besley and its rows the control centre's own (PageRow, Toggle, Stepper, dotted leaders). Wi-Fi, Bluetooth, Sound, Battery, Grounds and Back office are the control centre's pages shown without their back arrow. Notes about what lives in configuration.nix are one small sentence under the rows, never a dialog. Destructive rows ask by a second click within 3 s ("Clear history").
- **Saucer (minimise)**: Super + H puts a window on the saucer; its icon waits in the right island, and clicking it brings the window back to the current table.
- **Hand signals**: four fingers up on the touchpad opens the café floor, and a three-finger pinch drains the focused window like Super + Q (`dotfiles/hypr/hyprland/gestures.lua`, `fn.drain_close` in `utils/functions.lua`). The swipes that were there stay.
- **Stale beans**: once the running system's nixpkgs is over two weeks old (read from `/run/current-system/nixos-version`, so it stays until the rebuild, not just the lock update), a bean and "Update · 24 days old" sit in the right island. Click to update nixpkgs and rebuild in a terminal.
- **Lyrics**: the specials board fetches synced lyrics from lrclib.net once per track; while a line is sung, it takes the artist's place in chalk.
- **Loyalty card**: every finished brew or rebuild earns a stamp, counted across restarts. Their tickets say "Stamp 7 of 10 on the loyalty card"; ten fill the card, print a ticket and add the swan to the bar cup.
- **Ask the barista** (`crema/modules/barista/AskPanel.qml`, Super + A): a strong-glass sheet down the right edge with a chat with Claude through the Claude Code CLI. Tools and user settings are off, so it only talks; nothing runs on this machine. Your questions sit right in `accentSoft`, answers on `raised` with Markdown. Enter asks, Shift + Enter breaks the line, Escape or a click outside closes it; New chat starts over. The conversation stays while the shell runs.
- **Explain this** (Super + Shift + A): the selected text goes to the barista on its own, and the answer prints as an "Explained" ticket. Its Ask more stub replaces the sheet's chat with that explanation and opens it, to follow up. With nothing selected, or while the last one is still being read, a ticket says so.
- **Tablet mode** (`crema/services/Tablet.qml`): the screen, touch, pen and built-in touchpad always turn with the accelerometer (monitor-sensor). Folding the 2-in-1 (either tablet-mode switch, through Hyprland switch binds) also draws everything at 1.25× for fingers. A keyboard button then sits in the right island and shows or hides the on-screen keyboard (wvkbd, in crema's palette and Literata). Unfolding puts it back at 1×.
- **Phone at the counter** (`crema/services/Phone.qml`, KDE Connect): while a paired phone is in reach, a phone icon and its battery sit in the right island, filled while it charges. Hovered, its label becomes "Send clipboard", which a click does; dragging files over it shows "Drop to send". The phone's notifications arrive as ordinary tickets.
- **Now serving**: while any ticket on the spike is unread, a ticket icon and the count on split-flap cards (FlapDigit, up to 99) sit in the right island, like a deli's number board. Click it for the spike; opening the spike marks them all read.
- **Pressure gauge** (`crema/modules/bar/Gauge.qml`): CPU load as an espresso machine's manometer: a brass ring on a `sunken` face, a faint scale to 90% and a cherry arc past it. The needle sweeps 270° and turns cherry from 90%. Hovered, it adds "CPU 12% · 6.3 GB · 48°" (memory in use, k10temp heat); click opens btop in a terminal ("Back of the machine"). Load is read every 2 s, memory and heat only while hovered.
- **Stir (scroll)**: scrolling stirs the bar. On the music slot, down is next and up is previous; on the battery, brightness in 5% steps; on the clock, the date pages a day at a time in accent and returns to today 4 s later.
- **To-go cup**: each connected Bluetooth headset is a to-go cup with a lid and sleeve in the right island, with its battery beside it (its name when hovered). Click it for the Bluetooth page.
- **Eject bean and back-door delivery** (`crema/services/Drives.qml`): a USB drive going in prints a "Back-door delivery" ticket with an Open stub (mounts it if needed and opens the folder). While a drive is mounted, an eject icon sits in the right island; hovered it reads "Eject <label>", and a click unmounts it and powers it off. If an app still holds a file, a "Still in use" ticket says so.
- **Café cat** (`crema/modules/bar/CafeCat.qml`, moves in `CatMoves.js`): a caramel cat sleeps curled on the right island's rim, just left of the clock, drawn in code and cel-shaded, its colours fixed day and night. It stretches long and low when you come back from the lock screen, and lifts its head to bat at each new ticket.
  - **64 little moves**, written as data, each one big enough to see at bar size (the ear-, eye- and tail-only ones were cut): asleep (snores, Zzz), watching (head tilt, a fly), grooming, stretches and poses, tail, play (yarn, mouse, laser, feather, a box), and moods. Some wait for their moment: snow when it snows, a pumpkin in October, a hat in December, nods along while music plays. Props (heart, Z, yarn, fly, cup and steam, …) are three-layer code paths like the cat.
  - **63 bigger moves** that take it out along the right island: it stands up on four legs (two pairs swinging opposite, a small bob) and walks, trots or runs to anywhere up to 10 px short of the island's left end, then walks home. Chases (a mouse, the red dot, a butterfly, bubbles, a leaf, a dust bunny), fetches (a mouse, a fish, a feather, a bean, carried in its mouth), mischief (the cup and the yarn knocked off the far end), stunts (a big leap, a box slide, bunny hops, rolling along the rim, whack-a-mole peeking up at five spots), naps at the far end and in a box, and a few comic ones (a cucumber sends it diving off the end, it trips, skids, nearly slips off, a mouse chases it back). New props: cucumber, bird, spider, sunbeam, snowball, hairball, claw marks, dust puff, dust bunny, ghost. Seasonal: snowball in winter, leaf in October and November, ghost in October, sunbeam on clear days, dancing to music, asking for dinner 17–21 h.
  - **Gait.** Leg swing matches step length at each pace (sneak, walk, trot); at run pace it gallops, front pair against back pair, stretched out in the air and gathered on landing.
  - **The bar itself.** It nearly slips off the island's end and teeters; it slips off the front edge and hangs by its front paws, kicking, does a chin-up, slips back and climbs up dizzy; its hind legs slip off the rim and it scrabbles back. While it hangs it is drawn below the rim (no shadow).
  - **The bar's icons.** It reaches down from the rim and moves the real icon, which tilts and springs back; nothing real changes (no volume, layout or brightness). Price tag: swatted, or hooked and lifted and let drop to swing out. Battery mug: pushed, a paw dipped in it and licked (bitter squint), or the cat falls into it head first: the mug is drawn again over the cat so only its back half shows, stretched thin, hind legs kicking out sideways, and it climbs out shaking off foam. Speaker: meows into it, or lies with an ear to it while music plays. Gauge: naps against the warm glass, or taps the glass. Now-playing: taps along, or catches a note that rises off it.
  - **Tongue.** When it licks, the tip curls up and back every 130 ms, so it laps.
  - **It plays on its own** every 12–30 s, a bigger move six times in ten, picking one it has not done in its last 15. Never while locked, in game mode, or while you pet it.
  - **Petting:** stroke it left and right and its eyes close happy, ears go back, it purrs (a 140 ms breathing shiver) and leans into your hand; hearts rise every 90 px of stroking. Hover alone opens one eye. Pet it for 10 s straight and it gives one soft swat, then wants 4 s alone. A click boops its nose: wide eyes, then a happy squint and a heart.
  - **Skins** (`Skins.js`, worn from `services/Wardrobe.qml`): 1,500 looks laid on the same rig: 500 in the café tin, 200 only in the streak tin, 100 in each of the eight holiday tins. The café tin's first 300, in six tiers, each with a fixed colour used for its chip, dot, stamp and rays: Common `#9c8a78` (90 recolours, 52%), Uncommon `#6b9a4b` (70 patterns and points, 26%), Rare `#4b84b6` (60 in gear: hats, glasses, scarves, 13%), Epic `#9159b8` (45 other animals: foxes, lynxes with ear tufts, tigers, shibas with a curled tail, bunnies with a pompom, 6.5%), Legendary `#d49a2a` (25 animals and characters with tricks and sparkles of their own, 2%), Mythic `#d64541` (10: dragon with wings, kitsune with a fan of nine tails, ghost, robot, galaxy, phoenix, unicorn, rainbow that turns round the colour wheel, Golden with a glow at 1 in 16,220, Void with a glitch at 1 in 162,200). A skin with tricks does one of them in about one of three of its own moves. Effects: a glow halo behind it, three sparks that twinkle up (or fall: snow, leaves, petals), a float that bobs 0.9 s each way, and a glitch that skips sideways in two 70 ms flickers every 2.6–5.6 s. Right-click the cat for the wardrobe. One draw in 256 comes out **shiny**: every colour turned the same way round the wheel for that skin (greys get a soft tint), with sparkles; the shiny is kept beside the plain one.
  - **Visitors** (`crema/modules/bar/Visitor.qml`, drawn by `PropShape.qml`): every 10–25 min (not locked, not in game mode) a bird, mouse or butterfly comes along the bar's top edge from the right island toward the cat, a step every 300 ms, stays 25 s, then leaves. One in 20 is the courier, a bird with an envelope. Click one to greet it: a heart, then it goes; the cat's mood and XP go up, and the courier leaves a café tin.
- **Wardrobe** (control centre, the coat-hanger button or right-click the cat; `crema/modules/control/WardrobePage.qml`): a sunken stage with the chosen skin 3.2× on a shelf (tap it for a trick), its tier chip, name in Besley, odds ("1 in 692") and Wear. Below: "Open a tin" in accent with the count, beans and "25 for a tin", the pity line, tier chips with owned/total, and six shelves across of every skin at 1.7×, the ones not yet won drawn as flat shadows in a 22% ink tint. A tin comes in on a ticket every 45 min at the desk (unlocked), three to start; a skin drawn twice turns into beans (1, 2, 5, 15, 40, 100 by tier); the 40th tin since the last Epic or better is one. The wardrobe shows the café tin only; its header links to the café club ("Café club · 6 more tins" when other tins are waiting). A duplicate also gives half its XP. Kept in `wardrobe.json`.
- **Café club** (`crema/modules/club/CafeClub.qml`, `crema/services/Club.qml` with the rules in `Club.js`; from the wardrobe link, a club notification or `qs ipc call crema club <tab>`): a floating window, 920 × 700, built like Settings: a 232 px sunken sidebar with Tins (badge: tins waiting), Quests, Collection, Sets, Accessories, Achievements, Café themes and Profile, and an account card at its foot (title, level, XP to go, a 5 px meter, beans). Cards are `raised`, 2 columns. **Tins**: one card per kind with a tin drawn in its colour, the count, a line on when more come, "X of Y skins", Open and Buy (25 beans for the café tin, 40 for a holiday tin during its week); off-season tins at 60 %. Opening shows the **reveal**: the window dims to 94 % in 200 ms, the reel spins (see Motion), then a 360 × 420 card scales 0.86 → 1 in 280 ms on the overshoot, with the tier glow, the skin at 5×, the stamp, New / Again with beans, XP and pity, then Wear it and Open another. **Quests**: three barista quests a week, picked from eight by the week's Monday (open 10 tins, find 5 new skins, pet the cat 25 times, greet 5 visitors, 10 hours at the desk, buy 3 tins, wear 2 new skins, earn 200 beans), counted from Monday; full-width `raised` cards with a meter on a sunken track, `accentSoft` with a check once done. Each pays 50 beans and 50 XP once; all three add a café tin. **Collection**: a counter card for the picked skin (shadow until won, Plain / Shiny), tin, tier and Shiny-only chips, and an 8-column grid. The last chip, **Secret** (dot `#6a5a8a`), shelves 12 Legendary skins no tin drops: each turns up, with a notification, the first time the owner does its deed (a pet at 3 am, 1,000 pets, 5 couriers, a full quest week, the cat grumpy, 100 desk hours, a pity draw, a tin before 7 am, a tin between 2 and 5 am, 5,000 beans earned, all 15 accessories, 500 skins). Until then the card says "A secret" over a shadow, "Legendary · Secret · no tin drops it" and the riddle in quotes ("Someone's up past three."); once found, "Found · " and the riddle. Tier and Shiny-only chips hide on that shelf. **Sets**: 99 small groups by tag and tier (5–35 skins); a finished set unlocks a BeanSwitch for its reward, a move or prop the cat sometimes plays (a portal for Fantasy, falling leaves for Tea house, a tossed croissant for Bakery). **Accessories**: worn over any skin, one each on the head, face and neck (a hat is drawn over the glasses): a counter card with the cat dressed and what it wears, then a shelf per slot, four `raised` tiles across, each with the cat at 3× wearing that one in place of the slot's current one, its name, and Buy · price / Wear / Take off (accent only for Wear; the worn tile gets the 1.5 px accent border). A slot with a coloured one on shows its five colour dots (`gearColours`) on its heading row. Bought once with beans, every colour included: Bell 200, Party hat, Bow tie, Bandana 250, Beanie, Beret, Round glasses, Scarf 300, Flower crown, Sunglasses 400, Headphones 500, Chef's hat, Santa hat, Witch hat 600, Crown 1,500. The cat wears them wherever it shows its equipped skin (bar, wardrobe, club), never on other skins or shadows. Kept in `wardrobe.json` (`accs`, `wearing`). **Achievements**: 119, To do (closest first), Earned, All; each with XP · beans and a meter. **Café themes**: House roast plus six palettes that recolour the whole shell, day and night (Matcha bar 800, Earl Grey 1,100, Strawberry milk 1,400, Lavender latte 1,800, Midnight diner 2,400, Black & gold 3,000 beans), each previewed as two swatches; Buy, Wear, Wearing. **Profile**: the account card, the cat card (mood, cat level, next trick, learnt chips), Streak and Birthday rows, and last week's receipt. Rules: account XP from everything (tins, desk minutes, visitors, achievements), every level pays 10 × level beans, every fifth a café tin, titles from Walk-in to Crema. The cat levels from attention (pets, visitors) and learns 16 tricks from level 2 to 30, with a café tin every fifth level; above 65 mood it learns 1.5× faster. Mood (grumpy, bored, content, happy, overjoyed) rises with pets, visitors and tins and sinks 0.5 a minute at the desk. Streak tins at days 7, 14, 30, 60, 100, 365 (1, 2, 3, 5, 8, 20 tins). Holiday tins come one a day in their week: Halloween, Christmas, New Year's Eve, Lunar New Year, Valentine's, Easter, Midsummer and the birthday set in Profile. A receipt prints each Monday. `CREMA_DATE=yyyy-mm-dd` pretends another day; `CREMA_VISIT=n` sends a visitor every n s. Kept in `club.json`.
- **Cup-rim corners** (`crema/modules/desktop/Corner.qml`): every screen's four corners are rounded off in black, 12 px, click-through over everything, like the rim of a glass. Game mode takes them away.
- **Itemised ticket**: a ticket can carry rows printed like a receipt, 20 px each: text left and a tabular value right, or a day label and up to 12 small beans (one per hour) in place of the text.
- **New on the menu**: after a rebuild, the first five package changes (upgrades "0.25.0 → 0.26.1", then new, then gone) and "N more", from `nix store diff-closures` between the old and new system.
- **Descale day**: the first day of each month prints a checklist ticket (☐ rows) with Grounds and Fresh beans stubs.
- **Share Wi-Fi** (Wi-Fi page): "Share this Wi-Fi" prints a 220 px Paper receipt that slides in (280 ms) with the network's name and a QR code in ink on paper (qrencode); a phone's camera joins with it. The picture lives in `$XDG_RUNTIME_DIR` only while the page shows.
- **Sign in, please**: when NetworkManager reports a captive portal, a ticket with an "Open sign-in page" stub.
- **Extra seating**: a screen plugged in prints a ticket with Extend, Mirror and Only this one; unplugging it while the laptop screen is off turns the laptop screen back on.
- **Order up**: a fish command over 30 s that ends while its terminal is not focused prints a ticket with the command, Done or Failed (exit N), and how long it took.
- **Charger splash**: plugging in fills the bar mug from empty to its level (280 ms) while three drops hop out of the rim, with a quiet chime unless Do not disturb is on.
- **Kitchen light**: a critical ticket, and a finished brew, blink the keyboard backlight twice, then set it back.
- **The week's receipt**: the first unlock on a Sunday prints the week: a row of beans per day (one per hour open) and the three busiest apps.
- **Follow the sun** (Office page, on by default): crema and espresso switch at Berlin's sunrise and sunset, computed in `Theme.qml` with no network call.
- **Forecast slate**: resting the pointer on the clock lowers a chalk slate on two cords with the next six hours (hour, glyph, temperature) from the same Open-Meteo call.
- **Seasonal latte art**: the cup's art turns to a pumpkin in October and a fir in December.
- **Badges**: the loyalty card flips over (tap the card) to its back, with stamps earned for streaks and firsts.
- **Show the barista** (Super+Alt+A, or the area button by the input): drag an area; the picture pins above the input with "Goes along with your next question, to Anthropic." and travels with the next question, then shows at the top of that bubble.
- **Regulars' notes**: the empty barista sheet lists the last 20 chats (first question, when, how many questions); tapping one picks the conversation up again. Kept in `notes.json`.
- **Edge swipes** (tablet mode, nothing open): a 6 px strip on each edge; a 48 px swipe in from the right or top opens the control centre, from the left the window rail, which then takes taps.
- **Order pad** (tablet mode, the pen's side button or the pen in the bar): a napkin tilted -1° over a dim veil to draw on with the pen; Keep saves the page to `~/Pictures/Napkins` and prints a ticket with Open.
### Motion
Motion is fast and never delays input. The tokens are tap 70 ms, fast 120, normal 200 (panel open, matching Hyprland windows) and slow 280, the ceiling. Entrances use easeOutQuint `[0.23, 1, 0.32, 1]`, exits a quick accelerate `[0.5, 0, 0.75, 0]`, and fills a small overshoot `[0.34, 1.56, 0.64, 1]`. Hyprland's own layer animation is off for `crema-*` (`no_anim`), because crema animates its own panels. A bean hop rises in 280 ms and falls in 200 ms, with two beans 700 ms apart. The specials board lowers in 200 ms and swings 4° → -2° → 0 over 280 ms. Tickets pause their timeout while hovered and get their full time back after. A control-centre page pushes in over 200 ms: the main page slides 48 px left and fades while the page slides in from 48 px right; the panel's height follows. Today's stamp thumps down from 1.3× in 200 ms as the card opens, and a gauge's level moves in 280 ms. A torn stub drops 18 px and turns 7° as it fades over 200 ms. The bulldog clip snaps on from 1.3× with the overshoot curve. A dismissed slip lifts 10 px off the spike and fades in 120 ms, then the gap closes in 120 ms; Clear all lifts every slip at once over 200 ms while the rod stays. A polaroid ejects up out of the screen's bottom edge in 280 ms, then its photo develops out of murky brown in 280 ms; it drops back out in 200 ms on the exit curve. The taste card rises 10 px and fades in over 200 ms. The café floor fades in over 200 ms and out on the exit curve; a window under the pointer lifts to 1.04× in 120 ms. The ticket rail fades in 120 ms, and the focused ticket drops off the rail in 120 ms. A left click leaves a ring where it landed: a roast ring with a foam ring inside, growing from 5 to 26 px across and fading out in 280 ms on easeOutCubic (`crema/modules/desktop/Clicks.qml`, a click-through `crema-click` overlay, never over a fullscreen window or while an area is being picked). The barista sheet slides 24 px in from the right as it fades in over 200 ms and leaves in 120 ms. A latte re-pour after unlock takes 280 ms. The wait cursor is a loop, not a transition: 16 frames of 90 ms. The live cup's Rebuilding dot is a loop too: it breathes to 35% and back, 700 ms each way. The pressure gauge's needle moves in 200 ms. The cat's stretch is two 280 ms moves around a 1.1 s hold (body to 1.18 × 0.8, head and paws forward, eyes open); its bat lifts the head in 120 ms, then the paw swings in 120 + 70 + 70 + 120 ms. Every cat move is a chain of steps of 70–280 ms on the shared curves, with holds between them; a step never runs longer than the ceiling, so long moves are many short ones. After a move the cat settles back to its curl in 280 ms. A tin opens as a run of steps inside the ceiling around the reel (see below): the page dims in 200 ms, the tin drops in 280 ms on an overshoot, the lid pops off in 280 ms, the tin sinks in 200 ms as the reel fades in; after the reel lands and a 400 ms beat, the reel fades in 120 ms, the tier's rays open while the skin climbs out in 280 ms and does a trick, the tier stamp thumps down from 1.3× in 200 ms, then the name fades in. Nothing before the reel stops hints at the tier. Only the rays loop, turning once every 24 s.

**Named exception: the drain.** A closed window drains over 1.4 s. The timeline runs in 10 ms units: the cup appears 0–8, the level falls 10–130 on an ease-in-out (slow to start, gone with a rush), the whirlpool deepens 10–110 until the hole in the bottom shows 95–115, and the cup fades 112–140, overlapping the last drops so no empty cup lingers. It is a click-through overlay (`crema-drain`, Overlay layer). Windows under 240×160, fullscreen windows and windows on hidden workspaces are not drained. On Super + Q crema closes the window itself when the cup is gone, so the other tiles only move after it; if it is still open 1 s later (a "save changes?" prompt), it is shown again. Source: `crema/modules/pour/Drain.qml`, the close bind in `keybinds.lua`.

**Named exception: closing up.** Reboot, Windows and Shut down close the café first: every window drains at once (1.4 s), then a shutter rolls down over the whole screen (640 ms, in-out cubic) with a paper sign riding on it, tilted −1.5° in Besley DemiBold: "Back in a moment", "Gone next door" or "Closed for the night". Then the power goes. If it is still on 8 s later (refused, or a dev run), the windows come back and the shutter rolls up. Source: `crema/modules/session/Session.qml`, `Drain.qml`.

**Named exception: the shutter.** The roller shutter takes 640 ms (`Theme.anim.shutter`). On lock it rolls down over the snapshot while the clock and cards fade in. On unlock the sign flips to Open, the clock and cards fade in 120 ms, then the shutter rolls up on ease-in-out cubic and the session appears. At login it rolls up once per Hyprland session, 400 ms after the desktop has drawn, as a click-through overlay (`crema-shutter`); shell reloads in the same session leave it up. Source: `crema/modules/lock/LockContent.qml`, `crema/modules/lock/Opening.qml`.

**Named exception: the pour.** Every new window is brewed once, in slow motion over 6 s. A portafilter drops in above the window and two streams fill the window frame like a cup. Then the coffee fades to show the window. The timeline runs in 10 ms units: drop 0–120, streams fall 60–200, fill 160–460, cut-off and lift 440–560, clear 460–600. It is a click-through overlay (`crema-pour`, Overlay layer), so the window takes clicks and keys from its first frame, but its content stays hidden under the coffee for about 4.6 s. Windows under 240×160, fullscreen windows, windows on hidden workspaces and swappy (opened from a polaroid, a quick tool) are not poured. Source: `crema/modules/pour/Pour.qml`.

**Named exception: the print.** The printer slides in from the right screen edge over 600 ms (`Theme.anim.printerSlide`). A new ticket then feeds out of the slot in slow motion over 4.2 s (`Theme.anim.printTime`), as five line feeds on a stepped curve (`Theme.anim.feed`). The older tickets move down on the same curve, and the bell rings once the ticket is out. A beat later the printer slides back out on the exit curve and tears the ticket off: the paper is dragged a few pixels after it, then springs back. A ticket that arrives while the printer is still in prints at once. Only the newest ticket prints; one that fills a gap lower in the stack fades in. An order's timeout counts from the end of the print, slide included, so every ticket is readable for its full time. Source: `crema/modules/notifs/`.

**Named exception: the reel.** Opening a tin spins a reel of skin cards for 5 s on easeOutQuint, in the wardrobe and in the café club (`crema/modules/bar/TinReel.qml`, one component for both). The skin is drawn first; the reel is built around it: 48 cards of 76 px (a 6 px gap), fillers drawn from the same tin, the winner at card 45, and the stop lands at a random point inside its middle 70 %. Each card is `raised` tinted with its tier colour, the cat at 2.1× (still, no effects; only the winner shows its shine), and a 4 px tier band at its foot. A brass 2 px marker with a notch at each end marks the centre; both ends fade into the surface over 48 px. A click anywhere or Escape jumps straight to the result.

## Windows & apps

App windows stand on the same counter as the shell panels. They all follow `caelestia scheme set`, so the latte/espresso switch reaches them too.

- **Hyprland windows** (`~/.config/caelestia/hypr-vars.lua`, `hypr-user.lua`): 6px corners. The 1px border is roast/crema when focused and brass otherwise. Windows are 92% opaque over a 10px, 3-pass blur and carry one warm shadow (range 20, offset 0 4). Windows open in 200 ms (easeOutQuint) and close in 120 ms; workspaces slide in 280 ms. Group tabs use Literata 13.
- **Low light**: windows you are not using are dimmed by 10% (`dim_inactive`).
- **Shot terminal**: Super + the key left of 1 (^ on German keyboards) drops a floating foot terminal from the top (special workspace `shot`).
- **Type and cursor**: GTK and libadwaita apps get Literata 11 from dconf defaults in `configuration.nix`. Qt apps get it from the patched caelestia qtengine template. Terminals and code stay JetBrains Mono.
- **Cursors** (`cursors-crema/build.py`, drawn in code): crema-latte by day (cream, roast outline) and crema-espresso at night (roast, cream outline); crema switches Hyprland's and GTK's with the scheme. The pointer is a wooden stirrer dipped in coffee; the link hand holds a bean; the text cursor is a sugar stick with crimped ends; wait is a cup filling, then steaming, and progress is the pointer with a small brewing cup; the resize cursors are sugar tongs; move is a tray seen from above, grab a tray with a cup. Other shapes come from Bibata-Original-Amber.
- **foot**: `~/.config/foot/foot.ini` includes `~/.local/state/caelestia/theme/foot.ini`, rendered from `~/.config/caelestia/templates/foot.ini`. Palette slots 16–18 hold primary, secondary and tertiary.
- **fastfetch**: the fish greeting draws a coffee mug (`~/.config/fastfetch/mug.txt`) in palette slots 16–18.
- **Firefox**: userChrome.css in the default profile's chrome folder links to the rendered `firefox-userChrome.css`. The toolbox is surfaceContainer, the toolbar and selected tab are surface, and the URL field gets a 6px radius and a primary focus border. Firefox reads it only at startup.
- **VS Code**: `vscode-crema/build.py` builds Crema Latte and Crema Espresso from `caelestia-schemes/coffee/` and asserts 4.5:1 for every code colour. VS Code picks one through the portal colour scheme. Active tabs and activity-bar items get a fill, not a stripe.

## Do's and Don'ts

- **Do** express any level or progress as a CremaFill.
- **Do** keep copy in the café voice, but short and literal enough to act on ("Wrong password. Try again.").
- **Don't** add a full-width bar, eyebrow labels, emoji or unicode-glyph icons, or one-sided stripe borders.
- **Don't** put glass where nothing sits behind it to blur; plain surfaces use `*-surface`.
- **Don't** exceed 280 ms for any animation. The pour, the print, the drain, the shutter and the reel are the named exceptions (see Motion).

## Assets and provenance

- `sddm-crema/bonfire.gif` is a byte-for-byte copy of `preview.gif` from Steam Workshop item 2325500626 (the owner's Wallpaper Engine bonfire wallpaper). It is third-party art: keep it out of any public copy of this repo. The live desktop plays the same item through `linux-wallpaperengine`.
- `crema/dev/Swatch.qml` loads that preview straight from the Steam folder, for development only.
- Every icon is drawn in code (CoffeeIcon / Icon paths, Material Symbols). No other raster ships.
