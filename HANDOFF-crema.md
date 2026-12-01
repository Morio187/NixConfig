# Handoff: crema, the coffee desktop (updated 2026-12-01)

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
- **Git: committed locally, not pushed.** The GitHub repo (`Morio187/NixConfig`) is **public**. Ask before every push.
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
| Services (singletons) | `crema/services/`: Audio, Brightness, Bt, Net, Notifs, Players, Shortcuts (global shortcuts + IPC), State (which panel is open), Time |
| Modules | `crema/modules/`: bar, control (control centre + media), desktop (clock), launcher, lock (+ Idle, Auth, PAM file), notifs (printer + tickets), osd, pour (window-open animation), session (power menu) |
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
  - a cup battery filled by CremaFill (sage while charging, cherry when low);
  - a tray.
- **Launcher, power menu ("Closing time"), OSD:** the OSD shows volume and brightness as a CremaFill. The power menu has five tiles, each with a coffee note.
- **Control centre:**
  - quick toggles;
  - level sliders;
  - a media card;
  - a notification list;
  - a day/night switch.
- **Desktop clock:** a Besley clock with rolling digits.
- **Notifications as order tickets** (`modules/notifs/`):
  - A receipt printer slides in from the right screen edge (600 ms).
  - The ticket feeds out of its slot in slow motion (4.2 s, five line feeds), pushing older tickets down.
  - The "order up" bell rings.
  - The printer slides back out and tears the ticket off (the paper tugs, then springs back).
  - Hover holds a ticket; a fling throws it away.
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
  - **PAM:** it uses the bundled `modules/lock/pam.d/crema-lock`. If PAM errors, it falls back to the system `passwd` service.
  - **Idle** (`Idle.qml`): Quickshell IdleMonitor, 10 min lock, 15 min dpms off, no suspend.
- **Global shortcuts** (`services/Shortcuts.qml`), all under appid `caelestia`:
  - launcher, launcherInterrupt, session, sidebar, showall, clearNotifs, lock;
  - brightnessUp/Down;
  - mediaToggle/Next/Prev/Stop;
  - screenshot, screenshotFreeze.
- **IPC target `crema`** with these functions:
  - `toggle <panel>`, `close`, `lock`, `theme`;
  - `notify <summary> <body>` (a test notification; there is no `notify-send` on this system).

### Windows and apps (all follow `caelestia scheme set`)

- **Hyprland windows** (`hypr-vars.lua`, `hypr-user.lua`):
  - corners: 6px;
  - border: roast/crema when focused, brass otherwise;
  - opacity and blur: 92% opacity, blur 10px in 3 passes;
  - one warm shadow;
  - timing: open 200 ms, close 120 ms, workspaces 280 ms;
  - group tabs in Literata.
- **Layer rules** (`hyprland/rules.lua` around line 221):
  - `crema-.*` gets `no_anim`;
  - the glass panels get blur with `ignore_alpha 0.4`;
  - the dead `caelestia-*` rules were removed.
- **GTK/libadwaita:** Literata 11 through dconf defaults in `configuration.nix`. The GTK theme is adw-gtk3 / adw-gtk3-dark, set by the CLI postHook.
- **Qt:** qtengine + darkly. `configuration.nix` seds the CLI's qtengine template to Literata and JetBrains Mono.
- **Cursor:** Bibata-Original-Amber, via `bibata-cursors` and dconf.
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

**Motion rule:** keep every new animation at 280 ms or less and use the `Theme.anim` tokens (tap 70, fast 120, normal 200, slow 280; curves curve/exit/overshoot/feed). A new slow exception has to be asked for by the owner and named in DESIGN.md → Motion.

**Textures:** draw them in code only (`Shape`/`PathSvg`, Material Symbols). Ship no new raster files.

**After any visual change:**
- update DESIGN.md if a rule or component changed;
- show the owner a screenshot.

## 8. QML and Quickshell pitfalls (already hit once)

- A property named `onSomething` is read as a signal handler: `onAccent` broke Theme, so it is `accentInk`.
- FINAL properties such as `top` cannot be redeclared.
- `PathSvg` has no `parent`.
- Use `fillRule: ShapePath.WindingFill` when sub-paths overlap.
- A `PauseAnimation` in a ListView `addDisplaced` transition keeps the displaced items still for the pause. It is used on purpose for the printer.
- Hyprland's Lua config takes Lua dispatchers, e.g. `Hyprland.dispatch('hl.dsp.dpms({ action = "disable" })')`.
- `qs` is not on PATH in Claude's shell; use `/run/current-system/sw/bin/qs`. The live instance runs on Quickshell 0.3.2 / Qt 6.12.

## 9. Open items

- The fish config still has a disabled Caelestia `sequences.txt` line and a `cConf` var. It is harmless.
- The `.before-*` backups can be deleted once the owner is happy.
- Nothing is committed to git. Ask before committing.
- `sddm-crema/bonfire.gif` is third-party art (Steam Workshop preview). Keep it out of any public copy of the repo.
- **Rivendell ideas not built yet:**
  - steam wisps as motion accents;
  - a media panel hanging from the bar on ropes;
  - a kraft-paper/chalkboard window frame through the public-domain `imgborders` Hyprland plugin.
