local scheme = require("scheme.current")
local dark   = tonumber(scheme.surface:sub(1, 2), 16) < 0x80 -- espresso vs latte

return {
  browser = "firefox",
  editor = "zeditor",
  blurEnabled = true,
  windowBorderSize = 1,

  -- Glassy look: slightly see-through windows over a softer, stronger blur
  windowOpacity = 0.92,
  blurSize = 10,
  blurPasses = 3,

  -- crema: 6px corners, roast/crema border when focused, brass hairline otherwise (DESIGN.md Shapes)
  windowRounding = 6,
  activeWindowBorderColour = "rgba(" .. scheme.primary .. "e6)",
  inactiveWindowBorderColour = "rgba(" .. scheme.outline .. (dark and "73" or "9c") .. ")",

  -- crema: one soft warm shadow (offset set in hypr-user.lua)
  shadowRange = 20,
  shadowRenderPower = 3,
  shadowColour = dark and "rgba(0a060473)" or "rgba(3a271a38)",

  -- crema: its own latte cursor (./cursors-crema); crema switches to espresso at night (Theme.qml)
  cursorTheme = "crema-latte",
}
