local vars = require("variables")
local fn   = require("utils.functions")


-- Flags
local locked           = { locked = true }
local mouse            = { mouse = true }
local release          = { release = true }
local repeating        = { repeating = true }
local locked_repeating = { locked = true, repeating = true }

local function normalise_keybind(key)
    return key:gsub("%s+", ""):lower()
end

local function valid_keybind(key)
    return type(key) == "string" and key:match("%S") ~= nil
end

local function repeating_unless_mouse(key)
    return not normalise_keybind(key):find("mouse", 1, true) and repeating or nil
end

local function flatten_keybinds(keybinds, keys)
    keys = keys or {}

    if type(keybinds) == "table" then
        for _, keybind in pairs(keybinds) do
            flatten_keybinds(keybind, keys)
        end
    elseif valid_keybind(keybinds) then
        keys[#keys + 1] = keybinds
    end

    return keys
end

-- desc ("Group: Label") is shown on crema's keyboard shortcuts card
local function create_bind(keybinds, action, flags, desc)
    local get_flags = type(flags) == "function" and flags or function()
        return flags
    end

    for _, key in ipairs(flatten_keybinds(keybinds)) do
        local opts = get_flags(key)
        if desc then
            local copy = { description = desc } -- the flag tables are shared between binds
            for k, v in pairs(opts or {}) do copy[k] = v end
            opts = copy
        end
        hl.bind(key, action, opts)
    end
end

local function extend_keybind(base, suffix)
    return valid_keybind(base) and base .. " + " .. suffix or nil
end

-- Launcher
local launcher_default = normalise_keybind("SUPER + SUPER_L")
create_bind(
    vars.kbLauncher,
    hl.dsp.global("caelestia:launcher"),
    function(key)
        return normalise_keybind(key) == launcher_default and release or nil
    end,
    "Shell: Launcher"
)

-- Misc
create_bind(vars.kbSession, hl.dsp.global("caelestia:session"), nil, "Shell: Power menu")
create_bind(vars.kbShowSidebar, hl.dsp.global("caelestia:sidebar"), nil, "Shell: Control centre")
create_bind(vars.kbClearNotifs, hl.dsp.global("caelestia:clearNotifs"), locked, "Shell: Clear notifications")
create_bind(vars.kbShowPanels, hl.dsp.global("caelestia:showall"), nil, "Shell: Control centre")
create_bind(vars.kbLock, hl.dsp.global("caelestia:lock"), nil, "Shell: Lock")

-- Restore lock
create_bind(vars.kbRestoreLock, function()
    hl.dispatch(hl.dsp.exec_cmd("qs -n -d -p /home/lk/NixConfig/crema"))
    hl.dispatch(hl.dsp.global("caelestia:lock"))
end, nil, "Shell: Bring the lock screen back")

-- Kill/restart
create_bind("CTRL + SUPER + SHIFT + R", hl.dsp.exec_cmd("qs kill -p /home/lk/NixConfig/crema"), release, "Shell: Quit crema")
create_bind(
    "CTRL + SUPER + ALT + R",
    -- wait (up to 3 s) for the old shell to be gone: -n quits at once while it is still exiting
    hl.dsp.exec_cmd("qs kill -p /home/lk/NixConfig/crema; for i in $(seq 30); do qs list -p /home/lk/NixConfig/crema | grep -q '^Instance' || break; sleep .1; done; qs -n -d -p /home/lk/NixConfig/crema"),
    release,
    "Shell: Restart crema"
)

-- crema's counter: the coffee game on a workspace of its own, left of 1; there and back again
local function counter()
    local ws = hl.get_active_workspace()
    if ws and ws.name == "counter" then
        hl.dispatch(hl.dsp.focus({ workspace = "previous" }))
    else
        hl.dispatch(hl.dsp.focus({ workspace = "name:counter" }))
    end
end
create_bind(extend_keybind(vars.kbGoToWs, 0), counter, nil, "Workspaces: The counter")

for i = 1, 10 do
    local key = i % 10 -- 10 maps to key 0
    if i < 10 then -- key 0 is the counter's
        create_bind(extend_keybind(vars.kbGoToWs, key), fn.wsaction("focus", "", i), nil, "Workspaces: Go to workspace")
    end
    create_bind(extend_keybind(vars.kbMoveWinToWs, key), fn.wsaction("move", "", i), nil, "Workspaces: Move window to workspace")
    create_bind(extend_keybind(vars.kbGoToWsGroup, key), fn.wsaction("focus", "group", i), nil, "Workspaces: Go to workspace group")
    create_bind(extend_keybind(vars.kbMoveWinToWsGroup, key), fn.wsaction("move", "group", i), nil, "Workspaces: Move window to group")
end

-- Go to workspace -1/+1
-- left of 1 is the counter; right of the counter is 1
create_bind(vars.kbPrevWs, function()
    local ws = hl.get_active_workspace()
    local id = ws and tonumber(ws.id) or 0 -- nil on the counter
    if id == 1 then
        hl.dispatch(hl.dsp.focus({ workspace = "name:counter" }))
    elseif id > 1 then
        hl.dispatch(hl.dsp.focus({ workspace = "-1" }))
    end
end, repeating_unless_mouse, "Workspaces: Previous workspace")
create_bind(vars.kbNextWs, function()
    local ws = hl.get_active_workspace()
    if ws and (tonumber(ws.id) or 0) < 1 then -- nil on the counter
        hl.dispatch(hl.dsp.focus({ workspace = 1 }))
    else
        hl.dispatch(hl.dsp.focus({ workspace = "+1" }))
    end
end, repeating_unless_mouse, "Workspaces: Next workspace")

-- Go to workspace group -1/+1
create_bind(vars.kbPrevWsGroup, hl.dsp.focus({ workspace = "-10" }), repeating_unless_mouse, "Workspaces: Previous group")
create_bind(vars.kbNextWsGroup, hl.dsp.focus({ workspace = "+10" }), repeating_unless_mouse, "Workspaces: Next group")

-- Move window to workspace -1/+1
create_bind(vars.kbMoveWinToWsNext, hl.dsp.window.move({ workspace = "+1" }), repeating_unless_mouse, "Workspaces: Move window to next")
create_bind(vars.kbMoveWinToWsPrev, hl.dsp.window.move({ workspace = "-1" }), repeating_unless_mouse, "Workspaces: Move window to previous")

-- Move window to/from special workspace
create_bind(vars.kbMoveWinToWsSpecial, hl.dsp.window.move({ workspace = "special:special" }), nil, "Workspaces: Move window to scratchpad")
-- crema's saucer: a minimised window waits in the bar until clicked
create_bind("SUPER + H", hl.dsp.window.move({ workspace = "special:saucer", follow = false }), nil, "Windows: Put on the saucer (minimise)")
-- the demitasse: a small live cup in the corner, above everything, until clicked (crema Demitasse.qml)
create_bind("SUPER + SHIFT + H", hl.dsp.window.move({ workspace = "name:demitasse", follow = false }), nil, "Windows: Shrink to a demitasse")
create_bind(vars.kbMoveWinFromWsSpecial, hl.dsp.window.move({ workspace = "e+0" }), nil, "Workspaces: Back from scratchpad")

-- Window groups
-- Each step also shows crema's ticket rail; letting go of Alt hides it (hypr-user.lua)
create_bind(vars.kbWindowCycleNext, function()
    hl.dispatch(hl.dsp.window.cycle_next())
    hl.dispatch(hl.dsp.global("caelestia:rail"))
end, repeating, "Windows: Next window")
create_bind(vars.kbWindowCyclePrev, function()
    hl.dispatch(hl.dsp.window.cycle_next({ next = false }))
    hl.dispatch(hl.dsp.global("caelestia:rail"))
end, repeating, "Windows: Previous window")
create_bind(vars.kbWindowGroupCycleNext, hl.dsp.group.next(), repeating, "Windows: Next in group")
create_bind(vars.kbWindowGroupCyclePrev, hl.dsp.group.prev(), repeating, "Windows: Previous in group")
create_bind(vars.kbToggleGroup, hl.dsp.group.toggle(), nil, "Windows: Make or break a group")
create_bind(vars.kbUngroup, hl.dsp.window.move({ out_of_group = true }), nil, "Windows: Take out of group")
create_bind(vars.kbGroupLockActive, hl.dsp.group.lock(), nil, "Windows: Lock group")

-- Window actions
for _, dir in ipairs({ "left", "right", "up", "down" }) do
    create_bind("SUPER + " .. dir, hl.dsp.focus({ direction = dir }), nil, "Windows: Focus")
    create_bind("SUPER + SHIFT + " .. dir, hl.dsp.window.move({ direction = dir }), nil, "Windows: Move")
end

create_bind(vars.kbWindowDecreaseWidth, fn.resize_active_window(-10, 0), repeating, "Windows: Narrower")
create_bind(vars.kbWindowIncreaseWidth, fn.resize_active_window(10, 0), repeating, "Windows: Wider")
create_bind(vars.kbWindowDecreaseHeight, fn.resize_active_window(0, -10), repeating, "Windows: Shorter")
create_bind(vars.kbWindowIncreaseHeight, fn.resize_active_window(0, 10), repeating, "Windows: Taller")

create_bind({ vars.kbMoveWindow, "SUPER + mouse:272" }, hl.dsp.window.drag(), mouse, "Windows: Drag to move")
create_bind({ vars.kbResizeWindow, "SUPER + mouse:273" }, hl.dsp.window.resize(), mouse, "Windows: Drag to resize")
create_bind(vars.kbCenterWindow, hl.dsp.window.center(), nil, "Windows: Centre")
create_bind(vars.kbNormalizeWindow, function()
    hl.dispatch(hl.dsp.window.resize(fn.resize_by_screen(55, 70)))
    hl.dispatch(hl.dsp.window.center())
end, nil, "Windows: Reset size")
create_bind(vars.kbWindowPip, function()
    local a = hl.get_active_window()
    if a then
        local pip = fn.move_actions(a) or {}
        if not a.floating then table.insert(pip, 1, hl.dsp.window.float()) end
        table.insert(pip, hl.dsp.window.pin({ action = "on", window = "address:" .. a.address }))

        for _, x in ipairs(pip) do
            hl.dispatch(x)
        end
    end
end, nil, "Windows: Picture in picture")
create_bind(vars.kbPinWindow, hl.dsp.window.pin(), nil, "Windows: Pin on every workspace")
create_bind(vars.kbWindowFullscreen, hl.dsp.window.fullscreen({ mode = "fullscreen" }), nil, "Windows: Fullscreen")
create_bind(vars.kbWindowBorderedFullscreen, hl.dsp.window.fullscreen({ mode = "maximized" }), nil, "Windows: Maximise")
create_bind(vars.kbToggleWindowFloating, hl.dsp.window.float(), nil, "Windows: Float")
-- Close by draining (crema's Drain.qml): the window turns invisible under its crema-drain tag
-- (rules.lua) while the cup empties over its tile; crema closes it when the cup is gone, so the other
-- tiles only move after. Fullscreen, special-workspace and small windows close at once, as before.
create_bind(vars.kbCloseWindow, fn.drain_close, nil, "Windows: Close")

-- Special workspace toggles
create_bind(vars.kbSpecialWs, fn.toggle("specialws"), nil, "Workspaces: Scratchpad")
create_bind(vars.kbSystemMonitorWs, fn.toggle("sysmon"), nil, "Workspaces: System monitor")
create_bind(vars.kbMusicWs, fn.toggle("music"), nil, "Workspaces: Music")
create_bind(vars.kbCommunicationWs, fn.toggle("communication"), nil, "Workspaces: Chat")
create_bind(vars.kbTodoWs, fn.toggle("todo"), nil, "Workspaces: To-do")

-- Apps
create_bind(vars.kbTerminal, hl.dsp.exec_cmd(vars.terminal), nil, "Apps: Terminal")
create_bind(vars.kbBrowser, hl.dsp.exec_cmd(vars.browser), nil, "Apps: Browser")
create_bind(vars.kbEditor, hl.dsp.exec_cmd(vars.editor), nil, "Apps: Editor")
create_bind(vars.kbFileExplorer, hl.dsp.exec_cmd(vars.fileExplorer), nil, "Apps: Files")
-- crema's sound page: the pwvucontrol in variables.lua is not installed
create_bind(vars.kbAudioSettings, hl.dsp.global("caelestia:sound"), nil, "Apps: Sound settings")

-- Utilities
create_bind(vars.kbScreenshot, hl.dsp.exec_cmd("caelestia screenshot"), locked, "Capture: Screenshot")
create_bind(vars.kbScreenshotFreeze, hl.dsp.global("caelestia:screenshotFreeze"), nil, "Capture: Screenshot of an area")
create_bind(vars.kbScreenshotRegion, hl.dsp.global("caelestia:screenshot"), nil, "Capture: Screenshot of an area")
create_bind(vars.kbRecord, hl.dsp.exec_cmd("caelestia record"), nil, "Capture: Record the screen")
create_bind(vars.kbRecordSound, hl.dsp.exec_cmd("caelestia record -s"), nil, "Capture: Record with sound")
create_bind(vars.kbRecordRegion, hl.dsp.exec_cmd("caelestia record -r"), nil, "Capture: Record an area")
create_bind(vars.kbColorPicker, hl.dsp.global("caelestia:taste"), nil, "Capture: Pick a colour")

-- Keyboard layout: Super+Space flips German / US (the bar shows which)
create_bind("SUPER + Space", hl.dsp.exec_cmd("hyprctl switchxkblayout all next"), nil, "Keyboard: Switch layout DE / US")

-- Magnifier: Super+Plus / Super+Minus zoom round the cursor, Super+Escape back to normal
local zoom = "sh -c 'z=$(hyprctl getoption cursor:zoom_factor | awk \"NR==1{v=\\$2%s; print (v<1?1:v)}\"); hyprctl eval \"hl.config({cursor={zoom_factor=$z}})\"'"
create_bind({ "SUPER + plus", "SUPER + KP_Add" }, hl.dsp.exec_cmd(zoom:format("*1.5")), nil, "Magnifier: Zoom in")
create_bind({ "SUPER + minus", "SUPER + KP_Subtract" }, hl.dsp.exec_cmd(zoom:format("/1.5")), nil, "Magnifier: Zoom out")
create_bind("SUPER + Escape", hl.dsp.exec_cmd("hyprctl eval 'hl.config({cursor={zoom_factor=1}})'"), nil, "Magnifier: Off")

-- Lenovo's star key opens the dashboard
create_bind("XF86Favorites", hl.dsp.global("caelestia:dash"), nil, "Open the dashboard")

-- The Copilot key sends Super+Shift+F23: the house blend, a chat with the local model
create_bind("SUPER + SHIFT + F23", hl.dsp.global("caelestia:house"), nil, "Chat with the local model")

-- Brightness
create_bind("XF86MonBrightnessUp", hl.dsp.global("caelestia:brightnessUp"), locked)
create_bind("XF86MonBrightnessDown", hl.dsp.global("caelestia:brightnessDown"), locked)

-- Media
create_bind({ vars.kbMediaToggle, "XF86AudioPlay", "XF86AudioPause" }, hl.dsp.global("caelestia:mediaToggle"), locked, "Media: Play or pause")
create_bind({ vars.kbMediaNext, "XF86AudioNext" }, hl.dsp.global("caelestia:mediaNext"), locked, "Media: Next track")
create_bind({ vars.kbMediaPrev, "XF86AudioPrev" }, hl.dsp.global("caelestia:mediaPrev"), locked, "Media: Previous track")
create_bind({ vars.kbMediaStop, "XF86AudioStop" }, hl.dsp.global("caelestia:mediaStop"), locked, "Media: Stop")

-- Volume
create_bind({ vars.kbVolumeMute, "XF86AudioMute" }, hl.dsp.exec_cmd("wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle"), locked, "Media: Mute sound")
create_bind("XF86AudioMicMute", hl.dsp.exec_cmd("wpctl set-mute @DEFAULT_AUDIO_SOURCE@ toggle"), locked)
create_bind(
    "XF86AudioRaiseVolume",
    hl.dsp.exec_cmd(
        "wpctl set-mute @DEFAULT_AUDIO_SINK@ 0; wpctl set-volume -l " ..
        (vars.volumeMax / 100) .. " @DEFAULT_AUDIO_SINK@ " .. vars.volumeStep .. "%+"
    ),
    locked_repeating
)
create_bind(
    "XF86AudioLowerVolume",
    hl.dsp.exec_cmd(
        "wpctl set-mute @DEFAULT_AUDIO_SINK@ 0; wpctl set-volume @DEFAULT_AUDIO_SINK@ " .. vars.volumeStep .. "%-"
    ),
    locked_repeating
)

-- Sleep
create_bind(vars.kbSleep, hl.dsp.exec_cmd(vars.sleepGestureCmd), locked, "Shell: Sleep")
create_bind("CTRL + ALT + SUPER + W", hl.dsp.exec_cmd("sudo -n /run/current-system/sw/bin/reboot-windows"), nil, "Shell: Reboot into Windows")

-- Clipboard and emoji picker
-- crema's launcher on its ";" clipboard menu; deleting and emoji still go through fuzzel
create_bind(vars.kbClipboard, hl.dsp.global("caelestia:clips"), nil, "Apps: Clipboard history")
create_bind(vars.kbClipboardDel, hl.dsp.exec_cmd("pkill fuzzel || caelestia clipboard -d"), nil, "Apps: Delete from clipboard")
create_bind(vars.kbEmoji, hl.dsp.exec_cmd("pkill fuzzel || caelestia emoji -p"), nil, "Apps: Emoji")
create_bind(
    vars.kbClipboardPasteLatest,
    hl.dsp.exec_cmd('sleep 0.5s && ydotool type -d 1 "$(cliphist list | head -1 | cliphist decode)"'),
    locked,
    "Apps: Type the last copy"
)

-- Testing
create_bind(
    "SUPER + ALT + F12",
    hl.dsp.exec_cmd(
        "qs ipc -p /home/lk/NixConfig/crema call crema notify 'Test notification' " ..
        [["Here's a really long message to test truncation and wrapping. You can middle click or flick this notification to dismiss it!"]]
    )
)

create_bind("XF86PowerOff", hl.dsp.global("caelestia:session"), locked)
