.pragma library
.import "Props.js" as P
.import "Nib.js" as Nib
.import "Circuit.js" as Circuit
.import "Pixel.js" as Pixel
.import "Console.js" as Console
.import "House.js" as House
.import "HouseLooks.js" as HouseLooks
.import "PixelLooks.js" as PixelLooks
.import "NibLooks.js" as NibLooks
.import "PaintLooks.js" as PaintLooks
.import "Skeleton.js" as Sk

// A theme world's own drawings (theme/glyphs/Props.js): its props (a donut, a pickaxe, a police box…) and the
// launcher's tool tiles, each an original smooth drawing on a 24 px grid in the house café icons' style (2 px round
// strokes, like CoffeeIcon). Every other icon stays a Material Symbol, as in the house look: the owner wants icons
// smooth and high resolution in every world, a world showing in colour, frame and motif, never in a pixel grid.
// A world draws its props when it names an icon set (Themes.js worlds[id].glyphs). Most sets draw Props.js; a look
// with a set of its own (Great hall's "nib", Light cycle's "circuit", Pocket's "handheld") draws
// only from its own file, in its own style, and names its Material Symbols style there too. Its rule names the engine
// that draws it (rule.engine: "nib" or "circuit", WorldGlyph) and the pen's switches. A Material name such a set doesn't
// draw itself it draws from the shared skeletons (Skeleton.js) in its own pen. The house family (HouseLooks.js, engine
// "house", HouseGlyph) draws its own props, and the house's own marks for every Material name the house draws. The pixel
// family (PixelLooks.js: Falling blocks, Blocks, Power pellet, Green rain) draws Pocket's marks and its own sprites; the
// nib family (NibLooks.js: Potions, Wilds, Cursed rum, Woe) Great hall's marks and its Props.js props, inked by the nib;
// the painted families (PaintLooks.js: the island looks, Island life, Island park, Reef, Wayfinder, and the tech looks,
// Neon rain, Test chamber, Flux time, Trash planet, and the space looks, Hyperspace, Dark side, Space ranger, Towel
// day) the house's marks and their Props.js props.

// the drawing box is 10 cells: PixelGlyph's cell is a tenth of the icon's size
var box = 10;
// a set's own file, or null for the sets that draw Props.js (looked up when asked, so a script that loads only
// Props.js and this file still runs)
function own(set) {
    return set === "nib" ? Nib : set === "circuit" ? Circuit : set === "handheld" ? Pixel : set === "console" ? Console
        : HouseLooks.sets.hasOwnProperty(set) ? HouseLooks.sets[set] : PixelLooks.sets.hasOwnProperty(set) ? PixelLooks.sets[set]
        : NibLooks.sets.hasOwnProperty(set) ? NibLooks.sets[set] : PaintLooks.sets.hasOwnProperty(set) ? PaintLooks.sets[set] : null;
}
// a house-family look's mark: the house's own, unchanged (as MIcon draws the house's: its swap, House.js, then the
// skeletons it names in its pen), or null where the house keeps the Material Symbol
function houseMark(name, size) {
    var g = House.swap[name] || name;
    return House.at(g, size) || (House.pen.indexOf(g) >= 0 ? Sk.pen("house", g, size, House.rule.smallAt) : null);
}
function ruleOf(set) {
    var o = own(set);
    return o ? o.rule : null;
}
function of(set, name) {
    if (!set)
        return null;
    var o = own(set);
    return (!o ? P.drawings[name] : o.drawings[name] || (o.rule.engine === "house" ? houseMark(name, 24) : Sk.pen(set, name, 24, 0, o.rule))) || null;
}
// a set of its own's drawing at a real size: its small variant (s) at rule.smallAt and under, or its skeleton's
function at(set, name, size) {
    var o = own(set);
    if (!o)
        return of(set, name);
    var d = o.drawings[name], small = size <= (o.rule.smallAt || 0);
    return d ? (small && d.s ? d.s : d) : o.rule.engine === "house" ? houseMark(name, size) : Sk.pen(set, name, size, o.rule.smallAt, o.rule);
}
function has(set, name) {
    return !!of(set, name);
}
// { body, line, w, h }: the drawing in its 24 px grid, and its box in cells; a set of its own gives { style, d, w, h }
function shape(set, name) {
    var d = of(set, name);
    return !d ? null : own(set) ? { style: set, d: d, w: box, h: box } : { body: d.body, line: d.line || "", w: box, h: box };
}

// ---- painted props: a prop in its own colours (the bar's workspace markers, a whole emblem). paintLayers(name) splits
// it into one-colour layers PixelGlyph stacks (set "paint"): the body filled in c, each colour region, then the detail
// lines and the outline in o. edge marks the outline, which PropPip moves in lightness where it would vanish on the bar.
var paint = {};
var painted = {};
// size: the real size it is drawn at, which picks a sprite's 8 cell form (at the set's smallAt and under)
function paintLayers(name, set, size) {
    var o = own(set);
    if (o) { // a set of its own is drawn in its ink (and gilt), but a sprite in its look's colours (PixelLooks.js paint)
        var d = o.drawings[name];
        if (!d || !d.paint)
            return [];
        if (d.paint === true) // the nib and island families: the prop's own Props.js colours
            return paintLayers(name);
        var small = size <= o.rule.smallAt && d.s, key = set + "/" + name + (small ? "/s" : "");
        if (!(key in painted))
            painted[key] = (small ? d.s : d).paint.map(function (l, i) {
                paint[key + "/" + i] = { body: l[0], stroke: false, w: box, h: box, pixel: o.rule }; // pixel: snapped by its rule
                return { name: key + "/" + i, color: l[1], edge: l[2] };
            });
        return painted[key];
    }
    if (name in painted)
        return painted[name];
    var d = P.drawings[name];
    if (!d || !d.c)
        return painted[name] = [];
    var out = [], add = function (path, colour, stroke, edge) {
        var n = name + "/" + out.length;
        paint[n] = { body: path, stroke: stroke, w: box, h: box };
        out.push({ name: n, color: colour, edge: edge });
    };
    add(d.body, d.c, false, false);
    (d.fills || []).forEach(function (f) { add(f[0], f[1], false, false); });
    if (d.line)
        add(d.line, d.o, true, false);
    add(d.body, d.o, true, true);
    return painted[name] = out;
}
function layer(name) {
    return paint[name] || null;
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
// the kinds AppIcon draws as the world's own tile; the rest keep the app's own icon inside the world's frame
var drawnKinds = ["terminal", "files", "editor", "settings"];
function appKind(name) {
    for (var i = 0; i < apps.length; i++)
        if (apps[i][1].test(name || ""))
            return apps[i][0];
    return "";
}
