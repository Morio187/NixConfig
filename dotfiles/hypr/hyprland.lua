local home   = os.getenv("HOME")
local hypr   = home .. "/.config/hypr"
package.path = package.path .. ";" .. home .. "/.config/caelestia/?.lua"

-- Create a file if it doesn't exist, optionally with initial content
local function maybe_create(file, content)
    local f = io.open(file)

    if f then
        f:close()
        return
    end

    f = io.open(file, "w")
    if f then
        if content then f:write(content) end
        f:close()
    end
end

-- Copy src to dst, but only if dst doesn't already exist
local function maybe_copy(src, dst)
    local out = io.open(dst)
    if out then
        out:close()
        return
    end

    local input = io.open(src, "r")
    if not input then return end

    out = io.open(dst, "w")
    if out then
        out:write(input:read("*a"))
        out:close()
    end
    input:close()
end

-- Maybe set current colours to defaults
maybe_copy(hypr .. "/scheme/default.lua", hypr .. "/scheme/current.lua")

-- User variables
maybe_create(home .. "/.config/caelestia/hypr-vars.lua", "return {}\n")
local overrides = require("hypr-vars")
if type(overrides) == "table" then
    local vars = require("variables")
    for k, v in pairs(overrides) do
        vars[k] = v
    end
end

-- Default monitor conf
hl.monitor({
    output   = "eDP-1",
    mode     = "preferred",
    position = "auto",
    scale    = 1,
})
-- any other monitor sits left of the laptop
hl.monitor({
    output   = "",
    mode     = "preferred",
    position = "auto-left",
    scale    = 1,
})

-- Two sets of workspaces: 1–10 on the laptop, 11–20 on the other monitor (Super+1–9 stays in the focused set)
for id = 1, 10 do hl.workspace_rule({ workspace = tostring(id), monitor = "eDP-1" }) end
local function second_set(mon)
    if mon.name == "eDP-1" then return false end
    for id = 11, 20 do hl.workspace_rule({ workspace = tostring(id), monitor = mon.name, default = id == 11 }) end
    return true
end
for _, mon in ipairs(hl.get_monitors()) do second_set(mon) end
hl.on("monitor.added", function(mon)
    if second_set(mon) then hl.dispatch(hl.dsp.focus({ workspace = 11 })) end
end)

-- Configs
require("hyprland.env")
require("hyprland.general")
require("hyprland.input")
require("hyprland.misc")
require("hyprland.animations")
require("hyprland.decoration")
require("hyprland.group")
require("hyprland.execs")
require("hyprland.rules")
require("hyprland.gestures")
require("hyprland.keybinds")

-- User configs
maybe_create(home .. "/.config/caelestia/hypr-user.lua")
require("hypr-user")
