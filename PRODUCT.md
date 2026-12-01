# Product

<!-- impeccable:product-schema 1 -->

## Platform

desktop (native Linux: Quickshell/QML shell on Hyprland, NixOS). Not web, not mobile.

## Stack

Quickshell 0.3.2 (Qt 6.12 QML) for the shell, launched from Hyprland's Lua config. NixOS flake + home-manager for packages, fonts, SDDM and system wiring. The caelestia CLI stays for app theming (colour schemes, GTK/Qt/terminal colours); the caelestia shell is being replaced.

## Users

One person: the owner of this laptop (host `lk`), using it daily for coding, browsing and media. Touch-capable convertible laptop (auto-rotate script, single `eDP-1` panel).

## Product Purpose

A personal desktop shell: the always-visible bar, workspaces, app launcher, notifications, on-screen volume/brightness feedback, power menu, control centre with media, desktop clock, and the lock screen shown on autolock. The SDDM login at boot should feel like the same product.

Success: the desktop feels like one coherent, coffee-themed object that is quick to use and quick to respond.

## Positioning

Written from scratch for this one machine, not a themed copy of an existing dotfiles shell. Coffee/café is the governing topic for icons and naming; the Hyprland Hall of Fame rice "Rivendell" (zacoons, contest #4 winner) is the craft reference.

## Operating Context

- Laptop used day and night: the shell follows a light "latte" palette by day and a dark "espresso" palette by night.
- Wallpaper is a fixed Wallpaper Engine scene (workshop 2325500626, pixel-art Dark Souls bonfire) run by `linux-wallpaperengine` on `eDP-1`.
- Keybinds in `~/.config/hypr/hyprland/keybinds.lua` call shell actions through Hyprland global shortcuts (`caelestia:<name>`) and the `caelestia` CLI.

## Capabilities and Constraints

- Idle: lock after 10 minutes, screen off after 15 minutes, never auto-suspend.
- Lock screen content: clock, media, notifications. Background: blurred desktop.
- Boot login (SDDM) is a separate Qt greeter; it cannot read `/home/lk` and is built declaratively from the flake.
- Must keep existing global-shortcut names working so current keybinds do not break.
- Never leave a broken greeter or a session that cannot unlock.

## Brand Commitments

Confirmed by the owner (2026-12-01):
- Topic: "use the cappucino (coffee) as a topic with icons and stuff like that, make everything fit that topic".
- Reference: Hyprland Hall of Fame, especially Rivendell.
- Palette: latte (light) by day, espresso (dark) by night.
- Type: modern serif throughout.
- Motion: "a lot of animations in there, but make it fast".
- Look: glassy.
- Keep the Dark Souls bonfire wallpaper.

## Evidence on Hand

- Existing coffee latte light scheme: `caelestia-schemes/coffee/latte/light.txt`.
- Wallpaper scene files: `~/.local/share/Steam/steamapps/workshop/content/431960/2325500626/`.
- No user avatar file (`~/.face` absent).

## Product Principles

1. Fast first: every interaction responds immediately; animation never delays input.
2. One object: bar, panels, lock and login read as the same coffee-house product.
3. Nothing breaks the session: lock, idle and login must stay reliable through every change.
4. Keyboard-first, touch-safe: keybinds stay as they are; targets work by finger too.
