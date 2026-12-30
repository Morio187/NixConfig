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
// family (PixelLooks.js: Falling blocks, Blocks, Power pellet, Green rain, Determination drip) draws Pocket's marks and its own sprites; the
// nib family (NibLooks.js: Potions, Wilds, Cursed rum, Woe) Great hall's marks and its Props.js props, inked by the nib;
// the painted families (PaintLooks.js: the island looks, Island life, Island park, Reef, Wayfinder, and the tech looks,
// Neon rain, Test chamber, Flux time, Trash planet, and the space looks, Hyperspace, Dark side, Space ranger, Towel
// day, and the film looks, Bathhouse, Forest spirit, Let it snow, Balloon house, and the mystery looks, The other side,
// Ghost tour, Who you gonna call, Police box blue, and the run pair, Mushroom kingdom, Gotta go roast) the house's marks
// and their Props.js props.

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

// ---- a gauge's span: a prop fills (PropFill) from the foot of what it holds to its top, not of the 24 px box, so a
// bowl that sits high in its box still shows 15 % as a little at its bottom. points(d) flattens a path into its
// subpaths' points (curves and arcs sampled); span(set, name, size) is { top, bottom } on the 24 grid of the part that
// fills: the drawing's level, else its silhouette (body), else every path it draws.
function points(d) {
    var tok = (d || "").match(/[A-Za-z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) || [], i = 0, out = [], cur = null;
    var x = 0, y = 0, sx = 0, sy = 0, cmd = "", px = 0, py = 0; // px, py: the last control point (S, T)
    function num() { return +tok[i++]; }
    function flag() { var t = tok[i]; if (t.length > 1) { tok[i] = t.slice(1); return +t[0]; } i++; return +t; }
    function add(nx, ny) { cur.push([nx, ny]); x = nx; y = ny; }
    function bez(pts) { // sampled Bezier through pts (quadratic or cubic), from the current point
        for (var k = 1; k <= 8; k++) {
            var t = k / 8, q = [[x, y]].concat(pts);
            while (q.length > 1) q = q.slice(1).map(function (p, j) { return [q[j][0] + (p[0] - q[j][0]) * t, q[j][1] + (p[1] - q[j][1]) * t]; });
            cur.push(q[0]);
        }
        x = pts[pts.length - 1][0]; y = pts[pts.length - 1][1];
    }
    function arc(rx, ry, rot, large, sweep, ex, ey) { // SVG's endpoint arc, through its centre
        var f = rot * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), dx = (x - ex) / 2, dy = (y - ey) / 2;
        var x1 = c * dx + s * dy, y1 = -s * dx + c * dy;
        rx = Math.abs(rx); ry = Math.abs(ry);
        if (!rx || !ry) return add(ex, ey);
        var l = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry);
        if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
        var num2 = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1, k = Math.sqrt(Math.max(0, num2 / (rx * rx * y1 * y1 + ry * ry * x1 * x1))) * (large === sweep ? -1 : 1);
        var cx1 = k * rx * y1 / ry, cy1 = -k * ry * x1 / rx, cx = c * cx1 - s * cy1 + (x + ex) / 2, cy = s * cx1 + c * cy1 + (y + ey) / 2;
        var a1 = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx), a2 = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx), da = a2 - a1;
        if (sweep && da < 0) da += 2 * Math.PI;
        if (!sweep && da > 0) da -= 2 * Math.PI;
        for (var j = 1; j <= 16; j++) {
            var a = a1 + da * j / 16;
            cur.push([cx + rx * Math.cos(a) * c - ry * Math.sin(a) * s, cy + rx * Math.cos(a) * s + ry * Math.sin(a) * c]);
        }
        x = ex; y = ey;
    }
    while (i < tok.length) {
        if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
        var r = cmd === cmd.toLowerCase(), ox = r ? x : 0, oy = r ? y : 0, C = cmd.toUpperCase(), p1, p2, e;
        if (C === "Z") { if (cur) { x = sx; y = sy; } cur = null; continue; }
        if (C === "M") { out.push(cur = []); add(num() + ox, num() + oy); sx = x; sy = y; cmd = r ? "l" : "L"; continue; }
        if (!cur) { out.push(cur = [[x, y]]); }
        if (C === "L") add(num() + ox, num() + oy);
        else if (C === "H") add(num() + ox, y);
        else if (C === "V") add(x, num() + oy);
        else if (C === "C") { p1 = [num() + ox, num() + oy]; p2 = [num() + ox, num() + oy]; e = [num() + ox, num() + oy]; bez([p1, p2, e]); px = p2[0]; py = p2[1]; }
        else if (C === "S") { p1 = [2 * x - px, 2 * y - py]; p2 = [num() + ox, num() + oy]; e = [num() + ox, num() + oy]; bez([p1, p2, e]); px = p2[0]; py = p2[1]; }
        else if (C === "Q") { p1 = [num() + ox, num() + oy]; e = [num() + ox, num() + oy]; bez([p1, e]); px = p1[0]; py = p1[1]; }
        else if (C === "T") { p1 = [2 * x - px, 2 * y - py]; e = [num() + ox, num() + oy]; bez([p1, e]); px = p1[0]; py = p1[1]; }
        else if (C === "A") { var rx = num(), ry = num(), rot = num(), large = flag(), sweep = flag(); arc(rx, ry, rot, large, sweep, num() + ox, num() + oy); }
        else i++;
        if (C !== "C" && C !== "S" && C !== "Q" && C !== "T") { px = x; py = y; }
    }
    return out;
}
// the path a gauge fills: its level, its silhouette, or all it draws
function holds(set, name, size) {
    var d = own(set) ? at(set, name, size) : of(set, name);
    return !d ? "" : d.level || d.body || [d.d, d.fill, d.gilt].filter(function (p) { return p; }).join("");
}
function span(set, name, size) {
    var ys = [];
    points(holds(set, name, size)).forEach(function (sp) { sp.forEach(function (p) { ys.push(p[1]); }); });
    return ys.length ? { top: Math.max(0, Math.min.apply(null, ys)), bottom: Math.min(24, Math.max.apply(null, ys)) } : { top: 0, bottom: 24 };
}
// the lowest point of a path on the 24 grid (-1 for none)
function lowest(d) {
    var b = -1;
    points(d).forEach(function (sp) { sp.forEach(function (p) { b = Math.max(b, p[1]); }); });
    return b;
}
// a gauge at a level: cut, its fill line on the 24 grid, and gilt, whether its glint is lit in the fill colour (only
// where the glint reaches below the fill line: at a very low level the software renderer let the glint through the
// clip, so the goblet's showed in the accent at 5 % and grey at 15 %)
function lit(set, name, size, level) {
    var sp = span(set, name, size), cut = sp.bottom - (sp.bottom - sp.top) * Math.max(0, Math.min(1, level));
    var d = own(set) ? at(set, name, size) : null;
    return { cut: cut, gilt: !!(d && d.gilt) && lowest(d.gilt) > cut };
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
