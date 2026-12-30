.pragma library
.import "Pixel.js" as Pixel

// The pixel family: the arcade looks whose type is already pixel type, by their Themes.js glyphs:
//   "blocks" Falling blocks, "voxel" Blocks, "maze" Power pellet, "rain" Green rain, "mercy" Determination drip.
// They keep Pocket's hand (Pixel.js): its rule, and every mark it draws by hand (Wi-Fi, volume, the bell, the power
// menu...), unchanged, and the shared skeletons in its pen;
// their props are their own sprites, drawn here on the same grids and by the same rule (a 12 cell sprite, 2 units a
// cell, its own 8 cell sprite for 16 px; square corners, whole-cell stairs, solid where a gauge fills). WorldGlyph's
// circuit engine draws them. A gauge a look leaves out is the family's own chip, memory stick, flame or drive.
var rule = Pixel.rule;
var bits = Pixel.bits;

// a sprite in its look's colours, from rows of cells in letters: pal names each letter's colour and switches ("#hex e x
// l"): e, its layer keeps its contrast on the bar (the edge, Theme.standOff); x, a detail cut out of the one-colour
// sprite; l, the level. The one-colour sprite (fill, level) is every other lit cell, for the places drawn in the ink; paint
// is one layer a colour, as Glyphs.paintLayers stacks them; s, the 8 cell sprite the same way
function paint(rows, small, pal) {
    function one(g) {
        var flag = function (ch, f) { return (pal[ch] || "").split(" ").indexOf(f) > 0; };
        var mono = g.map(function (r) {
            return r.replace(/./g, function (ch) { return !pal[ch] || flag(ch, "x") ? "." : flag(ch, "l") ? "o" : "#"; });
        });
        var out = bits(mono);
        out.paint = Object.keys(pal).map(function (ch) { return [Pixel.runs(g, ch), pal[ch].split(" ")[0], flag(ch, "e")]; }).filter(function (l) { return l[0]; });
        return out;
    }
    var out = one(rows);
    out.s = one(small);
    return out;
}

// Pocket's marks: every drawing of Pixel.js that is not one of the handheld's own things
var marks = {};
for (var n in Pixel.drawings)
    if (!/^prop_/.test(n) && ["memory", "memory_alt", "hard_drive"].indexOf(n) < 0)
        marks[n] = Pixel.drawings[n];

// the family's gauges: a chip on its pins, a memory stick (its chips, its pins and their notch), a flame (Pocket's,
// burning up) and a hard drive (its platter and hub, the light); the club's jar and tin are Pocket's too
var gauges = {
    prop_chip: bits(["....#..#....", "....#..#....", "..########..", "..#oooooo#..", "###oooooo###", "..#oooooo#..", "..#oooooo#..", "###oooooo###", "..#oooooo#..", "..########..", "....#..#....", "....#..#...."],
        ["..#..#..", ".######.", "##oooo##", ".#oooo#.", ".#oooo#.", "##oooo##", ".######.", "..#..#.."]),
    prop_ram: bits(["............", "............", "############", "#..........#", "#.##.##.##.#", "#.##.##.##.#", "#.##.##.##.#", "#..........#", "############", "#.#.#..#.#.#", "............", "............"],
        ["........", "########", "#......#", "#.#..#.#", "#......#", "########", "#.#..#.#", "........"]),
    prop_flame: Pixel.drawings.prop_flame,
    prop_drive: bits([".##########.", ".#........#.", ".#..####..#.", ".#.#....#.#.", ".#.#.##.#.#.", ".#.#.##.#.#.", ".#.#....#.#.", ".#..####..#.", ".#........#.", ".#.....##.#.", ".#........#.", ".##########."],
        ["########", "#......#", "#.####.#", "#.#..#.#", "#.#..#.#", "#.####.#", "#....#.#", "########"]),
    prop_jar: Pixel.drawings.prop_jar,
    prop_tin: Pixel.drawings.prop_tin
};
// a key (Power pellet's bonus, Green rain's keymaker's): its round bow, the shaft and two teeth
var keyRows = [["............", "............", "..###.......", ".#...#......", "#..#..######", "#..#..######", ".#...#...#.#", "..###....#.#", "............", "............", "............", "............"],
    ["........", ".##.....", "#..#####", "#..#####", ".##..#.#", "........", "........", "........"]];
var key = bits(keyRows[0], keyRows[1]);

// Falling blocks: the pieces, each block a square with its middle cut out (a two-cell solid block at 16 px); the I
// piece stands and fills as the battery; a cleared line flashing is the money
var blocks = {
    prop_tpiece: paint(["............", "............", "............", ".ppppppppp..", ".phdphdphd..", ".pddpddpdd..", "....ppp.....", "....phd.....", "....pdd.....", "............", "............", "............"],
        ["........", "........", ".pppppp.", ".pdpdpd.", "...pp...", "...pd...", "........", "........"],
        { "p": "#a646d6 e", "h": "#dca8f4 x", "d": "#5e1a86" }),
    prop_lpiece: paint(["............", "...ppp......", "...phd......", "...pdd......", "...ppp......", "...phd......", "...pdd......", "...pppppp...", "...phdphd...", "...pddpdd...", "............", "............"],
        ["........", "..pp....", "..pd....", "..pp....", "..pd....", "..pppp..", "..pdpd..", "........"],
        { "p": "#f29a2a e", "h": "#ffd8a8 x", "d": "#a05200" }),
    prop_ipiece: paint(["....ppp.....", "....phd.....", "....pdd.....", "....ppp.....", "....phd.....", "....pdd.....", "....ppp.....", "....phd.....", "....pdd.....", "....ppp.....", "....phd.....", "....pdd....."],
        ["...pp...", "...pd...", "...pp...", "...pd...", "...pp...", "...pd...", "...pp...", "...pd..."],
        { "p": "#3cc8e8 e", "h": "#c0f4ff x", "d": "#0a7490" }),
    prop_spiece: paint(["............", "............", "............", "....pppppp..", "....phdphd..", "....pddpdd..", ".pppppp.....", ".phdphd.....", ".pddpdd.....", "............", "............", "............"],
        ["........", "........", "...pppp.", "...pdpd.", ".pppp...", ".pdpd...", "........", "........"],
        { "p": "#4cc04c e", "h": "#c0f4b8 x", "d": "#1a741a" }),
    prop_opiece: paint(["............", "............", "............", "...pppppp...", "...phdphd...", "...pddpdd...", "...pppppp...", "...phdphd...", "...pddpdd...", "............", "............", "............"],
        ["........", "........", "..pppp..", "..pdpd..", "..pppp..", "..pdpd..", "........", "........"],
        { "p": "#f2d02a e", "h": "#fff6b8 x", "d": "#9a7c00" }),
    prop_line: paint(["............", "............", ".y...yy...y.", "..y..yy..y..", "............", "yyyyyyyyyyyy", "yyyyyyyyyyyy", "............", "..y..yy..y..", ".y...yy...y.", "............", "............"],
        ["........", ".y.yy.y.", "........", "yyyyyyyy", "yyyyyyyy", "........", ".y.yy.y.", "........"],
        { "y": "#f4d040 e" })
};

// Blocks: a grass block seen from its corner, the grass its solid top; a pickaxe and a sword, a bucket filling with
// water, a cut emerald, a chest (its lid's seam and its lock cut out) and a torch
var voxel = {
    prop_grass: paint(["....ggg.....", "..ggggggg...", "ggggggggggg.", "kkgggggggkk.", "kkkkgggkkkk.", "bkbbkbBkBBk.", "bbbbbbBBBBB.", "bbbbbbBBBBB.", "bbbbbbBBBBB.", "bbbbbbBBBBB.", "..bbbbBBB...", "....bbB....."],
        ["..ggg...", "ggggggg.", "kkgggkk.", "bkbbBkB.", "bbbbBBB.", "bbbbBBB.", ".bbbBB..", "..bbB..."],
        { "g": "#7cc850", "k": "#3f8a26 x", "b": "#a06c3c e", "B": "#6a4424 e" }),
    prop_pickaxe: paint(["............", "..mmmmmmm...", ".mmmmmmmmm..", "mm.....mmmm.", "m.....ww.mm.", ".....ww...mm", "....ww....mm", "...ww......m", "..ww.......m", ".ww.........", "ww..........", "............"],
        ["........", ".mmmmm..", "mm..mmm.", "m..ww.mm", "..ww...m", ".ww....m", "ww......", "........"],
        { "m": "#9eb0bc e", "w": "#a0703a e" }),
    prop_sword: paint(["...........m", "..........mm", ".........mm.", "........mm..", ".......mm...", "..gg..mm....", "...ggmm.....", "....gg......", "...wwgg.....", "..ww..gg....", ".ww.........", "gg.........."],
        [".......m", "......mm", ".....mm.", "....mm..", ".g.mm...", "..gg....", ".wwgg...", "gg......"],
        { "m": "#c4d2dc e", "g": "#e0b040 e", "w": "#8a5a30 e" }),
    prop_bucket: paint(["............", "...mmmmmm...", "..m......m..", ".mmmmmmmmmm.", ".mwwwwwwwwm.", ".mwwwwwwwwm.", "..mwwwwwwm..", "..mwwwwwwm..", "..mwwwwwwm..", "...mwwwwm...", "...mmmmmm...", "............"],
        ["..mmmm..", ".m....m.", "mmmmmmmm", "mwwwwwwm", ".mwwwwm.", ".mwwwwm.", "..mwwm..", "..mmmm.."],
        { "m": "#9eb0bc e", "w": "#4a8ae0 l" }),
    prop_emerald: paint(["............", "............", "...EEeeee...", "..EEeeeeee..", ".EEeeeeeeee.", "eeeeeeeeeeee", ".eeeeeeeeee.", "..eeeeeeee..", "...eeeeee...", "....eeee....", ".....ee.....", "............"],
        ["........", "..EEee..", ".Eeeeee.", "eeeeeeee", ".eeeeee.", "..eeee..", "...ee...", "........"],
        { "e": "#2fbf5f e", "E": "#b8ffd4 x" }),
    prop_chest: paint(["............", "............", "..dddddddd..", ".dwwwwwwwwd.", ".dwwwwwwwwd.", ".dDDDDDDDDd.", ".dwwwyywwwd.", ".dwwwyywwwd.", ".dwwwwwwwwd.", ".dwwwwwwwwd.", ".dddddddddd.", "............"],
        ["........", ".dddddd.", "dwwwwwwd", "dDDDDDDd", "dwwyywwd", "dwwwwwwd", "dddddddd", "........"],
        { "w": "#b06c2c", "d": "#50280c e", "D": "#50280c x", "y": "#f0c040 x" }),
    prop_torch: paint([".....f......", ".....ff.....", "....ffff....", "....fyyf....", "....fyyf....", ".....ww.....", ".....ww.....", ".....ww.....", ".....ww.....", ".....ww.....", ".....ww.....", ".....ww....."],
        ["...f....", "..fff...", "..fyf...", "...ww...", "...ww...", "...ww...", "...ww...", "...ww..."],
        { "f": "#f08a20 e", "y": "#ffe060 x", "w": "#8a5a30 e" }),
    prop_turf: paint(["............", ".gggggggggg.", ".gggggggggg.", ".kkkkkkkkkk.", ".bkbbkbbbkb.", ".bbbbbbbbbb.", ".bbBbbbbbbb.", ".bbbbbbBbbb.", ".bbbbbbbbbb.", ".bBbbbbbbbb.", ".bbbbbbbbBb.", "............"],
        ["gggggggg", "gggggggg", "kkkkkkkk", "bkbbbkbb", "bbbbbbbb", "bbBbbbbb", "bbbbbBbb", "bbbbbbbb"],
        { "g": "#7cc850 e", "k": "#3f8a26 x", "b": "#a06c3c e", "B": "#6a4424" })
};

// Power pellet: the bonus fruit (cherries, a strawberry, an apple) and key, the power pellet that fills, and the
// pellets, money and the workspaces' marks both (dots along the maze)
var maze = {
    prop_cherry: paint([".........gg.", "........gg..", ".......g.g..", "......g..g..", ".....g...g..", "....g...rrr.", "..rrr..rRrrr", ".rRrrr.rrrrr", ".rrrrr.rrrrr", ".rrrrr..rrr.", "..rrr.......", "............"],
        ["......g.", ".....gg.", "....g.g.", "...g..g.", "..g..rrr", ".rrr.rrr", ".rrr..r.", "..r....."],
        { "r": "#d4223a e", "R": "#ff98a8", "g": "#3a9a3a e" }),
    prop_strawberry: paint([".....gg.....", "..ggg..ggg..", ".rrrrrrrrrr.", ".rryrrrryrr.", ".rrrrrrrrrr.", "..rryrrryr..", "..rrrrrrrr..", "...rrryrr...", "...rrrrrr...", "....ryrr....", ".....rr.....", "............"],
        ["...gg...", ".gg..gg.", "rrrrrrrr", "rryrrrrr", ".rrrryr.", "..ryrr..", "..rrrr..", "...rr..."],
        { "r": "#e02838 e", "y": "#f8e070 x", "g": "#3a9a3a e" }),
    prop_apple: paint(["......w.gg..", "......ww....", "..rrr..rrr..", ".rrrrrrrrrr.", ".rRrrrrrrrr.", ".rRrrrrrrrr.", ".rrrrrrrrrr.", ".rrrrrrrrrr.", "..rrrrrrrr..", "..rrrrrrrr..", "...rr..rr...", "............"],
        ["....gg..", "...w....", ".rr.rrr.", "rRrrrrrr", "rRrrrrrr", "rrrrrrrr", ".rrrrrr.", "..r..r.."],
        { "r": "#d4223a e", "R": "#ff98a8", "w": "#6a4020 e", "g": "#3a9a3a e" }),
    prop_key: paint(keyRows[0], keyRows[1], { "#": "#7ac8f0 e" }),
    prop_pearl: bits(["............", "............", "....####....", "...#oooo#...", "..#oooooo#..", "..#oooooo#..", "..#oooooo#..", "..#oooooo#..", "...#oooo#...", "....####....", "............", "............"],
        ["........", "..####..", ".#oooo#.", ".#oooo#.", ".#oooo#.", ".#oooo#.", "..####..", "........"]),
    prop_pellet: bits(["............", "............", "............", "............", ".....##.....", "....####....", "....####....", ".....##.....", "............", "............", "............", "............"],
        ["........", "........", "...##...", "..####..", "..####..", "...##...", "........", "........"])
};

// Green rain: the red pill split in its halves, a phone with its aerial, the pod on its cable filling, a bit of the
// falling code, the spoon, the keymaker's key and the operator's terminal, its prompt
var rain = {
    prop_pill: paint(["............", ".......rrrr.", "......rrrrr.", ".....rrrrrr.", ".....rrrrrr.", "...RR.rrrr..", "..RRRR.rr...", ".RRRRRR.....", ".RRRRRR.....", ".RRRRR......", ".RRRR.......", "............"],
        [".....rr.", "....rrrr", "...rrrrr", "..R.rrr.", ".RRR.r..", "RRRRR...", "RRRR....", ".RR....."],
        { "r": "#e23a3a e", "R": "#b82828 e" }),
    prop_phone: bits(["........#...", "........#...", "...######...", "...#....#...", "...#.##.#...", "...#....#...", "...######...", "...#.#.##...", "...######...", "...#.#.##...", "...######...", "............"],
        ["......#.", "..#####.", "..#...#.", "..#####.", "..#.#.#.", "..#####.", "..#.#.#.", "..#####."]),
    prop_pod: bits([".....##.....", ".....##.....", "....####....", "...#oooo#...", "..#oooooo#..", "..#oooooo#..", "..#oooooo#..", "..#oooooo#..", "..#oooooo#..", "..#oooooo#..", "...#oooo#...", "....####...."],
        ["...##...", "..####..", ".#oooo#.", ".#oooo#.", ".#oooo#.", ".#oooo#.", ".#oooo#.", "..####.."]),
    prop_bit: bits(["............", "...##..###..", "..###..#.#..", "...##..#.#..", "...##..###..", "............", "............", "..###...##..", "..#.#..###..", "..#.#...##..", "..###...##..", "............"],
        ["........", ".##.###.", "..#.#.#.", "..#.###.", "........", ".###.##.", ".#.#..#.", ".###..#."]),
    prop_key: key,
    prop_crt: bits(["............", ".##########.", ".#........#.", ".#.#......#.", ".#..#.....#.", ".#.#..###.#.", ".#........#.", ".##########.", "....####....", "...######...", "............", "............"],
        ["########", "#......#", "#.#....#", "#..#...#", "#.#.##.#", "########", "..####..", "........"]),
    prop_handset: bits(["............", "............", "............", "..########..", ".##########.", "###......###", "####....####", "####....####", ".##......##.", "............", "............", "............"],
        ["........", "........", ".######.", "########", "##....##", "###..###", ".#....#.", "........"])
};

// Determination drip: a spark in the dark, a fallen twig, a heart filling, a lost button, a sign to read and a carton
var mercy = {
    prop_spark: bits(["............", ".....##.....", ".....##.....", "....####....", "...######...", ".##########.", ".##########.", "...######...", "....####....", ".....##.....", ".....##.....", "............"],
        ["...##...", "...##...", "..####..", "########", "########", "..####..", "...##...", "...##..."]),
    prop_twig: bits(["............", ".........##.", "........###.", "..##...###..", "...##.###...", "....####....", "....###.....", "...###......", "..###.......", ".###........", ".##.........", "............"],
        ["......##", "..#..##.", "...###..", "...##...", "..##....", ".##.....", "##......", "........"]),
    prop_heartcell: bits(["............", "..###..###..", ".#ooo##ooo#.", ".#oooooooo#.", ".#oooooooo#.", ".#oooooooo#.", "..#oooooo#..", "...#oooo#...", "....#oo#....", ".....##.....", "............", "............"],
        [".##..##.", "#oo##oo#", "#oooooo#", "#oooooo#", ".#oooo#.", "..#oo#..", "...##...", "........"]),
    prop_button: bits(["............", "...######...", "..########..", ".##########.", ".##########.", ".###.##.###.", ".###.##.###.", ".##########.", ".##########.", "..########..", "...######...", "............"],
        ["..####..", ".######.", "########", "##.##.##", "##.##.##", "########", ".######.", "..####.."]),
    prop_signpost: bits(["............", ".##########.", ".#........#.", ".#.######.#.", ".#........#.", ".#.####...#.", ".#........#.", ".##########.", ".....##.....", ".....##.....", "...######...", "............"],
        ["########", "#......#", "#.####.#", "#......#", "########", "...##...", "...##...", "..####.."]),
    prop_carton: bits(["............", "##........##", ".##......##.", ".##########.", ".#...##...#.", ".#...##...#.", ".#........#.", ".#........#.", ".#........#.", ".##########.", "............", "............"],
        ["#......#", ".#....#.", "########", "#..##..#", "#......#", "#......#", "########", "........"])
};

// one set: Pocket's marks, the family's gauges, the look's own props; Material's CPU, RAM and drive glyphs are the
// gauges the look shows (the same thing gets the same drawing)
function set(own, cpu, disk) {
    var d = {}, k;
    for (k in marks) d[k] = marks[k];
    for (k in gauges) d[k] = gauges[k];
    for (k in own) d[k] = own[k];
    d.memory = d[cpu || "prop_chip"];
    d.memory_alt = d.prop_ram;
    d.hard_drive = d[disk || "prop_drive"];
    return { rule: rule, drawings: d };
}
var sets = { blocks: set(blocks), voxel: set(voxel, "", "prop_chest"), maze: set(maze), rain: set(rain, "prop_crt"), mercy: set(mercy) };
