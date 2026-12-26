.pragma library
.import "Pixel.js" as Pixel

// The pixel family: the arcade looks whose type is already pixel type, by their Themes.js glyphs:
//   "blocks" Falling blocks.
// They keep Pocket's hand (Pixel.js): its rule, and every mark it draws by hand (Wi-Fi, volume, the bell, the power
// menu...), unchanged, and the shared skeletons in its pen;
// their props are their own sprites, drawn here on the same grids and by the same rule (a 12 cell sprite, 2 units a
// cell, its own 8 cell sprite for 16 px; square corners, whole-cell stairs, solid where a gauge fills). WorldGlyph's
// circuit engine draws them. A gauge a look leaves out is the family's own chip, memory stick, flame or drive.
var rule = Pixel.rule;
var bits = Pixel.bits;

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
// Falling blocks: the pieces, each block a square with its middle cut out (a two-cell solid block at 16 px); the I
// piece stands and fills as the battery; a cleared line flashing is the money
var blocks = {
    prop_tpiece: bits(["............", "............", "............", ".#########..", ".#.##.##.#..", ".#########..", "....###.....", "....#.#.....", "....###.....", "............", "............", "............"],
        ["........", "........", ".######.", ".######.", "...##...", "...##...", "........", "........"]),
    prop_lpiece: bits(["............", "............", "...###......", "...#.#......", "...###......", "...###......", "...#.#......", "...###......", "...######...", "...#.##.#...", "...######...", "............"],
        ["........", "..##....", "..##....", "..##....", "..##....", "..####..", "..####..", "........"]),
    prop_ipiece: bits(["....###.....", "....#.#.....", "....###.....", "....###.....", "....#.#.....", "....###.....", "....###.....", "....#.#.....", "....###.....", "....###.....", "....#.#.....", "....###....."],
        ["...##...", "...##...", "...##...", "...##...", "...##...", "...##...", "...##...", "...##..."]),
    prop_spiece: bits(["............", "............", "............", "....######..", "....#.##.#..", "....######..", ".######.....", ".#.##.#.....", ".######.....", "............", "............", "............"],
        ["........", "........", "...####.", "...####.", ".####...", ".####...", "........", "........"]),
    prop_opiece: bits(["............", "............", "............", "...######...", "...#.##.#...", "...######...", "...######...", "...#.##.#...", "...######...", "............", "............", "............"],
        ["........", ".######.", ".#.##.#.", ".######.", ".######.", ".#.##.#.", ".######.", "........"]),
    prop_line: bits(["............", "............", ".#...##...#.", "..#..##..#..", "............", "############", "############", "............", "..#..##..#..", ".#...##...#.", "............", "............"],
        ["........", ".#.##.#.", "........", "########", "########", "........", ".#.##.#.", "........"])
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
var sets = { blocks: set(blocks) };
