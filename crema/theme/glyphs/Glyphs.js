.pragma library
.import "blocks.js" as Blocks

// Icon sets a theme world can swap in for the Material glyphs (Themes.js worlds[id].glyphs).
// A glyph is rows of '#' and '.', space-separated (blocks.js holds the drawings). A set is those drawings
// put through one render style, which decides what a lit cell becomes: a hard square, a scanline, an LED
// dot, a cross-stitch, a line through the cell centres... shape() turns a glyph into SVG paths in cells
// (fill, an outline stroke, a shade behind), and box size so PixelGlyph can centre it.
var sets = { blocks: Blocks };
// a set drawn from another's drawings in its own render style; own: glyphs this set draws for itself
function look(base, render, own) {
    var g = {}, k;
    for (k in sets[base].g)
        g[k] = sets[base].g[k];
    for (k in own || {})
        g[k] = own[k];
    return { grid: sets[base].grid, g: g, render: render };
}
// Green rain: the same drawings on a phosphor screen, every row of cells a scanline half a cell tall
sets.rain = look("blocks", "scan");
// the arcade: Overworld's tiles with a grout gap, Block by block's cubes, Pocket monsters' halftone,
// Power pellet's dots, Gotta go roast's lines leaning into the wind
sets.overworld = look("blocks", "tile");
sets.voxel = look("blocks", "voxel");
sets.handheld = look("blocks", "dither");
sets.maze = look("blocks", "dot");
sets.rings = look("blocks", "lean");
// cyber: Light cycle's one unbroken trail, Neon rain's bent tube, Test chamber's seamed panel strips,
// Eighty-eight's stamped steel, Trash planet's engraving
sets.circuit = look("blocks", "trace");
sets.neon = look("blocks", "outline");
sets.lab = look("blocks", "seam");
sets.flux = look("blocks", "chamfer");
sets.scrap = look("blocks", "hatch");
// space: Hyperspace's twinkling stars, Dark side's blades, Final frontier's soft console, Towel day's
// cross-stitch, Police box's window panes
sets.twinkle = look("blocks", "diamond");
sets.saber = look("blocks", "blade");
sets.console = look("blocks", "bead");
sets.guide = look("blocks", "stitch");
sets.pane = look("blocks", "pane");
// spooky: The other side's string of bulbs, Woe's lace, Ghost tour's soft puffs, Slime green's drips,
// Damn fine coffee's lattice crust
sets.bulbs = look("blocks", "bulb");
sets.lace = look("blocks", "lace");
sets.puff = look("blocks", "puff");
sets.slime = look("blocks", "drip");
sets.lattice = look("blocks", "lattice");
// fantasy: Great hall's broad-nib strokes, Dungeon potions' bubbles, Second breakfast's round tiles, Spice
// harvest's sand, Hero of the wilds' leaves
sets.nib = look("blocks", "nib");
sets.bubble = look("blocks", "bubble");
sets.round = look("blocks", "round");
sets.grain = look("blocks", "grain");
sets.leaf = look("blocks", "leaf");
// hand-painted nature: Spirit bathhouse's brush strokes, Forest spirit's raindrops, Island life's pebbles,
// Valley farm's tilled rows, Island park's amber facets
sets.brush = look("blocks", "brush");
sets.droplet = look("blocks", "droplet");
sets.pebble = look("blocks", "pebble");
sets.patch = look("blocks", "patch");
sets.facet = look("blocks", "facet");
// sea & snow: Cursed rum's rope strands, Reef swim's coral, Wayfinder's waves, Let it snow's snowflakes
sets.rope = look("blocks", "rope");
sets.coral = look("blocks", "polyp");
sets.wave = look("blocks", "wave");
sets.flake = look("blocks", "flake");
// tv rooms: Donut town's sprinkles, Orange couch's coffee beans, Paper company's staples, Dream house's hearts
sets.sprinkle = look("blocks", "sprinkle");
sets.bean = look("blocks", "bean");
sets.staple = look("blocks", "staple");
sets.heart = look("blocks", "heart");
// animated features: Pride rock's grass tufts, Space ranger's toy studs, Balloon house's balloons, Little chef's piping
sets.tuft = look("blocks", "tuft");
sets.stud = look("blocks", "stud");
sets.bauble = look("blocks", "bauble");
sets.piping = look("blocks", "piping");

// render styles. smooth: drawn antialiased at any scale; stroke: outline width in cells; fine: too fine to read small
// (under 45 % of the solid cells' ink at 20 px; dev/coverage-check.sh measures it)
// (heavy() has them drawn fattened at bar size).
var styles = {
    cell: { smooth: false }, // a hard square per cell (Falling blocks)
    scan: { smooth: false, fine: true }, // half-height rows: a raster (Green rain)
    tile: { smooth: false }, // squares with a grout gap: mosaic, panels
    voxel: { smooth: false }, // squares with a shaded side dropped behind: a cube in the world
    dither: { smooth: false, fine: true }, // solid edge, a checkered inside: halftone, sand
    dot: { smooth: true, fine: true }, // a round dot per cell: LEDs, pellets, beads
    bead: { smooth: true }, // each row of cells one pill: soft, cartoon
    stitch: { smooth: true, fine: true }, // a cross per cell: cross-stitch on cloth
    diamond: { smooth: true, fine: true }, // a diamond per cell: frost, gems
    trace: { smooth: true, fine: true, stroke: 0.42 }, // one line through the cell centres: a light trail, a wire
    outline: { smooth: true, fine: true, stroke: 0.3 }, // the drawing's outline only: a neon tube
    hatch: { smooth: true, fine: true, stroke: 0.16 }, // outline and diagonal hatching: an engraving
    drip: { smooth: true }, // pills that drip below their lowest cells: slime, wax, paint
    lean: { smooth: true, fine: true }, // each row a parallelogram leaning forward: speed
    seam: { smooth: false, fine: true }, // each row a strip with a seam above and below: wall panels
    chamfer: { smooth: true }, // each run a bar with its corners cut off: stamped metal
    blade: { smooth: true, fine: true }, // each run a thin bar with round ends: a lit blade
    pane: { smooth: true, fine: true, stroke: 0.16 }, // each cell a small framed window pane
    bulb: { smooth: true, fine: true }, // a dot per cell, big and small by turns: a string of lights
    lace: { smooth: true, fine: true, stroke: 0.2 }, // a ring per cell: lace, a doily
    puff: { smooth: true }, // overlapping round cells: smoke, a soft ghostly mass
    lattice: { smooth: true, fine: true }, // strips woven across and down: a pie's lattice crust
    nib: { smooth: true, fine: true }, // each run a stroke of a broad nib, its ends cut on the slant: calligraphy
    bubble: { smooth: true, fine: true }, // a round bubble per cell with a glint cut out of it
    round: { smooth: true }, // a soft rounded square per cell: cosy, carved wood
    grain: { smooth: true, fine: true }, // each cell a few grains with gaps between: sand
    leaf: { smooth: true, fine: true }, // each run a leaf, pointed at both ends
    brush: { smooth: true, fine: true }, // each run a brush stroke: full at its start, tapering off to a point
    droplet: { smooth: true, fine: true }, // a raindrop per cell, its point up
    pebble: { smooth: true, fine: true }, // a flat oval per cell: a pebble, a shell
    patch: { smooth: false }, // a square per cell with darker soil along its foot: tilled ground
    facet: { smooth: true }, // an eight-sided chip per cell: a cut stone, amber
    rope: { smooth: true, fine: true }, // each cell a slanted strand, so a run twists like rope
    polyp: { smooth: true, fine: true }, // a round polyp per cell, joined to its neighbours by short stalks: coral
    wave: { smooth: true, fine: true, stroke: 0.3 }, // each run one wavy line: the sea
    flake: { smooth: true, fine: true, stroke: 0.14 }, // a six-armed star per cell: snow
    sprinkle: { smooth: true, fine: true }, // a short sprinkle per cell, tipped one way or the other
    bean: { smooth: true }, // a coffee bean per cell: two halves with the crease between
    staple: { smooth: false, fine: true }, // each run a staple: a bar with a leg bent down at each end
    heart: { smooth: true, fine: true }, // a small heart per cell
    tuft: { smooth: true, fine: true, stroke: 0.2 }, // three blades of grass per cell, fanned upward
    stud: { smooth: true }, // a rounded plastic square per cell with a glint: a toy
    bauble: { smooth: true, fine: true }, // a balloon per cell, taller than wide, its knot below
    piping: { smooth: true, fine: true } // a piped rosette per cell: an eight-pointed star of cream
};

// ---- painted props: a prop drawn in its own colours as crisp cells (the bar's workspace markers), from its plain
// drawing and a short spec: c the body, o an outline on the cells at its edge, t [rows, colour] a band from the top
// (a donut's frosting, a cherry's stalk), d colours sprinkled over the band (or the body), h one lit cell top left,
// b [from row, [[x0, x1, colour]…]] columns in colours of their own (a string of fairy lights).
// paintLayers(name) splits it into one-colour drawings (set "paint") that PixelGlyph stacks.
var paints = {
    prop_donut: { c: "#d8a060", t: [4, "#f27fb2"], d: ["#3f8fe0", "#f2d13a", "#5cc25c", "#ffffff"] },
    prop_coin: { c: "#f2c230", o: "#a8740c", h: "#fff2b0" },
    prop_emerald: { c: "#2fbf5f", o: "#0f6e30", h: "#b8ffd4" },
    prop_grass: { c: "#8a5a30", t: [2, "#5ab040"], d: ["#6c4420"] },
    prop_ball: { c: "#f4f4f4", t: [4, "#e23a3a"], o: "#24242a" },
    prop_cherry: { c: "#d4223a", t: [3, "#3f9a3f"], h: "#ffb0b8" },
    prop_ring: { c: "#f2c21e", o: "#a07000", h: "#fff2a0" },
    prop_disc: { c: "#3fe2ff", o: "#0f6a86" },
    prop_origami: { c: "#f2f0e2", o: "#8c8a78" },
    prop_ccube: { c: "#c4ccd4", o: "#5c646c", d: ["#f070b0"] },
    prop_flux: { c: "#c8ccd4", o: "#5a5e66", d: ["#ffd23c"] },
    prop_sprout: { c: "#52c252", o: "#1f6e1f" },
    prop_xwing: { c: "#dcdce4", o: "#6c6c7c", d: ["#e24040"] },
    prop_tie: { c: "#767e8e", o: "#2c2c3a" },
    prop_communicator: { c: "#e2c25e", o: "#7c5c1c" },
    prop_towel: { c: "#4a8fd2", t: [2, "#f2f2f2"] },
    prop_policebox: { c: "#1f4fa0", t: [2, "#121a26"], h: "#f2f2f2" },
    prop_waffle: { c: "#e2a24e", o: "#8c4c1c" },
    prop_lights: { c: "#3c5c34", b: [3, [[0, 3, "#ff5a4a"], [4, 7, "#ffd23c"], [8, 11, "#5ce26a"]]] },
    prop_bossmug: { c: "#f6f6f2", t: [2, "#2c2c30"], o: "#4c4c54" },
    prop_cello: { c: "#a2521e", o: "#4c1e0c" },
    prop_wisp: { c: "#a8f2e2", o: "#3c9c8c" },
    prop_slime: { c: "#82e23e", o: "#2c7c0c" },
    prop_pie: { c: "#c21e32", t: [3, "#e2b06e"] },
    prop_goblet: { c: "#e2c24e", o: "#7c5c0c" },
    prop_flask: { c: "#3ec270", t: [3, "#d2e2ea"] },
    prop_door: { c: "#3e9e3e", o: "#1c4c1c", d: ["#f2c230"] },
    prop_spice: { c: "#f2902e", o: "#8c4c0c" },
    prop_rupee: { c: "#2ec24e", o: "#0c6a1e", h: "#c2ffd2" },
    prop_token: { c: "#e2b23e", o: "#7c5c0c" },
    prop_acorn: { c: "#c28040", t: [3, "#7a4e2c"] },
    prop_bellbag: { c: "#e2d292", o: "#7c6040", d: ["#f2c230"] },
    prop_parsnip: { c: "#f2e2b2", t: [2, "#4ea040"] },
    prop_amber: { c: "#f2a21e", o: "#8c4c0c", d: ["#4c2c0c"] },
    prop_fish: { c: "#f2701e", o: "#7c2c0c", d: ["#ffffff"] },
    prop_spiral: { c: "#3ea262", o: "#0c5230" },
    prop_snow: { c: "#e2f4ff", o: "#5c8cc2" },
    prop_bigmug: { c: "#e2702e", o: "#7c2c0c" },
    prop_stapler: { c: "#c22e2e", o: "#5c0c0c" },
    prop_ream: { c: "#f4f2ea", t: [2, "#c23030"], o: "#6c6a60" },
    prop_heel: { c: "#f25ea2", o: "#8c1e52" },
    prop_paw: { c: "#c2803e", o: "#6c3c0c" },
    prop_rocket: { c: "#e2e2ea", t: [2, "#e24040"], o: "#5c5c6c" },
    prop_balloon: { c: "#e2403e", o: "#7c0c0c", h: "#ffb2b2" },
    prop_cheese: { c: "#f2d23e", o: "#a2820c", d: ["#c2a21e"] },
    prop_pill: { c: "#e23a3a", h: "#ffb2a2" }
};
sets.paint = { grid: 8, g: {}, render: "cell" };
var painted = {};
function paintLayers(name) {
    if (name in painted)
        return painted[name];
    var sp = paints[name], r = rows("blocks", name);
    if (!sp || !r)
        return painted[name] = [];
    var on = function (x, y) { return y >= 0 && y < r.length && x >= 0 && x < r[y].length && r[y][x] === "#"; };
    var layer = {}, order = [], put = function (col, x, y) {
        if (!layer[col]) { layer[col] = r.map(function (row) { return row.replace(/./g, "."); }); order.push(col); }
        layer[col][y] = layer[col][y].slice(0, x) + "#" + layer[col][y].slice(x + 1);
    };
    var dot = 0, lit = false;
    for (var y = 0; y < r.length; y++)
        for (var x = 0; x < r[y].length; x++) {
            if (!on(x, y)) continue;
            var edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
            var band = sp.t && y < sp.t[0];
            var col = sp.o && edge ? sp.o : band ? sp.t[1] : sp.c;
            if (sp.b && y >= sp.b[0]) // b [from row, [x0, x1, colour]…]: columns in their own colours, a string of bulbs
                for (var bi = 0; bi < sp.b[1].length; bi++)
                    if (x >= sp.b[1][bi][0] && x <= sp.b[1][bi][1]) col = sp.b[1][bi][2];
            if (!edge && sp.h && !lit) { col = sp.h; lit = true; }
            else if (!edge && sp.d && (band || !sp.t) && (x * 3 + y * 5) % 4 === 0) col = sp.d[dot++ % sp.d.length];
            put(edge ? "edge " + col : col, x, y); // the silhouette is its own layer: PropPip inks it where it would vanish
        }
    return painted[name] = order.map(function (col, i) {
        var n = name + "/" + i;
        sets.paint.g[n] = layer[col].join(" ");
        return { name: n, color: col.replace("edge ", ""), edge: col.indexOf("edge ") === 0 };
    });
}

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
// A style of fine lines, dots or stitches turns to dust at about 26 px and under (the bar's icons and props): there
// PixelGlyph draws it heavy, every fill outlined in its own colour and every line near twice as thick, so the glyph
// reads and keeps the world's shape (droplets stay droplets, staples stay staples).
function heavy(set, px) {
    var st = styles[(sets[set] && sets[set].render) || "cell"];
    return !!(st && st.fine && px <= 26); // 26: the bar's battery
}
function style(set) {
    return styles[(sets[set] && sets[set].render) || "cell"];
}
function f(n) { // short numbers in paths
    return Math.round(n * 1000) / 1000;
}
function rect(x, y, w, h) {
    return "M" + f(x) + " " + f(y) + "H" + f(x + w) + "V" + f(y + h) + "H" + f(x) + "Z";
}
function pill(x, y, w, h) { // a rectangle with fully round ends
    var r = Math.min(w, h) / 2;
    return "M" + f(x + r) + " " + f(y) + "H" + f(x + w - r) + "A" + f(r) + " " + f(r) + " 0 0 1 " + f(x + w - r) + " " + f(y + h)
        + "H" + f(x + r) + "A" + f(r) + " " + f(r) + " 0 0 1 " + f(x + r) + " " + f(y) + "Z";
}
function quad(a) { // polygon from [x0,y0,x1,y1,...]
    var p = "M" + f(a[0]) + " " + f(a[1]);
    for (var i = 2; i < a.length; i += 2)
        p += "L" + f(a[i]) + " " + f(a[i + 1]);
    return p + "Z";
}
function line(x0, y0, x1, y1) {
    return "M" + f(x0) + " " + f(y0) + "L" + f(x1) + " " + f(y1);
}

// { fill, stroke, shade, w, h, smooth, sw } in cells, or null when the set has no such glyph
function shape(set, name, heavy) {
    var key = set + "/" + name + (heavy ? "/heavy" : "");
    if (key in cache)
        return cache[key];
    var r = rows(set, name), out = null;
    if (r) {
        var kind = (sets[set].render) || "cell", st = styles[kind];
        var w = 0, x, y;
        for (y = 0; y < r.length; y++)
            w = Math.max(w, r[y].length);
        var on = function (x, y) { return y >= 0 && y < r.length && x >= 0 && x < r[y].length && r[y][x] === "#"; };
        var fill = "", stroke = "", shade = "";
        // horizontal runs of lit cells
        var runs = [];
        for (y = 0; y < r.length; y++)
            for (x = 0; x < r[y].length; x++) {
                if (!on(x, y))
                    continue;
                var x0 = x;
                while (on(x, y))
                    x++;
                runs.push([x0, y, x - x0]);
            }
        var each = function (cb) {
            for (var yy = 0; yy < r.length; yy++)
                for (var xx = 0; xx < r[yy].length; xx++)
                    if (on(xx, yy))
                        cb(xx, yy);
        };
        if (kind === "cell" || kind === "scan" || kind === "voxel")
            runs.forEach(function (u) {
                fill += rect(u[0], u[1], u[2], kind === "scan" ? 0.5 : 1);
                if (kind === "voxel")
                    shade += rect(u[0] + 0.4, u[1] + 0.4, u[2], 1);
            });
        else if (kind === "lean") {
            var sl = function (yy) { return (r.length - yy) * 0.22; }; // the top leans furthest right
            runs.forEach(function (u) { fill += quad([u[0] + sl(u[1]), u[1], u[0] + u[2] + sl(u[1]), u[1], u[0] + u[2] + sl(u[1] + 1), u[1] + 1, u[0] + sl(u[1] + 1), u[1] + 1]); });
            w += r.length * 0.22;
        } else if (kind === "seam")
            runs.forEach(function (u) { fill += rect(u[0], u[1] + 0.125, u[2], 0.75); });
        else if (kind === "chamfer")
            runs.forEach(function (u) {
                var x0 = u[0] + 0.04, x1 = u[0] + u[2] - 0.04, y0 = u[1] + 0.04, y1 = u[1] + 0.96, c = 0.26;
                fill += quad([x0 + c, y0, x1 - c, y0, x1, y0 + c, x1, y1 - c, x1 - c, y1, x0 + c, y1, x0, y1 - c, x0, y0 + c]);
            });
        else if (kind === "blade")
            runs.forEach(function (u) { fill += pill(u[0] + 0.02, u[1] + 0.2, u[2] - 0.04, 0.6); });
        else if (kind === "pane")
            each(function (x, y) {
                stroke += "M" + f(x + 0.14) + " " + f(y + 0.14) + "H" + f(x + 0.86) + "V" + f(y + 0.86) + "H" + f(x + 0.14) + "Z";
                fill += rect(x + 0.34, y + 0.34, 0.32, 0.32);
            });
        else if (kind === "bulb")
            each(function (x, y) { var r = (x + y) % 2 ? 0.3 : 0.44; fill += pill(x + 0.5 - r, y + 0.5 - r, 2 * r, 2 * r); });
        else if (kind === "lace")
            each(function (x, y) {
                stroke += "M" + f(x + 0.85) + " " + f(y + 0.5) + "A0.35 0.35 0 1 1 " + f(x + 0.15) + " " + f(y + 0.5) + "A0.35 0.35 0 1 1 " + f(x + 0.85) + " " + f(y + 0.5) + "Z";
            });
        else if (kind === "puff")
            each(function (x, y) { fill += pill(x - 0.12, y - 0.12, 1.24, 1.24); });
        else if (kind === "lattice")
            each(function (x, y) {
                fill += rect(x, y + 0.3, on(x + 1, y) ? 1 : 0.7, 0.4);
                if (on(x, y + 1) || !on(x - 1, y) && !on(x + 1, y))
                    fill += rect(x + 0.3, y, 0.4, 1);
            });
        else if (kind === "nib")
            runs.forEach(function (u) { fill += quad([u[0], u[1] + 0.95, u[0] + 0.38, u[1] + 0.05, u[0] + u[2], u[1] + 0.05, u[0] + u[2] - 0.38, u[1] + 0.95]); });
        else if (kind === "bubble")
            each(function (x, y) {
                fill += pill(x + 0.08, y + 0.08, 0.84, 0.84);
                var gx = x + 0.36, gy = y + 0.36, g = 0.12; // the glint, wound the other way so it cuts a hole
                fill += "M" + f(gx + g) + " " + f(gy) + "A" + g + " " + g + " 0 1 0 " + f(gx - g) + " " + f(gy) + "A" + g + " " + g + " 0 1 0 " + f(gx + g) + " " + f(gy) + "Z";
            });
        else if (kind === "round")
            each(function (x, y) {
                var a = x + 0.05, b = y + 0.05, s = 0.9, r = 0.3;
                fill += "M" + f(a + r) + " " + f(b) + "H" + f(a + s - r) + "A" + r + " " + r + " 0 0 1 " + f(a + s) + " " + f(b + r) + "V" + f(b + s - r)
                    + "A" + r + " " + r + " 0 0 1 " + f(a + s - r) + " " + f(b + s) + "H" + f(a + r) + "A" + r + " " + r + " 0 0 1 " + f(a) + " " + f(b + s - r)
                    + "V" + f(b + r) + "A" + r + " " + r + " 0 0 1 " + f(a + r) + " " + f(b) + "Z";
            });
        else if (kind === "grain")
            each(function (x, y) {
                var miss = (x * 7 + y * 3) % 4; // one grain of the four missing, a different one cell to cell
                [[0.06, 0.06], [0.54, 0.06], [0.06, 0.54], [0.54, 0.54]].forEach(function (q, i) { if (i !== miss) fill += rect(x + q[0], y + q[1], 0.4, 0.4); });
            });
        else if (kind === "leaf")
            runs.forEach(function (u) {
                var x0 = u[0] + 0.02, x1 = u[0] + u[2] - 0.02, m = (x0 + x1) / 2, y = u[1];
                fill += "M" + f(x0) + " " + f(y + 0.5) + "Q" + f(m) + " " + f(y - 0.25) + " " + f(x1) + " " + f(y + 0.5) + "Q" + f(m) + " " + f(y + 1.25) + " " + f(x0) + " " + f(y + 0.5) + "Z";
            });
        else if (kind === "brush")
            runs.forEach(function (u) {
                var x0 = u[0] + 0.02, x1 = u[0] + u[2], y = u[1];
                fill += "M" + f(x0 + 0.3) + " " + f(y + 0.06) + "L" + f(x1) + " " + f(y + 0.4) + "L" + f(x1) + " " + f(y + 0.6) + "L" + f(x0 + 0.3) + " " + f(y + 0.94)
                    + "A0.44 0.44 0 0 1 " + f(x0 + 0.3) + " " + f(y + 0.06) + "Z";
            });
        else if (kind === "droplet")
            each(function (x, y) {
                fill += "M" + f(x + 0.5) + " " + f(y + 0.02) + "L" + f(x + 0.86) + " " + f(y + 0.56) + "A0.36 0.36 0 1 1 " + f(x + 0.14) + " " + f(y + 0.56) + "Z";
            });
        else if (kind === "pebble")
            each(function (x, y) {
                fill += "M" + f(x + 0.04) + " " + f(y + 0.5) + "A0.46 0.38 0 1 1 " + f(x + 0.96) + " " + f(y + 0.5) + "A0.46 0.38 0 1 1 " + f(x + 0.04) + " " + f(y + 0.5) + "Z";
            });
        else if (kind === "patch")
            each(function (x, y) {
                fill += rect(x + 0.06, y + 0.06, 0.88, 0.88);
                if (!on(x, y + 1))
                    shade += rect(x + 0.06, y + 0.94, 0.88, 0.3);
            });
        else if (kind === "facet")
            each(function (x, y) {
                var a = x + 0.05, b = y + 0.05, s = 0.9, c = 0.27;
                fill += quad([a + c, b, a + s - c, b, a + s, b + c, a + s, b + s - c, a + s - c, b + s, a + c, b + s, a, b + s - c, a, b + c]);
            });
        else if (kind === "rope")
            each(function (x, y) { fill += quad([x - 0.08, y + 0.92, x + 0.42, y + 0.08, x + 1.08, y + 0.08, x + 0.58, y + 0.92]); });
        else if (kind === "polyp")
            each(function (x, y) {
                fill += pill(x + 0.14, y + 0.14, 0.72, 0.72);
                if (on(x + 1, y)) fill += rect(x + 0.5, y + 0.32, 1, 0.36);
                if (on(x, y + 1)) fill += rect(x + 0.32, y + 0.5, 0.36, 1);
            });
        else if (kind === "wave")
            runs.forEach(function (u) {
                stroke += "M" + f(u[0]) + " " + f(u[1] + 0.5);
                for (var k = 0; k < u[2]; k++) // a crest and a trough a cell
                    stroke += "q0.25 -0.4 0.5 0t0.5 0";
            });
        else if (kind === "flake")
            each(function (x, y) {
                var cx = x + 0.5, cy = y + 0.5;
                stroke += line(cx - 0.42, cy, cx + 0.42, cy) + line(cx - 0.21, cy - 0.36, cx + 0.21, cy + 0.36) + line(cx - 0.21, cy + 0.36, cx + 0.21, cy - 0.36);
            });
        else if (kind === "sprinkle")
            each(function (x, y) {
                var a = ((x + y) % 2 ? 35 : -35) * Math.PI / 180, cx = x + 0.5, cy = y + 0.5, l = 0.44, w = 0.15;
                var dx = Math.cos(a), dy = Math.sin(a);
                fill += quad([cx - dx * l - dy * w, cy - dy * l + dx * w, cx + dx * l - dy * w, cy + dy * l + dx * w,
                              cx + dx * l + dy * w, cy + dy * l - dx * w, cx - dx * l + dy * w, cy - dy * l - dx * w]);
            });
        else if (kind === "bean")
            each(function (x, y) { fill += pill(x + 0.08, y + 0.1, 0.38, 0.8) + pill(x + 0.54, y + 0.1, 0.38, 0.8); });
        else if (kind === "staple" && heavy) // small, a staple's legs read as comb teeth: only its bars, a stapled stack's edges
            runs.forEach(function (u) { fill += rect(u[0], u[1] + 0.2, u[2], 0.5); });
        else if (kind === "staple")
            runs.forEach(function (u) {
                fill += rect(u[0], u[1] + 0.25, u[2], 0.25);
                fill += rect(u[0], u[1] + 0.25, 0.25, 0.6) + rect(u[0] + u[2] - 0.25, u[1] + 0.25, 0.25, 0.6);
            });
        else if (kind === "heart")
            each(function (x, y) {
                fill += "M" + f(x + 0.5) + " " + f(y + 0.92) + "L" + f(x + 0.06) + " " + f(y + 0.44) + "A0.22 0.22 0 0 1 " + f(x + 0.5) + " " + f(y + 0.24)
                    + "A0.22 0.22 0 0 1 " + f(x + 0.94) + " " + f(y + 0.44) + "Z";
            });
        else if (kind === "tuft")
            each(function (x, y) {
                stroke += line(x + 0.5, y + 0.95, x + 0.5, y + 0.05) + line(x + 0.5, y + 0.95, x + 0.12, y + 0.25) + line(x + 0.5, y + 0.95, x + 0.88, y + 0.25);
            });
        else if (kind === "stud")
            each(function (x, y) {
                var a = x + 0.05, b = y + 0.05, s = 0.9, r = 0.22;
                fill += "M" + f(a + r) + " " + f(b) + "H" + f(a + s - r) + "A" + r + " " + r + " 0 0 1 " + f(a + s) + " " + f(b + r) + "V" + f(b + s - r)
                    + "A" + r + " " + r + " 0 0 1 " + f(a + s - r) + " " + f(b + s) + "H" + f(a + r) + "A" + r + " " + r + " 0 0 1 " + f(a) + " " + f(b + s - r)
                    + "V" + f(b + r) + "A" + r + " " + r + " 0 0 1 " + f(a + r) + " " + f(b) + "Z";
                var g = 0.1, gx = x + 0.32, gy = y + 0.32; // the glint, wound the other way so it cuts through
                fill += "M" + f(gx + g) + " " + f(gy) + "A" + g + " " + g + " 0 1 0 " + f(gx - g) + " " + f(gy) + "A" + g + " " + g + " 0 1 0 " + f(gx + g) + " " + f(gy) + "Z";
            });
        else if (kind === "bauble")
            each(function (x, y) {
                fill += "M" + f(x + 0.5) + " " + f(y + 0.02) + "A0.36 0.42 0 1 1 " + f(x + 0.5) + " " + f(y + 0.86) + "A0.36 0.42 0 1 1 " + f(x + 0.5) + " " + f(y + 0.02) + "Z";
                fill += quad([x + 0.42, y + 0.98, x + 0.5, y + 0.84, x + 0.58, y + 0.98]);
            });
        else if (kind === "piping")
            each(function (x, y) {
                var pts = [];
                for (var k = 0; k < 16; k++) {
                    var a = k * Math.PI / 8, rr = k % 2 ? 0.3 : 0.48;
                    pts.push(x + 0.5 + Math.cos(a) * rr, y + 0.5 + Math.sin(a) * rr);
                }
                fill += quad(pts);
            });
        else if (kind === "tile")
            each(function (x, y) { fill += rect(x + 0.08, y + 0.08, 0.84, 0.84); });
        else if (kind === "dither")
            each(function (x, y) {
                var edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
                if (edge || (x + y) % 2 === 0)
                    fill += rect(x, y, 1, 1);
            });
        else if (kind === "dot")
            each(function (x, y) { fill += pill(x + 0.09, y + 0.09, 0.82, 0.82); });
        else if (kind === "bead" || kind === "drip") {
            runs.forEach(function (u) { fill += pill(u[0] + 0.06, u[1] + 0.04, u[2] - 0.12, 0.92); });
            // rows join: a bridge wherever a cell has one below it, so the pills read as one soft mass
            each(function (x, y) { if (on(x, y + 1)) fill += rect(x + 0.06, y + 0.5, 0.88, 1); });
            if (kind === "drip") // a drip under every other bottom cell
                each(function (x, y) { if (!on(x, y + 1) && (x * 5 + y) % 3 === 0) fill += pill(x + 0.28, y + 0.5, 0.44, 1.15); });
        } else if (kind === "stitch")
            each(function (x, y) {
                fill += quad([x + 0.1, y + 0.26, x + 0.26, y + 0.1, x + 0.9, y + 0.74, x + 0.74, y + 0.9]);
                fill += quad([x + 0.74, y + 0.1, x + 0.9, y + 0.26, x + 0.26, y + 0.9, x + 0.1, y + 0.74]);
            });
        else if (kind === "diamond")
            each(function (x, y) { fill += quad([x + 0.5, y - 0.02, x + 1.02, y + 0.5, x + 0.5, y + 1.02, x - 0.02, y + 0.5]); });
        else if (kind === "trace")
            each(function (x, y) {
                var cx = x + 0.5, cy = y + 0.5, lone = true;
                if (on(x + 1, y)) { stroke += line(cx, cy, cx + 1, cy); lone = false; }
                if (on(x, y + 1)) { stroke += line(cx, cy, cx, cy + 1); lone = false; }
                if (on(x + 1, y + 1) && !on(x + 1, y) && !on(x, y + 1)) { stroke += line(cx, cy, cx + 1, cy + 1); lone = false; }
                if (on(x - 1, y + 1) && !on(x - 1, y) && !on(x, y + 1)) { stroke += line(cx, cy, cx - 1, cy + 1); lone = false; }
                if (lone && !on(x - 1, y) && !on(x, y - 1) && !on(x - 1, y - 1) && !on(x + 1, y - 1))
                    stroke += line(cx - 0.01, cy, cx + 0.01, cy); // a lone cell: a dot
            });
        if (kind === "outline" || kind === "hatch")
            // every edge between a lit and an unlit cell, joined into runs along each grid line
            for (y = 0; y <= r.length; y++)
                for (x = 0; x <= w; x++) {
                    if (on(x, y) !== on(x, y - 1)) { // a horizontal edge at the top of cell (x, y)
                        var x1 = x;
                        while (x1 <= w && on(x1, y) !== on(x1, y - 1) && on(x1, y) === on(x, y))
                            x1++;
                        stroke += line(x, y, x1, y);
                        x = x1 - 1;
                    }
                }
        if (kind === "outline" || kind === "hatch")
            for (x = 0; x <= w; x++)
                for (y = 0; y <= r.length; y++) {
                    if (on(x, y) !== on(x - 1, y)) {
                        var y1 = y;
                        while (y1 <= r.length && on(x, y1) !== on(x - 1, y1) && on(x, y1) === on(x, y))
                            y1++;
                        stroke += line(x, y, x, y1);
                        y = y1 - 1;
                    }
                }
        if (kind === "hatch") // a thin diagonal across every lit cell; neighbours line up into long strokes
            each(function (x, y) { fill += quad([x, y + 0.88, x + 0.88, y, x + 1, y + 0.12, x + 0.12, y + 1]); });
        out = { fill: fill, stroke: stroke, shade: shade, w: w, h: r.length, smooth: st.smooth, sw: st.stroke || 0 };
        out.path = fill; // the plain silhouette, for writers that only take one path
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
// the kinds AppIcon draws as the world's own tile; the rest keep the app's own icon inside the world's frame
var drawnKinds = ["terminal", "files", "editor", "settings"];
function appKind(name) {
    for (var i = 0; i < apps.length; i++)
        if (apps[i][1].test(name || ""))
            return apps[i][0];
    return "";
}
