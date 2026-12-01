-- Autostart Claude and Chrome on the last Caelestia workspace (bar shows 5)
hl.on("hyprland.start", function()
    hl.exec_cmd("claude-desktop", { workspace = "5 silent" })
    hl.exec_cmd("google-chrome-stable https://outlook.cloud.microsoft/mail/", { workspace = "5 silent" })
end)

-- Animated wallpaper (Wallpaper Engine via linux-wallpaperengine)
-- To change it: replace the Workshop ID (folder name in ~/.local/share/Steam/steamapps/workshop/content/431960)
hl.on("hyprland.start", function()
    hl.exec_cmd("linux-wallpaperengine --silent --fps 30 --fullscreen-pause-only-active --screen-root eDP-1 --bg 2325500626 --scaling fill")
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
