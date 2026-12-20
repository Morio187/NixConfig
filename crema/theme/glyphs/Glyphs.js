.pragma library
.import "blocks.js" as Blocks

// Pixel icon sets a theme world can swap in for the Material glyphs (Themes.js worlds[id].glyphs).
// A glyph is rows of '#' and '.', space-separated; path() turns it into one SVG path in cells,
// one rectangle per horizontal run, and box() gives its ink size so PixelGlyph can centre it.
var sets = { blocks: Blocks };
// Green rain: the same drawings on a phosphor screen, every row of cells a scanline half a cell tall
sets.rain = { grid: sets.blocks.grid, g: sets.blocks.g, scan: true };

var cache = {};
function rows(set, name) {
    var s = sets[set], src = s && s.g[name];
    return src ? src.split(" ") : null;
}
function has(set, name) {
    return !!(sets[set] && sets[set].g[name]);
}
function grid(set) {
    return sets[set] ? sets[set].grid : 8;
}
// { path, w, h } in cells, or null when the set has no such glyph
function shape(set, name) {
    var key = set + "/" + name;
    if (key in cache)
        return cache[key];
    var r = rows(set, name), out = null;
    if (r) {
        var p = "", w = 0;
        for (var y = 0; y < r.length; y++) {
            w = Math.max(w, r[y].length);
            for (var x = 0; x < r[y].length; x++) {
                if (r[y][x] !== "#")
                    continue;
                var x0 = x;
                while (x < r[y].length && r[y][x] === "#")
                    x++;
                p += "M" + x0 + " " + y + "H" + x + "V" + (y + (sets[set].scan ? 0.5 : 1)) + "H" + x0 + "Z";
            }
        }
        out = { path: p, w: w, h: r.length };
    }
    cache[key] = out;
    return out;
}

// Which hand-drawn app tile an icon name gets (AppIcon), or "" for none. First match wins.
var apps = [
    ["terminal", /term|kitty|foot|alacritty|ghostty|wezterm|konsole/i],
    ["browser", /firefox|chrom|brave|browser|librewolf|epiphany|vivaldi|zen-/i],
    ["files", /nautilus|thunar|dolphin|nemo|pcmanfm|yazi|file-manager|\bfiles\b/i],
    ["editor", /code|codium|\bzed\b|gedit|kate|text-editor|nvim|neovim|emacs|helix|sublime/i],
    ["music", /spotify|music|rhythmbox|amberol|lollypop|elisa|tidal/i],
    ["chat", /discord|vesktop|telegram|signal|element|slack|whatsapp|fractal|chat/i],
    ["settings", /settings|control-center|preferences|systemsettings/i]
];
function appKind(name) {
    for (var i = 0; i < apps.length; i++)
        if (apps[i][1].test(name || ""))
            return apps[i][0];
    return "";
}
