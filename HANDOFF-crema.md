# Handoff: crema, the coffee desktop (updated 2026-12-06)

Read this file first in any new session that touches the desktop. It lists:

- what was changed;
- what the owner wants;
- the rules that must not be broken;
- how to test and change things safely.

Also read `PRODUCT.md` (goals and constraints) and `DESIGN.md` (the design system: colours, type, motion, components). Those two are the source of truth for design. This file is the operating manual.

## 1. Current state

- **Live shell.** The shell is **crema**, a Quickshell (QML) shell written from scratch at `/home/lk/NixConfig/crema/`. Hyprland starts it with `qs -n -d -p /home/lk/NixConfig/crema` (`~/.config/hypr/hyprland/execs.lua:29`).
- **Hot reload.** It runs straight from the repo, so saving a file under `crema/` reloads the running shell in place. Nothing needs rebuilding.
- **Caelestia shell: uninstalled.** The flake input `caelestia-shell` is gone.
- **Caelestia CLI: kept on purpose.** crema calls it to recolour GTK, Qt, terminals, Firefox and Chrome (see §6).
- **Git: commit locally, ask before every push.** The GitHub repo (`Morio187/NixConfig`) is **public**.
- **2026-12-06: start at §10.** It holds the newest work: the skins round (commit `fe81dbb`), the café club round (live but **not committed**), the two tasks asked for next, and the idea backlog the owner picked.
- **Desktop config lives in the repo.** Hyprland, caelestia CLI, foot, fastfetch and fish configs are in `dotfiles/`, and home-manager links them into `~/.config` (see §4).

## 2. Hard rules (never break these)

1. **Never kill or restart the running shell or any `qs` process.**
   - To apply a change, edit files: the shell hot-reloads.
   - To test, start a *separate* instance (see §7).
2. **Never lock the real session to test the lock screen.** Show the lock content in a normal window instead (`CREMA_DEV=1`, see §7).
3. **Never leave a broken greeter or a session that cannot unlock.**
   - Test SDDM changes with a build only.
   - The lock's PAM path must keep working (see §5, Lock).
4. **Never send anything to external services.** That covers no uploads and no publishing.
5. **Do not restart or modify the running Firefox.** It may hold unsaved work (a draw.io diagram).
6. **Builds and agents.**
   - `sudo nixos-rebuild build|switch --flake /home/lk/NixConfig#lk` is allowed without a password prompt.
   - Build first, then switch.
   - **No subagents.** The owner asked to work "without using agents".
7. **Keep the existing keybinds working.** Hyprland binds call `hl.dsp.global("caelestia:<name>")`, and crema registers those same names (`crema/services/Shortcuts.qml`). Do not rename them.
8. **The repo is public: never commit third-party art.** `sddm-crema/bonfire.gif` (Steam Workshop) is in `.gitignore` and must stay there.

## 3. The owner's preferences

**Look and feel (confirmed by the owner)**

- **Topic:** coffee and cappuccino everywhere: coffee-themed icons, café wording, objects (beans, cups, tickets, a portafilter).
- **Reference:** Rivendell from the Hyprland Hall of Fame, a rice where every element is a physical object. Borrow ideas only. That repo has no licence, so take no code or assets from it.
- **Palette:** **latte** (light) by day, 07:00–19:00, and **espresso** (dark) by night. A manual toggle lasts until the schedule next flips.
- **Type:** modern serif.
  - **Besley** for display (clock, numerals, headings).
  - **Literata** for the UI and for apps.
  - Terminals and code stay JetBrains Mono.
- **Look:** glassy panels over the wallpaper, 6px corners, a 1px brass border.
- **Motion:** "a lot of animations, but make it fast". The cap is **280 ms**, with only two named exceptions that the owner explicitly asked to be slow:
  - **the pour** (6 s);
  - **the print** (0.6 s slide plus 4.2 s feed).
- **Style the owner picked for textures:** **cartoon / cel-shaded**, with flat tone bands and colour variation. **No gloss lines, no gradients, no noise.** The reference was a cartoon picture of coffee being poured from a server.
- **Wallpaper:** keep the Dark Souls bonfire (Wallpaper Engine workshop item 2325500626), run by `linux-wallpaperengine` from `~/.config/caelestia/hypr-user.lua`.
- **Lock screen:**
  - a clock, a media card and notifications over a frozen, blurred desktop;
  - the password shows as beans.
- **Idle:**
  - lock after 10 min;
  - screen off after 15 min;
  - **never auto-suspend**.
- **SDDM login** at boot: restyled to match (the `crema` theme).
- **Answers to earlier questions:**
  - app font Literata;
  - theme "everything you can", including the Firefox toolbar, a coffee cursor and a VS Code theme;
  - the window animation is "Brew & fill" and the one long exception.

**How to work with the owner**

- **ADHD mode is always on:**
  - lead with the action;
  - numbered steps;
  - restate where things stand;
  - concrete time estimates;
  - show the wins;
  - lists of 5 or fewer;
  - no preamble or closing lines.
- **Ponytail:** make the smallest complete change. End with what was skipped or not checked, and any risk.
- **Ask about preferences** with multiple-choice questions, and mark the recommended option.
- **Show the owner screenshots or frames** of visual work before calling it done. The owner judges motion by looking at it: "make it slower, like the slow motion tests".
- **Skill routing:** use `impeccable` for any UI work. Run `impeccable context` once per session. Its skill dir is `~/.claude/plugins/cache/impeccable/impeccable/4.12.1/skills/impeccable`.

## 4. Where everything lives

| What | Where |
|---|---|
| Shell entry, part loader | `crema/shell.qml` (each module is a `Part`; `CREMA_ONLY=a,b` loads only those) |
| Tokens: colours, fonts, sizes, motion | `crema/theme/Theme.qml` (singleton). Day/night and `applyScheme()` are here too |
| Base components | `crema/components/`: Anim, CAnim, CoffeeIcon (code-drawn icons), CremaFill (liquid level), Glass, MIcon, Tap, Txt |
| Services (singletons) | `crema/services/`: Audio, Barista (Claude chat), Brightness, Bt, Capture (screenshot, colour, OCR, QR), Live (bar island, modes, loyalty stamps), Net, Notifs, Phone (KDE Connect), Players, Shortcuts (global shortcuts + IPC), State (which panel is open), Tablet (rotation, tablet mode, keyboard), Time, Weather (Berlin, Open-Meteo) |
| Modules | `crema/modules/`: bar, barista (AskPanel: the Claude sheet), capture (polaroid + taste card), control (control centre + media), desktop (Pins, Clicks, Corners, Demitasse, Dashboard, OrderPad, Edges), launcher, lock (+ Idle, Auth, PAM file, Opening: the login shutter), notifs (printer + tickets), osd, pour (Pour: window open; Drain: window close), rail (Alt + Tab tickets), session (power menu), tables (Super + Tab overview) |
| Dev tools | `crema/dev/`: `try.sh` (run parts, screenshot), `Swatch.qml` (palette swatch), `BRIEF.md` (API brief for module work) |
| Design docs | `PRODUCT.md`, `DESIGN.md`, `.impeccable/` (direction contract: `.impeccable/surfaces/crema-shell-qml.md`) |
| Colour schemes | `caelestia-schemes/coffee/latte/light.txt`, `caelestia-schemes/coffee/espresso/dark.txt` (copied into the CLI at build time) |
| App icon recolouring | `caelestia-icons.py` → `caelestia-icons` binary, run after every scheme change (postHook in `~/.config/caelestia/cli.json`) |
| SDDM theme | `sddm-crema/` (Main.qml, Avatar, Bean, Btn, Icon, theme.conf). Built in `configuration.nix` as `sddm-theme-crema`. `bonfire.gif` is gitignored, so the flake can't see it: an activation script copies it to `/var/lib/sddm-crema/`, and Main.qml loads it from there |
| VS Code theme | `vscode-crema/build.py` → extension `crema.crema-theme-1.0.0` (Crema Latte / Crema Espresso) |
| Desktop dotfiles | `dotfiles/<path>` is linked to `~/.config/<path>` by `home.nix`. Links point at the repo, so edits apply live. A **new** file needs `git add` + rebuild before it is linked. CLI-written files (`hypr/scheme/current.lua`, `fish_variables`) stay unmanaged in `~/.config` |
| Hyprland config (Lua) | `dotfiles/hypr/hyprland.lua`, `hyprland/{execs,keybinds,rules}.lua`, `utils/functions.lua` |
| User Hyprland overrides | `dotfiles/caelestia/hypr-vars.lua` (decoration, binds vars), `hypr-user.lua` (animations, wallpaper engine) |
| App colour templates | `dotfiles/caelestia/templates/`: `foot.ini`, `firefox-userChrome.css`, `chrome-policy.json` → rendered into `~/.local/state/caelestia/theme/` |

## 5. Everything that was changed

### The shell (crema), all new

- **Bar:**
  - two glass islands in the top corners, not full width;
  - coffee-bean workspaces;
  - a mug battery (`components/Mug.qml`): the percentage beside it (cherry below 15% while not charging), beans hop out while charging, tickets at 15% and 5% (5% is critical);
  - a tray;
  - **brew timer:** right-click the cup for 5/25/50 min chips; the cup becomes a draining mug and a ticket prints when it is done (`services/Brew.qml`);
  - **music slot:** shown while a player exists; click = play/pause. Hovering it lowers the **specials board** (`modules/bar/MediaBoard.qml`), a raw slate on ropes with the track in chalk and prev/play/next. It also drops for 4 s on a track change. While music plays, beans hop out of the bar cup;
  - a filled cup badge while Double shot is on (click to switch it off).
- **Launcher, power menu ("Closing time"), OSD:** the OSD shows volume and brightness as a CremaFill. The power menu has five tiles, each with a coffee note.
- **Launcher modes:** type `>` to find and focus an open window, `;` to search clipboard history (cliphist) and copy an entry back. Apps you launch often rank first (`regulars.json` in `Quickshell.statePath`).
- **Control centre:**
  - quick toggles;
  - level sliders;
  - a media card;
  - a notification list;
  - a day/night switch;
  - **Double shot:** pauses the idle lock and screen-off until switched off (resets on reload);
  - **Roast level:** power profile as 1–3 beans (light = power saver, medium = balanced, dark = performance);
  - **pages** (round 3), pushed in over the main page, with Escape or the back arrow going back first:
    - **Wi-Fi** (`WifiPage.qml`): saved and nearby networks; the password is typed as beans. The bar's network icon opens this page too.
    - **Bluetooth** (`BtPage.qml`): pairs and connects; battery as a mug. Scans only while open.
    - **Sound** (`SoundPage.qml`): output and input pickers, per-app volume. Opened by the button at the end of the volume slider.
    - **Calendar** (`CalendarPage.qml`): a stamp card, opened by clicking the date or the `calendar_month` icon in the header;
  - **Napkin** (`Napkin.qml`): one note, saved to `napkin.txt` in `Quickshell.statePath`;
  - **Gauges** (`Gauges.qml`): CPU, memory and temperature from `/proc` and hwmon (k10temp/coretemp/zenpower), read only while the main page shows.
- **Listening bean:** a cherry bean in the bar while an app records from the microphone; click = Sound page.
- **Round 4, batch 1** (2026-12-02):
  - **Latte cup** (`components/LatteCup.qml`): the bar cup from above, daily art (heart, tulip, rosetta).
  - **Layout tag:** a price tag with the keyboard layout (`services/Keyboard.qml`, `hyprctl devices -j`); click = next layout. Super+Space also switches DE / US (`hyprctl switchxkblayout all next` in `dotfiles/hypr/hyprland/keybinds.lua`; `kb_layout = "de,us"` in `input.lua`).
  - **Magnifier** (Hyprland only, `dotfiles/hypr/hyprland/keybinds.lua`): Super+Plus zooms in ×1.5 around the cursor, Super+Minus zooms out (never below 1), Super+Escape turns it off. It sets `cursor:zoom_factor` through `hyprctl eval`.
  - **Lock-key OSD:** Caps/Num Lock as a chalk `Slate` tag; mic mute as a lidded cup. Hyprland has no Caps/Num event, so `hypr-user.lua` sends non-consuming binds to the `capsLock`/`numLock` global shortcuts and the shell then reads `hyprctl devices -j`.
  - **On air** (`modules/osd/OnAir.qml`): a cherry frame on every screen while the Hyprland `screencast` event says a share is running.
  - **Knock box:** a 4th gauge for disk use of `/home` (`/` is a tmpfs here).
  - **Keyboard backlight button** next to the brightness slider (`Brightness.cycleKbd()`, `brightnessctl -d *::kbd_backlight`). The value is read once, so the Fn key can make it stale.
  - **Time card and roast date** on the calendar page (`services/Shift.qml`: boot time from `/proc/uptime`, roast = mtime of `/nix/var/nix/profiles/system`, stale after 14 days).
  - **Door sign** on the lock (`modules/lock/SignWords.qml`) and a **morning ticket** on the first unlock of the day (`last-open` in `Quickshell.statePath`).
  - **Launcher prefixes:** `!` runs a command with `sh`, `?` searches in Firefox.
- **Round 4, batch 2** (2026-12-02):
  - **Split-flap clock** (`components/FlapDigit.qml`, used in `modules/bar/Bar.qml`). It has an inline `component Half`; that worked on the live hot reload because the file was new. A later edit to it only showed after `touch shell.qml`: hot reload may keep an edited file under `components/` until the root file changes.
  - **Sugar caddy** (`modules/bar/Tray.qml`): the tray folds shut behind a caddy with the item count; click to open. Right click triggers the app's own dbusmenu Quit/Exit entry via `QsMenuOpener`, middle click opens the menu; platform menus need `//@ pragma UseQApplication` in `shell.qml` (applies on the next shell start).
  - **Pour rate** (`modules/bar/PourRate.qml`): runs only while the network slot is hovered.
  - **Orders page** (`modules/control/OrdersPage.qml`): `top -b -n 2 -d 0.5`, second frame only (the header match is `^ *PID +USER`, or awk's own command line matches). Grouped by program; interpreters (python, node, bun…) are named by their script. End = `kill -TERM` on the group after a second tap; session parts have no End.
  - **Grounds page** (`modules/control/GroundsPage.qml`): store size by `nix path-info --all -s` (about 5 s; `du` takes 41 s). Knock out opens `foot` with `sudo nix-collect-garbage --delete-older-than 14d`.
  - Gauges are Taps now: `signal open(page)`; ControlCentre maps `orders` and `grounds`.
  - **Brass pins** (`modules/desktop/Pins.qml`, Part `pins`): a click-through Top-layer window per screen. It re-reads `Hyprland.toplevels` every 250 ms while a floating or pinned window shows, since drags send no events.
  - **Cooling cup** (in `modules/lock/Idle.qml`): a third IdleMonitor at `lockAfter - 30` s shows a card on the Overlay layer (namespace `crema-osd`, so the OSD's blur rule applies).
- **Round 4, batch 3** (2026-12-02):
  - **House blends** (`modules/launcher/Blend.qml`): pinned apps on a shelf as kraft coffee bags. Right-click an app row or bag to pin or unpin (up to five, kept in `regulars.json` in the shell's state dir).
  - **Sign legend:** with an empty query the launcher shows its prefixes as keycaps (`>` `;` `!` `?` `/` `+`); the one in use lights up.
  - **Pantry `/`:** `fd` over `$HOME` (hidden and git-ignored files skipped, 300 results max); Enter opens the file with `xdg-open`. `fd` arrives with the next switch.
  - **Nix Shelf `+`:** searches nixpkgs through a TSV cache at `~/.cache/crema/nixpkgs.tsv` (8.6 MB, made with `jq` from Nix Shelf's own `~/.cache/nix-shelf/packages-v2.json` and remade when that is newer), filtered with `grep` in a Process so typing stays smooth. Ranked like Nix Shelf: exact, prefix, contains, description. Enter opens Nix Shelf with `--search=<name>` (that flag is an uncommitted change in `/home/lk/CLionProjects/NixShelf`).
  - **Cheat card** (`modules/control/CheatCard.qml`, Part `cheat`, global shortcut `cheat`, bound to SUPER + code:20 in `hypr-user.lua`): reads `hyprctl binds -j` and sets every bind with a description as a café menu, four columns (`cols`; three ran off the 1200 px screen once 16 keys were added). A description is `"Group: Label"`; groups are ordered Shell, Workspaces, Windows, Apps, Capture, Media. `create_bind` in `keybinds.lua` now takes a 4th `desc` argument and copies the shared flag table before adding it. Binds by key code are named for the German layout (`codes` map in the card).
- **Round 4, batch 4** (2026-12-02), all in `modules/notifs/Ticket.qml` and `Notifications.qml` unless noted:
  - **Stubs:** actions other than `default` and `inline-reply` sit under a perforation; tapping one tears it off (200 ms drop), calls `invoke()`, then hides the ticket. Tapping the body invokes `default`. Both release the hover hold.
  - **Reply:** `Notifs.qml` sets `inlineReplySupported: true`, and `Order` gained `hasReply`, `replyHint` and `reply(text)` (`sendInlineReply`). The Reply stub opens a TextInput; while any shown ticket is replying, the notifs window asks for `WlrKeyboardFocus.Exclusive`, otherwise `None`.
  - **Halftone:** `order.image` is drawn into a Canvas with `loadImage(url)`/`drawImage(url)` (drawing the Image item gave nothing), levels are stretched, dithered (Floyd–Steinberg), the canvas is cleared and each dot is a 1×1 `fillRect` (`putImageData` lands on top of the photo instead of replacing it).
  - **Clip:** `shown` keeps one ticket per app (newest) unless the app is in `unclipped`; `under(order)` counts the hidden ones for the clip and the "· N orders" label. `Order.printed` stops a ticket from printing twice when it reappears.
  - **Spike** (`modules/control/NotifRow.qml`, `ControlCentre.qml`): history rows are slips on a brass rod; the ListView's header is the point, its footer the foot. `history.lift` (0→1) pulls every slip off for Clear all before `Notifs.clear()`.
  - Checked on the live shell with a real D-Bus notification (`busctl --user call org.freedesktop.Notifications … Notify` with an `image-path` hint and a `pay` action; `notify-send` is not installed).
- **Round 4, batch 5** (2026-12-02): screen tools in `services/Capture.qml` (singleton, three Processes, results as signals) and `modules/capture/` (Part `capture`: `Prints.qml` is a bottom-right Overlay window, namespace `crema-capture`, whose mask is only the polaroid):
  - **Polaroid:** global shortcuts `screenshot` and `screenshotFreeze` (Super + Shift + S, Super + Shift + Alt + S) run slurp → grim into `~/Pictures/Screenshots/<date>_<time>.png` → `wl-copy -t image/png`, then `Polaroid.qml` shows it. slurp gets a roast veil with a crema edge, and click rings stay off while an area is picked (`Capture.busy`). Click runs `swappy -f <file>`; right-click dismisses; 8 s timeout, held while hovered. The old flow (straight into swappy, nothing saved) is gone.
  - **Taste:** new global shortcut `taste`; `keybinds.lua` now binds `kbColorPicker` (Super + Shift + C) to `caelestia:taste` instead of `hyprpicker -a`. `hyprpicker -f hex` → wl-copy → `TasteCard.qml` (5 s).
  - **Reader:** new global shortcut `read`, bound to Super + Shift + T in `hypr-user.lua`. slurp → grim → `tesseract stdin stdout -l eng+deu` → wl-copy, then `Notifs.fake(…, "Reader")`. A cancelled drag does nothing.
  - `rules.lua` blurs `crema-capture` like the other glass windows.
  - Tested in a `/tmp/crema-t` copy with fake `slurp`, `hyprpicker`, `tesseract`, `wl-copy` and `swappy` first on `PATH` (in `/tmp/crema-fakebin`) and the shots folder pointed at `/tmp/crema-shots`; real grim. Hover, click-to-swappy and the real hyprpicker/tesseract are for the owner to try after the switch.
- **Round 4, batch 6** (2026-12-02):
  - **Ticket rail** (`modules/rail/Rail.qml`, Part `rail`): keybinds.lua's Alt + Tab / Shift + Alt + Tab steps still cycle focus and also send `caelestia:rail`; release binds on `ALT_L` in `hypr-user.lua` send `caelestia:railEnd`. A timer hides the rail if the release is missed.
  - **Café floor** (`modules/tables/Tables.qml`, Part `tables`): global shortcut `tables`, bound to Super + Tab in `hypr-user.lua`. Moves windows with `hl.dsp.window.move({workspace=…, window="address:0x…", follow=false})`.
  - `rules.lua` blurs `crema-rail` and `crema-tables`.
  - **Drain** (`modules/pour/Drain.qml`, Part `drain`): Hyprland's `closewindow` arrives after Quickshell has dropped the toplevel, so Drain keeps every window's last geometry (`seen`) from `lastIpcObject`, refreshed 100 ms after window events.
  - **Shutter** (`components/Shutter.qml`, token `Theme.anim.shutter` 640 ms): `LockContent.qml` drives `roll` (down on lock, up on unlock; the sign rides it), and `Lock.qml`'s `unlockTimer` waits for it. `modules/lock/Opening.qml` (Part `opening`) rolls it up at login once per `HYPRLAND_INSTANCE_SIGNATURE`, recorded in `opened-session` in the shell's state dir. The live marker was pre-written on 2026-12-02, so the first live play is the next login.
  - Tested in `/tmp/crema-t` with the lock preview overlay (the real session was never locked). The drain was tested live with spawned `foot --app-id crema-test` windows.
- **Round 4, batch 7** (2026-12-02):
  - **Seasonal blend:** `Theme.blends` holds 12 latte/espresso accent pairs; `Theme.blend` is picked by `Time.now.getMonth()` and drives `accent` in both palettes (accentSoft/accentInk unchanged). The stamp card prints the blend's name. Shell only: the caelestia scheme, GTK and Hyprland keep #784620/#d9a877.
  - **Weather** (`services/Weather.qml`): Open-Meteo `current=temperature_2m,weather_code,is_day` for Berlin (52.52, 13.41), approved by the owner, every 30 min, retry after 5 min. `ok` stays false until a reply has numeric temperature and code. `kind` folds WMO codes into clear/partly/cloudy/fog/drizzle/rain/snow/storm.
  - **Café window** (`modules/desktop/CafeWindow.qml`) sits above the digits in `DesktopClock.qml`, hidden while `Weather.ok` is false. Scatter (rain, snow, stars, drops) is a fixed hash `rnd(i,k)`, so nothing moves between redraws. Tested in `/tmp/crema-t` with a `weathertest set <code> <day> <temp>` IPC hook on an Overlay copy of the clock (test copy only).
- **Round 4, batch 8** (2026-12-02):
  - **Drain-first close:** the Super + Q bind in `keybinds.lua` is a Lua function. It tags the window `crema-drain` (rule in `rules.lua`: `opacity "0 override"`, `border_size 0`, `no_shadow`), sends `hl.dsp.event("crema-drain <address>")`, and leaves the close to crema: Drain.qml closes the window when its drain finishes (`done` → `close`), or at once if it cannot drain it, and takes the tag off again if the window still exists 1 s later. A keybind timer is the fallback for when crema is not running: if the window still carries the tag after 3 s, it closes it (tag off 1 s later if still open). The first version closed on the keybind's own 1400 ms timer, and that could land before the drain ended, because the overlay starts a little late; the tiles then moved under the cup. Fullscreen, special-workspace and windows under 240×160 close at once. Drain.qml drains on the custom event and skips that window's `closewindow` (the `early` map, 3 s). The brass cup-wall border was removed from the drain. Pins.qml refreshes on the drain event, so the pin hides with its window.
  - **Click ring** (`modules/desktop/Clicks.qml`, Part `clicks`): a non-consuming `mouse:272` bind in `hypr-user.lua` sends `crema-click <x> <y>` (floored layout coordinates) as a custom event. One click-through Overlay surface per screen, mapped only while rings show. Tested by sending the event from `hyprctl repl`; a real click was not tested by Claude (it must not click in the session).
  - **Cursors** (`cursors-crema/build.py`): writes XCursor themes `crema-latte` and `crema-espresso` (sizes 24/32/48/64, `Inherits=Bibata-Original-Amber`) with rsvg-convert and a hand-written PNG decoder and XCursor writer. `configuration.nix` builds them as the `crema-cursors` package; installed system-wide since the 2026-12-02 rebuild. `hypr-vars.lua` `cursorTheme = "crema-latte"`, the dconf default is `crema-latte`, and `Theme.applyScheme()` runs `hyprctl setcursor` and `dconf write …/cursor-theme` for the mode. `cursors-crema/` is tracked, so a flake rebuild sees it.
- **Desktop clock and café window:** removed on 2026-12-03 (commit `7e5d043`); the weather moved onto the bar glass (round 5). The unused files (`DesktopClock.qml`, `CafeWindow.qml`, `RollDigit.qml`) were deleted on 2026-12-07.
- **Notifications as order tickets** (`modules/notifs/`):
  - A receipt printer slides in from the right screen edge (600 ms).
  - The ticket feeds out of its slot in slow motion (4.2 s, five line feeds), pushing older tickets down.
  - The "order up" bell rings.
  - The printer slides back out and tears the ticket off (the paper tugs, then springs back).
  - Hover holds a ticket and pauses its timeout (full time again after); a fling throws it away.
  - The timeout counts from the end of the print.
- **The pour** (`modules/pour/Pour.qml`):
  - Every new window is brewed over 6 s: a portafilter drops in and two cartoon coffee streams fill the window like a cup.
  - It is a click-through overlay, so the window takes input from its first frame.
  - Windows that are small, fullscreen or on hidden workspaces are skipped.
- **Lock** (`modules/lock/`):
  - a frozen, blurred snapshot of the desktop;
  - the clock;
  - password beans (cherry and a shake on failure);
  - media and notification cards.
  - **PAM:** `Auth.qml` watches `/etc/pam.d/crema-lock` (a FileView). Once NixOS writes it (`security.pam.services.crema-lock.howdy.enable` in `configuration.nix`), the lock uses it: howdy tries the face first, then the password, and Enter with nothing typed just looks at the IR camera. Until then it uses the bundled `modules/lock/pam.d/crema-lock` (password only). If PAM errors, it falls back to the system `passwd` service.
  - **Idle** (`Idle.qml`): Quickshell IdleMonitor, screensaver at 10 min, lock at 15, dpms off at 20, no suspend. All are off while Double shot is on.
  - **Screensaver** (`Saver.qml`, made in `Lock.qml`; the face is `SaverFace.qml`): after `Prefs.saverAfter` seconds idle (600; 0 turns it off; `CREMA_IDLE_SAVER` overrides it for testing), every screen goes dark espresso with the café cat asleep in the middle and the time under it. Cat and clock wander a little each minute so nothing burns into the OLED. Any input ends it. It respects idle inhibitors (a playing video) and Double shot, and never shows over the lock.
- **Global shortcuts** (`services/Shortcuts.qml`), all under appid `caelestia`:
  - launcher, launcherInterrupt, session, sidebar, showall, clearNotifs, lock;
  - brightnessUp/Down;
  - mediaToggle/Next/Prev/Stop;
  - screenshot, screenshotFreeze;
  - capsLock, numLock (sent by non-consuming Hyprland binds; they only show the OSD).
- **IPC target `crema`** with these functions:
  - `toggle <panel>`, `close`, `lock`, `theme`;
  - `page control <wifi|bt|sound|calendar|main>` opens the control centre on that page (asking again for the page that is showing closes it);
  - `notify <summary> <body>` (a test notification; there is no `notify-send` on this system).

### Round 5 (2026-12-03, commit `02f8724`)

28 ideas from a list of 50 (the owner picked 1, 2, 4, 5, 7, 9, 10, 12, 13, 14, 16, 17, 18, 21, 26, 28, 29, 30, 34, 36, 37, 38, 39, 40, 41, 47, 48, 49; 17 already existed as the Bulldog clip). **DESIGN.md lines ~159–216 describe each one**; this list says where they live.

- **Bar** (`modules/bar/Bar.qml`): live island (sharing, Rebuilding, work/game mode; `services/Live.qml`), steam wisps from cava beside the music note, saucer (`SUPER + H` minimises to `special:saucer`), stale-beans chip "Update · N days old" (running system's nixpkgs date from `/run/current-system/nixos-version` over 14 days; refreshed every 10 min), phone chip, tablet keyboard button. Weather on the glass: `modules/bar/WeatherGlass.qml`. Workspace sugar cubes (app icons) and the hover peek: `Workspaces.qml`. Lyrics: `MediaBoard.qml`.
- **Launcher:** unit/currency conversions (qalc), settings search, `#` wallpapers (Wallpaper Engine items; the choice is saved to `~/.local/state/crema/wallpaper`, read by `hypr-user.lua` at login). Smart clipboard in `;`.
- **Closing time:** 6 tiles now (reboot into Windows added, also `CTRL + ALT + SUPER + W`) and the day receipt under them (`services/Shift.qml` counts unlocked minutes and focused apps).
- **Lock:** morning menu on the first unlock of the day, missed-orders ticket, latte art re-pour on unlock.
- **Ask the barista** (`SUPER + A`, `services/Barista.qml`, `modules/barista/AskPanel.qml`): `claude -p --output-format json --tools "" --setting-sources "" --strict-mcp-config`, resumed with `--resume <session>`. **Explain this** (`SUPER + SHIFT + A`) runs as its own one-shot; its ticket's Ask more carries it into the chat.
- **Tablet** (`services/Tablet.qml`): the accelerometer (`stdbuf -oL monitor-sensor --accel`) always turns eDP-1, touch, pen and the built-in touchpad (`hyprctl eval` with `hl.monitor`/`hl.config`/`hl.device`). `hypr-user.lua` binds both tablet-mode switches to `caelestia:tabletOn/Off`, which add the 1.25× scale and start a hidden `wvkbd-mobintl`. `autotate.sh` and its exec in `execs.lua` were deleted.
- **Phone** (`services/Phone.qml`): first paired KDE Connect device, battery over `busctl --user`, polled every 60 s. Click = send the clipboard (the label says "Send clipboard" on hover); drop files to send them.
- **Napkin:** shared with crema-win at `/mnt/windows/Users/drago/AppData/Local/crema/napkin.txt`; on load the newer copy (`ls -t`) wins; saves go to both.
- **Also:** hot corners (120 ms on the corner pixel: top-left café floor, top-right control centre, bottom-right barista, bottom-left cheat card), the dashboard (top-middle edge or Super + I), barista work/game modes (game turns on with fullscreen), loyalty card (a stamp per finished rebuild; 10 pour the swan), QR codes in the Reader (`SUPER + SHIFT + T`, zbar first, then tesseract).
- **Nix:** `configuration.nix` adds zbar, cava, libqalculate, wvkbd and `programs.kdeconnect.enable` (opens ports 1714–1764). Secure Boot (lanzaboote, sbctl) and the `/mnt/windows` ntfs3 mount went in as their own commit `ce7479e` (from another session). Rebuilt and switched on 2026-12-03.
- **New global shortcuts:** `barista`, `explain`, `tabletOn`, `tabletOff`.
- **Verified live:** the bar, the scale on fold, the keyboard button, the phone poll parser (stubbed), the Claude call, cava's output, qalc, the reload log. **Not verified:** QR on a real code, the on-screen keyboard, lyrics, rotation by turning the laptop, the phone chip (no phone paired yet), napkin writes to the Windows copy.

### Round 6 (2026-12-03, in progress, uncommitted)

Ideas from `crema/dev/IDEAS-round6.md`; progress in the claude-mem work list `crema-round6-ideas`. Batches A–D and J by one session; batch E (52, 55, 81, 82, 83, 84, 93, 98, 99, 35) and batch F (71, 72, 97, 100, 86, 89, 77, 78) by the next two. DESIGN.md Components describes each.

- **Batch E:** `services/Live.qml` (New on the menu: `diff-closures` after a rebuild, parsed by `menuItems()`; Extra seating on `monitoraddedv2`, applied with `hl.monitor` through `hyprctl repl`; Order up on the custom event `crema-order <ms> <status> <cmd>`), `services/Shift.qml` (Descale day, the week's receipt, `freshBeans()` moved here from Bar), `services/Net.qml` (`nmcli monitor` portal watch; `printWifi()` → qrencode), `modules/control/WifiPage.qml` (share receipt), `modules/bar/Battery.qml` (charger splash), `services/Brightness.qml` (`pulse()`), `services/Notifs.qml` + `modules/notifs/Ticket.qml` (itemised `lines`). The fish hook `order_up` is in `dotfiles/fish/config.fish`. 84 (USB) already existed as the back-door delivery. The firmware line on Descale day was left out: fwupd is not installed.
- **Verified (dev copy, screenshots):** the menu, order-up, seating and descale tickets, the Wi-Fi receipt (zbarimg reads it back as a `WIFI:T:WPA;S:…` code), the keyboard pulse (0→2→0→2→0, restored). **Not verified:** a real screen plug, a real portal, plugging in the charger, a Sunday unlock, the fish hook on a real long command, a real rebuild's menu.
- Claude's shell inherits the desktop app's `LD_LIBRARY_PATH`, which breaks `hyprctl` there (GLIBCXX not found); use `env -u LD_LIBRARY_PATH hyprctl`. A dev copy started from that shell inherits it too.
- **Batch F:** `theme/Theme.qml` (sunrise/sunset, `sunTimes`, `clockOf`) + `services/Prefs.qml` (`sun`, default **true**, so the theme now follows Berlin's sun) + `modules/control/OfficePage.qml` (the switch), `modules/bar/ForecastBoard.qml` + `services/Weather.qml` (`hours`), `components/LatteCup.qml` (pumpkin, fir), `services/Live.qml` (badges) + `modules/control/CalendarPage.qml` (card flips to Badges), `services/Barista.qml` (`show()`, `photo`, notes in `notes.json`, `keep()`/`reopen()`) + `services/Capture.qml` (`glance()`) + `modules/barista/AskPanel.qml`, `modules/desktop/Edges.qml`, `modules/desktop/OrderPad.qml`, `modules/rail/Rail.qml` (touch mode: tap a ticket), the pen Slot in `modules/bar/Bar.qml`. Binds in `dotfiles/caelestia/hypr-user.lua`: Super+Alt+A → `caelestia:show`; `mouse:331`/`mouse:332` (pen side buttons) → `caelestia:pad`, `non_consuming`, so the app under the pen still gets the click.
- A question with a picture goes through `claude -p --input-format stream-json --output-format stream-json --verbose` (one user message with an image block, base64 from the file), filtered to the `type=="result"` line, which has the same shape as `--output-format json`. Without a picture the plain json path is unchanged.
- **Verified (dev copy, screenshots):** the Office switch, the slate, the badge side, the notes list, the pinned photo and photo bubble, the edge strips, the touch rail, the pad and its saved PNG. **Not verified:** a real answer about a picture (the CLI hit the 5-hour limit), `keep()` after a real answer, reopening a note, real touch/pen swipes and taps, whether Hyprland hands the stylus buttons to binds (the bar's pen is the fallback).
- Hyprland reloads `hypr-user.lua` on save. Adding the same binds through `hyprctl repl` afterwards doubles them; `hyprctl reload` puts it right. In `hyprctl binds -j`, `arg` is numeric for Lua binds: filter on `description` or `key`.

### The cat (2026-12-03)

- `modules/bar/CafeCat.qml` (was `Cat.qml`; renamed because the live shell cannot hot-reload a loaded file that gains inline components, see §8) is a rig: ~30 numeric properties (body `bx by rot sx sy face`, head `hx hy hr`, ears, eyes, mouth, tongue, paw, feet, tail, two props), each with a `Behavior` on a shared `Move` animation. `play(move)` walks the move's steps (`d` ≤ 280 ms, `h` hold, `e` curve) and `settle()` returns to `M.rest`. Its drawing has three flat tones: `fur`, `light` (fur tinted toward cream, a band along the top of the back; equals `fur` for silhouettes) and `shade` (the haunch and a crescent at the back of the head). Both extra tones sit under the skin's marks, so patterns and gear still line up.
- `modules/bar/CatMoves.js` (`.pragma library`) holds `rest`, exactly 64 `moves` (36 ear/eye/tail-only ones cut 2026-12-04: invisible at bar size) (`{n, s, when?(ctx)}`, ctx = month, hour, music, weather, cold, day), the `special` moves (stretch, bat, boop, swat), the eye and prop path builders, and `check()`, which the cat runs at load and warns on unknown keys, unknown props, steps over 280 ms or a count that is not 100.
- Bar.qml: `id: cat` and `Region { item: cat }` in the bar's mask, so the cat takes the pointer.
- **63 big moves (`M.big`):** each `s` is a function of `r`, the room to walk, and `at`, the bar spots (below), which `play()` passes as `Math.max(60, room)`. Bar.qml sets `room: cat.x - right.x - 10`. Moves are built from `go(from, to, pace, prop?)`, which stands the cat up, faces it the way it goes, and walks it in steps (sneak, walk, trot, run; the prop rides at the mouth), plus `lead()`, `pounce()`, `wig()`, `lie`, `circle`, `lick` and `low()`. The rig gained `stand` (four legs fade in, the front paws fade out), `stride` (leg swing in degrees) and `p1f`/`p2f` (flip a prop). The clipper is now 1100 px wide (x −1000). If a move ends away from home (`|bx| > 3`), `settle()` trots it back first. The MouseArea is off while it is away. The idle timer picks from `big` 35% of the time. `check()` also runs every big move at r = 400 and r = 80, flagging NaN and any `bx` outside [−r−16, 4], and wants exactly 63.
- **Bar-aware moves (Dec 4):** `root.spots` (Bar.qml) gives each icon's centre in cat-local x: `tag`, `batt`, `vol`, `gauge`, `music`, `mug` (the battery mug's interior), null when hidden. Moves needing one gate on `c.at.<name> != null`. `pawOn(x, side)` stands the cat so its raised paw lands over x; `hang`/`unhang` reach the paw down past the rim. `poke`/`pokeR` on the cat tilt the named real icon in Bar.qml (Battery takes it as `tilt`, which turns only the mug); set pokeR to 0 before clearing poke or it snaps. `poke: "dunk"` shows a second copy of the battery mug (plus a surface-coloured mask) over the cat. `free: true` turns the clipper off and hides the shadow so the cat can hang below the rim; `gallop: true` swaps leg pairs. Head-down (rot −88), stride 0 points the hind legs sideways. The tongue is `M.tongueD(tongue, lap)`; `lap` loops 0↔1 while `tongue > 0.05`.
- **Verified (dev copy, a TEST-ONLY harness with ten 470 px mock islands on the Background layer, frames every 250 ms, since removed):** all 50 played with no QML warnings, travelled and came home; `check()` is clean in node. Live shell reloaded with no `Cat moves:` warning and the cat back on the rim. **Not verified:** a big move on the real bar (no IPC to trigger one; it waits for the timer), how a narrow right island looks (room clamps to 60 px), the seasonal ones in their real season.
- **Verified (dev copy, a TEST-ONLY 5×5 grid harness at 3×, since removed):** all 100 moves and boop, swat, bat, stretch, pet render with no QML warnings; props, peekaboo clipping at the rim, facing the clock. Live shell loads it with no warnings and the cat is on the rim. **Not verified:** a real mouse stroke, hover and click (Claude does not move the cursor), the random timer firing in the live shell, the `when` moves in their real season or weather.

### Keys and corners (2026-12-04)

- **Boot warning fixed:** Hyprland 0.57 deprecated `workspace_rule{ on_created_empty }`; `hypr-user.lua` now opens the shot terminal from `hl.on("workspace.created")` when `special:shot` is empty. `hyprctl configerrors` and `deprecated-config` are empty.
- **Every crema feature has a key.** New globals in `services/Shortcuts.qml`: launcher menus `clips` (`;`), `files` (`/`), `walls` (`#`), `nixShelf` (`+`), `tickets` (`@`), opened via `State.sign`, which Launcher.qml types into the field on open; control pages `wifi bt sound calendar programs grounds battery office`; switches `dnd caffeine theme work game`. Binds in `hypr-user.lua` (SUPER+SHIFT / SUPER+ALT + a letter; the cheat card lists them). The OSD shows a "dnd" kind.
- **keybinds.lua repairs:** Sound settings (CTRL+ALT+V) opens crema's sound page (pwvucontrol is not installed), SUPER+V opens crema's clipboard menu, the SUPER+ALT+F12 test notification goes through `qs ipc … crema notify`, XF86PowerOff opens crema's session menu.
- **Hot corners:** `Corner.qml` gained `hot` (a State part); a 3×3 MouseArea at the tip with a 120 ms dwell, its input mask only that 3×3. `Corners.qml` sets TR control, BR barista, BL cheat (was the launcher until the same day). **Not verified:** a real pointer in the corners (Claude does not move the cursor).
- **Dashboard:** `modules/desktop/Dashboard.qml`, Part `dash`, State part `dash`, global `dash` on SUPER+I. A `crema-dash` layer per screen, anchored top only (centred), `ExclusionMode.Ignore`; its mask is a 2 px strip on the top edge while closed and the sheet while open. Contents mirror the owner's T-Display hub (`~/Documents/tdisplay-s3`). Data: `services/Weather.qml` (Open-Meteo plus Bright Sky DWD alerts), `services/Commute.qml` (v6.bvg.transport.rest, polled every 2 min only while the sheet is down), `services/Mensa.qml` (openmensa.org canteen 62, at most hourly), `modules/desktop/Holidays.js` (local table plus Easter computus; self-check was run in node, not committed), and `~/.cache/tdisplay-claude` (`h5=&h5r=&d7=&d7r=`, written by the T-Display status-line script; the Claude block hides without it). Stops and Wi-Fi names are personal, so they live in `~/.config/crema/commute.json`, outside the repo: `{homeNet, workNets: [], work: {legs: [Leg, Leg], bus: Leg}, home: {…}}`, a Leg being `{line, stop, toward, inMin, name}`, a bus Leg may add `only: {line: direction}`. No file, no S-Bahn block. Direction follows the hub: home network means to work, a work network means home, otherwise before 14:45 means to work. Trip planner (`Commute.plan`): BVG `journeys` from the first leg's stop to the second leg's `toward`, the live page then `laterThan` pages until 3 h ahead, merged as the hub's `mergeTrips`; buses planned 4 h ahead every 30 min and fitted as the hub's `busFits` (to work the latest 4–6 min before the train, leave = bus − 5 min, else train − 12 min; home the earliest 2–8 min after, leave = train − 7 min). A route may override with `trip: {walk, bus, fit: [min, max]}`. The trips are kept in memory only, so they are lost on a shell restart. Not ported: birthdays (the ICS URL is sealed on the device).
- **Settings app:** `modules/settings/Settings.qml` (Part `settings`, a `LazyLoader` on `State.settings` around a `FloatingWindow` titled "Settings"), global `settings` on SUPER+O, the gear in `ControlCentre.qml`, IPC `settings <pane>` (`State.showSettings(p)` closes the panels). Panes, keyed by `State.pane`: `wifi bt sound` (the control pages with `embedded: true`), `display appearance notifs power keyboard pointer about storage time apps users privacy` (`*Pane.qml` beside Settings.qml). Input and scale are applied live and persisted in `services/Prefs.qml`: `hypr` (dotted Hyprland paths → values, set by `setHypr`, sent as one `hyprctl eval 'hl.config({...})'` and re-sent on every config reload) and `scale` (Tablet.qml reads it). `HyprValues.qml` reads live values with `hyprctl getoption`; a Prefs override wins. Default apps use `xdg-mime` plus `mimeinfo.cache` (gio is not on the shell's PATH). Users lists uid 1000–29999 with a login shell; admins are wheel. Privacy re-checks every 4 s (camera holders via `find /proc/*/fd -lname '/dev/video*'`, mic streams from pw-dump, geoclue, portals, cliphist count). Extracted for reuse: `control/Stepper.qml`, `Heading.qml`, `Toggle.qml`, `Still.qml`, `LockRows.qml`; `OfficePage`, `BatteryPage`, `GroundsPage`, `WifiPage`, `BtPage`, `SoundPage` take `embedded` (no header; OfficePage also drops the lock rows, which Power shows). **Not exercised live:** the input/scale steppers (they would write lasting overrides) and Clear history.
- **Super+M / Super+R:** `dotfiles/caelestia/cli.json` gained `toggles` (read by `utils/functions.lua`): music runs `cider-2` (Cider 3, unfree, from `pkgsUnstable`), todo runs Planify; spotify, feishin and todoist are switched off. `rules.lua` tags Planify for `special:todo`.
- **Wi-Fi drops:** the RTL8922AE (`rtw89_8922ae`) on the campus network logged 31 disconnects in one boot: beacon losses (reason 4), ping-pong roaming between two APs at similar signal (reason 6, 3) and `failed to wait RF RX_DCK`. `configuration.nix` turns off NetworkManager's Wi-Fi power save and rtw89's power save and PCIe ASPM L1/L1ss (`boot.extraModprobeConfig`). Roaming between APs is left alone. **Not verified** until after the rebuild and a reboot (module options load at boot).
- **Claude Desktop 6.28899.6:** poeck's flake stopped updating at 2.9939.4 (last commit 2026-09-29), so `configuration.nix` overrides its package with the newer official `.deb` from Anthropic's apt repo, plus `pipewire` for 6.x's native binding (built and checked outside the system first). Same `productName` "Claude", so 6.x opens the same `~/.config/Claude`; a copy without caches and VM bundles is in `~/.config/Claude.before-6`. Drop the override once the flake passes that version.
- **Nix:** `fuzzel` (caelestia emoji, clipboard delete), `programs.gpu-screen-recorder` (caelestia record), `programs.ydotool` plus the `ydotool` group (type the last copy). Needs a rebuild and a re-login.

### Windows and apps (all follow `caelestia scheme set`)

- **Hyprland windows** (`hypr-vars.lua`, `hypr-user.lua`):
  - corners: 6px;
  - border: roast/crema when focused, brass otherwise;
  - opacity and blur: 92% opacity, blur 10px in 3 passes;
  - one warm shadow;
  - timing: open 200 ms, close 120 ms, workspaces 280 ms;
  - group tabs in Literata.
- **Round 4 additions at the end of `hypr-user.lua`** (backup of the version before: `/tmp/hypr-user.lua.bak`, gone after reboot):
  - `dim_inactive = true`, `dim_strength = 0.1`;
  - the `special:shot` workspace with a floating `foot -a crema-shot`, toggled by `SUPER + code:49`;
  - `Caps_Lock` and `Num_Lock` binds with `non_consuming = true` that call `caelestia:capsLock` / `caelestia:numLock`.
  - `ALT + ALT_L` and `SHIFT + ALT + ALT_L` release binds (`non_consuming`) that call `caelestia:railEnd`, and `SUPER + TAB` → `caelestia:tables`.
  - a non-consuming `mouse:272` bind that sends the `crema-click x y` event for the click ring (batch 8). If left clicks ever misbehave, delete this block first.
- **Layer rules** (`hyprland/rules.lua` around line 221):
  - `crema-.*` gets `no_anim`;
  - the glass panels get blur with `ignore_alpha 0.4`;
  - the dead `caelestia-*` rules were removed.
- **GTK/libadwaita:** Literata 11 through dconf defaults in `configuration.nix`. The GTK theme is adw-gtk3 / adw-gtk3-dark, set by the CLI postHook.
- **Qt:** qtengine + darkly. `configuration.nix` seds the CLI's qtengine template to Literata and JetBrains Mono.
- **Cursor:** crema-latte / crema-espresso from `cursors-crema/` (round 4, batch 8), switched with the scheme; Bibata-Original-Amber fills the shapes they lack.
- **foot:** `~/.config/foot/foot.ini` includes the rendered `~/.local/state/caelestia/theme/foot.ini`.
- **fastfetch:** the fish greeting draws a coffee mug (`~/.config/fastfetch/mug.txt`).
- **Firefox:** the profile `o8rudoc3.default` has `chrome/userChrome.css`, symlinked to the rendered template, plus `user.js`. It applies only after a Firefox restart.
- **VS Code:** the Crema Latte/Espresso theme. `build.py` asserts 4.5:1 contrast. The theme is picked through the portal colour scheme.
- **Chrome:** the theme-colour policy, via the tmpfiles symlink in `configuration.nix`.

### Nix (`flake.nix`, `configuration.nix`)

- **Flake inputs:**
  - `caelestia-shell` was replaced by `quickshell` (`git+https://git.outfoxxed.me/outfoxxed/quickshell`);
  - `caelestia-cli` (`github:caelestia-dots/cli`, with `inputs.caelestia-shell.follows = ""`);
  - both follow `nixpkgs-unstable`.
- **Packages:**
  - added `besley`, `literata`, `bibata-cursors`, `brightnessctl`, `material-symbols`;
  - removed `awww`, `material-icons`, `material-design-icons`, `rubik`.
  - Kept `nerd-fonts.caskaydia-cove` because zed uses it.
- **Other config:**
  - the Literata/cursor dconf defaults;
  - SDDM `theme = "crema"` from `./sddm-crema`;
  - the old Caelestia lock-layout patch is reverted and `caelestia-patches/` deleted;
  - activation script `sddm-crema-background` copies the gitignored `bonfire.gif` to `/var/lib/sddm-crema/`.
- **`home.nix`:** links every file under `dotfiles/` into `~/.config` (`mkOutOfStoreSymlink`). The pre-link originals were renamed to `*.backup` next to the links.
- **Kept for the CLI:** `qtengine`, `darkly`, `adw-gtk3`, `papirus`, `caelestia-schemes/`, the Chrome policy rule, `~/.local/state/caelestia`.

### User config files changed (originals kept as `.before-*` backups)

| File | Backup(s) |
|---|---|
| `~/.config/hypr/hyprland/execs.lua` | `execs.lua.before-crema` |
| `~/.config/hypr/hyprland/keybinds.lua` | `keybinds.lua.before-crema` |
| `~/.config/hypr/hyprland/rules.lua` | `rules.lua.before-crema` |
| `~/.config/hypr/utils/functions.lua` | none (one line: a CLI-config parse error now notifies through crema IPC instead of `caelestia shell toaster`) |
| `~/.config/caelestia/hypr-vars.lua` | `.before-redesign`, `.before-crema` |
| `~/.config/caelestia/hypr-user.lua` | `.before-crema` |
| `~/.config/caelestia/cli.json` | `.before-icons` |
| `~/.config/caelestia/shell.json` | deleted 2026-12-01 (in the trash; it was the Caelestia shell's settings). Its `.before-redesign` backup was deleted too |
| `~/.config/Code/User/settings.json` | `.before-crema` |
| `~/.config/fastfetch/config.jsonc` | `.before-crema` |
| `~/.config/fish/functions/fish_greeting.fish` | `.before-crema` |
| `~/.config/foot/foot.ini` | `.before-crema` |

These files now live in `dotfiles/` (the `~/.config` paths are links). The `.before-*` backups stay in `~/.config`. To roll one back, copy the backup over `dotfiles/<path>`.

### Skins and tins (2026-12-06, commit `fe81dbb`)

The cat got 300 skins and tin lootboxes. Files: `modules/bar/Skins.js` (catalogue, tiers, draw rules), `CatMark.qml`, `CatTail.qml`, `CafeCat.qml` (skins reuse the rig; rarer skins add custom moves), `CatMoves.js`, `services/Wardrobe.qml` (beans, tins, owned skins, `open()`), `modules/control/WardrobePage.qml` (the quick wardrobe in the control centre, with the tin-opening `show` sequence). Rarity follows how different a skin is: recolours are common, other animals and skins with custom moves are rare, mythics are very rare. DESIGN.md → Skins and Wardrobe.

### Café club (2026-12-06, live, **uncommitted**)

The full gamification round. It is copied into the live tree and the live shell hot-reloaded it (IPC `club(tab)` answers), but **nothing is committed**. DESIGN.md → Café club is the full spec (tabs, rules, prices, env vars, `club.json`).

- **Skins (`modules/bar/Skins.js`):** 1,500 in total. Main pool 500 (tiers 150/120/105/70/40/15), streak pool 200 (streak tins only), 8 holiday pools × 100 (halloween, christmas, valentine, easter, newyear, lunar, midsummer, birthday; only from that holiday's tin, in its week). 99 sets of 5–35 skins grouped by tag/theme plus rarity, each with a small toggleable reward (e.g. Fantasy → a portal the cat walks through, Tea house → leaves, Bakery → croissant, Mythics → rainbow sneeze). Shiny chance 1/256; no pity, a dry-spell boost instead (see below). Duplicates give beans and XP.
- **Rules (`services/Club.js`, `.pragma library`):** `need`/`catNeed` (XP curves), `levelOf`, `titles`, `perks`, `titleAt`, `xpOf`, `streak` milestones `[7,1],[14,2],[30,3],[60,5],[100,8],[365,20]` (days, tins), moods, 282 achievements built with `add`/`ladder`, `progress`, `earned`. `titles` must stay above `perks` (used before declared otherwise).
- **State (`services/Club.qml`, Singleton):** account XP/level, cat XP/level, mood, learnt moves and `nextMove`, birthday, owned themes, receipt, `rewardsOn`, `told`, `holidayPrice: 40`, `today` (honours `CREMA_DATE`), holidays, stats. Functions: `gain`, `catGain`, `cheer`, `count`, `pet`, `drew`, `bought`, `visit`, `setBirthday`, `toggleReward`, `rewards`, `buyTheme`, `wearTheme`, `readReceipt`, `clubLink`, `award`, `tick` (60 s timer), `streakTins`, `holidayTins`, `week`. Persisted in `club.json` (FileView + JsonAdapter) in the shell's state dir.
- **Window (`modules/club/`):** its own window, Part `club`. Tabs Tins, Collection, Sets, Achievements, Themes, Profile. Files: `CafeClub.qml`, `Meter.qml`, `ClubButton.qml`, `Chip.qml`, `TinIcon.qml`, `TinsTab.qml`, `TinReveal.qml`, `CollectionTab.qml`, `SetsTab.qml`, `AchievementsTab.qml`, `ThemesTab.qml`, `Swatch.qml`, `ProfileTab.qml`.
- **Themes (`theme/Themes.js`):** six café themes (day + night palettes), bought with beans: matcha 800, earlgrey 1100, strawberry 1400, lavender 1800, diner 2400, gold 3000. `Theme.qml` reads `Prefs.cafeTheme`.
- **Cat (`CatMoves.js`, `CafeCat.qml`):** 16 level moves from lv 2 "high five" to lv 30 "crowns itself", mood moves, set-reward props.
- **Visitors (`modules/bar/Visitor.qml`, `PropShape.qml`):** a small guest walks the bar between the right island and the cat. Bar.qml adds a visitor mask Region and `Visitor { from: right.x + 6; to: cat.x - width - 4; y: win.edge - height }`.
- **Wiring:** `services/State.qml` (`club`, `clubTab`, `showClub`), `services/Shortcuts.qml` (IPC `club(tab)`), `shell.qml` (`import qs.modules.club`, `Part { key: "club"; CafeClub {} }`), `services/Prefs.qml` (`cafeTheme`), `services/Live.qml`, `services/Wardrobe.qml`, `modules/control/WardrobePage.qml` (main pool only, plus a "Café club" link).
- **Economy notes told to the owner:** streak tins are slow (about 39 a year for 200 skins); a holiday tin can also be bought for 40 beans in its week.
- **Verified (dev copy, screenshots):** all six tabs, the reveal, collection, sets, achievements (20/119), themes and the Matcha recolour (window and bar), Profile, the visitor bird, the Halloween tin under `CREMA_DATE=2026-10-31`. Node tests pass. **Not verified:** a real 7/14/30-day streak, a real holiday week, the live shell after a restart (the new Club singleton may need one; the owner restarts it, never Claude).

### The cat's place (2026-12-07)
Super + C (global `cat` in `dotfiles/caelestia/hypr-user.lua`; the editor moved to Super + Ctrl + C in `dotfiles/hypr/variables.lua` `kbEditor`, since Super + Shift + C is the colour picker) or `qs ipc call crema cat` toggles `State.catPlace`. `modules/catplace/` (`CatPlace.qml`, `CatRoom.qml`, `Piece.qml`), Part `catplace` in `shell.qml`. The club window's content moved into `modules/club/ClubBody.qml` so the place can show it larger; `CafeClub.qml` is now only the window around it. `CafeCat.qml` gained `stay` (keep `bx` where a move ends; the place re-homes the cat to wherever it stopped). It no longer pauses music (owner asked, 2026-12-12). DESIGN.md → The cat's place is the spec. Verified in the dev copy with probe screenshots (room, poke, chase, treat, laser, club, back room); not verified on the live shell or with a real mouse drag.

### House guide (2026-12-07)
Super + G (global `guide`, bound in `dotfiles/caelestia/hypr-user.lua`) or `qs ipc call crema guide <section>` opens a 920 × 700 window with every feature of the shell, by area, with its keys and a search field. `State.guide` / `State.guideSection` / `State.showGuide(s)`; `modules/guide/` (`HouseGuide.qml`, `GuideEntry.qml`, `KeyCap.qml`, the text in `Guide.js`: 12 sections, 87 entries, `search(q)` names first). Section keys: start, bar, cat, club, launcher, control, tickets, windows, capture, barista, lock, desk.
**Keep `Guide.js` in step:** a new feature, key or rename gets its entry there in the same change. Keys are written "Super+Shift+B", alternatives split by " / ".

## 6. How the colour switch works

1. `Theme.dark` flips: on the 07/19 schedule, or by the day/night switch, or by IPC `theme`.
2. `Theme.applyScheme()` runs `/run/current-system/sw/bin/caelestia scheme set -n coffee -f latte|espresso -m light|dark`. Use that full path: it is the build that contains the coffee schemes.
3. The CLI renders the templates into `~/.local/state/caelestia/`:
   - GTK, Qt, foot, Firefox, Chrome;
   - its postHook sets the adw-gtk3 variant and runs `caelestia-icons`.
4. crema's own colours are **not** read from the scheme. They are hard-coded in `Theme.qml` (`latte` / `espresso` objects). If you change a palette, change both:
   - `Theme.qml`;
   - `caelestia-schemes/coffee/*/…txt`, which needs a rebuild.

## 7. Testing and making changes

**Changing the live shell:** edit the files under `crema/` and the shell hot-reloads.

**Reload race:** if you change several files at once, a reload can read a stale file. Avoid it like this:

1. write `Theme.qml` first;
2. wait about 1.5 s;
3. write the other files;
4. re-save `Theme.qml`.

**Live log:**
- `/run/current-system/sw/bin/qs log --pid $(pgrep -f 'quickshell.*-p /home/lk/NixConfig/crema' | head -1)`
- Look for "Configuration Loaded".

**Live test notification:** `/run/current-system/sw/bin/qs ipc -p /home/lk/NixConfig/crema call crema notify "Order up" "Test ticket"`

**Separate test instance (safe):**
- `CREMA_DEV=1 CREMA_ONLY=<parts> /run/current-system/sw/bin/qs -p <dir>`
- `CREMA_DEV=1` stops the test from restyling the session (no scheme calls) and lets the lock render in a normal window.
- For risky edits, copy `crema/` to the scratchpad and run the copy.

**Screenshot helper:**
- `crema/dev/try.sh <parts> [out.png] [seconds] [ipc call…]`
- `GEOM="x,y wxh"` crops the shot.
- For a screenshot by hand: `grim -g "x,y wxh" out.png`.
- Not installed: ffmpeg, ImageMagick, PIL. Check frames one by one with the Read tool.

**System changes:**
1. Edit `configuration.nix` / `flake.nix`.
2. Run `nixos-rebuild build --flake /home/lk/NixConfig#lk`.
3. Run `sudo nixos-rebuild switch --flake /home/lk/NixConfig#lk`.

**Keybind dry run:** Lua is not on PATH; use `/nix/store/4jkibg7l2nsrx61255bfa98dra2kipp2-lua-5.4.7/bin/lua` with a mock `hl` (and `package.loaded["scheme.current"]`) to load `keybinds.lua` and list binds without a description. A test copy of the cheat card can read a fake `hyprctl binds -j` file instead of the live one.

**Motion rule:** keep every new animation at 280 ms or less and use the `Theme.anim` tokens (tap 70, fast 120, normal 200, slow 280; curves curve/exit/overshoot/feed). A new slow exception has to be asked for by the owner and named in DESIGN.md → Motion.

**Textures:** draw them in code only (`Shape`/`PathSvg`, Material Symbols). Ship no new raster files.

**After any visual change:**
- update DESIGN.md if a rule or component changed;
- show the owner a screenshot.

**Café club testing (2026-12-06):**
- Dev copy at `/tmp/crema-dev` (rsync of `crema/`). Launch, from Claude's shell:
  `export $(systemctl --user show-environment | grep -E "^XDG_DATA_DIRS="); (CREMA_DEV=1 CREMA_ONLY=bar,control,notifs,club setsid /run/current-system/sw/bin/qs -p /tmp/crema-dev > /tmp/crema-test/dev.log 2>&1 &)`
- Env vars: `CREMA_DATE=YYYY-MM-DD` fakes today (holiday tins), `CREMA_VISIT=<s>` brings a visitor after that many seconds, `CREMA_ONLY` limits the parts.
- Kill only the dev copy: `kill $(ps -eo pid,args | grep "quickshell -p /tmp/crema-dev" | grep -v grep | awk '{print $1}')`.
- Dev state dir (holds `club.json`; the live one has none yet): `~/.local/state/quickshell/by-shell/46573dae4b4555ae28b9211136507cee/`. Delete or edit `club.json` there to reset or seed progress.
- Open a tab: `qs ipc -p /tmp/crema-dev call crema club <tins|collection|sets|achievements|themes|profile>`. **Wait about 7 s** (the pour) before a screenshot. Window: `grim -g "500,298 920x700"`. The dev bar draws just under the live bar: `grim -g "1300,0 620x110" -s 2`.
- ImageMagick is available through `nix-shell -p imagemagick --run "magick a.png b.png -append out.png"`.
- Node tests: `crema/dev/tests/*-test.js`, each loads its `.js` from the repo; run all with `for f in crema/dev/tests/*-test.js; do node "$f" >/dev/null || echo "FAIL $f"; done`.

## 8. QML and Quickshell pitfalls (already hit once)

- A property named `onSomething` is read as a signal handler: `onAccent` broke Theme, so it is `accentInk`.
- FINAL properties such as `top` cannot be redeclared.
- `PathSvg` has no `parent`.
- Use `fillRule: ShapePath.WindingFill` when sub-paths overlap.
- A `PauseAnimation` in a ListView `addDisplaced` transition keeps the displaced items still for the pause. It is used on purpose for the printer.
- Hyprland's Lua config takes Lua dispatchers, e.g. `Hyprland.dispatch('hl.dsp.dpms({ action = "disable" })')`.
- A new file must land before any file that uses its type. If Bar.qml reloads before MediaBoard.qml exists, the reload fails ("is not a type") and the old config keeps running. After that failure, re-saving Theme.qml did **not** retrigger a reload; re-saving the file that failed (Bar.qml) did.
- After the list empties and refills, a ListView recreates its highlight, and the new item's first `y` fires no change signal. The launcher syncs `hlY` in `Component.onCompleted` for this.
- Claude's shell has a short `XDG_DATA_DIRS`, so a test instance sees only ~6 apps and `DesktopEntries.heuristicLookup` returns null. Run tests with `XDG_DATA_DIRS=/run/current-system/sw/share:/etc/profiles/per-user/lk/share:$HOME/.nix-profile/share`.
- An **inline component added to a file the live shell already loaded** is not registered on hot reload ("X is not a type" at the `component` line), because Qt's type registry lives as long as the process. A fresh process loads it fine, so dev tests pass. Retrying never helps. Put new components in their own file, or give the file a new name (done for `CafeCat.qml`).
- An IPC function named `show` clashes with the `qs ipc call` CLI ("show: The following argument was not expected"). Use another name.
- `/` is a tmpfs on this host; disk numbers must read `/home` (or `/nix`).
- `qs` is not on PATH in Claude's shell; use `/run/current-system/sw/bin/qs`. The live instance runs on Quickshell 0.3.2 / Qt 6.12.
- Canvas: `ctx.drawImage(imageItem, …)` draws nothing; load the URL with `loadImage()` and draw the URL in `onImageLoaded`. `putImageData` is composited over what is already there, so clear first or paint with `fillRect`.
- A Canvas inside an invisible item never paints, so do not gate the item's `visible` on something the paint sets.
- `setsid qs … &` stores the wrapper's pid in `$!`; find the real test pid with `ps -eo pid,args | grep crema-t`.
- `print` is an illegal QML property name ("Illegal property name"); the capture window uses `snap`.
- A **new module folder** copied into the live shell can reload before Quickshell sees it: "module qs.modules.capture is not installed", and the old config keeps running. `touch crema/shell.qml` once more and it loads.
- `Anim` sets `easing.bezierCurve`, which forces BezierSpline, so `easing.type: Easing.InOutCubic` on an Anim is ignored. Use a plain `NumberAnimation` for any other easing type.
- A `Variants` delegate's `modelData` can be null while the entry is torn down; guard bindings that read through it (`modelData?.x`).
- Running `setsid qs … &` and then `wait` in the same Bash call never returns: the qs process stays a child. Start it in one call and work in the next.
- `wl-copy` forks a child that serves the clipboard and keeps the inherited stdout open, so a `StdioCollector` never finishes. Send its output to `/dev/null`.
- `hyprctl` in Claude's shell fails on GLIBCXX: run it as `env -u LD_LIBRARY_PATH hyprctl`. `hyprctl eval` prints nothing; pipe Lua into `hyprctl repl` instead. The repl runs **each line as its own chunk**, so a `local` is gone on the next line: put a multi-step test on one line inside `do … end`. A nil `window` in a dispatcher means the active window.
- Hyprland 0.57 Lua: `hl.timer(fn, { type = "oneshot", timeout = ms })` (both fields required). `hl.dsp.event("text")` reaches crema as rawEvent `custom` with data `text`. `hl.dsp.window.set_prop` with opacity/alpha does nothing; hide a window with a tag and a tag rule instead. Window rule `class` is a regex, not a Lua pattern. `hl.get_cursor_pos()` returns floats.
- Hot reload keeps singletons: an edit to `Theme.applyScheme()` does not run it again until the mode changes or the shell restarts.
- `gsettings` is not on the shell's or Hyprland's PATH (the `execs.lua` gsettings lines do nothing); `dconf` is.
- Never test with `pkill -f "<pattern>"`: it matches Claude's own shell. Kill by pid from `ps -eo pid,args`.
- `monitor-sensor` prints nothing through a pipe (block buffering): run it as `stdbuf -oL monitor-sensor --accel`.
- wvkbd 0.19 takes `--fn`, not `-fn`; SIGUSR1 hides it, SIGUSR2 shows it.
- A Markdown `TextEdit` draws links pure blue (#0000ff) and ignores `palette.link`; `Text.linkColor` is ignored with MarkdownText too. Inline HTML survives, so AskPanel rewrites links to `<a><span style="color:…">` (`inked()`).
- `pgrep -f nixos-rebuild` matches any command line that mentions it (Claude's own shell included). Live.qml matches the interpreter + store path instead.
- Auto mode refused `kill` and `git rm` on the owner's processes and files; leave those to the owner as commands to run.
- slurp reads preset boxes from stdin whenever stdin is not a terminal, and a `Process`'s stdin pipe never closes: started from crema it hung unseen and every later press did nothing. Run it with `< /dev/null`. A test from Claude's shell passes anyway (stdin is already /dev/null), so test through the global shortcut.

- `Tap.qml` has `opacity: enabled ? 1 : 0.4`, so `enabled: false` dims a row. For read-only rows use `tint: false`, `acceptedButtons: Qt.NoButton`, `cursorShape: Qt.ArrowCursor`.
- Do not name a property `left` (clashes with anchors/grouped names).
- A ColumnLayout ignores an `implicitHeight` override on a child; set `Layout.preferredHeight` or a plain `height` (CollectionTab uses an explicit height).
- `Skins.allTins` already includes the main tin; do not add it again.
- In `.pragma library` JS, a `const` used before its declaration (Club.js `titles` vs `perks`) warns at load; keep declarations in order.
- Hot reload sometimes misses the second of two quick edits to one file; `touch` it.

## 9. Open items

- The fish config still has a disabled Caelestia `sequences.txt` line and a `cConf` var. It is harmless.
- The `.before-*` backups can be deleted once the owner is happy.
- Rounds 2–4, batch 8 and the bar fixes are pushed (2026-12-02).
- A shell reload can log three `Time.qml` "Unable to assign [undefined]" warnings once while SystemClock starts; the next tick fixes them.
- `fd`, `hyprpicker` and `tesseract` are installed (rebuild of 2026-12-02), so the launcher's `/`, Super + Shift + C and Super + Shift + T work.
- `Quickshell.statePath` is per shell (md5 of the shell.qml path), so a test copy under `/tmp` writes its own `napkin.txt` and `regulars.json`, never the live ones.
- `sddm-crema/bonfire.gif` is third-party art (Steam Workshop preview). Keep it out of any public copy of the repo.
- **Round 5 leftovers:** tablet mode starts unfolded after a shell start (Hyprland only reports switch changes; fold once to sync). The day receipt counts idle time as open. The bar fetches the weather at startup. The Windows user `drago` is hardcoded in Napkin.qml. No calendar event source yet. Optional motion polish not done: the re-pour could wait for `Theme.anim.shutter`, the peek card has no 120 ms entrance, WeatherGlass drops slide while the island width animates.
- **Not set up yet:** `execs.lua` starts `/usr/lib/polkit-gnome/…`, `/usr/lib/geoclue-2.0/demos/agent` and gammastep, none of which exist on NixOS, so there is no polkit agent. The brightness and volume keys have no descriptions (XF86 keys stay off the card anyway). `launcherInterrupt` is a global with no bind.
- `NixOs Config/` in the repo root is a separate nested git repo, never committed here.
- **Ideas not built yet** (offered on 2026-12-02, not picked):
  - a calculator in the launcher;
  - a kraft-paper/chalkboard window frame through the public-domain `imgborders` Hyprland plugin;
  - an emoji picker;
  - a warm-light (night colour) toggle.

## 10. Next session start here (2026-12-06)

**State (end of 2026-12-06):** skins `fe81dbb`, café club `cb65ee5` and Task A `dbf974c` are committed and pushed. Task B (the reel) is built and verified, see below. Dev shell stopped. The owner still has to restart the live shell (Ctrl+Super+Alt+R) for the Club singleton and the tray's QApplication pragma.

**Do first, in order:**
1. **Commit the café club round — ask the owner first.** They answered "Commit, don't push" once, then interrupted; confirm again. Use `mcp__nimbalyst__developer_git_commit_proposal`. Leave out `configuration.nix` (an unrelated `gimp` line from nix-shelf) and `NixOs Config/` (a nested repo). Include this handoff and DESIGN.md.
2. **Push only when asked.**
3. **The owner restarts the live shell** for the new Club singleton. Never do it yourself.

**Task A, done 2026-12-06: bars moved 4 px lower (`Theme.barTop: 14`), reserved top zone now 52.** Notes kept for reference:
- `modules/bar/Bar.qml`: `readonly property int edge: 10 // matches Hyprland gaps_out`, `implicitHeight: edge + Theme.barHeight`, `exclusiveZone: implicitHeight`. `win.edge` is used for x (lines ~76, 255) and y (~77, 256, 709, 722, 748 `hangY`, 753).
- `Theme.barHeight: 38` (`theme/Theme.qml:148`).
- Hard-coded `10 + Theme.barHeight` in `modules/rail/Rail.qml:59`, `ControlCentre.qml:88`, `Workspaces.qml:133`, `Launcher.qml:502`, `AskPanel.qml:61`, `Notifications.qml:54`; `Theme.barHeight + 14` in `Idle.qml:57`.
- Plan: add a Theme token (e.g. `barTop: 14`), use it for the bar's y only (keep x at 10 to match `gaps_out`), let the exclusive zone grow with it so windows stay below, and replace the hard-coded offsets with `Theme.barTop + Theme.barHeight`. Check the cat, visitor, hang moves and popups still line up. Screenshot it.

**Task B, done 2026-12-06: the reel.** `modules/bar/TinReel.qml` (in `bar` because `club` imports `control`, so a shared component can't live in either), used by `TinReveal.qml` and `WardrobePage.qml`. 5 s, OutQuint, skippable by click or Escape; documented in DESIGN.md → Motion as a named exception. The wardrobe's shake and glow were removed because they gave the tier away before the reel stopped. Also fixed: `WardrobePage.open()` called `Wardrobe.open()` with no kind, and a typed `string` parameter turns that into `"undefined"`, so the wardrobe's Open button did nothing since `cb65ee5`; it now passes `"main"`. Original notes kept for reference:
- Today: `modules/club/TinReveal.qml` (overlay card, scales 0.86→1) and the `show` Item in `modules/control/WardrobePage.qml` (~375–689: `seq` drops the tin, shakes, pops the lid, rays, the skin climbs out, stamp, result; `root.open()` → `Wardrobe.open()` → `show.got = got; sel = got.id; show.run()`).
- Wanted: a horizontal reel of skin cards in tier colours that spins and decelerates over a few seconds and stops on the drawn skin under a centre marker. The draw is decided first (`Wardrobe.open()`); the reel is built around it (fillers from the same pool, the winner at a fixed index, a small random offset inside the card).
- One shared component (e.g. `modules/club/TinReel.qml`, its own file) used by both TinReveal and WardrobePage.
- **Breaks the 280 ms motion ceiling.** Confirm with the owner, make it skippable (click or Escape jumps to the result), and add it as a named exception in DESIGN.md → Motion next to the pour and the print.
- Use the mechanic only, crema style; no CS art, sounds or names (public repo).

**Weekly barista quests, done 2026-12-06** (owner's first backlog pick): `Club.js` `quests` + `questsOf(monday)` (seeded, high LCG bits), `Club.qml` `quests`/`questsPaid()` with `questWeek`/`questBase`/`questPaid` in club.json, reset inside `week()`; `modules/club/QuestsTab.qml`. Tests in `crema/dev/tests/club-test.js`.

**Accessories, done 2026-12-06** (owner said "accessories next"; no questions asked, so: bought with beans like themes, not from tins): `Skins.js` `accessories` (15 of the `gear` items, slot + price, `coloured` from the gear function's arity), `accById`, `slots`, `dress(lk, wearing)`; `Wardrobe.qml` `accs`/`wearing` + `buyAcc()`/`wear(slot, id, c)`; `CafeCat.qml` `acc` defaults to the wardrobe's `wearing` when it shows the equipped skin; `modules/club/AccessoriesTab.qml`. Test: `crema/dev/tests/acc-test.js`.

**Secret skins, done 2026-12-06** (owner picked "hidden deeds" + "riddle hints"): `Skins.js` `secrets` (12 Legendary skins in pool `secret`, which is not a tin, so no draw reaches them; each has a club stat `key`, a mark `n` and a `riddle`), `secretOf`, `secretPool`; `odds()` returns "no tin" for them. `Club.qml` `secrets()` runs with `award()` on every stats change and calls `Wardrobe.grant(id)` plus a notification; new stats `accs`, `pet3` (a pet at 3 am, in `pet()`) and `questWeeks` (all three quests paid, in `questsPaid()`). `CollectionTab.qml`: a Secret chip after the tins, tier and shiny chips hidden there, and the counter card keys off the picked skin (`riddle`), not the shelf, so a worn secret on another shelf doesn't hit `tins.find()`. Test: `crema/dev/tests/secret-test.js`.

**Letters from visitors, done 2026-12-06** (owner picked "courier only" + "Letters tab"): `Club.js` `writers` and `letters` (24, a small running story; the last from all three). `Club.qml` `visit(rare)` appends `{ i, day, read }` to `a.letters` while letters remain and names the writer in the courier notification (link `letters`, else `tins`); `readLetter(i)`, `letters`, `unread`. `CafeClub.qml`: Letters tab after Accessories; the sidebar badge map now covers tins and letters. `LettersTab.qml`: picks once (oldest unread, else newest) when the list first fills, since `club.json` can load after the tab; the read is `Qt.callLater`ed because reading inside the list-change notification that picked it gets dropped (the list never updates). No gift for reading. Test: `crema/dev/tests/letters-test.js`.

**Bean jar interest, done 2026-12-06** (owner picked "jar you fill" + "Profile tab card"): `Club.js` `jarCap` 300 and `jarPay(settled)` (10 %, floored, capped). `Club.qml` `jar`, `jarFresh`, `jarNext`, `jarPut(n)` (spends from the wallet, counts as fresh), `jarTake()` (all of it back through `Wardrobe.refund`, which skips `earned`); `week()` adds `jarNext` to the jar, clears `jarFresh` and puts `interest` on the receipt. Several missed weeks pay once. `modules/club/JarIcon.qml` draws the jar; the card sits in `ProfileTab.qml`. Test: `crema/dev/tests/jar-test.js`. Verified with `CREMA_DATE=2026-12-07`: 1,200 (200 fresh) → +100 interest.

**Window walk, done 2026-12-06** (owner picked "now and then", "hop across windows", "pet the cat only"): `modules/bar/WindowWalk.qml` (Scope beside MediaBoard in `Bar.qml`, `walk.out` hides the bar cat and turns it off) plans from `Hyprland.toplevels` on the screen's active workspace 300 ms after `refreshToplevels()`; a top is `{ a, b, y }` in the cat's bx/by from home (`barCat.mapToItem(null)`, which is screen-local because the bar sits at y 0; in the dev copy the dev bar sits under the live one, so the overlay cat's home is ~50 px too high there, harmless). `CatMoves.js`: `route`, `leap`, `roam`, `roamHome` (not counted in `check()`). `CafeCat.qml`: `roaming` (MouseArea, hearts and sparkle follow bx/by; no boop, bat or stretch out there) and `paused` (the rest of the trip, resumed by `settle()` after a stroke). Test: `crema/dev/tests/walk-test.js`. Verified in the dev copy from the cat's own overlay (grabToImage of only crema's pixels, window outlines drawn from geometry): the drop, the walk, the sit, the run and leap home; the abort (`home()`) and a simulated 2.5 s stroke mid-trip, which resumed and finished. **Not verified:** a real stroke with the mouse, several tiled windows (only one window was open), a real window event aborting it.

**Daily order, done 2026-12-06**: `Club.js` `orders` (7) and `orderOf(day, last)`; `Club.qml` `order`, `daily()` (on load and each desk minute; a new day sets `orderDay/orderId/orderBase/orderPaid` in club.json and prints the ticket), `orderUp()` (from `onStatsChanged`). New stats: `launches` (Launcher.qml, real app launches only), `shots`/`tastes` (Capture signals), `breaks` (lock), `hops` (`workspacev2`), `drains` (the `crema-drain` custom event, so only Super + Q closes). The quest card moved to `modules/club/QuestCard.qml` (`q`, `title`, `icon`). Test: `crema/dev/tests/order-test.js` (two years: all 7 come up, never twice in a row). Verified in dev: card before/after, both tickets. **Not verified:** each real deed counting live (only `count()` was called), the ticket at a real first minute of a day.

**Trade-in, done 2026-12-06**: `Skins.js` `TRADE` (5), `spares(owned, shinies, tier)`, `tradeTake()` (most-doubled first, [] below 5), `tradeFor(tier, owned, rand)` (café-tin pool of the tier above, unowned first, null for Mythic); `Wardrobe.trade(tier)` returns a reveal result with `kind: "main"` and `trade: true` and does not call `Club.drew()`; `Club.traded(r)` gives XP and counts `trades`. Tab: `modules/club/TradeTab.qml`, key `trade`. `TinReveal` shows only Done and " · traded in" for a trade. Test: `crema/dev/tests/trade-test.js`. Verified in dev with seeded duplicates: Common spares 12 → 7, a new Uncommon revealed. **Not verified:** a duplicate reward (all-owned tier) on screen.

**Wishlist, done 2026-12-06**: `Skins.js` `WISH` (3), `WISHED` (2), `weight(s, wish)`; `roll(pool, rand, since, wish)`, `chance(id, wish)` and `odds(id, wish)` take the wish list (the tier odds stay; trade-ins ignore it). `Wardrobe.wish` is `a.wish` less owned skins, so a drawn one leaves on its own; `wishFor(id)` toggles; `open()` passes it and returns `wished`. Collection: Wish button, star on cells, Wishlist chip (`pool: "wish"`). Test: `crema/dev/tests/wish-test.js`. Verified in dev: button states, odds, chip shelf. **Not verified:** the " · a wish come true" reveal line on screen.

**Idea backlog the owner picked (build later, ask which first):**
- New: ~~accessories on top of skins~~ (done 2026-12-06), ~~letters from visitors~~ (done 2026-12-06), ~~bean jar interest~~ (done 2026-12-06), ~~secret skins~~ (done 2026-12-06), ~~the cat walks on windows~~ (done 2026-12-06). (Focus brew was offered and **not** picked.)
**The last ten, done 2026-12-06** (smallest versions, picked without the owner): `Club.js` `happyOf(day)`, `hearts(n)`, `PRESTIGE`, `furniture`; `Skins.js` `ROAST`. `Club.qml`: `happy` (set each tick, doubles `gain`), the wet-day tin in `tick()`, `visit(rare, kind)` regulars, `nameCat`, `prestigeUp`, `cast`/`reel`, `buyFurniture`/`place`, `setSecond`; `Wardrobe.roast(id)`. New `modules/club/BackRoomTab.qml` (fishing, regulars, furniture, prestige). Collection: Roast, Photo, Second cat. Profile: name field. Bar: `second` CafeCat and `prop` PropShape left of the cat; the Visitor's `to` stops short of them. Test: `crema/dev/tests/backroom-test.js`. Verified in dev by screenshots: Back room, Profile name, Collection buttons, bar with lantern + second cat. **Not verified:** typing a name (no input tool), a real fishing bite, the photo file, happy hour and wet-day notifications, prestige press.

**Polish after the last ten, 2026-12-06:** furniture scales per item (`Club.js` `furniture[].s/w/b`, half width and depth below centre in prop units) so each stands on the rim; Profile name field is a real bordered field; Tins intro line wraps. Checked every club tab by screenshot: sidebar fits 11 tabs, Collection buttons fit. A dimmed previous sidebar entry in grabs is `Txt`'s colour Behavior mid-fade, not a bug.

**Control centre fit, 2026-12-06:** the top row (date, 4 icons, latte/espresso switch) needed 413 px of the 376 px column (439 on a Wednesday), which widened the whole main column past the panel edge. The switch is now the cup alone (44 px); worst case 361 px. Wardrobe chip says "1 more tin". "Clear all" sits 8 px further right (`Layout.rightMargin: -8`) so the word, not its tap padding, ends on the tiles' edge.

- Queued: ~~daily order~~ (done 2026-12-06), ~~trade-in~~ (done 2026-12-06), ~~wishlist~~ (done 2026-12-06), and the last ten (island furniture, second cat, photo booth, fishing, weather tins, happy hour, roastery craft, regulars, prestige, name the cat), all done 2026-12-06. The queue is empty.

**Owner preferences seen this round:** reply short (ADHD format, next action first), multiple-choice prompts with a recommended option, screenshots of visual work, DESIGN.md updated after visual changes, no subagents, ask before commit and push.

**Panel alignment, 2026-12-06:** every panel probed (control pages, launcher, session, cheat card, barista, order pad, dashboard, all Settings panes, all club tabs): nothing overflows. The Stepper's "+" now hugs the row's right edge (`anchors.rightMargin: -4`) instead of sitting 13 px short of the switches; the Display brightness and Sound per-app LevelSliders get `Layout.rightMargin: 8` so their percentage ends with the row values. Still elided: three cheat-card descriptions and two long achievement names.

**Audit fixes, done 2026-12-06**: `Skins.js` `roast(owned, shinies, id)` (checks plain copies, keeps the new shiny in `owned`; `Wardrobe.roast` and the Collection button use it; test `crema/dev/tests/roast-test.js`). `Wardrobe.qml`/`Club.qml` `broken`: a save file that won't parse is never written over and a notification says so (JsonAdapter keeps its defaults and still fires `loaded` on bad JSON, checked). `Barista.claude()` puts the question after `--`. `Live.visit()` takes yesterday as the calendar day before (DST). The tests moved from `/tmp/crema-test` to `crema/dev/tests`. Outside crema: getty autologin and the TTY1 `start-hyprland` profile are gone, the second `cider-2` line too, and the old Python `nix-shelf/` is deleted.

**Every fix, 2026-12-06 (late):** the restart key (Ctrl+Super+Alt+R) now waits up to 3 s for the old shell to be gone before `qs -n -d` (it used to quit at once because the old one was still exiting). The other day counts are calendar days too (Shift's `roastDays`, the bar's latte-art day of year and the stale-generation `stale.days`), so a clock change no longer makes a day count 0 or skip one. Keyboard.qml no longer throws when `hyprctl devices` gives nothing. No more elided text: the cheat-card labels are shorter ("Windows: Shrink to a demitasse", "Capture: Copy text or a QR code", "Shell: Send an area to Claude") and the two long pool achievements are "New Year complete" and "Lunar year complete". The dashboard's five days sit under the first and last hour; the calendar header's icons move 12 px right (`Translate`, taps too) so the last arrow ends on the card's edge.

**Skins ×5, done 2026-12-07** (owner picked: pun names only, no real titles; a signature move now plus a `bigMove` at cat level 100; roastery pays beans; tins and secrets ×5; Insanity at p 1e-7, 5 per tin and weather pool; 200 per weather from the café tin): `Skins.js` now holds 9,210 skins — main 2,505, streak 1,005, holidays 505 each, `weathers` (8 pools × 200, `wx-<kind>`, `at` for labels), 60 secrets (`secretSpec`). Tier `insanity` (`#e8308c`, 5000 beans). `WEATHERED` 0.25: `Wardrobe.open()` draws a café tin from `wx-<Weather.kind>` that share of the time (result carries `pool`); `odds()` scales by it; `poolName(id)`. Shinies are luck only (1/256) and glow (`fx.glow` or the fur, lightened). `roast()` → `{ owned, beans }`, `roastBeans(id)` = 10 × tier beans × 1.5. `tradeFor` stops below Insanity. 285 sets (old 99 unchanged via `upTo`), `Club.js` 137 achievements (first-insanity, wx-first/all per weather, sets-all). `CafeCat.qml` adds `lk.bigMove` from `Club.catLevel >= 100`. **Load time:** Qt's V4 has no `Array.flat`/`flatMap` (skins-test deletes them so node catches it) and is slow with `Map`; the catalogue builds in ~0.8 s in qs (was 0.17 s for 1,500), after indexing `set()` by pool → tag, one-pass `pools`, memoised `mix()` in a plain object.

**Club expansion, done 2026-12-07** (owner picked: pun/homage names only, nothing real named; accessory slots back + paw; themes may swap icons, motion and the cat's idle move; quests 300, still 3 a week at 50 XP + 50 beans with a tin for all three; a found secret shows its deed and day, the riddle stays). Counts: 250 achievements, 150 accessories (89 teach a move), 50 café themes, 50 furniture (32 teach a move), 100 letters (18 writers), 50 titles, 15 visitors, 300 quests. Where: `Skins.js` accessories table `[id, name, slot, price, move?]` with `gear[id]` drawings and `dress()` over five slots; `secrets` with a `deed` each (from the `deeds` map) shown in CollectionTab with `Club.found[id]`. `Club.js` furniture `[id = CatMoves prop, name, price, s, w, b, move?]`, `questKinds` (per stat, a line of names; amounts cycle), `visitors` + `gaits`, `letters`/`writers`, achievements for the new counters (letters, accs, per-slot full sets `ac-<slot>`, furniture, stars, questWeeks, orders, breaks, shots, tastes, hops, launches, fish, trades, kinds, ach, second, named, and three per visitor `v-<id>`). Club.qml `stats` derives those; `orderUp` counts `orders`. `Themes.js` brews 44 themes in OKLCH (`brew(hue, chroma, paperHue)`), `iconSets`, and `{ icons, motion, idle }` extras; `Theme.qml` exposes `icons` and bends `anim` by `motion` (≤ 280 ms); `MIcon` maps through `Theme.icons`; `CafeCat` adds the theme's idle and the furniture's move to the learnt pool. Tests: `acc-test`, `furniture-test`, `themes-test` (contrast), `club-test` (250, visitor names). **Known edges:** this week's quest picks reshuffle once on update (pool changed); quest ids from before could count toward the all-three tin once.

**Cat's place deeds, done 2026-12-07:** 25 achievements (now 275) and 5 secrets (now 65, 9,215 skins) from the cat's place. `CatPlace.qml` counts `placeVisits` on open, the weather once (`placeRain` drizzle/rain/storm, `placeSnow`, `placeNight` after dark, else `placeSun` when clear), and through `played(stat)` `toyPlays` (poke), `flings` (landing), `lasers` (chase), `treats` (eaten); all four in one visit gives `placeAll` once. Secrets: Red dot (lasers 500), Fetch (flings 250), Window seat (placeRain 1), Fishmonger (treats 100), Toy chest (toyPlays 1000). Ladders and one-offs in `Club.js` under `// the cat's place`. Dev probe confirmed each counter and award.

**Cat's place room life, done 2026-12-07 (ideas 1–6, 8, 10, 44–47):** new files in `modules/catplace/`: `Lamp.qml` (click toggles `CatPlace.lamp`; `CatRoom.lamp` false at night dims the room), `Post.qml` (scratch marks fade 0.1 per 15 s), `Caller.qml` (bird/mouse that come and leave; named Caller because `modules/bar/Visitor.qml` shadows the name via `import "../bar"`), `Thread.qml` (yarn thread from `Piece.setOff` to landing), `Drift.qml` (leaves Sep–Nov, drops when wet). `CatRoom.qml`: seasonal `rug`, `sunX` by hour, rainbow within 1 h of `Weather.wetAt` (achievement `placeRainbow`, now 276), mouse hole at `holeX`, `signal thunder`. `CatPlace.qml`: `life` timer (20 s, 60 % chance) picks bird / mouse / window paw / sun nap; storm → `stage.hiding` lump under the rug; box poke uses `Piece.cover(ms)` to draw the box over the cat. Rear-up pose is `stand: 1, rot: 18, by: -3` with `paw` 120–165 (70 hangs down, bigger is up).

**Bar cat moments, done 2026-12-07 (ideas 12, 14, 19, 47 bar, 48, 49; 13 and 15 already existed as `shivers` and `special.bat`):** `CatMoves.moments` is a list outside the 64/63 counts that `check()` enforces; `CafeCat`'s draw takes from it one time in four when any `when(ctx)` holds (`ctx.hot` > 28 °C, `ctx.flat` battery < 10 % and not charging via UPower, `ctx.moon` from `M.fullMoon(d)`, a ±1-day window on a 29.530589-day cycle from 2000-01-06 18:14 UTC). Playing `full-moon zoomies` on the club cat counts `moonZoomies` (achievement *Moonstruck*, now 277). New prop `rug`. `CafeCat.watch` (NaN off the bar) drives `eyes`/`look` only while idle and not under the cursor (`pat.containsMouse`). `signature` + `lastSignature` gate the double-click. Moon dates and the 280 ms ceiling for moments are asserted in `dev/tests/moves-test.js`.

**Cat's gifts, done 2026-12-07 (idea 17; owner picked permanent but capped effects):** `services/Gifts.js` (`.pragma library`): 1,000 gifts `g0..g999`, thing-major (25 colours × 40 things), effect by thing index (`luck`/`beans`/`xp`), `boosts(taken)` capped at 25 / 10 / 25, `pick(taken, rand)` makes kinds not found twice as likely. `Club.qml`: `gift` (only while `giftDay` is today), `boost`, `takeGift()` (count `gifts`, cheer, cat XP, a notification with the new value or "at its cap"), `tick()` rolls 1/40 a minute while none waits and `giftsToday < 5`, `deskMin % 60 === 0` pays `boost.beans`; `gain()` multiplies by `1 + boost.xp/100` with a fractional `xpCarry`. `Skins.roll(…, luck)` multiplies tiers of rank ≥ 3 by `1 + luck` (Wardrobe passes `boost.luck/100`). One `Gift.qml` used in `Bar.qml` (Visitor path starts left of it) and `CatPlace.qml` (on the rug). Ladder `giftKinds` 1/25/100/250/1000 (now 282). Test: `dev/tests/gift-test.js`.

**Club tins and collection, done 2026-12-07 (ideas 21, 22, 25, 26, 27; owner picked: no pity counter, reset on a Legendary+):** `Skins.PITY` is gone; `DRY` 20 and `dry(since)` = floor(since/20)/100, and `roll` multiplies tiers of rank ≥ 4 by `1 + dry(since)` (and rank ≥ 3 by `1 + luck`). `Wardrobe.sinceEpic` became `dry` over the new field `sinceLegend` (the old `sinceEpic` is dropped and starts from 0); `a.since[kind]` now resets on rank ≥ 4. `r.pity` means a Legendary+ drawn with the boost on (still counts `pity` for *Third time lucky* and the secret *Lucky*, texts updated). New fields: `months` (`"yyyy-MM"` → tins opened, shown by `modules/club/TinDiary.qml` in TinsTab) and `gotOn` (id → first day, stamped by `stamp()` in `open`, `trade`, `grant`; skins from before 2026-12-07 have none and sort last under Newest). `CollectionTab`: `query` searches all of `S.list` by name (secrets only once won, tier and shiny filters still apply), `sort` is stable over tin order; ×N label beside the tier dot. Test: `skins-test.js` checks `dry()` and that 2,000 dry tins double Legendary+.

**Beans graph, visitor tips, owl, postcards, done 2026-12-07 (ideas 29, 31, 32, 34; 30 already existed as Collection's "Second cat" via `Club.setSecond`):** `TinDiary.qml` became the generic `modules/club/Diary.qml` (`title`, `rows: [{n, label}]`, `counts`), used by TinsTab and by ProfileTab for 30 days of beans. `Wardrobe.earn(n)` now also tallies `days` ("yyyy-MM-dd" → beans, 40 days kept); `open` and `trade` go through `earn`, `refund` does not. Visitor emits `arrived`; Bar calls `cat.greet()` (CatMoves `special.greet`, false while petting, roaming, busy or away) and on true `visitor.tip(Svc.Club.tip(rare || kind === "owl"))`, which pays 1–5 or 10–25 beans. The owl is only in the pool 1–4 am (one in three then). Club.js writers have `town`, `sky` (day/dusk/night) and `land` (hills, roofs, trees, water); `modules/club/Postcard.qml` draws them in LettersTab. Test: `letters-test.js` checks every writer has them.

**First snow, week number, scrub, battery time, done 2026-12-07 (ideas 41, 61, 62, 65):** `Club.qml` gives one café tin on the first minute tick a calendar year where `Weather.kind === "snow"` (`snowYear` in `club.json`). `modules/bar/Days.js` (`weekOf`, `dayOfYear`, `timeLeft`; tested in `dev/tests/days-test.js`, every day 2020–2029 against the ISO rule) feeds the clock's hover line (two Txts crossfading on `clock.containsMouse`; an inline `component` inside a nested Item failed with "is not a type") and `Battery.qml`'s `remain` (`left` is a FINAL Item property). `timeLeft` returns "" over 1440 min: this laptop's UPower says 9 days at idle. The scrub is a MouseArea over MediaBoard's progress line: it shows `at` while pressed and seeks once on release. **Not verified:** a real drag (Claude does not move the cursor), a real snow day, the battery line with a real estimate under a day.

**Gift boosts, tongue, bars, toasts, encrypted save, done 2026-12-07 (owner picked: encrypted backup in the repo, key outside):** `Gifts.js` has 10 effects (`order`: luck, beans, xp, tin, dupe, shiny, tips, quests, holiday, weather), `effect: order[thing % 10]` so one thing gives one boost (4 things each, `thingsOf`); gifts already taken were remapped. Wired: `Wardrobe.every` (45 − tin) and `nextIn`, shiny `(1 + shiny/100)/SHINY`, duplicate `+dupe`, weather pool `+weather/100`; `Club` `holidayPrice` (−holiday), `tip()` (+tips), quests and the daily order (+quests). `Theme.barTop` 20 (exclusive zone grows with it). `CafeCat` tongue: `curl` follows the tongue's direction (1 drawing in, 0 going out, 90 ms), `sway` 260 ms each way while out; `lap = min(1, curl + 0.45 sway)`. `Club.award()` queues into `toldSoon` and `tellAch` (1.5 s) posts one toast (a name, or "N achievements"). **Save:** `services/Vault.js` (pure-JS SHA-256, HMAC, ChaCha20, base64; test `dev/tests/vault-test.js` against RFC vectors and node crypto) and `services/Vault.qml`: 10 state files watched (blockLoading), sealed into `crema/save.enc` (`Quickshell.shellPath`) at most 60 s after a change and only when changed; key `~/.config/crema/save.key` (32 random bytes, base64, 0600) made by `sh` on the first seal. Services name their files through `Vault.kept(name)`, which instantiates the vault first; its `Component.onCompleted` writes back any file that is gone or (JSON) does not parse, keeping a bad one as `<name>.broken`. A save.enc the key cannot open sets `locked` (never written over, one notification). Resetting live state now needs save.enc deleted too.

**Bigger bar cat, done 2026-12-07:** the bar's `CafeCat` has `k: 1.75` (first 1.25, then 1.4× that on request) and a `Scale` (origin its right end, y 11 = the rim), so it grows left and up from where it sat. Anything in its own numbers is turned back by k: `watch` and `spots` through `at(dx)`, `room` from `from` (its drawn left edge). The second cat has the same Scale; prop, gift and visitor line up on `from` and `foot`; the bar mask region is the drawn rect. `WindowWalk`'s cat takes `scale: barCat.k` from its top-left (home = the bar cat's mapped 0, 0), its window tops divided by k, its mask scaled. At 1.75 the resting cat's top is 0.75 px under the screen edge; the few moves that lift it more than about half a unit (`by` down to −4.5, standing, falling into the coffee) clip their ear tips at the screen's top for a moment. The owner chose that over lowering the bars.

**Ideas-100, what is left (checked 2026-12-07, after batch 6 `14e646e` and the 1.75× cat `0de8a9c`):** of the 11 picked ideas still open, 9 already exist from earlier rounds, so they are done and need no work:
- 81 Wi-Fi QR receipt (`modules/control/WifiPage.qml`, `Net.forgetQr`)
- 83 Extra seating ticket (`services/Live.qml`, `monitor()`: Extend / Mirror / Only this one)
- 89 Regulars' notes (`modules/barista/AskPanel.qml`, `Barista.keep()/reopen()`, `notes.json`)
- 93 Order up! (`dotfiles/fish/config.fish`, over 30 s → `crema-order` event)
- 95 Café menu new tab (`configuration.nix`, `startpage/`)
- 97 Seasonal latte art (`components/LatteCup.qml`, `seasonal`)
- 98 Charger splash and chime (`modules/bar/Battery.qml`)
- 100 Barista badges (`services/Live.qml`: poured, regular, rollback)
- 91 Grinder boot: a crema Plymouth splash already exists (a shot pulled into a glass, `configuration.nix` → `plymouth-crema`); "beans ground into a cup" would only redraw it and needs a rebuild and a reboot to see. Skipped unless the owner asks.

Batch 7, the last two, done 2026-12-07:
1. **80 Big order:** Super + plus / minus step the whole shell's scale through 1×, 1.25×, 1.5×. The scale already exists (`Prefs.scale`, `Prefs.setScale`, used by `Tablet.qml` and the stepper in `modules/settings/DisplayPane.qml`); only the two binds are missing. Binds live in `dotfiles/caelestia/hypr-user.lua` and reach the shell as global shortcuts (see `services/Shortcuts.qml`). A ticket or toast can name the new scale.
2. **87 Remix:** select text, press a key, pick Fix, Shorter, Friendlier or DE ↔ EN; Claude rewrites it, the result goes to the clipboard and prints on a ticket. Reuse the barista's Claude call (`services/Barista.qml`) and the primary selection (`wl-paste -p`); the choice can be a ticket with four actions, as Extra seating does. A new key that is free in `hypr-user.lua`. Dev runs must not write the real clipboard: stub the copy in the test copy.

**Batch 7 as built:** `Prefs.stepScale(up)` steps through `[1, 1.25, 1.5]` (from 2× set in Settings, minus goes to 1.5) and emits `scaleStepped`, which the OSD shows as kind `scale`. Binds in `hypr-user.lua`: Super + Alt + plus / minus (globals `bigger` / `smaller`; Super + minus / equal are Windows: Narrower / Wider) and Super + Shift + R (`remix`); IPC `scale <bool>` and `remix`. `Barista.claude()` takes a 4th `system` argument (empty = the sidebar brief); Remix passes its own. Dev-tested with PATH stubs for `hyprctl eval`, `wl-paste`, `wl-copy` and `claude` (no real screen scale, clipboard or Anthropic call). **Not verified:** a real Claude rewrite, the real clipboard, the real scale change, the keys pressed for real.

The crema-ideas-100 list is finished (91 skipped, see above).

**Gifts tab, done 2026-12-07 (owner asked for a menu of the gifts collected):** `modules/club/GiftsTab.qml`, between Letters and Back room in `ClubBody.qml` (`qs ipc call crema club gifts`). The parcel drawing moved out of `modules/bar/Gift.qml` into `components/Parcel.qml` (`c`, `k`, and `shadow` for a flat not-found one); the bar gift now wraps it. `Club.qml` exposes `gifts` (id: times taken) and `giftList`. Dev-checked with 340 seeded gifts and a grabToImage of the club window; the bar's own gift parcel was not seen in dev (none was waiting), but its drawing is the same component the tab shows.

**Bar-only cat moves, done 2026-12-07 (owner: moves that make no sense in the cat's place only on the bar):** `CatMoves.js` `barOnly` lists 18 names (the clock ones, the edge/end/rim slips and hangs, knocking things off, peekaboo, whack-a-mole, cucumber!, fades through the bar); `check()` flags a name that is not a move. `CafeCat.onBar` (default true; the room cat in `CatPlace.qml` sets false) filters them out of every idle pool through `fits(m)`, and `signature` falls back to zoomies. Moves keyed on bar spots (`c.at.*`) were already bar-only since the room passes no spots. Dev check: 94 forced room picks, none bar-only; the bar cat still drew them. WindowWalk's cat keeps all moves (it is on window ledges).

**Alignment pass, done 2026-12-08 (owner: Collection buttons misplaced, worse when filtering; check every menu):** Collection counter card grows with its content (`Math.max(120, info.implicitHeight + 28)`) and its buttons are a Flow; `Chip.qml` and the Wardrobe page's tier chips keep their bold width so picking one never shifts or re-wraps the rest; the tier row dims instead of hiding on Secret / Wishlist. Profile birthday steppers no longer touch. Trailing glyph ink on the row edge: `PageHeader.inset` (8 on Wi-Fi and Bluetooth), negative `rightPadding` on trailing MIcons (Keyboard, Users, Wi-Fi, Sound panes), the control centre's output picker and keyboard button (`Layout.rightMargin: -6`, tracks still equal). Order pad buttons inset 22 like its title. Checked by grabToImage in the dev copy: all 12 club tabs, 24 settings / control pages, control centre main, launcher, session, cheat card, barista, pad, dash (centred grids left as they are). **Not checked:** House guide and the Settings window frame (real floating windows, not opened in dev); TinReveal; Tables.

**Badge toast repeating, fixed 2026-12-08:** "A hundred poured" printed again on every shell start or hot reload. `badges.json` loads key by key and `poured` comes before `told`, so `onBadgesChanged` saw the badge as new for a moment. `Live.qml` now checks badges only once the file is read (`read`, then `tell()` in `onLoaded`). Dev check: told already → no toast; not told → one toast, then none.

**Notification audit, done 2026-12-08 (owner: check every badge and notification so the repeat bug can't come back):** every `Notifs.fake` caller checked against a hot reload and a shell start. Two could repeat. Happy hour compared the hour with an in-memory `happy` flag, so a reload inside the hour announced it again; it now keeps the day in `club.json` (`happyDay`). The battery warnings kept `warned` in memory, so a reload while under 15% warned again; it is now kept in the `battery-warned` state file (`Quickshell.statePath`), back to 100 once charging. PersistentProperties was tried first and did not restore inside Battery.qml (plain Items break the reload chain). The rest were already safe: Club waits for `ready` and keeps a day or week marker for each notice; Wardrobe's tin is a 60 s timer; Shift keeps descale per month and the weekly receipt per day; Lock, Net, Drives, Brew and the Live stamps fire on events only. Dev check: one notice each on a fresh start, none after a real hot reload or a restart. Rule for new notices: keep the "already told" marker in a file, and act only after `onLoaded`.

**Bar over the cat's place, done 2026-12-08 (owner: bars and notifications visible in the cat's place, bar cat hidden with an animation, mind the signs):** `State.overPlace` lifts Bar, Notifications, ForecastBoard, Workspaces peek, MediaBoard, Dashboard and Osd from Top to Overlay. CatPlace sets it `anim.tap` after its window's `backingWindowVisible` and clears it in `Component.onDestruction`. Hyprland 0.57 appends a surface to its layer's list when it maps or changes layer and draws the list in order, so the lift must land after the room maps: switching on `catPlace` itself raced (bar under the room once), the delayed lift came out on top in 3/3 dev runs (`hyprctl layers`). Notifications and Osd needed `import qs.services as Svc`: bare `State` there is QtQuick's type and read undefined without a warning. The bar cat: `gone` 0→1 (`Anim`, `exit` out / `curve` back), `Translate { y: -10 * gone }`, opacity × (1 − gone), `alive` off, mask width 0. CatPlace: `stage.under` (barTop + barHeight); signs at under + 24, hint under them wrapped to `room.paneX - 72`, club panel zoom and centre measured below the bar. Not checked: Launcher, Pins and other Top-layer windows stay under the room; a control-centre panel opened from the bar while the room is open stacks by map order (it maps later, so above).

**The counter, done 2026-12-08 (owner: coffee game on a workspace left of 1 via Super+0, bars visible, no windows; 1 customer a minute, 10 in line, 5 beans a drink, no daily cap; "way more incremental" with 0.x beans; grind, weigh and pull part of each drink; jar pays 1 % a day):** rules in `services/Counter.js` (test `dev/tests/counter-test.js`: dose/pullQuality, score, costs, milestones, renown), state and offline catch-up in `Counter.qml` (`counter.json`, sealed in save.enc via Vault), scene in `modules/counter/` (CounterPlace, CafeBack, Board/BoardLine, Ticket, Customer, CupView, and the props Prop, CupStack, GrindStation, Machine, KnockBox, Jug, Bottle, Shaker, Bell). Hyprland side: `keybinds.lua` binds Super+0 to `name:counter` (and back), prev/next workspace step across it; `functions.lua` `wsaction` counts from 1 when the active id is nil or below 1 (Hyprland gives the counter no id, and Lua 5.5 `math.max(nil, 1)` throws "compare nil with number"), so Super+1 … 9 still work from the counter; prev/next guard the same way (checked with a mocked `hl` under lua 5.4). The bar's Workspaces shows the waiting badge. Jar: `Club.js` `jarPay` 1 %, cap 30, paid by `Club.qml` `jarDaily()` on a new day (several days off pay once), the week's sum on Monday's receipt. **Needs a full shell restart** (new module folder). The panel is 1920×1200 at scale 1.25, so the stage is ~1536×844 logical: the props row scales itself to fit, the board scrolls. **Edges / not checked:** visuals checked only by grabToImage in the dev copy, not on the live screen; offline catch-up is uncapped; Super+0 no longer reaches workspace 10 (Super+scroll / Page Down still do); one monitor assumed.

**Counter glass and drag pour, done 2026-12-08 (owner: the coffee should look better; drag the cup and the pour yourself so it pours into the coffee):** `CupView.qml` is a side-on glass at full size (S 66×96, M 76×122, L 86×148 inside; mouthL/mouthR/mouthY and surfaceY exposed; drink colour = espresso eased by √(1 − shot share) toward the liquid's tan; crema or foam band; syrup at the bottom; topping on the surface; `shadow` off for nested ones). `CounterPlace.qml` wraps the props in `desk` (same fit scale) with the glass as a free sibling: `root.cupAt` is "tray" or an x on the worktop; `desk.grab/follow/drop` drag it (from the glass or straight out of a `CupStack`, which now draws three nested CupViews); drop within 70 px of the spout snaps to the tray. Machine pulls only with the glass on the tray (`ready`, hint "Put the glass under the spout"), its stream ends at `streamTo` (the drink's surface). `Jug.qml` follows the pointer (dx/dy, springs back on release), sets `spout` in desk coordinates, and `over` (= pressed && `desk.mouthHas(spout)`) tips it −40° around the spout and lets `poured` fire; the stream is drawn in desk from `desk.pourer.spout` to the surface. `Prop.lifts` turns off the hover lift (machine, a held jug). Checked by grabToImage in the dev copy (glass on the worktop and on the tray, milk jug pouring). **Not checked:** real mouse dragging (no pointer input allowed in tests); a glass dropped over other props just overlaps them; syrup and toppings stay click-to-add.

**Counter glass stays put, done 2026-12-08 (owner: place it further back without it falling down):** `root.cupAt` off the tray is now a point (left x, foot y in desk coordinates); `drop()` keeps the foot where it was let go, clamped between `desk.floor` and the worktop's far lip (`desk.mapFromItem(stage, 0, stage.roomH + 14)`). Checked by a dev probe (far, middle, below the edge clamp) and grabToImage. **Not checked:** a glass further back still draws in front of the props (no depth sorting or perspective scale).

**Counter textures and drag syrup/toppings, done 2026-12-08 (owner: test everything, fix everything, make the counter textures way better, cocoa powder and stuff):** tested first: a dev probe makes all eight drinks (all 100), serves the front customer, and checks off-tray pulls, pouring with no glass and the basket cap; no warnings in the log, no logic bugs found. Carrying moved from `Jug.qml` into `Prop.qml` (`carry`, `space`, `tip`, `spout`, `over`, `pours`, `stream`, signal `flowing(dt)`; art moves with a `Translate`), so `Bottle.qml` and `Shaker.qml` are dragged like the jugs: a bottle tips −130° and drizzles (`root.drizzle`, the last syrup drizzled wins), a shaker turns 160° and shakes (`shake` ±1 every 120 ms) and `root.sprinkle` grows `root.dust` 1.5 a second (reset by `bin()` and by switching powder). `Pour.qml` draws a stream, a wavering drizzle or 26 falling grains from `desk.pourer`; `desk.lifted` is any carried prop and its row (`jugs`, `bottles`, `shakers`) rises in z. `CupView.dust` draws the topping as two tints and up to 70 grains in a sunflower spread. Art: Prop contact shadows (CupStack's own turned off), worktop strips with shade, grain, knots, glue lines and a sheen, a lit front edge; brushed-steel machine with a steam wand, chrome group heads, gauge glint; creased beans heaped in the grinder's taper; knock box pucks and steel band; brass bell with glints; kettle water window, jug rim and etched lines, oat carton fold and printed grain. Checked by grabToImage (shaker over a glass on the tray, mid-dust) and the flow probe. **Not checked:** real mouse dragging; night (`Theme.dark`) colours of the new textures; a bottle standing right behind a glass on the worktop can drizzle on a plain click because its spout is already over the mouth; syrup can no longer be taken out except by binning the glass.

**Apprentices serve from the back, done 2026-12-08 (owner: assistants always work from the back of the line, never the first one):** `Counter.js` `advance()` now pops the last customer, and only while two or more wait, so the front one is always left for the player. The chalkboard line reads "Serves the back of the line, never the front". `counter-test.js` checks back served / front kept, a lone customer untouched, and 59 of 60 served over an hour. `perMinute` (the board's "+x a minute") is unchanged; it already assumed a full line.

**Upgrade bonus on the board, done 2026-12-08 (owner: also show the current bonus of an upgrade):** `Counter.js` `bonus(id, n)` says what an upgrade gives at level n, all of it ("a customer every 51 s", "12 can wait", "7 beans a drink", "a perfect cup tips 3", "apprentices 30% faster", "+20% without you", "none yet" at 0 for the last two); `Board.qml` appends " · now …" to each upgrade's line. Tested in `counter-test.js`; checked by grabToImage of the Upgrades tab. Prices before renown.

**Counter orders: groups, cups, VIPs, done 2026-12-08 (owner: expand every feature of the counter, multiple coffee per customer sometimes; batch A of the 26 picked ideas, very nice looking):** `Counter.js`: `visit()` (groups 15 %, critic 3 %, office 2 % from level 3, the week's famous guest via `starWeek`/`week()`), `wants()` (reads old saved lines with one `order`), `match()` (a cup goes to the closest drink), `wares`/`wareText`/`shotOf` (each drink's cup, 20 % to go in paper, a demitasse fills 0.3 a shot), `pay(…, vip)`. `Counter.qml` `serve()` returns `tray: true` for a group drink still short of the last, pays the group in one go, adds `stars` and `photos`. New QML: `Porcelain.qml` (demitasse, cup and saucer, mug, paper cup with sleeve and lid, drawn for `CupView` when `ware` isn't glass), `Tray.qml`, `Reaction.qml`, `WallPhotos.qml`; `CupStack` takes a `ware`; `Customer` slips show groups, to go, VIP badges, a golden glow and glints for the star, a near-black gold-edged slip for the critic; the `Ticket` has drink chips (`choose(i)`); `CounterPlace` has `ware`, `part`, the back row and `stage.serve()` (the reaction at the customer's spot); `CafeBack` narrows the window for the wall of fame; the board's café tab counts stars and photos. Apprentices skip VIPs and groups with drinks on the tray. Tested in `counter-test.js` (orders, visits, match, pay, the week); checked in the dev copy by a group probe (a drink to the tray, then the last paying for two), and grabToImage of every ware, the tray with three cups, the slips and the wall. **Not checked:** real mouse play; night colours of the porcelain; a stage with a full wall of fame (rendered on its own, not in the café); stars and photos only ever get written by play, nothing in the dev save has them yet. **Next:** batch B (notes, decaf, steam, tamp, iced, tea and chocolate, flavours, stock, kit, steam wisps), C (day and night, weather, holiday decor and seasonal drinks, decor shop, cat, festival), D (achievements, perks).


**Counter batch B, making, done 2026-12-08 (owner: Claude, counter-expand session):** `Counter.js`: drinks tea, hot chocolate, iced americano, iced latte; `milks`, `teas`, `notes`, syrups hazelnut/lavender, toppings nutmeg/shavings; `aim(o)` (fill, foam, temp an order wants, notes applied), `steam(m, depth, dt, stopAt)`, `milkText`, `sweet(st)` (gauge upgrade), `pullQuality(g, grams, tamp, sw)`, `match` marks decaf, ice, tea, milk heat and foam; constants `HOPPER`, `CARTON`, `RESTOCK`, `HOT`, `WARM`, `SCALD`, `STRETCH`; kit `doser`, `gauge`, `frother`. `Counter.qml`: stock per hopper and carton (`left(k)`, `use(k, n)`, `restock(k)`, a missing key is full). New QML: `Fridge`, `Carton`, `Pitcher` (thermometer, wand steaming, `toArt`), `IceBucket`, `TeaBox`, `Wisps`; `GrindStation` has the decaf hopper, REG/DEC switch, emptying hoppers, hold-to-tamp with a spirit level; `Machine` takes `sweet` and `steaming`; `Jug` is the kettle only; `Ticket` lists tea, decaf, ice, milk heat and foam and the note; `CupView`/`Porcelain` draw ice, tea bag, foam depth and steam. `CounterPlace` desk widens to the back row (fridge, ice, tea chest). Prop gotchas: never name anything `art` or `left`/`right`/`top`/`bottom` in a Prop (FINAL / alias). Tested in `counter-test.js`; checked in the dev copy by probes (pull with tamp → 2 shots, steam 5→63° foam 0.35, pitcher into a mug, mint tea in a paper cup) and grabToImage of the full desk. **Not checked:** real mouse play of tamping and steaming (feel of the bubble and the wand's depth window); night colours of the fridge and pitcher; the steam puffs on a dark stage. **Next:** batch C (day and night, weather, holiday decor and seasonal drinks, decor shop, cat, festival), D (achievements, perks).

**Counter batch C, the world, done 2026-12-08 (owner: Claude, counter-expand session):** `Counter.js`: seasonal lattes (`season` tag, `seasonal(ctx)`, `SEASONAL` 0.3), festival (`festival(date)`, `festRecipe(month)`, `FESTIVE` 0.25, `pay(..., fest)` doubles), `syrupTones`/`syrupNames`, `decor` catalogue with `decorById`, `decorSlots`; `order`/`visit`/`advance` take a `ctx` `{ seasons, fest, month }`. `Counter.qml`: `fest`, `ctx`, `seasonal`, `decor`, `decorOwned`, `decorOf(slot)`, `hasDecor(id)`, `useDecor(id)` (buys then puts up). New QML in `modules/counter`: `Street`, `Cloud`, `House`, `BikeParked`, `Burst`, `Garland`, `Pumpkin`, `HolidayDecor`, `WallPattern`, `FloorPattern` (Canvas), `Shelf`, `CafeLamp`, `CounterCat`. `CafeBack` reworked: `clock` (minutes, writable for probes), `light`/`warm`/`night` from Weather sunrise/sunset, a #120804 shade at night × 0.6 with the window, door glass, sill jars, decor and lamps drawn over it (`d()` dims them). `Board` gained the Decor tab; `BoardLine` gained `free`, `doneText`, `bar`. `CounterPlace`: the cat (`id: counterCat`) nudges `cupAt`; the band says when it is a festival. Tested in `counter-test.js`; checked in the dev copy by probes: day, dusk, night, rain, snow, storm, fog; Christmas, Halloween, New Year, Valentine, Easter, festival; all four decor sets; the cat's visit and bat (`nudged -1`). **Not checked:** lunar, summer and birthday decor on screen; the cat with real mouse strokes on the worktop; a full day's light change live. **Next:** batch D (achievements, perks).

**Counter batch D, perks and achievements, done 2026-12-08 (owner: Claude, counter-expand session):** `Counter.js`: `branches`, `perks` (9, cost 1/2/3 per branch), `perkById`, `perk(st, id)`, `perkPoints(st)`, `perkState(st, id)` (own/open/short/locked); `st` gains `perks`; the rules read them in `arrive`, `line`, `sweet`, `pay` (tips ×2, perfect ×1.5, festival ×3), `passiveMult` (×1.25), `advance` (star chance ×2) and `visit(..., buzz)` (critic ×2). `Counter.qml`: `perks`, `perkPoints`, `buyPerk(id)`, `newCafe` keeps an apprentice with Old friends, `tell()` sets `cServed cPerfect cRaves cPhotos cRenown cLevel cDecor cPerks` in the club's stats on load and every save; `serve` counts `cFest cSeason cOffices cGroups`, `CounterPlace` counts `cBats`. `Club.js`: 39 counter achievements (321 in all). New QML: `PerkTree`, `PerkNode`; `Board` has a fifth tab, Renown. Tested in `counter-test.js` and `club-test.js`; dev probes: the tree at renown 0, 5, 6 and 18, and the club awarding counter achievements from an existing save. **Not checked:** buying a perk by mouse on screen (rules tested, the button only calls `buyPerk`); the take animation live. **Next:** none; the 26 counter ideas are all in.

**Group drink kept on a new cup, fixed 2026-12-08 (owner: group orders are bugged; a finished drink was deleted when the next cup was taken):** `CounterPlace` `take()` now serves the cup in hand onto the tray first when a group still has more than one drink to make, the cup has shots or liquid in it, and it passes (`K.match(up, cup).score >= K.PASS`). An empty cup is still binned (an empty demitasse scores 70 for an espresso). Checked in the dev copy by a probe: empty glass then new cup leaves 0 made, 2 left; a finished latte then new cup gives 1 made, 1 left, `tray: true`, and an empty demitasse in hand. **Not checked:** real mouse play.

**Counter bin, done 2026-12-08 (owner: add a bin for me to try again):** new `Bin.qml` (pedal bin, lid lifts while `open`, `tip()` flaps it). `CounterPlace` puts it after the bell; tapping it or `desk.drop()` over it (`desk.overBin`) calls `root.bin()` and sends `cupAt` back to the tray. Checked in the dev copy by a probe (lid open with the glass over it, drop and tap both empty the cup) and grabToImage of the stage. **Not checked:** real mouse play.

**Steaming note and foam gauge, done 2026-12-09 (owner: give me those numbers on a small note at the counter, also add an indicator for current foam level):** new `SteamNote.qml` (taped above the cup stacks in `CounterPlace`: near the top foam +10°/s, deeper heat only +16°/s, 62°/70°/scalds 76°, stretch thin 0.4 s, some 0.9 s, deep 2 s, all 2.9 s from cold milk). `Pitcher.qml` gained `aimFoam` and a vertical foam gauge left of the body (fill = `foam`, green band = the order's foam ±0.1, hidden band for non-milk or iced orders). Checked in the dev copy by grabToImage of the stage and a 3× pitcher close-up (foam 0.42 under a cappuccino's 0.6–0.8 band). **Not checked:** real mouse steaming; the note's numbers are hard-coded, so retune them if `K.steam` rates change.

**Limine boot menu themed like the shell, done 2026-12-09 (owner: customize my bootloader matching the shell; chose switching to Limine):** `configuration.nix` swaps lanzaboote/systemd-boot for `boot.loader.limine` with `secureBoot.enable` (sbctl keys in /var/lib/sbctl, as before), `maxGenerations = 10`, a Windows entry (`efi`, `boot():/EFI/Microsoft/Boot/bootmgfw.efi`), and a style in the espresso palette; the wallpaper is `plymouth-crema/build.py --wallpaper` (the splash's glass and steam on a raised-to-espresso glow). Limine does not publish `LoaderEntries`, so `systemctl reboot --boot-loader-entry=auto-windows` would be refused; the Windows tile (`Session.qml`) and Ctrl+Alt+Super+W (`keybinds.lua`) now run `sudo -n /run/current-system/sw/bin/reboot-windows`, which sets the firmware BootNext to "Windows Boot Manager" and reboots. The lanzaboote flake input and module import stay, so rolling back is putting the old 5 lines back. Checked: the system builds, the generated limine-install.json carries the style, the sudoers rule is there, the helper's parse finds Boot0001. **Not checked:** the menu on real hardware (needs `sudo nixos-rebuild switch` and a reboot); Limine's text layout over the glass; the Windows tile end to end. **If it won't boot:** F12 → "Linux Boot Manager" (the old systemd-boot, still on the ESP) or Windows.

## System scan fixes, done 2026-12-09 (needs a rebuild)
- Hyprland's execs.lua had Arch paths: the polkit agent now starts from /run/current-system/sw/libexec; the geoclue demo agent line is gone (services.geoclue2 runs it as a user service); gammastep and trash-cli are now installed.
- Fonts: plain `jetbrains-mono` added, so "JetBrains Mono" in VS Code, foot, Qt and GTK no longer falls back to DejaVu.
- Editor tools: alejandra (replaces nixfmt, the formatter Zed already calls), qmlls/qmlformat, lua-language-server, texlab, pandoc (Obsidian), zoxide/eza (fish). VS Code settings.json now turns on nixd.
- Default apps in /etc/xdg/mimeapps.list: code and text → Zed, folders → Dolphin, archives → Ark, STL/3MF → OrcaSlicer, terminal → foot (xdg-terminal-exec). ~/.config/mimeapps.list still wins.
- Dolphin double-click: KService lists apps only through /etc/xdg/menus/applications.menu, which only Plasma ships, so Dolphin saw 0 apps. A minimal menu (include all) now comes from configuration.nix; checked with kbuildsycoca6 --menutest against the built system: 0 apps without it, 54 with, all mime defaults among them.
- Upkeep: weekly nh clean (keep 14 days / 10 gens), weekly store optimise, journal capped at 500M, fwupd, Limine timeout 3 s, swappiness 180 + page-cluster 0 for zram.

**Miro, a secret Unique skin, done 2026-12-09 (owner: a legendary cat skin named Miro, all black with a white throat spot and muted yellow eyes, a green heart lollipop treat in the cat's place, unlocked instantly, sometimes hits the cat tree with a paw until fed):** `Skins.js`: a new tier `unique` (`tierOf.unique`, rank 7, teal, p 0) kept out of `tiers` so no tin, trade or wish reaches it; a secret's optional 6th field is its tier, and Miro's is `unique`. Secrets gain Miro (stat `miro`, n 0: nothing counts it, so `Club.secrets()` grants it on the next load with the "A secret skin turned up" note; deed "A gift from the house"); its spec carries `treat: "lollipop"`. `CatMoves.js` props gain `lollipop`. `CatPlace.qml`: `treatKind` from the equipped skin; the treat is the same one (`giveTreat`, drop, eat, cheer), only drawn as the lollipop at 2/3 scale, and the Treat sign keeps its name with a heart icon; `beg()`/`knock()` and `begging` (twice the weight of other idle picks while no treat is down; `reach()` clears it, so the treat ends it). `Post.qml` gained `knock()`. `secret-test.js` counts 66. Checked in a throwaway copy (FloatingWindow, offscreen): Miro walks to the post, the paw lands on it, the lollipop drops and is eaten, Miro returns to the rug. **Not checked:** the post's rock in motion (stills only); the live shell (needs a restart, then equip Miro in Collection → Secret).

**Apprentices make office orders, fixed 2026-12-09 (owner: the last group is not getting smaller):** apprentices skipped every VIP, the office too, so a full line of offices (6 to 10 drinks each) stalled the café: nobody new could come in. `Counter.js` `advance()` now lets them take an office a drink at a time ("Office · 7" → 6); the critic, the famous guest and groups already on your tray stay yours. Tested in `counter-test.js`; simulated on the live save (12 apprentices, a drink every 22 s): the back office went 10 → 4 in 10 minutes. Office drinks an apprentice makes pay the apprentice share, not the office rate.

**Shell crash on start, fixed 2026-12-09 (owner: it crashed):** not crema. Generation 157 put `kdePackages.qtdeclarative` (for qmlls) in systemPackages, which links nixpkgs' QtQuick 6.11.3 into /run/current-system/sw/lib/qt-6/qml, a path on QML2_IMPORT_PATH; Quickshell (Qt 6.12.0) loaded it and segfaulted in QSGNode::setFlag on the render thread about 1 s after "Configuration Loaded". crema at HEAD crashed the same way in a /tmp copy. `configuration.nix` now installs a `qml-tools` wrapper that links only `qmlls` and `qmlformat`; the built system's sw/lib/qt-6/qml holds only org, Quickshell and SddmComponents. Checked: the /tmp copy runs 8 s clean with that path entry removed. **Not checked:** the live shell after `nixos-rebuild switch`. Lesson: never put a whole Qt module package in systemPackages; Quickshell picks up its QML.

**Apprentices serve the critic, done 2026-12-12 (owner: make the apprentices also serve critics, just not the first guest and vips):** `Counter.js` `advance()` now skips only the famous guest (`vip === "star"`) and a group with drinks on the tray; the front customer stays yours as before. A critic an apprentice serves pays the apprentice share and gives no café star. `counter-test.js`: the critic at the back is served; a critic at the front and a star behind it are not.

**Open 5 or 20 tins at once, done 2026-12-15 (owner: add an option for opening multiple tins at once, 5 and 20, as a dropdown on the open button):** new `OpenButton.qml` (split button: Open opens one as before; the chevron drops a menu over the window with Open 5 and Open 20, faded below that many tins, a click outside shuts it) and `TinHaul.qml` (every draw on one card, best tier first, tier-coloured tiles with the cat, name and New/Shiny/+beans, a summary line, Done). `TinsTab.qml` uses both; `openMany()` calls `Wardrobe.open()` once per tin, so XP, pity, achievements and the diary count each as before. Checked in a throwaway copy (offscreen, grabToImage): the menu under the chevron, 20 opened (50 → 30), the haul card. **Not checked:** real mouse clicks; the control centre's wardrobe Open stays single.

**Buy several tins, more crowd upgrades, done 2026-12-19 (owner: a selector for how many tins to buy at the top; more upgrades for faster guests and more at once, since staff outscale the guests; more visible changes in the café; don't break progression; fix visual or logical mistakes):**
- Tins: `Wardrobe.buy(n)` / `buyHoliday(kind, n)` charge n tins in one spend; `Club.bought(holiday, n)`; `TinsTab.qml` chips ×1/×5/×10/×25 set `qty`, the Buy price scales and fades when short. `WardrobePage` stays at 1.
- Counter rules (`Counter.js`): upgrades awning (10 % sooner, max 10), board (+0.25 crowd, 4), tram (+0.5 crowd, 6), music (groups +5 %, 5), bench (+3 line, 5); gen `cart` (1.5 M, 160/min). `crowd()` is customers per arrival (fraction = chance of one more, `visit(…, more)`); `perMinute` caps apprentice pay by arrivals × crowd. New ids default to 0, nothing is reset or migrated.
- Visuals, one file each: `Awning`, `NeonSign`, `TipJar`, `RecordPlayer`, `WindowBench` (CafeBack), `StreetBoard`, `TramStop`, `CoffeeCart` (Street).
- Fixes: a long line's front customer stays on top (`CounterPlace` z by index); slip text elides (`Customer`); the apprentice's drinks a minute on the board includes training (`Board`).
- Tests: `counter-test.js` covers the crowd, arrivals and the capped perMinute; all `dev/tests` pass. Checked in a dev copy by grabToImage: the café with every new upgrade and 16 customers, the Tins tab chips. **Not checked:** the ×5 selected state, a full 38-customer line, real buys with the mouse.

**Open all tins, done 2026-12-19 (owner: next add a open all):** `OpenButton.qml`'s menu gains "Open all · n" (the chevron is on from 2 tins). Opening many one by one took 6.7 s for 137 tins and froze the shell (each `open()` wrote the wardrobe and club fields and re-ran every binding on them), so `Wardrobe.openMany(kind, n)` now draws them in a loop on local copies and writes each field once; `open()` is `openMany(kind, 1)[0]`, and `Club.drew()` takes the list (XP summed into one `gain()`; "lucky" still counts only each of the first ten tins ever). TinsTab's own loop is gone. `TinHaul` is a `GridView` (5 columns, only the tiles in view are made) that scrolls when taller than the window, showing half a row at the foot. Checked in a dev copy: 300 tins in 184 ms, the file counts (opened, tins, months) add up, a single Open still takes one, grabs of the menu and a 60-tin haul. **Not checked:** scrolling the haul with the mouse; a level-up's tin during a big haul is left for the next open.

**Renown tree, done 2026-12-19 (owner: way more renown upgrades incl. features; picked 2, 7, 9, 12, 21, 22, 23, 26, 27, 28, 35, 36, 44, 48, 50; refund if bought ones go):** `Counter.js`: 40 perks in 5 branches × 8 (`TIERS` 1,2,2,3,3,4,5,6), stat perks via `fx` (`fxMul`/`fxAdd`), features via `perk(st, id)`: rush/night (`rush`, `night`, ctx `hour`), `milksFor` (coconut), pastry orders, catering (`due`, late), head barista in `advance()` (returns `taught`), cashier, graduation, `renownMult`, `renownFor(earned, st)`. `Counter.qml`: `tree: 2` migration clears `perks` (the user's 19 renown all back to spend; renown itself untouched), `manager`/`setManager`/`manage()` (after `run()`, since buying calls `run()`), auto-restock in `use()`, night baker (`bakedDay`), headstart in `newCafe()`, `taught`, `headAt`. New QML: `PastryCase.qml`; `PerkTree`/`PerkNode` rewritten (branch chips + one chain). `Ticket`, `Customer`, `Carton` (coconut), `Board` (manager switch, rush/night lines, night drinks, renown %), `CounterPlace` (plate, knock-out timer, cashier partial pay). Milestones: `Skins.js` secret "Renowned" (cRenown 25, 67 secrets), `Themes.js` "renowned" (renown 50, not for sale, 51 themes; `Club.qml` `renownTheme()`), title " · Café legend" at cRenown 100. Tests: counter, secret, themes updated; all `dev/tests` pass. Checked: dev copy grabToImage of the Renown tab (renown 19, 7 owned) and the pastry case; live reload loaded and migrated. **Skipped:** a merch shelf drawing in the café (the perk only pays). **Not checked:** catering, rush, night and cashier with real play; the manager buying live; the milestone theme notification.

## Worker queue (2026-12-19)

- **Machine room** (`modules/control/VantagePage.qml`, page `vantage`): IdeaPad switches (charge limit, fan, Fn lock, camera power) from `VPC2004:00`. Opened from the last row of Coffee level (the header row has no room for a fifth icon: long weekdays overflow it); embedded in Settings → Power. Verified with a dev-copy render (`/tmp/crema-test/shot.sh`, a Bottom-layer PanelWindow that grabToImage's one component) and by writing each file's current value back from the shell; no setting was changed.
- **Phone as webcam** (`services/Webcam.qml`, row in Machine room, launcher setting "webcam"): `pkexec` loads v4l2loopback on demand (never at boot: it clashes with howdy) and opens `droidcam`. `modprobe -d /run/current-system/kernel-modules` because NixOS's modprobe reads the *booted* system's tree, which lacks the module until a reboot after the switch that added it. Verified: dry-run `modprobe -n -d …` resolves the module, the page renders, the launcher loads. Not verified: the real pkexec prompt and the app (needs the owner's approval).
- **House blend** (`services/HouseBlend.qml`, `modules/barista/HousePanel.qml`, Part "house", global `caelestia:house` bound to Super+Shift+F23 = the Copilot key): chat with local ollama, `/api/chat` with stream off via curl, model llama3.2:3b. `stage` is "ready", "missing" (not pulled) or "off" (no answer), checked from `/api/tags` each time the sheet opens. The conversation is not kept on disk.
- **Night light** (`services/NightLight.qml`, `assets/gammastep.ini`, pref `nightLight`, toggle on the Back office page and in the launcher): crema starts gammastep (removed from `dotfiles/hypr/hyprland/execs.lua`). It is matched by command line (`(^|/)gammastep( |$)`) because the Nix wrapper names the process `.gammastep-wrap`, so `pgrep -x` misses it. The singleton's start runs when it is created, not on every reload. geoclue in configuration.nix is no longer needed for it.
- **Sounds** (`services/Sounds.qml`, pref `sounds`, toggle in Back office): `Sounds.play(name)` for unlock (Lock.unlock), notification (Notifs onNotification, not dnd), timer (Brew), error (Auth.fail), plug (UPower onBattery → false, not dnd; replaces the freedesktop power-plug.oga that Battery.qml played once per bar) and bell (counter Bell.qml). Queue 3 added lock (Lock.lock), shot (Capture's screenshot), tick (Osd.show for volume/brightness), dismiss (Order.dismiss), quest (Club: quest done, achievement toast), low (Battery.check at 15% unless dnd, and 5%), usb-in/usb-out (`stdbuf -oL udevadm monitor --udev --subsystem-match=usb/usb_device`, a blocking Process, off under CREMA_DEV). `Sounds.gaps` holds each sound's least ms between plays (default 150, which also folds two bars into one play). WAVs are generated: edit and rerun `python3 crema/dev/make-sounds.py`.
- **Memory** (worker queue item 7, measured with dev parts `CREMA_ONLY=<key>`, RSS / JS heap in MB): the launcher part was 544 / 70; its pastry case (`Case.qml`, a Doily with two CurveRenderer Shapes per app) was always built and hidden by opacity, and its `shelves` binding rebuilt the whole Repeater 84 times at start as `DesktopEntries` filled in one app at a time. `Launcher.qml` now wraps it in a Loader active only while the case shows (or fades out), so `pastry.item` is null while closed: 184 / 21. `Skins.js` `merge()` kept a fresh copy of every empty list and part for each of the ~9,200 skins; it now keeps the side that has something, Skins.js alone 257 / 106 → 248 / 95 (all 9,217 looks, plain and shiny, compared equal in node). Skins lists are read only after they are made; mutate one and every skin that shares it changes. QV4 keeps freed chunks, so the JS heap stays at its peak after GC. The live shell's ~500 MB after a day and a half is mostly the growth of many hot reloads (145 MB JS heap); a fresh start is about 360 MB with the bar.
- **Wallpaper follows the day** (`modules/desktop/WallTint.qml`, Part `tint`, pref `wallTint`, off by default, toggle in Back office): a mask-less, input-less PanelWindow per screen on WlrLayer.Bottom, coloured by phase from `Theme.sun` (or `Prefs.dayFrom/nightFrom`): dawn/dusk = ±45 min. It stays mapped (transparent by day) while the pref is on, because a remapped surface would stack above the counter, which lives on the same layer. Verified in a dev copy: `hyprctl layers` shows `crema-tint` on bottom after `pref wallTint true` and none after false; the four washes rendered over the wallpaper's preview frame with the Shot harness (not committed: third-party art).
- **Find the pointer** (`modules/desktop/FindMouse.qml`, Part `findmouse`, pref `findMouse`, on by default, toggle in Back office): `hypr-user.lua` binds `CTRL + CONTROL_L` / `CONTROL_R` with `{ release = true, non_consuming = true }` to a Lua function that sends `crema-ctrl x y` (cursor pos) as a custom event; crema rings when two arrive within 400 ms. Verified: `hyprctl binds -j` lists both (release, non-consuming), no config errors; two repl events 0.1 s apart mapped `crema-findmouse` in the live and dev shells and it was gone 1.5 s later; a pair 0.6 s apart did nothing. Not verified (needs real keys): that Ctrl+C or Ctrl+click never counts as a tap (setup step 8).
