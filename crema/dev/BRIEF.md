# crema: brief for module agents

You are building one part of **crema**, a new Quickshell shell (Quickshell 0.3.2, Qt 6.12 QML) for Hyprland on NixOS. It replaces the Caelestia shell. Root: `/home/lk/NixConfig/crema/`.

## What the owner asked for (their words)

- "use the cappucino (coffee) as a topic with icons and stuff like that, make everything fit that topic"
- "draw inspiration from the hyprland hall of fame, esspecially rivendell" (every UI element is a physical object; ideas only, no code or assets copied)
- "put a lot of animations in there, but make it fast"
- Latte (light) palette by day, espresso (dark) by night. Modern serif throughout. Glassy look.
- Keep the Dark Souls pixel-art bonfire wallpaper (dark stone, warm fire).

Read before building:

1. The direction contract: `/home/lk/NixConfig/.impeccable/surfaces/crema-shell-qml.md`.
2. The craft floor: `/home/lk/.claude/plugins/cache/impeccable/impeccable/4.12.1/skills/impeccable/reference/craft-floor.md`. Key bans:
   - no eyebrow/kicker labels;
   - no emoji or unicode glyphs as icons;
   - no one-sided stripe borders;
   - text contrast at least 4.5:1;
   - shadows need an offset and a soft blur;
   - glass only where it does a job.
3. `PRODUCT.md` in `/home/lk/NixConfig/`.

## Foundation you must use (do not edit it)

Imports: `import qs.theme`, `import qs.components`, `import qs.services`.

### `Theme` (singleton)

- **Mode:** `Theme.dark` (bool), `Theme.toggle()`.
- **Palette:** `Theme.c.<name>`, which switches with the mode:
  - surfaces: `glass`, `glassStrong`, `surface`, `raised`, `sunken`
  - text: `ink`, `inkSoft`, `inkFaint`
  - accent: `accent`, `accentInk` (text on accent), `accentSoft`
  - coffee: `liquid`, `foam`
  - `brass` (hairline border), `cherry` (error/critical), `sage` (success), `shadow`
- **Fonts:** `Theme.display` = "Besley" (numerals, clock, headings), `Theme.ui` = "Literata" (UI text), `Theme.symbols` = Material Symbols Rounded.
- **Sizes:** `Theme.size.{small 11, body 13, label 14, title 17, large 24, huge 44, clock 112}`.
- **Layout:** `Theme.radius` 6, `radiusSmall` 4, `border` 1, `gap` 8, `pad` 12, `barHeight` 38.
- **Motion:**
  - durations: `Theme.anim.{tap 70, fast 120, normal 200, slow 280}`
  - curves (bezier lists): `Theme.anim.curve` (easeOutQuint), `exit`, `overshoot`

### Components

- **`Glass`:** frosted Rectangle with a brass border; `strong: true` for text-heavy popups.
- **`Txt`:** serif Text in ink. `display: true` switches to Besley with lining/tabular numerals.
- **`MIcon { icon: "wifi"; size: 20; fill: 0..1 }`:** Material Symbols Rounded glyph, for generic icons.
- **`CoffeeIcon { name: "bean"|"cup"|"cupHot"|"bell"|"ticket"; size; color; filled; cutColor }`:** authored coffee icons, 24-grid, 2px strokes.
  - Need more coffee icons? Author them inside your own module folder the same way (Shape + PathSvg, 24 grid, 2px round strokes).
- **`CremaFill { value: 0..1; vertical; live }`:** the signature "crema line". A liquid level with a foam edge that settles with a small overshoot. Use it for every level: volume, brightness, battery, progress. Set `live: true` while dragging so it tracks 1:1.
- **`Tap { onClicked: ...; radius }`:** MouseArea with hover tint and a 70 ms press dip to 0.92. Put content inside.
- **`Anim` / `CAnim`:** NumberAnimation / ColorAnimation with the theme curve and a 200 ms default.

### Services (singletons)

- **`Audio`:**
  - properties: `volume`, `muted`, `ready`, `micMuted`
  - functions: `setVolume(v)`, `adjust(d)`, `toggleMute()`, `toggleMic()`
- **`Brightness`:**
  - properties: `value` 0..1
  - functions: `set(v)`, `adjust(d)`
- **`Players`:**
  - properties: `active` (an MprisPlayer: `trackTitle`, `trackArtist`, `trackArtUrl`, `isPlaying`, `position`, `length`), `list`
  - functions: `toggle()`, `next()`, `previous()`, `stop()`
- **`Notifs`:**
  - properties: `list` and `popups` (Order objects), `dnd`
  - functions: `clear()`, `fake(summary, body, app)`
  - An Order has `summary`, `body`, `appName`, `appIcon`, `image`, `urgency` (NotificationUrgency), `actions` (each has `text` and `invoke()`), `time` (Date), `popup`, `hide()`, `dismiss()`.
- **`Net`:**
  - properties: `wifiOn`, `online`, `name`, `strength` 0..1, `networks`, `active`, `wired`
  - functions: `toggleWifi()`, `scan(bool)`
- **`Bt`:**
  - properties: `on`, `devices`, `connected`
  - functions: `toggle()`
- **`State`:**
  - properties: `open` (`""` / `"launcher"` / `"session"` / `"control"`), `locked`
  - functions: `toggle(name)`, `close()`, `lock()`
  - signals: `lockRequested`
- **`Time`:**
  - properties: `now`, `hours`, `minutes`
  - functions: `format(fmt)`
- **Battery:** use Quickshell directly (`import Quickshell.Services.UPower`): `UPower.displayDevice.percentage` (0..1), `.state` (UPowerDeviceState.Charging etc.), `UPower.onBattery`.
- **Keybinds:** `services/Shortcuts.qml` already routes them to `State` / services.
  - IPC for testing: `qs ipc --pid <pid> call crema toggle <name> | close | lock | theme | notify "<summary>" "<body>"`

## Rules

- **Edit only files inside your own module folder(s).**
  - Keep the stub's root file name; it is loaded from `shell.qml`.
  - If you need a foundation change, work around it locally and list the request in your final report.
- **Windows:** use `PanelWindow` with `WlrLayershell.namespace: "crema-<module>"`.
  - After wiring, every `crema-.*` layer gets Hyprland blur, `ignore_alpha 0.4` and `no_anim` (QML does all animation).
  - So glass must stay above 0.4 alpha where blur is wanted. Transparent areas stay unblurred.
  - Use `mask: Region { item: ... }` so empty areas pass clicks through.
- **Screen:** one screen, `eDP-1`, 1920×1200 at scale 1. Hyprland `gaps_out` is 10.
- **Motion:**
  - Every animation is 70–280 ms with the theme curves.
  - Animate from an already visible state.
  - Input and keyboard focus work immediately when a panel opens; nothing waits for an animation to finish.
  - Prefer transform, opacity and clip. Avoid continuous (looping) animations except a small one with a clear meaning, e.g. steam over a charging cup.
- **Copy:** controls name their action plainly. A coffee flavour can live in a secondary line or the icon, not in place of the action name.
- **Test with** `/home/lk/NixConfig/crema/dev/try.sh <part> /tmp/<name>.png <seconds> [ipc fn args...]`.
  - It runs only your part with `CREMA_DEV=1` (notification server off, theme CLI off, shortcut appid `crema-dev`), takes a full-screen grim screenshot, then quits and prints warnings.
  - Crop with `GEOM="x,y wxh"`.
  - Read the PNG to look at it. Check both palettes (`theme` IPC call), hover/empty/long-text states where they apply.
  - Other agents test at the same time, so their windows may show up in your screenshot. Ignore them or retake.
  - A Caelestia bar sits on the left edge today; ignore it.
- **Never:**
  - kill or restart the running Caelestia shell or other `qs` processes;
  - lock the real session;
  - run `nixos-rebuild switch`;
  - change Hyprland config;
  - send anything to external services.
- **Final report** (under 300 words):
  - files created;
  - what works, with screenshot paths;
  - what is unverified;
  - any foundation change requests.
