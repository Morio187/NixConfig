-- Autostart Claude and Chrome on the last Caelestia workspace (bar shows 5)
hl.on("hyprland.start", function()
    hl.exec_cmd("claude-desktop", { workspace = "5 silent" })
    hl.exec_cmd("google-chrome-stable https://outlook.cloud.microsoft/mail/", { workspace = "5 silent" })
end)

-- Animated wallpaper (Wallpaper Engine via linux-wallpaperengine)
-- To change it: type # in the crema launcher; it saves the Workshop ID to ~/.local/state/crema/wallpaper (default below)
hl.on("hyprland.start", function()
    hl.exec_cmd("w=$(cat ~/.local/state/crema/wallpaper 2>/dev/null); exec linux-wallpaperengine --silent --fps 30 --fullscreen-pause-only-active --screen-root eDP-1 --bg \"${w:-2325500626}\" --scaling fill")
end)

-- crema motion (DESIGN.md Motion): tap 70, fast 120, normal 200, slow 280 ceiling; speed is in 100 ms units
hl.curve("cremaIn", { type = "bezier", points = { { 0.23, 1 }, { 0.32, 1 } } })   -- easeOutQuint
hl.curve("cremaOut", { type = "bezier", points = { { 0.5, 0 }, { 0.75, 0 } } })   -- quick accelerate
hl.animation({ leaf = "windowsIn", enabled = true, speed = 2, bezier = "cremaIn", style = "popin 94%" })
hl.animation({ leaf = "windowsOut", enabled = true, speed = 1.2, bezier = "cremaOut", style = "popin 94%" })
hl.animation({ leaf = "windowsMove", enabled = true, speed = 2, bezier = "cremaIn" })
hl.animation({ leaf = "layersIn", enabled = true, speed = 2, bezier = "cremaIn", style = "popin 94%" })
hl.animation({ leaf = "layersOut", enabled = true, speed = 1.2, bezier = "cremaOut", style = "popin 94%" })
hl.animation({ leaf = "fadeLayers", enabled = true, speed = 1.2, bezier = "cremaIn" })
hl.animation({ leaf = "workspaces", enabled = true, speed = 2.8, bezier = "cremaIn", style = "slide" })
hl.animation({ leaf = "specialWorkspace", enabled = true, speed = 2.8, bezier = "cremaIn", style = "slidefadevert 15%" })
hl.animation({ leaf = "fade", enabled = true, speed = 1.2, bezier = "cremaIn" })
hl.animation({ leaf = "fadeDim", enabled = true, speed = 2, bezier = "cremaIn" })
hl.animation({ leaf = "border", enabled = true, speed = 1.2, bezier = "cremaIn" })

-- crema window shadow sits slightly below the window, like a cup on the counter
hl.config({ decoration = { shadow = { offset = "0 4" } } })

-- crema group tabs: Literata labels, 4px chips
hl.config({ group = { groupbar = { font_family = "Literata", font_size = 13, height = 22, gradient_rounding = 4 } } })

-- crema low light: windows you are not using sit slightly dimmer
hl.config({ decoration = { dim_inactive = true, dim_strength = 0.1 } })

-- crema shot: a foot terminal that drops in from the top on SUPER + the key left of 1 (^ on the German layout)
hl.on("workspace.created", function(ws) -- on_created_empty is deprecated (boot warning)
    if ws.name == "special:shot" and ws.is_empty then hl.exec_cmd("foot -a crema-shot") end
end)
hl.window_rule({ match = { class = "crema-shot" }, float = true, size = "(monitor_w*0.6) (monitor_h*0.45)", move = "(monitor_w*0.2) (monitor_h*0.06)" })
hl.bind("SUPER + code:49", hl.dsp.workspace.toggle_special("shot"), { description = "Workspaces: Shot terminal" })

-- tablet mode: folding the 2-in-1 tells crema, which rotates the screen with the sensor and offers the keyboard
-- each switch also logs to the journal (`journalctl -t tablet-switch`): a stuck one keeps the keyboard off after unfolding
local function tablet(dev, on)
    return function()
        hl.exec_cmd(string.format("logger -t tablet-switch '%s %s'", dev, on and "on" or "off"))
        hl.dispatch(hl.dsp.global(on and "caelestia:tabletOn" or "caelestia:tabletOff"))
    end
end
hl.bind("switch:on:Lenovo Yoga Tablet Mode Control switch", tablet("lenovo", true))
hl.bind("switch:off:Lenovo Yoga Tablet Mode Control switch", tablet("lenovo", false))
hl.bind("switch:on:AMD SFH tablet mode switch", tablet("amd-sfh", true))
hl.bind("switch:off:AMD SFH tablet mode switch", tablet("amd-sfh", false))

-- crema cheat card: every described bind on a café menu card, on SUPER + the key right of 0 (ß on the German layout)
hl.bind("SUPER + code:20", hl.dsp.global("caelestia:cheat"), { description = "Shell: Keyboard shortcuts" })
-- crema dashboard: the sheet that slides down from the top middle (resting the pointer there opens it too)
hl.bind("SUPER + I", hl.dsp.global("caelestia:dash"), { description = "Shell: Dashboard" })
-- crema settings: the whole machine in one window (the control centre's gear opens it too)
hl.bind("SUPER + O", hl.dsp.global("caelestia:settings"), { description = "Shell: Settings" })
-- crema house guide: every feature of the shell, by area, with its keys
hl.bind("SUPER + G", hl.dsp.global("caelestia:guide"), { description = "Shell: House guide" })
-- crema cat's place: the bar cat's corner zoomed up to the whole screen, with its furniture to play with
hl.bind("SUPER + C", hl.dsp.global("caelestia:cat"), { description = "Shell: The cat's place" })
-- crema café club: tins, quests, collection (B for beans)
hl.bind("SUPER + B", hl.dsp.global("caelestia:club"), { description = "Shell: Café club" })
hl.bind("SUPER + Y", hl.dsp.global("caelestia:themes"), { description = "Shell: Theme selector (try a café theme on)" })

-- crema reader: drag over an area and its QR code or its text (OCR, English and German) is copied
hl.bind("SUPER + SHIFT + T", hl.dsp.global("caelestia:read"), { description = "Capture: Copy text or a QR code" })
-- crema scrolling screenshot: pick an area, scroll, press again; the frames are stitched into one tall PNG
hl.bind("SUPER + CTRL + S", hl.dsp.global("caelestia:scrollshot"), { description = "Capture: Scrolling screenshot (again to save)" })

-- crema barista: a Claude chat down the right edge; with Shift, the selected text is explained on a ticket
hl.bind("SUPER + A", hl.dsp.global("caelestia:barista"), { description = "Shell: Ask the barista (Claude)" })
hl.bind("SUPER + SHIFT + A", hl.dsp.global("caelestia:explain"), { description = "Shell: Explain the selected text" })
hl.bind("SUPER + ALT + A", hl.dsp.global("caelestia:show"), { description = "Shell: Send an area to Claude" })
-- crema remix: the selected text rewritten by Claude (Fix, Shorter, Friendlier, DE <-> EN on the ticket), then copied
hl.bind("SUPER + SHIFT + R", hl.dsp.global("caelestia:remix"), { description = "Shell: Remix the selected text" })

-- crema big order: the whole screen drawn at 1x, 1.25x or 1.5x (Super + minus is already Windows: Narrower)
hl.bind("SUPER + ALT + plus", hl.dsp.global("caelestia:bigger"), { description = "Shell: Big order, bigger" })
hl.bind("SUPER + ALT + minus", hl.dsp.global("caelestia:smaller"), { description = "Shell: Big order, smaller" })

-- crema order pad: the pen's side buttons (BTN_STYLUS, BTN_STYLUS2) lay a napkin out in tablet mode; the click still reaches the app
hl.bind("mouse:331", hl.dsp.global("caelestia:pad"), { non_consuming = true })
hl.bind("mouse:332", hl.dsp.global("caelestia:pad"), { non_consuming = true })

-- crema rail: letting go of Alt after Alt+Tab (or Shift+Alt+Tab) takes the ticket rail away
hl.bind("ALT + ALT_L", hl.dsp.global("caelestia:railEnd"), { release = true, non_consuming = true })
hl.bind("SHIFT + ALT + ALT_L", hl.dsp.global("caelestia:railEnd"), { release = true, non_consuming = true })

-- crema café floor: every workspace as a table with its windows live on it; drag one to move it
hl.bind("SUPER + TAB", hl.dsp.global("caelestia:tables"), { description = "Workspaces: Café floor (overview)" })

-- crema screen ruler: drag between two points for the distance in pixels; Esc puts it away
hl.bind("SUPER + ALT + M", hl.dsp.global("caelestia:ruler"), { description = "Shell: Screen ruler" })
-- crema dictation (press, speak, press again: typed into the focused window) and live captions, both whisper small, offline
hl.bind("SUPER + ALT + D", hl.dsp.global("caelestia:dictate"), { description = "Shell: Dictate" })
hl.bind("SUPER + CTRL + L", hl.dsp.global("caelestia:captions"), { description = "Shell: Live captions" })

-- crema without the mouse: the launcher's menus, the control centre's pages and its switches
hl.bind("SUPER + SHIFT + F", hl.dsp.global("caelestia:files"), { description = "Apps: Find a file" })
hl.bind("SUPER + SHIFT + P", hl.dsp.global("caelestia:walls"), { description = "Apps: Wallpapers" })
hl.bind("SUPER + ALT + N", hl.dsp.global("caelestia:nixShelf"), { description = "Apps: Search nixpkgs" })
hl.bind("SUPER + ALT + T", hl.dsp.global("caelestia:tickets"), { description = "Shell: Search the tickets" })
hl.bind("SUPER + ALT + W", hl.dsp.global("caelestia:wifi"), { description = "Shell: Wi-Fi networks" })
hl.bind("SUPER + ALT + B", hl.dsp.global("caelestia:bt"), { description = "Shell: Bluetooth devices" })
hl.bind("SUPER + ALT + C", hl.dsp.global("caelestia:calendar"), { description = "Shell: Calendar" })
hl.bind("SUPER + ALT + O", hl.dsp.global("caelestia:programs"), { description = "Shell: Programs and memory" })
hl.bind("SUPER + ALT + G", hl.dsp.global("caelestia:grounds"), { description = "Shell: Disk space and generations" })
hl.bind("SUPER + SHIFT + B", hl.dsp.global("caelestia:battery"), { description = "Shell: Battery" })
hl.bind("SUPER + SHIFT + O", hl.dsp.global("caelestia:office"), { description = "Shell: Back office (settings)" })
hl.bind("SUPER + SHIFT + N", hl.dsp.global("caelestia:dnd"), { description = "Shell: Do not disturb" })
hl.bind("SUPER + SHIFT + K", hl.dsp.global("caelestia:caffeine"), { description = "Shell: Keep awake (Double shot)" })
hl.bind("SUPER + SHIFT + D", hl.dsp.global("caelestia:theme"), { description = "Shell: Latte or espresso" })
hl.bind("SUPER + SHIFT + W", hl.dsp.global("caelestia:work"), { description = "Shell: Work mode" })
hl.bind("SUPER + SHIFT + G", hl.dsp.global("caelestia:game"), { description = "Shell: Game mode" })

-- crema lock-key OSD: Hyprland has no event for Caps or Num Lock, so tell the shell when they are pressed
hl.bind("Caps_Lock", hl.dsp.global("caelestia:capsLock"), { non_consuming = true })
hl.bind("Num_Lock", hl.dsp.global("caelestia:numLock"), { non_consuming = true })

-- crema click ring: every left click still reaches the app (non-consuming); crema draws a ring where it landed (Clicks.qml)
hl.bind("mouse:272", function()
    local p = hl.get_cursor_pos()
    hl.dispatch(hl.dsp.event(string.format("crema-click %d %d", math.floor(p.x), math.floor(p.y))))
end, { non_consuming = true })

-- crema find-the-pointer: every Ctrl release still reaches the app; crema rings the pointer on two within 400 ms (FindMouse.qml).
-- Like Super alone for the launcher, a release bind on a modifier is meant for the key tapped alone (Ctrl+C should not count).
local function ctrl_tap()
    local p = hl.get_cursor_pos()
    hl.dispatch(hl.dsp.event(string.format("crema-ctrl %d %d", math.floor(p.x), math.floor(p.y))))
end
hl.bind("CTRL + CONTROL_L", ctrl_tap, { release = true, non_consuming = true, description = "Shell: Find the pointer (tap twice)" })
hl.bind("CTRL + CONTROL_R", ctrl_tap, { release = true, non_consuming = true })

-- Wallpaper Engine's UI (Proton) leaves untitled 10 px edge slivers (its window frame) on the workspace it was
-- opened on; with Hyprland's border they drew a thin frame around the whole screen. Keep them invisible.
hl.window_rule({ match = { class = "steam_app_431960", title = "^$" }, border_size = 0, no_shadow = true, no_blur = true, no_focus = true, opacity = "0 override" })
