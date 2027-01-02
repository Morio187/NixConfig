import QtQuick
import QtQuick.Shapes
import qs.theme
import "Older.js" as Older

// A look's outline where a rounded box will not do (Theme.world.outline), drawn instead of a panel's or a card's
// Rectangle: "tag" (Earl Grey's tea tag: the corners at its end cut, a brass eyelet on the end; a tall panel's end is
// its top, a short one's its left) and "shield" (Renowned: a short panel's ends cut to a point, a tall one's foot
// drawn to a point below it); "inked" (Cup and saucer: the rounded box in a thick ink line with a hard ink drop below
// and right), "pricked" (Dalgona game: a needle's dashed line inside the square edge), "gable" (Small-town refill: the
// top rising to a ridge in the middle, like the gazebo's roof) and "skew" (Phantom roast: the sides leaning right, a
// card thrown at a slant); "hull" (Ship's cat: a bulkhead plate, its four corners chamfered, a rivet in each of a tall
// one's), "crt" (Macrodata refill: an old monitor's screen, its sides bowed out and its corners round), "taped" (Twenty-two
// minutes: the rounded box with a strip of tape across its top-right and bottom-left corners) and "notched" (Hollow
// roast: a carved frame, its four corners cut round into it). The shaped looks (Themes.js worlds): "stepped" (the top
// climbing in three steps to a flat middle, a temple front), "waterline" (square top, the foot rounded like a hull, a band
// under a wavy line along it), "suitcase" (the rounded box, a handle standing up from the top's middle, two straps down a
// tall one), "box" (a lid band overhanging the body, a tall one's string crossing both ways and tied at the lid) and
// "dossier" (a sheet, its top right corner folded down, a staple at the top left), "ogee" (the top swelling to a point
// like a gothic window, roots in a tall one's lower corners), "pillars" (a capital and a base standing out, fluted shafts
// between), "cog" (gear teeth along both sides), "pauldron" (round shoulders wider than the body, the foot's corners cut)
// and "pixel" (the four corners cut in two square steps). Group three: "splat" (a wet edge of paint, two drips running off its
// foot), "brushed" (one ink stroke along the top and down the left, heavy where it starts, dry where it ends; no line on the
// other sides), "block" (a slab seen from above: a light top face, a dark right one, no line), "picket" (pointed fence tips
// along the top) and "fan" (the upper corners scalloped like a shell, upright lines down both sides). Group four: "ticket" (an order slip under a
// steel rail, two clips, its foot torn in zigzag), "knobs" (round knobs of two sizes all the way round, each side its own colour),
// "shards" (ice crystals out of two opposite corners), "cabin" (a flat roof overhanging, crossed legs under the floor) and
// "ironwork" (thin iron spears with wide gaps, a lantern hung from a scrolled bracket). Group five: "airlock" (a hull plate, a hazard band
// along its top, latches cut into its sides), "dome" (a glass dome on a white hull, two legs on pads), "falsefront" (a stepped shop front
// with cornices, a boardwalk at its foot), "carton" (two flaps standing open, tape at the foot) and "ledges" (a hotel corner: the upper right one widely
// rounded, slim ledges round it, the edge a double neon line). Group six: "bunker" (a pixel shelter, its upper corners in steps, an opening
// in its foot), "ruin" (a broken concrete edge, bent steel bars, ivy over a corner), "jigsaw" (a card with a knob on top and a hollow in
// its side), "noren" (a cloth on a rod, its foot slit, one flap blown aside) and "sailcloth" (canvas laced between two spars). Group seven: "rooftile" (a row of half-round
// tiles on a wall, a hard shadow under them), "command" (a double line, its corners cut as facets), "hide" (laced into a wooden frame),
// "hatchway" (a steel plate, one corner bent up, bolts, orange marks along the top) and "crooked" (boards leaning one way under a beam, a short plank
// nailed over a crack). Group eight: "mat" (a woven mat, cloth on its two short sides), "peeling" (a painted wall, two curls of paint at its edges, rust under
// them), "timbered" (two round posts, a round beam on them, wedges), "impasto" (a block of paint cut with a knife, one ridge of light) and "tracery" (stone
// brackets rising to a point at the upper corners, a sill). Group nine: "grate" (a steel plate, a low slot with bars and fire behind them along its foot),
// "girder" (a steel beam's two wide flanges, the panel between them), "quoins" (stones of uneven height and depth up both sides, bare wall between some), "turf" (a slab broken at its
// lower corners, a strip of grass on it) and "habitat" (canvas over hoops, three shallow bulges a side, a zip). The older looks' first five: "vanity" (a mirror
// with round upper corners, bulbs round it, a shelf at its foot), "outrigger" (a hull, a slender float lashed below it), "collar" (round shoulders, a white collar with two points, cuffs),
// "clapboard" (boards stepping out down both sides, small balloons on strings over the top) and "awning" (a tent wider at its foot, a striped scalloped awning, pegs). Their second, third and fourth group and groups ten to twelve are in Older.js. "arch" (per-corner radii) and "bamboo" (Nodes.qml) stay Rectangles. With `double` the
// outline runs again 3 px inside, in a thinner line (trim "double"). A button's face draws its own kind (QuickToggle).
Shape {
    id: root

    property string kind: Theme.world.outline
    property color fill
    property color line: Theme.c.brass
    property real edge: 1
    property real radius: Theme.radius // "inked"'s and "taped"'s corners
    property bool double: false
    property bool eyelet: true
    // a small toggle's face: the silhouette only (the dossier keeps its folded corner); the detail is the panels'
    property bool plain: false
    readonly property bool drawn: ["tag", "shield", "inked", "pricked", "gable", "skew", "hull", "crt", "taped", "notched",
        "stepped", "waterline", "suitcase", "box", "dossier", "ogee", "pillars", "cog", "pauldron", "pixel", "splat", "brushed", "block", "picket", "fan", "ticket", "knobs", "shards", "cabin", "ironwork", "airlock", "dome", "falsefront", "carton", "ledges", "bunker", "ruin", "jigsaw", "noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning"].concat(Older.OUTLINES).includes(kind)
    property real tallFrom: 60
    property real riseFor: height // what an older look's rise goes by
    readonly property bool tall: height >= tallFrom
    // how far in from the left and right a short panel's cut reaches (a skewed one's at any height), so a texture can stay inside it
    readonly property real cut: kind === "tag" ? (tall ? 16 : Math.round(height * 0.3)) : kind === "shield" ? (tall ? 0 : Math.round(height * 0.32))
        : kind === "skew" ? (tall ? 14 : Math.round(height * 0.3)) : 0
    readonly property real rise: kind === "ogee" ? (tall ? 12 : 6) : kind === "gable" ? (tall ? 16 : Math.round(height * 0.22)) : kind === "picket" ? (tall ? 13 : 7) : kind === "ironwork" ? (tall ? 9 : 8) : kind === "airlock" ? (tall ? 10 : 5) : kind === "dome" ? (tall ? 12 : 6) : kind === "falsefront" || kind === "carton" ? (tall ? 10 : 5) : kind === "ruin" ? (tall ? 12 : 6) : kind === "jigsaw" ? (tall ? 9 : 5) : kind === "noren" || kind === "sailcloth" ? (tall ? 9 : 5) : kind === "rooftile" ? (tall ? 10 : 6) : kind === "crooked" || kind === "timbered" ? (tall ? 11 : 5) : kind === "tracery" ? (tall ? 13 : 5) : kind === "girder" ? (tall ? 9 : 4) : kind === "turf" ? (tall ? 9 : 5) : kind === "collar" ? (tall ? 4 : 3) : kind === "clapboard" ? (height > 95 ? 7 : 0) : kind === "awning" ? (height > 130 ? 10 : tall ? 7 : 5) : Older.rise(kind, riseFor) // the gable's rise above its eaves, the ogee's point
    readonly property real foot: kind === "shield" && tall ? 18 : 0 // below the panel
    // the hull's chamfer, the screen's corner and bow, the notch's radius, the tape's band (from the corner, along it)
    readonly property real chamfer: tall ? 10 : Math.min(8, Math.round(height * 0.22))
    readonly property real corner: tall ? 16 : Math.min(12, Math.round(height * 0.32))
    readonly property real bow: tall ? 4 : 2
    readonly property real notch: tall ? 10 : Math.min(7, Math.round(height * 0.2))
    readonly property real tapeFrom: tall ? 9 : 4
    readonly property real tapeTo: tall ? 22 : 12
    // how far in from every edge a texture keeps clear of these corners
    readonly property real inset: kind === "hull" ? Math.ceil(chamfer / 2) + 1 : kind === "crt" ? Math.ceil(corner * 0.3) + bow
        : kind === "notched" ? Math.ceil(notch * 0.75) : Older.inset(kind, height)
    readonly property color ink: kind === "inked" ? Theme.c.ink : line
    // the shaped looks' measures: a step's rise and run, the hull band, the lid band and its overhang, the dog-ear
    readonly property real step: tall ? 6 : 3
    readonly property real run: tall ? 14 : 8
    readonly property real band: tall ? 14 : 6
    readonly property real lid: tall ? Math.min(30, Math.round(height * 0.2)) : Math.round(height * 0.22)
    readonly property real overhang: tall ? 6 : 3
    readonly property real ear: tall ? 32 : 14
    readonly property real lean: tall ? 8 : 3 // the hull's sides lean in by this much towards its foot
    readonly property real swell: tall ? 4 : 2.5 // the wave's height above and below its line
    readonly property color faint: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.16)
    readonly property color strap: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.1) // straps and string, faint behind the content
    readonly property color mid: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.5)

    visible: drawn
    preferredRendererType: Shape.CurveRenderer

    property int turn: 0 // which place the paint's drips take (a tile gives its name's length), so no two tiles drip alike
    readonly property real slab: tall ? 9 : 5 // the block's top and right faces
    // a closed line through points, soft at each of them (the paint's edge)
    function soft(p: var): string {
        const m = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
        return `M${m(p[p.length - 1], p[0])}` + p.map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${m(q, p[(i + 1) % p.length])}`).join("") + "Z";
    }
    // paint: how far in the edge stands at each step round the panel, never the same on two sides; the drips hang below the foot
    function paint(w: real, h: real, i: real): string {
        const depth = tall ? [0, 6, 2, 7, 1, 5, 3] : [0, 3, 1, 3.5, 0.5], step = tall ? 30 : 15, p = [];
        const at = n => i + depth[n % depth.length];
        let n = 0;
        const nx = Math.max(3, Math.round(w / step)), ny = Math.max(2, Math.round(h / step));
        for (let k = 0; k < nx; k++) p.push([i + (w - 2 * i) * (k + 0.5) / nx, at(n++)]);
        for (let k = 0; k < ny; k++) p.push([w - at(n++), i + (h - 2 * i) * (k + 0.5) / ny]);
        const drip = (x, r, l) => p.push([x + r * 2.2, h - i - 0.5], [x + r * 0.9, h - i], [x + r * 0.8, h - i + l * 0.5], [x + r * 1.5, h - i + l * 0.75], [x + r * 0.9, h - i + l + r * 0.6], [x - r * 0.9, h - i + l + r * 0.6], [x - r * 1.5, h - i + l * 0.75], [x - r * 0.8, h - i + l * 0.5], [x - r * 0.9, h - i], [x - r * 2.2, h - i - 0.5]);
        const u = turn * 0.37 % 1, near = turn % 2 ? 1 : -1; // the long drip's place, the short one before or after it
        const drips = (tall ? [[w * 0.8, 5, 13], [w * 0.7, 3.6, 6]] : [[w * (0.24 + 0.5 * u), 3.2, 6], [w * (0.24 + 0.5 * u) + near * 17, 2.6, 2.5]]).sort((a, b) => b[0] - a[0]);
        for (let k = nx - 1; k >= 0; k--) {
            const x = i + (w - 2 * i) * (k + 0.5) / nx;
            while (drips.length && x < drips[0][0]) drip(...drips.shift());
            p.push([x, h - at(n++)]);
        }
        for (let k = ny - 1; k >= 0; k--) p.push([at(n++), i + (h - 2 * i) * (k + 0.5) / ny]);
        return soft(p);
    }

    // group four: how far the body stands in from the knobs, the roof's end or the rail's; the roof's and the rail's height, the legs'
    readonly property real stand: kind === "knobs" ? (tall ? 7 : 3.5) : kind === "cabin" ? (tall ? 7 : 3) : kind === "ticket" ? (tall ? 5 : 2) : kind === "falsefront" ? (tall ? 5 : 2) : 0
    readonly property real beam: tall ? 8 : 4
    readonly property real legs: kind === "dome" ? (tall ? 10 : plain ? 5 : 0) : kind === "falsefront" ? (tall ? 8 : plain ? 4 : 2) : tall ? 13 : 6 // the bar has no room under it: no feet there, a thin boardwalk
    function disc(x: real, y: real, r: real): string { return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; }
    // what stands behind the body, in up to four colours: the knobs side by side, the ice's lit and shaded facets
    function behind(n: int): string {
        const w = width, h = height, t = tall, s = stand;
        if (!drawn || w <= 0) return "";
        if (kind === "knobs") { // top, right, foot, left
            const len = n % 2 ? h : w, m = Math.max(2, Math.round((len - 4 * s) / (t ? 38 : 23)));
            let d = "";
            for (let k = 0; k < m; k++) {
                const p = 2 * s + (len - 4 * s) * (k + 0.5) / m, r = ((k + n) % 2 ? 1 : 0.7) * (s + (t ? 3 : 2));
                d += n === 0 ? disc(p, s, r) : n === 1 ? disc(w - s, p, r) : n === 2 ? disc(p, h - s, r) : disc(s, p, r);
            }
            return d;
        }
        if (kind === "shards" && n < 2) { // each a point on a shaft, split down its middle: n 0 the lit half, 1 the shaded one
            const u = t ? 1 : 0.5, ice = (x, y, a, l, b) => {
                const c = Math.cos(a), q = Math.sin(a), at = (f, g) => `${(x + c * f - q * g).toFixed(1)} ${(y + q * f + c * g).toFixed(1)}`, g = n ? b : -b;
                return `M${at(0, 0)}L${at(0, g * 0.7)}L${at(l * 0.66, g)}L${at(l, 0)}Z`;
            }, A = Math.PI / 180;
            const from = (x, y, turn) => [[-4, 4, -45, 24, 6], [-20, 5, -72, 16, 4.5], [-5, 20, -18, 15, 4.5], [-34, 5, -100, 10, 3], [-5, 34, 8, 9, 3]]
                .map(i => ice(x + turn * i[0] * u, y + turn * i[1] * u, (i[2] + (turn < 0 ? 180 : 0)) * A, i[3] * u, i[4] * u)).join("");
            return from(w, 0, 1) + from(0, h, -1);
        }
        return "";
    }

    readonly property color neon: Qt.colorEqual(fill, line) ? Theme.c.accentInk : line // on a button that is on, the ledge and the inner line in the ink of its face
    readonly property real bend: tall ? 46 : Math.round(height * 0.42) // the hotel corner's radius
    // group five's parts: n 0 and 1 behind the body (solid, then edged), 2 and 3 over its edge, 4 lines on top
    // a rectangle g in from the edge, each corner cut in two facets
    function facets(w: real, h: real, g: real, c: real, k: real): string {
        const f = k * c, r = w - g, b = h - g;
        return `M${g + c} ${g}H${r - c}L${r - f} ${g + f}L${r} ${g + c}V${b - c}L${r - f} ${b - f}L${r - c} ${b}H${g + c}L${g + f} ${b - f}L${g} ${b - c}V${g + c}L${g + f} ${g + f}Z`;
    }
    // the older looks' second eight: the colours of what is filled, of what is filled on top, and of the lines
    readonly property var older: ({ banner: [Theme.c.brass, Theme.dark ? Theme.c.liquid : Theme.c.cherry, Theme.c.brass], copperpot: [Theme.c.brass, mid, mid], raft: [Theme.c.brass, Theme.c.foam, mid],
        rounddoor: [Theme.c.brass, Theme.c.sage, mid], blastdoor: [Theme.c.brass, Theme.c.accent, mid], leafroof: [Theme.c.sage, Theme.c.liquid, Theme.c.surface],
        elbow: [Theme.c.brass, Theme.c.liquid, mid], ooze: [Theme.c.accent, Theme.c.foam, mid],
        longhouse: [Theme.c.brass, Qt.lighter(Theme.c.brass, 1.5), mid], lane: [Theme.c.brass, Theme.dark ? Theme.c.sunken : Theme.c.ink, mid], hedge: [Theme.dark ? Qt.darker(Theme.c.sage, 1.4) : Theme.c.sage, Theme.c.sage, mid],
        shutters: [Theme.dark ? Qt.darker(Theme.c.liquid, 1.4) : Theme.c.liquid, Theme.c.brass, mid], steamer: [Theme.c.brass, Theme.c.brass, mid],
        tendrils: [Qt.darker(Theme.c.cherry, 1.35), Theme.c.cherry, mid], handheld: [Theme.c.brass, mid, mid], tablet: [Theme.c.brass, Theme.c.brass, mid], lattice: [Theme.c.brass, Theme.c.brass, mid],
        greenhouse: [Theme.c.foam, Theme.c.brass, mid], scrapcube: [Theme.c.brass, Theme.c.liquid, mid], clipboard: [Theme.c.brass, mid, mid], prowrock: [Theme.c.brass, Qt.darker(Theme.c.brass, 1.35), mid],
        pelt: [Theme.c.brass, Qt.lighter(Theme.c.brass, Theme.dark ? 1.35 : 1.8), mid], shelf: [Qt.darker(Theme.c.brass, Theme.dark ? 2.2 : 2.4), Qt.lighter(Theme.c.brass, 1.35), mid], cabinet: [Theme.c.brass, Theme.c.foam, mid], tube: [Theme.c.brass, Theme.c.liquid, mid], bumper: [Theme.c.brass, Qt.lighter(Theme.c.brass, 1.3), mid],
        coral: [Theme.c.accent, Theme.c.liquid, mid], flaskneck: [Theme.c.brass, Qt.lighter(Theme.c.brass, 1.4), mid], curvedeaves: [Theme.c.brass, Theme.c.accent, mid], redcurtain: [Theme.dark ? "#a3242c" : Theme.c.cherry, Theme.c.brass, Theme.dark ? Theme.c.cherry : Qt.darker(Theme.c.cherry, 1.5)],
        towelrail: [Theme.c.brass, Theme.dark ? Qt.darker(Theme.c.foam, 2.2) : Theme.c.foam, Theme.c.accent], wings: [Theme.c.brass, Theme.c.accent, mid], chromeband: [Theme.c.brass, Theme.c.foam, mid], artdeco: [Theme.c.brass, mid, Theme.c.brass],
        ropedart: [Theme.c.brass, Theme.c.foam, mid], chips: [Theme.c.accent, Theme.dark ? Theme.c.surface : Theme.c.foam, mid], camper: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.c.liquid, Theme.c.liquid], lightbar: [Theme.dark ? Theme.c.liquid : Theme.c.accent, Theme.c.cherry, mid], carrier: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.c.accent, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52))],
        papergrid: [Theme.c.brass, Theme.c.foam, mid], saucer: [Theme.c.brass, Theme.c.brass, Theme.c.accent], gingham: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.accent.r, Theme.c.accent.g, Theme.c.accent.b, 0.4)), Theme.c.accent, Theme.c.accent], sprigs: [Theme.c.accent, Theme.c.brass, Theme.c.sage],
        rosette: [Theme.c.brass, Theme.c.foam, Qt.darker(Theme.c.brass, 1.5)], steelpass: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.c.brass, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], sofa: [Theme.c.brass, Theme.c.brass, Theme.c.accent], dune: [Theme.c.brass, Qt.darker(Theme.c.brass, 1.4), mid],
        cockpit: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.dark ? Theme.c.sunken : Theme.c.ink, mid], pipe: [Theme.c.sage, Qt.darker(Theme.c.brass, 1.33), mid], wallarm: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.c.foam, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], lightwall: [Theme.c.accent, Theme.c.brass, mid], fireladder: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.c.liquid, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], banister: [Theme.c.brass, Theme.c.brass, Qt.darker(Theme.c.brass, 1.5)],
        tuckedcards: [Theme.c.foam, Theme.dark ? "#b03030" : Theme.c.accent, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], noticeboard: [Qt.tint(Theme.c.brass, Qt.rgba(0, 0, 0, 0.08)), Theme.dark ? Theme.c.foam : "#fffdf4", Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], paddedribs: [Theme.dark ? "#c9cbcd" : "#d4d5d4", Theme.dark ? "#c43a20" : Theme.c.liquid, Theme.dark ? "#2a2c2f" : Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], adobe: [Qt.tint(Theme.c.brass, Qt.rgba(0, 0, 0, 0.3)), Qt.tint(Theme.c.brass, Qt.rgba(1, 1, 1, 0.5)), Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], coilmast: [Theme.c.liquid, Theme.dark ? Theme.c.accent : Qt.tint(Theme.c.accent, Qt.rgba(1, 1, 1, 0.3)), Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))],
        clothboard: [Theme.c.foam, Theme.dark ? "#3c7a58" : Theme.c.accent, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], hexcoast: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.sage.r, Theme.c.sage.g, Theme.c.sage.b, 0.72)), Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.cherry.r, Theme.c.cherry.g, Theme.c.cherry.b, 0.6)), Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], spikeplate: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.34)), Theme.dark ? Theme.c.sunken : Theme.c.ink, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], sawtooth: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.dark ? "#ffcf6a" : Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.accent.r, Theme.c.accent.g, Theme.c.accent.b, 0.2)), Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], cleancut: [Theme.dark ? Theme.c.accent : Theme.c.ink, mid, mid],
        foldmap: [Theme.c.brass, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.3)), mid], airduct: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.dark ? Theme.c.sunken : Theme.c.ink, Theme.dark ? Theme.c.sunken : Theme.c.ink], kerb: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.dark ? Theme.c.sunken : Theme.c.ink, Theme.dark ? Theme.c.sunken : Theme.c.ink], drums: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 0.6)), Theme.c.brass, mid], cornerflag: [Theme.dark ? Theme.c.foam : Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.c.cherry, Theme.c.brass],
        frostcurl: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.accent.r, Theme.c.accent.g, Theme.c.accent.b, 0.38)), Theme.c.foam, mid], coolingtowers: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.34)), Theme.c.foam, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], clockgable: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 0.6)), Theme.c.foam, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], cablefence: [Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.52)), Theme.c.brass, Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75))], warptunnel: [Theme.c.accent, Theme.c.surface, mid], quarterpipe: [Theme.c.liquid, Theme.c.sage, mid] })[kind] ?? null
    function five(n: int): string {
        const w = width, h = height, t = tall, y = rise, m = w / 2;
        if (w <= 0) return "";
        if (older) return Older.part(kind, n, w, h);
        if (kind === "airlock") { // the band between the cut corners, its stripes leaning with the left one
            const c = t ? 16 : 8, p = 14; // one stripe on every size
            if (n === 2) return `M${c} 0H${w - c}L${w - c + y} ${y}H${c - y}Z`;
            let d = "";
            if (n === 3) for (let x = c + p * 0.4; x + p / 2 < w - c; x += p) d += `M${x} 0H${x + p / 2}L${x + p / 2 - y} ${y}H${x - y}Z`;
            return d;
        }
        if (kind === "dome") {
            const a = Math.min(w * 0.24, t ? 58 : 24), top = t ? -9 : -4, b = h - legs;
            if (n === 0) return !legs ? "" : [w * 0.14, w * 0.86].map(x => { const s = x < m ? -1 : 1, u = t ? 1 : 0.5; return `M${x - 3 * u} ${b - 1}H${x + 3 * u}L${x + s * 4 * u + 3 * u} ${h - 2.5 * u - 0.5}H${x + s * 4 * u - 3 * u}ZM${x + s * 4 * u - 10 * u} ${h - 2.5 * u - 0.5}H${x + s * 4 * u + 10 * u}V${h}H${x + s * 4 * u - 10 * u}Z`; }).join("");
            if (n === 1) return `M${m - a} ${y + 1}V${y - 1}A${a} ${y - 1 - top} 0 0 1 ${m + a} ${y - 1}V${y + 1}Z`;
            if (n === 2) return `M${m - a - (t ? 6 : 3)} ${y - (t ? 2 : 1)}H${m + a + (t ? 6 : 3)}V${y + (t ? 3 : 2)}H${m - a - (t ? 6 : 3)}Z`;
            if (n === 4) return `M${m - a * 0.4} ${y - 2}Q${m - a * 0.36} ${top + 4} ${m} ${top + 1}Q${m + a * 0.36} ${top + 4} ${m + a * 0.4} ${y - 2}`; // two ribs of the glass
            return "";
        }
        if (kind === "falsefront") {
            const g = w * 0.27, top = t ? -7 : -3, u = t ? 1 : 0.5, b = h - legs, o = stand;
            if (n === 2) {
                let d = `M${m - g - 6 * u} ${top - 3 * u}H${m + g + 6 * u}L${m + g + 3 * u} ${top + 2 * u}H${m - g - 3 * u}ZM0 ${y - 3 * u}H${m - g}V${y + 1.5 * u}H${2 * u}ZM${w} ${y - 3 * u}H${m + g}V${y + 1.5 * u}H${w - 2 * u}Z`
                    + `M0 ${b}H${w}V${h}H0ZM${o} ${y + 1.5 * u}H${o + 3 * u}V${b}H${o}ZM${w - o - 3 * u} ${y + 1.5 * u}H${w - o}V${b}H${w - o - 3 * u}Z`;
                if (t) for (let x = m - g + 5, k = Math.max(1, Math.round((2 * g - 13) / 13)), i = 0; i <= k; i++) { const q = x + i * (2 * g - 13) / k; d += `M${q} ${top + 3.5}H${q + 3}V${top + 7}H${q}Z`; }
                return d;
            }
            let d = "";
            if (n === 4) for (let x = t ? 13 : 9, i = 0; x < w - 4; x += t ? [19, 23, 16][i++ % 3] : 13) d += `M${x} ${b + 1}V${h}`;
            return d;
        }
        if (kind === "carton") {
            const T = t ? 17 : 9, out = t ? 5 : 2;
            if (n === 0) return `M${w * 0.3} ${y}V${y - T * 0.45}H${w * 0.7}V${y}Z`; // the inside, dark between the flaps
            if (n === 1) return `M0.5 ${y + 1}L${-out} ${y - T}L${w * 0.4} ${y - T * 0.6}L${m - 2} ${y + 1}ZM${w - 0.5} ${y + 1}L${w + out} ${y - T * 0.8}L${w * 0.58} ${y - T * 0.72}L${m + 2} ${y + 1}Z`;
            if (n === 2) { // the tape round the foot, its end torn; the strip still stuck to the left flap
                const a = t ? 13 : 7, z = t ? 10 : 8;
                return `M${m - a} ${h}V${h - z}L${m - a * 0.5} ${h - z + 2.5}L${m} ${h - z}L${m + a * 0.5} ${h - z + 2.5}L${m + a} ${h - z}V${h}Z`;
            }
            if (n === 4 && t) { // the card's fluted edge along the foot, clear of the tape
                let d = "";
                for (let x = 5; x < w - 3; x += 5) if (Math.abs(x - m) > 15) d += `M${x} ${h - 1}V${h - 4.5}`;
                return d;
            }
            return "";
        }
        if (kind === "ledges") {
            if (n === 4) return d(w, h, t ? 5 : 3.5); // the inner neon line
            let p = "";
            if (n === 2) for (const [o, l] of t ? [[8, 34], [11.4, 24], [14.8, 14]].map(([o, l]) => [o, l * Math.min(1, Math.max(0, (h - bend - 9) / 34))]) : [[7, 4]]) { // each ledge bent round the corner, the inner ones shorter
                const k = 1.8, r = bend - o, q = r - k;
                p += `M${w - bend - l} ${o}H${w - bend}A${r} ${r} 0 0 1 ${w - o} ${bend}V${bend + l}H${w - o - k}V${bend}A${q} ${q} 0 0 0 ${w - bend} ${o + k}H${w - bend - l}Z`;
            }
            return p;
        }
        if (kind === "ruin") {
            const u = t ? 1 : 0.5;
            if (n === 0) return [[w * 0.5, 1], [w * 0.57, 0.75]].map(([x, k]) => { const s = u * k; return `M${x - 1.4 * s} ${y + 4 * u}L${x - 2.6 * s} ${y - 14 * s}L${x + 8 * s} ${y - 20 * s}L${x + 9.4 * s} ${y - 17.6 * s}L${x + 0.4 * s} ${y - 12.6 * s}L${x + 1.6 * s} ${y + 4 * u}Z`; }).join("");
            if (n === 2) return (t ? [[88, 2], [74, 7], [60, 1], [46, 6], [33, 0], [19, 6], [5, 2], [-1, 15], [3, 27], [-3, 38], [2, 50], [-2, 61]].filter(([a, b]) => a < w * 0.42 && b < h - 22) : [[30, 1], [20, 5], [9, 1], [2, 8]].filter(([a, b]) => b < h * 0.6 && a < w * 0.4)).map(([a, b], i) => {
                const s = (t ? 1.35 : 0.85) * (i % 3 === 1 ? 0.8 : 1), p = (dx, dy) => `${a + dx * s} ${b + dy * s}`;
                return `M${p(0, 5)}Q${p(-2, 2)} ${p(-5, 2)}Q${p(-3.5, 0)} ${p(-4, -3)}Q${p(-1.5, -2.5)} ${p(0, -5)}Q${p(1.5, -2.5)} ${p(4, -3)}Q${p(3.5, 0)} ${p(5, 2)}Q${p(2, 2)} ${p(0, 5)}Z`; }).join("");
            if (n === 4 && t) return `M${Math.min(94, w * 0.42)} 5Q${Math.min(50, w * 0.25)} -1 6 5Q-2 20 0 ${Math.min(66, h - 20)}`;
            return "";
        }
        if (kind === "noren") {
            const r = t ? 2.6 : 1.6, c = r + (t ? 1.4 : 0.6), o = t ? 6 : 2;
            if (n === 1) { const k = Math.max(3, Math.round(w / (t ? 58 : 34))), b = t ? 9 : 5; let d = ""; for (let i = 0; i < k; i++) { const x = (i + 0.5) * w / k; d += `M${x - b} ${y + 1}V${c - r - 1}H${x + b}V${y + 1}Z`; } return d; } // the loops
            if (n === 2) return `M${-o} ${c - r}H${w + o}A${r * 1.7} ${r * 1.7} 0 1 1 ${w + o} ${c + r}H${-o}A${r * 1.7} ${r * 1.7} 0 1 1 ${-o} ${c - r}Z`;
            if (n === 4) return `M${t ? 5 : 3} ${y + (t ? 4 : 2.5)}H${w - (t ? 5 : 3)}`;
            return "";
        }
        if (kind === "rooftile") {
            const o = t ? 5 : 2, k = Math.max(3, Math.round((w + 2 * o) / (t ? 17 : 10))), p = (w + 2 * o) / k, row = (a, r) => { let d = ""; for (let i = 0; i < k; i++) { const x = -o + i * p + a; d += `M${x} ${y + 1}V${y + 1 - r * 0.3}A${p / 2 - a} ${r * 0.7} 0 0 1 ${x + p - 2 * a} ${y + 1 - r * 0.3}V${y + 1}Z`; } return d; };
            if (n === 2) return row(0.4, y);
            if (n === 3) return row(t ? 4 : 2.6, y * 0.55); // the hollow under each tile
            if (n === 4) return `M${-o} ${y + 2}H${w + o}`;
            return "";
        }
        if (kind === "command") {
            const c = t ? 18 : 9, g = t ? 4 : 2.5, f = 0.36 * c, m = c / 2, at = s => [[0, 0, 1, 1], [w, 0, -1, 1], [w, h, -1, -1], [0, h, 1, -1]].map(([x, z, a, b]) => s((u, v) => `${x + a * u} ${z + b * v}`)).join("");
            if (n === 2) return at(p => `M${p(0, c)}L${p(f, f)}L${p(c, 0)}Z`); // a cut stone in each corner, one of its two faces in the light
            if (n === 3) return at(p => `M${p(0, c)}L${p(f, f)}L${p(m, m)}Z`);
            if (n === 4) return facets(w, h, g, c, 0.5);
            return "";
        }
        if (kind === "hide") {
            const r = t ? 2.2 : 1.6, o = t ? 6 : 0, z = t ? 2.5 : 1.6, rod = (a, b, e, f) => `M${a - (b === f ? 0 : r)} ${b - (b === f ? r : 0)}H${e + (b === f ? 0 : r)}V${f + (b === f ? r : 0)}H${a - (b === f ? 0 : r)}Z`;
            if (n === 2) return (t ? rod(-o, z, w + o, z) + rod(-o, h - z, w + o, h - z) : "") + rod(z - 2, -o + (t ? 1 : 0), z - 2, h + o - (t ? 1 : 0)) + rod(w - z + 2, -o + (t ? 1 : 0), w - z + 2, h + o - (t ? 1 : 0));
            if (n !== 4) return "";
            let d = ""; const u = t ? Math.max(2, Math.round(w / 56)) : 0, v = t ? Math.max(1, Math.round(h / 56)) : 2, a = z - 2, b = t ? 7 : 5;
            for (let i = 1; i < u; i++) { const x = i * w / u; d += `M${x - 1.5} ${z - r}L${x + 1.5} ${b + 3}M${x + 1.5} ${h - z + r}L${x - 1.5} ${h - b - 3}`; }
            for (let i = t ? 1 : 0; i < (t ? v : 3); i++) { const s = t ? i * h / v : (i + 1) * h / 4; d += `M${a - r} ${s - 1.5}L${b + 2} ${s + 1}M${w - a + r} ${s - 1.5}L${w - b - 2} ${s + 1}`; }
            return d;
        }
        if (kind === "hatchway") {
            const b = t ? 30 : 11, e = 8;
            if (n === 2) return `M${w - b} 0L${w} ${b}Q${w + b * 0.05} ${b * 0.3} ${w - b * 0.22} ${-b * 0.24}Q${w - b * 0.6} ${-b * 0.14} ${w - b} 0Z`;
            if (n === 3 && (t || !plain)) { let d = ""; const s = t ? 15 : 7; for (let i = 0; i < 5 && 14 + (i + 1) * (s + 3) < w * 0.6; i++) d += `M${14 + i * (s + 3)} 1H${14 + i * (s + 3) + s}V${t ? 4.4 : 2.8}H${14 + i * (s + 3)}Z`; return d; } // a stencil's marks, its bridges left bare
            if (n === 5 && t) return disc(e, h - e, 4.8) + disc(w - e, h - e, 4.8);
            if (n === 6) return `M${w - b} 0L${w} ${b}V${b * 1.3}L${w - b * 1.3} 0Z` + (t ? [[e, 1], [w - e, -1]].map(([x, s]) => `M${x - 3} ${h - e - 2 * s}L${x - 2.4} ${h - e - 2.8 * s}L${x + 3} ${h - e + 2 * s}L${x + 2.4} ${h - e + 2.8 * s}Z`).join("") : ""); // the shadow under the bent corner, the bolts' slots
            return "";
        }
        if (kind === "vanity") {
            const o = t ? 6 : 2, k = t ? 6 : 2.4, R = Math.min(t ? 30 : h * 0.45, w / 4), b = t ? 4.4 : 2.4;
            if (n === 2) return `M${-o} ${h - k}H${w + o}V${h}H${-o}Z`; // the shelf
            if (n === 5) { // the bulbs: up both sides, round the corners, along the top
                const p = [], side = h - k - R, m = t ? Math.max(1, Math.round(side / 34)) : 0, l = w - 2 * R, g = t ? Math.max(2, Math.round(l / 34)) : 0, c = R * 0.293;
                for (let i = 0; i < m; i++) { const y = R + (i + 0.5) * side / m; p.push([0, y], [w, y]); }
                p.push([c, c], [w - c, c]);
                if (t) for (let i = 0; i < g; i++) p.push([R + (i + 0.5) * l / g, 0]); else p.push([0, h * 0.62], [w, h * 0.62], [R * 1.25, 0], [w - R * 1.25, 0]);
                return p.map(q => `M${q[0] + b} ${q[1]}A${b} ${b} 0 1 1 ${q[0] - b} ${q[1]}A${b} ${b} 0 1 1 ${q[0] + b} ${q[1]}Z`).join("");
            }
            return "";
        }
        if (kind === "outrigger") {
            const pill = h < 44, f = h - (h > 130 ? 11 : pill ? 3 : 8), a = h - (h > 130 ? 5.6 : pill ? 1.8 : 3.4), e = t ? 4 : pill ? 1.6 : 3, b = t ? 5 : 4, at = [w * 0.26, w * 0.74];
            if (n === 2) return at.map(x => `M${x - b / 2} ${f - (t ? 5 : pill ? 2 : 3)}H${x + b / 2}V${a}H${x - b / 2}Z`).join("") + `M${w * 0.03} ${a - e}Q${w * 0.08} ${a} ${w * 0.16} ${a}H${w * 0.84}Q${w * 0.92} ${a} ${w * 0.97} ${a - e}Q${w * 0.94} ${h} ${w * 0.82} ${h}H${w * 0.18}Q${w * 0.06} ${h} ${w * 0.03} ${a - e}Z`; // two beams, the float
            if (n === 4 && h > 130) return at.map(x => `M${x - 4} ${f - 4}l8 4.6M${x + 4} ${f - 4}l-8 4.6`).join(""); // the lashings
            return "";
        }
        if (kind === "collar") {
            const c = w / 2, L = Math.min(w * 0.3, t ? 40 : 20), a = y - (t ? 5 : 3), D = h > 130 ? 23 : t ? 15 : 9;
            if (n === 5) { let d = ""; for (const s of [-1, 1]) d += `M${c + s} ${a + D * 0.12}Q${c + s * L * 0.5} ${a - D * 0.06} ${c + s * L} ${a}L${c + s * L * 1.04} ${a + D * 0.3}L${c + s * L * 0.46} ${a + D}L${c + s} ${a + D * 0.34}Z`; return t && h > 110 ? d + `M-4 ${h - 24}H5V${h - 11}H-4ZM${w - 5} ${h - 24}H${w + 4}V${h - 11}H${w - 5}Z` : d; } // two points, and the cuffs
            if (n === 4 && t && h > 110) return `M1 ${h - 17.5}h1M${w - 2} ${h - 17.5}h1`; // a button on each cuff
            return "";
        }
        if (kind === "clapboard") {
            const c = w * 0.78, k = 1, p = h <= 95 ? [] : [[-22, 1.5, 4.6, 0], [-12, 5, 5, 1], [-1, 1.8, 4.8, 0], [9, 5.4, 5, 1], [19.5, 2, 4.6, 0]];
            const ball = q => { const X = c + q[0] * k, Y = y - q[1] * k, r = q[2] * k; return `M${X + r} ${Y}A${r} ${r * 1.12} 0 1 1 ${X - r} ${Y}A${r} ${r * 1.12} 0 1 1 ${X + r} ${Y}Z`; };
            if (n === 2) return p.filter(q => !q[3]).map(ball).join("");
            if (n === 3) return p.filter(q => q[3]).map(ball).join("");
            if (n === 4) { let d = p.map(q => `M${c + q[0] * k} ${y - (q[1] - q[2] * 1.12) * k}Q${c + q[0] * k * 0.8} ${y + 7 * k} ${c} ${y + 15 * k}`).join(""); if (t) { const m = Math.max(3, Math.round((h - y) / 25)), s = (h - y) / m; for (let i = 1; i < m; i++) d += `M1 ${y + i * s}H${i % 2 ? 24 : 15}M${w - 1} ${y + i * s}H${w - (i % 2 ? 15 : 24)}`; } return d; } // the strings, the boards' edges
            return "";
        }
        if (kind === "awning") {
            const o = t ? 6 : 2, m = Math.max(5, Math.round((w + 2 * o) / (t ? 17 : 10)) | 1), s = (w + 2 * o) / m, r = Math.min(s / 2, h > 130 ? 7 : 3.6), z = y - (t ? 1 : 1);
            const part = i => `M${-o + i * s} ${t ? 0.5 : 0.5}H${-o + (i + 1) * s}V${z}Q${-o + (i + 1) * s} ${z + r} ${-o + (i + 0.5) * s} ${z + r}Q${-o + i * s} ${z + r} ${-o + i * s} ${z}Z`;
            let d = ""; if (n === 2) for (let i = 0; i < m; i++) d += part(i); if (n === 3) for (let i = 1; i < m; i += 2) d += part(i);
            if (n === 2 && t) d += `M-8 ${h - 6}L-5 ${h - 7}L-3 ${h}H-6ZM${w + 8} ${h - 6}L${w + 5} ${h - 7}L${w + 3} ${h}H${w + 6}Z`; // the pegs
            if (n === 4 && t) d = `M4 ${h * 0.55}L-6 ${h - 5}M${w - 4} ${h * 0.55}L${w + 6} ${h - 5}`; // the ropes
            return d;
        }
        if (kind === "grate") {
            const a = t ? 14 : 8, z = h - (t ? 10 : 3.4), b = h - (t ? 3 : 1), g = t ? 8 : 6;
            if (n === 2) return `M${a} ${z}H${w - a}V${b}H${a}Z`; // the fire
            if (n === 3) { const k = Math.max(2, Math.round((w - 2 * a) / g)), s = (w - 2 * a) / k; let d = t ? `M${a - 2} ${z - 2}H${w - a + 2}V${z}H${a - 2}Z` : ""; for (let i = 0; i <= k; i++) d += `M${a + i * s - (t ? 1.5 : 1)} ${z}h${t ? 3 : 2}V${b}h${t ? -3 : -2}Z`; return d; } // its lintel and bars
            return "";
        }
        if (kind === "girder") {
            const o = t ? 6 : 2, k = t ? 7 : 3, f = t ? 4 : 1.4, z = h - (t ? 7 : 2);
            if (n === 2) return `M${-o} 0H${w + o}V${k}H${w + f}Q${w} ${k} ${w} ${k + f}H0Q0 ${k} ${-f} ${k}H${-o}ZM${-o} ${h}H${w + o}V${z}H${w + f}Q${w} ${z} ${w} ${z - f}H0Q0 ${z} ${-f} ${z}H${-o}Z`;
            if (n === 3) return `M${-o + 1} 1H${w + o - 1}V${t ? 2.6 : 1.8}H${-o + 1}Z`; // light on the upper flange
            return "";
        }
        if (kind === "quoins") {
            const m = t ? Math.max(4, Math.round(h / Math.max(20, h / 9))) : 3, tall = [1.4, 0.8, 1.1, 0.7, 1.6, 0.9, 0.75], deep = [1, 0.4, 0.75, 0, 0.9, 0.55, 0.35]; // no two alike, and bare wall between some
            if (n === 2) { let d = ""; for (const e of [0, 3]) { let sum = 0, y = 0; for (let i = 0; i < m; i++) sum += tall[(i + e) % 7]; for (let i = 0; i < m; i++) { const s = tall[(i + e) % 7] * h / sum, q = t ? deep[(i + e) % 7] : [1, 0, 0.7, 0.6, 0, 1][i + e], a = q * (t ? 10 : 5), b = q * (t ? 6 : 2); if (q) d += e ? `M${w - a} ${y}H${w + b}V${y + s}H${w - a}Z` : `M${-b} ${y}H${a}V${y + s}H${-b}Z`; y += s; } } return d; }
            return "";
        }
        if (kind === "turf") {
            if (n === 2) { // the strip, its ragged foot, a few tall blades
                const a = y - (t ? 3.6 : 2), g = t ? 7 : 5, m = Math.max(4, Math.round(w / g)), s = (w + 4) / m, deep = [2.6, 4.4, 3, 5, 2.4, 3.8]; let d = `M-2 ${a}H${w + 2}V${y + 1}`;
                for (let i = m; i > 0; i--) d += `L${-2 + (i - 0.5) * s} ${y + deep[i % 6] * (t ? 1 : 0.55)}L${-2 + (i - 1) * s} ${y + 0.8}`;
                d += "Z";
                for (const [u, v, b] of t ? [[0.05, 9, -2], [0.07, 6, 2], [0.31, 6, 2], [0.72, 7, -2], [0.93, 6, -2], [0.955, 10, 3]] : [[0.12, 4, -1], [0.86, 4.4, 1]]) d += `M${u * w - 1.3} ${a + 0.4}Q${u * w - 0.6} ${a - v * 0.5} ${u * w + b} ${a - v}Q${u * w + 1.3} ${a - v * 0.5} ${u * w + 1.3} ${a + 0.4}Z`;
                return d;
            }
            if (n === 4 && t) return `M2 ${h * 0.66}L9 ${h * 0.66 + 3}L12 ${h * 0.66 + 10}M${w - 1} ${h * 0.42}L${w - 8} ${h * 0.42 + 4}L${w - 9} ${h * 0.42 + 11}`; // cracks at the edges
            return "";
        }
        if (kind === "habitat") {
            const k = t ? 3 : 1, b = t ? 5 : 2;
            if (n === 2 && t) { let d = ""; for (let i = 1; i < k; i++) for (const s of [0, 1]) { const x = s ? w - 5 : -1.6, z = i * h / k; d += `M${x} ${z - 1.6}H${x + 6.6}V${z + 1.6}H${x}Z`; } return d; } // the hoops' ends
            if (n === 3 && t) return `M${w - 6.6} ${h * 0.4}h3.6V${h * 0.6}h-3.6Z`; // the zip's band
            if (n === 4 && t) { let d = `M9 ${h / 3}H20M9 ${h * 2 / 3}H20M${w - 9} ${h / 3}H${w - 20}M${w - 9} ${h * 2 / 3}H${w - 20}`; for (let z = h * 0.4 + 2; z < h * 0.6; z += 3) d += `M${w - 6.2} ${z}h2.8`; return d; }
            return "";
        }
        if (kind === "mat") {
            const a = t ? -5 : -2, b = t ? 8 : 3.4, m = (a + b) / 2;
            if (n === 2) return `M${a} 0H${b}V${h}H${a}ZM${w - b} 0H${w - a}V${h}H${w - b}Z`;
            if (n === 3 && t) { const k = Math.max(1, Math.round(h / 26)); let d = ""; for (let i = 0; i < k; i++) for (const x of [m, w - m]) { const z = (i + 0.5) * h / k; d += `M${x} ${z - 4.4}L${x + 3} ${z}L${x} ${z + 4.4}L${x - 3} ${z}Z`; } return d; }
            if (n === 4 && t) { let d = ""; for (let z = 9; z < h - 3; z += 9) d += `M${b} ${z}H${w - b}`; return d; } // the weave
            return "";
        }
        if (kind === "peeling") { // on the edges, never in a corner; none on a low card
            if (!t || h < 160) return "";
            const c = w * 0.64, z = h * 0.62, L = Math.min(34, w * 0.12), at = p => p((u, v) => `${c + u * L} ${v}`) + p((u, v) => `${w - v * 0.7} ${z + u * 28}`); // u along the edge, v in from it
            if (n === 2) return at(p => `M${p(-1.15, 0)}L${p(-0.94, 3)}L${p(-1.02, 6)}L${p(-0.8, 8)}L${p(0.86, 10)}L${p(1.02, 6.4)}L${p(0.9, 4)}L${p(1.2, 0)}Z`); // the bare wall
            if (n === 3) return at(p => `M${p(-0.85, 8)}L${p(-0.6, 12.4)}L${p(-0.26, 15.6)}L${p(-0.06, 21.4)}L${p(0.18, 18)}L${p(0.4, 19.2)}L${p(0.72, 13.4)}L${p(1.1, 8.6)}L${p(0.4, 11)}L${p(-0.2, 9.8)}Z`); // the curl's shadow
            if (n === 5) return at(p => `M${p(-0.95, 5)}L${p(-0.7, 9.4)}L${p(-0.36, 12.6)}L${p(-0.16, 18.4)}L${p(0.08, 15)}L${p(0.3, 16.2)}L${p(0.62, 10.4)}L${p(1, 5.6)}L${p(0.3, 8)}L${p(-0.3, 6.8)}Z`); // the paint, a tongue of it torn loose and folded over
            return "";
        }
        if (kind === "timbered") {
            const p = t ? 5 : 2, a = t ? -5 : -1.6, o = t ? 9 : 3, b = y - (t ? 1 : 0.4), v = b / 2, e = t ? 2.6 : 1.4;
            if (n === 2) return `M${a} ${b - 1}H${p}V${h}H${a}ZM${w - p} ${b - 1}H${w - a}V${h}H${w - p}ZM${-o} 0H${w + o}A${e} ${v} 0 0 1 ${w + o} ${b}H${-o}A${e} ${v} 0 0 1 ${-o} 0Z`;
            if (n === 3) return `M${w + o + e * 0.8} ${v}A${e * 0.8} ${v * 0.8} 0 1 1 ${w + o - e * 0.8} ${v}A${e * 0.8} ${v * 0.8} 0 1 1 ${w + o + e * 0.8} ${v}Z`; // the sawn end
            if (n === 4 && t) return `M${-o + 4} ${b * 0.72}H${w * 0.4}M${w * 0.52} ${b * 0.72}H${w + o - 8}M${p - 2.4} ${b + 14}V${h - 5}M${w - a - 2.4} ${b + 14}V${h - 5}M${w + o + 0.6} ${v}V${v + 0.6}`;
            if (n === 5 && t) return `M${p} ${b}H${p + 11}L${p} ${b + 13}ZM${w - p} ${b}H${w - p - 11}L${w - p} ${b + 13}Z`;
            return "";
        }
        if (kind === "impasto") {
            const k = t ? 1 : 0.5;
            if (n === 2) return `M${w - 2 * k} ${h - 2 * k}L${w * 0.6} ${h}L${2 * k} ${h - 3 * k}L${9 * k} ${h - 6 * k}L${w * 0.6} ${h - 4 * k}L${w - 7 * k} ${h - 7 * k}L${w - 5 * k} ${h * 0.5}L${w} ${h * 0.42}Z`; // paint pushed up by the knife
            if (n === 3) return `M0 ${3 * k}L${w * 0.3} 0L${w - 5 * k} ${2 * k}L${w * 0.78} ${5.5 * k}L${w * 0.44} ${4 * k}L${w * 0.2} ${7 * k}L${7 * k} ${7.5 * k}L${5 * k} ${h * 0.5}L${1.4 * k} ${h * 0.82}Z`; // the ridge of light
            return "";
        }
        if (kind === "tracery") {
            const c = t ? Math.min(74, w * 0.3) : 19, o = t ? 4 : 1.6, side = (x, s) => `M${x - s * o} ${y + 1.5}V${t ? 1 : 0.6}H${x + s * (t ? 5 : 2)}Q${x + s * c * 0.2} ${y * 0.74} ${x + s * c} ${y + 1.5}Z` + (t ? disc(x + s * 5, y - 5, 2) + disc(x + s * 12.4, y - 2.6, 1.3) : "");
            if (n === 2) return side(0, 1) + side(w, -1) + (t ? `M${-o} ${y + 1}H1.6V${h}H${-o}ZM${w - 1.6} ${y + 1}H${w + o}V${h}H${w - 1.6}ZM${-o - 3} ${h - 5}H${w + o + 3}V${h}H${-o - 3}Z` : "");
            if (n === 3 && t) return `M${-o - 1} 1.4L${0.5} -4L6 1.4ZM${w + o + 1} 1.4L${w - 0.5} -4L${w - 6} 1.4Z`; // the points
            return "";
        }
        if (kind === "crooked") { // everything leans one way: the boards by l to the right, the beam down by s
            const l = t ? 3 : 1.5, s = t ? 3 : 1.2, o = t ? 5 : 2, a = t ? 9 : 4.2, z = y - a + 1, c = w * 0.8, f = h - 3;
            if (n === 2) return `M${-o} ${z - 0.5}L${w + o} ${z + s + 0.5}L${w + o - 1} ${z + s + a}L${-o - 1} ${z + a - 0.5}Z`;
            if (n === 3) return [0.03, 0.97].map(f => disc(w * f, z + s * f + a / 2, t ? 1.3 : 0.8)).join("");
            if (n === 4 && t) { const k = Math.max(2, Math.round(w / 46)); let d = ""; for (let i = 1; i < k; i++) d += `M${i * w / k + l} ${y + s * i / k}L${i * w / k} ${h}`; return d; }
            if (n === 5 && t) return `M${c - 25} ${f - 2}L${c + 24} ${f - 7}L${c + 25} ${f + 2}L${c - 24} ${f + 7}Z`; // the short plank, the crack above it
            if (n === 6 && t) return disc(c - 19, f + 2, 1.5) + disc(c + 19, f - 2, 1.5) + (h < 160 ? "" : `M${c - 2} ${f - 4}L${c + 1} ${f - 11}L${c - 2.4} ${f - 15}L${c + 0.6} ${f - 23}L${c - 0.6} ${f - 15.4}L${c + 3} ${f - 11}L${c + 1.6} ${f - 4.4}Z`); // no room for the crack under a low card's words
            return "";
        }
        if (kind === "sailcloth") { // the spars, thicker in the middle; the lacing over them
            const r = t ? 3 : 1.8, a = t ? 5 : 2, spar = c => `M${-a} ${c - r * 0.5}Q${m} ${c - r * 1.5} ${w + a} ${c - r * 0.5}V${c + r * 0.5}Q${m} ${c + r * 1.5} ${-a} ${c + r * 0.5}Z`, up = y - r - 0.5, low = t || plain, dn = low ? h - up : h - 1; // the bar: a thin lower one, clear of the date
            if (n === 2) return spar(up) + (low ? spar(dn) : `M${-a} ${h - 1.8}H${w + a}V${h}H${-a}Z`);
            let d = "";
            if (n === 4) for (let i = 0, k = Math.max(3, Math.round(w / (t ? 20 : 15))); i < k; i++) { const x = (i + 0.5) * w / k, e = t ? 4 : 2.2; d += `M${x - 1.5} ${up - e}L${x + 1.5} ${up + e + 1.5}` + (low ? `M${x + 1.5} ${dn - e - 1.5}L${x - 1.5} ${dn + e}` : ""); }
            return d;
        }
        return "";
    }

    // the outline inset by i (half the stroke, or the double's distance)
    function d(w: real, h: real, i: real): string {
        if (older) return Older.outline(kind, w, h, i);
        if (kind === "tag") {
            const k = cut + 0.414 * i;
            return tall ? `M${k} ${i}L${w - k} ${i}L${w - i} ${k}L${w - i} ${h - i}L${i} ${h - i}L${i} ${k}Z`
                : `M${k} ${i}L${w - i} ${i}L${w - i} ${h - i}L${k} ${h - i}L${i} ${h - k}L${i} ${k}Z`;
        }
        if (kind === "hull") {
            const k = chamfer + 0.414 * i;
            return `M${k} ${i}L${w - k} ${i}L${w - i} ${k}L${w - i} ${h - k}L${w - k} ${h - i}L${k} ${h - i}L${i} ${h - k}L${i} ${k}Z`;
        }
        if (kind === "crt") {
            const r = corner, b = bow, x0 = i, y0 = i, x1 = w - i, y1 = h - i;
            return `M${x0 + r} ${y0 + b}Q${w / 2} ${y0 - b} ${x1 - r} ${y0 + b}Q${x1 - b} ${y0 + b} ${x1 - b} ${y0 + r}`
                + `Q${x1 + b} ${h / 2} ${x1 - b} ${y1 - r}Q${x1 - b} ${y1 - b} ${x1 - r} ${y1 - b}`
                + `Q${w / 2} ${y1 + b} ${x0 + r} ${y1 - b}Q${x0 + b} ${y1 - b} ${x0 + b} ${y1 - r}`
                + `Q${x0 - b} ${h / 2} ${x0 + b} ${y0 + r}Q${x0 + b} ${y0 + b} ${x0 + r} ${y0 + b}Z`;
        }
        if (kind === "notched") {
            // each corner a quarter circle round the box's own corner, bulging into the panel (0.552: a circle's cubic)
            const R = notch + i, q = 0.552 * notch;
            return `M${R} ${i}L${w - R} ${i}C${w - R} ${i + q} ${w - i - q} ${R} ${w - i} ${R}L${w - i} ${h - R}`
                + `C${w - i - q} ${h - R} ${w - R} ${h - i - q} ${w - R} ${h - i}L${R} ${h - i}`
                + `C${R} ${h - i - q} ${i + q} ${h - R} ${i} ${h - R}L${i} ${R}C${i + q} ${R} ${R} ${i + q} ${R} ${i}Z`;
        }
        if (kind === "inked" || kind === "pricked" || kind === "taped") {
            const q = Math.max(0, Math.min(radius, h / 2, w / 2) - i);
            return `M${i + q} ${i}H${w - i - q}A${q} ${q} 0 0 1 ${w - i} ${i + q}V${h - i - q}A${q} ${q} 0 0 1 ${w - i - q} ${h - i}`
                + `H${i + q}A${q} ${q} 0 0 1 ${i} ${h - i - q}V${i + q}A${q} ${q} 0 0 1 ${i + q} ${i}Z`;
        }
        if (kind === "stepped") {
            const s = step, r = run;
            return `M${i} ${3 * s + i}H${r}V${2 * s + i}H${2 * r}V${s + i}H${3 * r}V${i}H${w - 3 * r}V${s + i}H${w - 2 * r}V${2 * s + i}H${w - r}V${3 * s + i}H${w - i}V${h - i}H${i}Z`;
        }
        if (kind === "waterline") {
            const k = Math.max(0, Math.min(band, h / 2) - i), L = lean;
            return `M${i} ${i}H${w - i}L${w - i - L} ${h - i - k}Q${w - i - L} ${h - i} ${w - i - L - k} ${h - i}H${i + L + k}Q${i + L} ${h - i} ${i + L} ${h - i - k}Z`;
        }
        if (kind === "box") {
            const L = lid, o = overhang;
            return `M${i} ${i}H${w - i}V${L}H${w - o - i}V${h - i}H${o + i}V${L}H${i}Z`;
        }
        if (kind === "dossier")
            return `M${i} ${i}H${w - ear}L${w - i} ${ear}V${h - i}H${i}Z`;
        if (kind === "ogee") {
            const c = w / 2, s = Math.min(w * 0.32, tall ? 110 : 40), y = rise + i;
            return `M${i} ${y}H${c - s}C${c - s * 0.45} ${y} ${c - s * 0.2} ${rise * 0.55 + i} ${c} ${i}C${c + s * 0.2} ${rise * 0.55 + i} ${c + s * 0.45} ${y} ${c + s} ${y}H${w - i}V${h - i}H${i}Z`;
        }
        if (kind === "pillars") {
            const c = tall ? 10 : 3, o = (tall ? 5 : 2) + i;
            return `M${i} ${i}H${w - i}V${c}H${w - o}V${h - c}H${w - i}V${h - i}H${i}V${h - c}H${o}V${c}H${i}Z`;
        }
        if (kind === "cog") { // a tooth every 44 px or so, its flanks slanting
            const t = (tall ? 5 : 3) + i, n = tall ? Math.max(1, Math.round(h / 44)) : 1, half = tall ? 9 : h * 0.24, p = h / n;
            let right = "", left = "";
            for (let k = 0; k < n; k++) {
                const a = (k + 0.5) * p - half, b = (k + 0.5) * p + half;
                right += `L${w - t} ${a}L${w - i} ${a + 3}V${b - 3}L${w - t} ${b}`;
                left = `L${t} ${b}L${i} ${b - 3}V${a + 3}L${t} ${a}` + left;
            }
            return `M${t} ${i}H${w - t}${right}V${h - i}H${t}${left}Z`;
        }
        if (kind === "pauldron") {
            const P = tall ? 34 : Math.round(h * 0.42), o = (tall ? 7 : 3) + i, r = tall ? 16 : Math.min(10, P * 0.6), q = tall ? 12 : Math.min(5, P * 0.3), c = tall ? 12 : 5;
            return `M${i + r} ${i}H${w - i - r}A${r} ${r} 0 0 1 ${w - i} ${i + r}V${P - q}Q${w - i} ${P} ${w - o} ${P}V${h - i - c}L${w - o - c} ${h - i}`
                + `H${o + c}L${o} ${h - i - c}V${P}Q${i} ${P} ${i} ${P - q}V${i + r}A${r} ${r} 0 0 1 ${i + r} ${i}Z`;
        }
        if (kind === "pixel") {
            const a = (tall ? 4 : 3) + i, b = (tall ? 8 : 6) + i;
            return `M${b} ${i}H${w - b}V${a}H${w - a}V${b}H${w - i}V${h - b}H${w - a}V${h - a}H${w - b}V${h - i}H${b}V${h - a}H${a}V${h - b}H${i}V${b}H${a}V${a}H${b}Z`;
        }
        if (kind === "splat")
            return paint(w, h, i);
        if (kind === "brushed")
            return `M0 0H${w}V${h}H0Z`;
        if (kind === "block") // the face the content stands on; the other two are the marks
            return `M0 ${slab}H${w - slab}V${h}H0Z`;
        if (kind === "picket") {
            const n = Math.max(3, Math.round(w / (tall ? 26 : 15))), p = (w - 2 * i) / n, g = tall ? 2.5 : 1.5, y = rise + i;
            let d = `M${i} ${h - i}V${y}`;
            for (let k = 0; k < n; k++) { // each tip a point, a gap between it and the next
                const a = i + k * p + (k ? g : 0), b = i + (k + 1) * p - (k < n - 1 ? g : 0), m = (a + b) / 2;
                d += `${k ? `H${a}` : ""}V${y - rise * 0.45}L${m} ${i}L${b} ${y - rise * 0.45}V${y}`;
            }
            return d + `V${h - i}Z`;
        }
        if (kind === "fan") { // each upper corner three scallops on a quarter circle round (R, R)
            const R = tall ? 21 : Math.min(15, h * 0.32), q = R - i, at = a => [R - q * Math.cos(a), R - q * Math.sin(a)], t = Math.PI / 6;
            const [ax, ay] = at(t), [bx, by] = at(2 * t), r = q * 0.3;
            return `M${i} ${h - i}V${R}A${r} ${r} 0 0 1 ${ax} ${ay}A${r} ${r} 0 0 1 ${bx} ${by}A${r} ${r} 0 0 1 ${R} ${i}H${w - R}`
                + `A${r} ${r} 0 0 1 ${w - bx} ${by}A${r} ${r} 0 0 1 ${w - ax} ${ay}A${r} ${r} 0 0 1 ${w - i} ${R}V${h - i}Z`;
        }
        if (kind === "ticket") { // under the rail, the foot torn
            const o = stand + i, y = h - i, z = tall ? 5 : 3, n = Math.max(4, Math.round((w - 2 * o) / (tall ? 11 : 8))), p = (w - 2 * o) / n;
            let d = `M${o} ${beam / 2}H${w - o}V${y - z}`;
            for (let k = n - 1; k >= 0; k--) d += `L${o + (k + 0.5) * p} ${y}L${o + k * p} ${y - z}`;
            return d + "Z";
        }
        if (kind === "knobs") {
            const o = stand + i, q = tall ? 12 : 7;
            return `M${o + q} ${o}H${w - o - q}A${q} ${q} 0 0 1 ${w - o} ${o + q}V${h - o - q}A${q} ${q} 0 0 1 ${w - o - q} ${h - o}H${o + q}A${q} ${q} 0 0 1 ${o} ${h - o - q}V${o + q}A${q} ${q} 0 0 1 ${o + q} ${o}Z`;
        }
        if (kind === "shards") {
            const c = tall ? 18 : 9;
            return `M${i} ${i}H${w - c}L${w - i} ${c}V${h - i}H${c}L${i} ${h - c}Z`;
        }
        if (kind === "cabin") {
            const o = stand + i;
            return `M${o} ${beam / 2}H${w - o}V${h - legs}H${o}Z`;
        }
        if (kind === "ironwork")
            return `M${i} ${rise + i}H${w - i}V${h - i}H${i}Z`;
        if (kind === "airlock") {
            const c = tall ? 16 : 8, b = tall ? 6 : 3, m = h / 2 + 4, latch = (x, s) => tall && h > 130 ? `V${m - s * 24}L${x - s * 5} ${m - s * 18}V${m + s * 18}L${x} ${m + s * 24}` : "";
            return `M${c} ${i}H${w - c}L${w - i} ${c}${latch(w - i, 1)}V${h - b}L${w - b} ${h - i}H${b}L${i} ${h - b}${latch(i, -1)}V${c}Z`;
        }
        if (kind === "dome") {
            const q = tall ? 12 : 8, y = rise + i, b = h - legs - i;
            return `M${i + q} ${y}H${w - i - q}A${q} ${q} 0 0 1 ${w - i} ${y + q}V${b - q}A${q} ${q} 0 0 1 ${w - i - q} ${b}H${i + q}A${q} ${q} 0 0 1 ${i} ${b - q}V${y + q}A${q} ${q} 0 0 1 ${i + q} ${y}Z`;
        }
        if (kind === "falsefront") {
            const o = stand + i, g = w * 0.27, top = tall ? -7 : -3;
            return `M${o} ${rise}H${w / 2 - g}V${top}H${w / 2 + g}V${rise}H${w - o}V${h - legs}H${o}Z`;
        }
        if (kind === "carton")
            return `M${i} ${rise + i}H${w - i}V${h - i}H${i}Z`;
        if (kind === "ledges") {
            const q = Math.max(1, bend - i);
            return `M${i} ${i}H${w - i - q}A${q} ${q} 0 0 1 ${w - i} ${i + q}V${h - i}H${i}Z`;
        }
        if (kind === "bunker") { // three steps at each upper corner, an opening in the foot, a bite out of a tall one's top
            const s = tall ? 5 : 3, m = w / 2, a = Math.min(w * 0.18, tall ? 46 : 18), g = tall ? 15 : plain ? 8 : 0, b = tall ? 4 : 2.5, r = w - i; // the bar has no room for the opening
            return `M${3 * s} ${i}` + (tall || plain ? `H${w * 0.72 - 2 * b}v${b}h${b}v${b}h${2 * b}v${-b}h${b}v${-b}` : "") + `H${w - 3 * s}V${s + i}H${w - 2 * s}V${2 * s + i}H${w - s}V${3 * s + i}H${r}V${h - i}` + (g ? `H${m + a}V${h - g / 2}H${m + a - s}V${h - g}H${m - a + s}V${h - g / 2}H${m - a}V${h - i}` : "") + `H${i}V${3 * s + i}H${s}V${2 * s + i}H${2 * s}V${s + i}H${3 * s}Z`;
        }
        if (kind === "ruin") {
            const y = rise, p = [[0, 0.1], [0.3, 0], [0.33, 0.45], [0.39, 0.3], [0.43, 1], [0.52, 0.8], [0.6, 1.1], [0.66, 0.55], [0.72, 0.7], [0.76, 0.15], [0.9, 0.25], [1, 0.05]];
            return "M" + p.map(([a, b]) => `${i + a * (w - 2 * i)} ${i + b * y}`).join("L") + `V${h - i}H${i}Z`;
        }
        if (kind === "jigsaw") {
            const q = tall ? 6 : 4, r = tall ? 9.5 : 4.8, n = tall ? 5 : 2.6, k = tall ? 4 : 2, y = rise + i, m = w * 0.3, s = h * 0.86, e = w - i;
            // the neck narrows, then the round head; the hollow the same, turned
            return `M${i + q} ${y}H${m - n - k}Q${m - n} ${y} ${m - n} ${y - k}A${r} ${r} 0 1 1 ${m + n} ${y - k}Q${m + n} ${y} ${m + n + k} ${y}H${e - q}A${q} ${q} 0 0 1 ${e} ${y + q}` + (tall && h > 130 ? `V${s - n - k}Q${e} ${s - n} ${e - k} ${s - n}A${r} ${r} 0 1 0 ${e - k} ${s + n}Q${e} ${s + n} ${e} ${s + n + k}` : "")
                + `V${h - i - q}A${q} ${q} 0 0 1 ${e - q} ${h - i}H${i + q}A${q} ${q} 0 0 1 ${i} ${h - i - q}V${y + q}A${q} ${q} 0 0 1 ${i + q} ${y}Z`;
        }
        if (kind === "noren") {
            const y = rise + i, b = h - i, e = w - i;
            if (!tall) return `M${i} ${y}H${e}V${b}H${i}Z`;
            const s = 15, p = w / 3, q = 2 * w / 3; // the slits; the last flap's foot lifted by the wind
            return `M${i} ${y}H${e}V${b - 11}Q${w - p * 0.3} ${b - 12} ${w - p * 0.55} ${b - 4}Q${w - p * 0.8} ${b + 1} ${q + 3} ${b - 3}L${q} ${b - s}L${q - 2} ${b}H${p + 2}L${p} ${b - s}L${p - 2} ${b}H${i}Z`;
        }
        if (kind === "rooftile") return `M${i} ${rise}H${w - i}V${h - i}H${i}Z`;
        if (kind === "command") return facets(w, h, i, tall ? 18 : 9, 0.36);
        if (kind === "hide") { // its edges drawn in between the laces
            const z = tall ? 7 : 1, x = tall ? 5 : 3.5, k = tall ? Math.max(2, Math.round(w / 56)) : 1, m = tall ? Math.max(1, Math.round(h / 56)) : 1, e = tall ? 4 : 1.2, a = (w - 2 * x) / k, b = (h - 2 * z) / m;
            let d = `M${x} ${z}`;
            for (let j = 0; j < k; j++) d += `Q${x + (j + 0.5) * a} ${z + e} ${x + (j + 1) * a} ${z}`;
            for (let j = 0; j < m; j++) d += `Q${w - x - e} ${z + (j + 0.5) * b} ${w - x} ${z + (j + 1) * b}`;
            for (let j = k; j > 0; j--) d += `Q${x + (j - 0.5) * a} ${h - z - e} ${x + (j - 1) * a} ${h - z}`;
            for (let j = m; j > 0; j--) d += `Q${x + e} ${z + (j - 0.5) * b} ${x} ${z + (j - 1) * b}`;
            return d + "Z";
        }
        if (kind === "hatchway") { const b = tall ? 30 : 11; return `M${i} ${i}H${w - b}L${w - i} ${b}V${h - i}H${i}Z`; }
        if (kind === "vanity") { const R = Math.min(tall ? 30 : h * 0.45, w / 4), z = h - (tall ? 6 : 2.4); return `M${i} ${z}V${R}A${R - i} ${R - i} 0 0 1 ${R} ${i}H${w - R}A${R - i} ${R - i} 0 0 1 ${w - i} ${R}V${z}Z`; }
        if (kind === "outrigger") { const f = h - (h > 130 ? 11 : h < 44 ? 3 : 8), c = tall ? 6 : 4, a = tall ? 30 : 12, b = tall ? 52 : 24; return `M${i + c} ${i}H${w - i - c}Q${w - i} ${i} ${w - i} ${i + c}V${f - a}Q${w - i} ${f} ${w - i - b} ${f}H${i + b}Q${i} ${f} ${i} ${f - a}V${i + c}Q${i} ${i} ${i + c} ${i}Z`; }
        if (kind === "collar") { const s = Math.min(tall ? 24 : (h - rise) * 0.4, w / 4); return `M${i} ${h - i}V${rise + s}Q${i} ${rise} ${i + s * 1.3} ${rise}H${w - i - s * 1.3}Q${w - i} ${rise} ${w - i} ${rise + s}V${h - i}Z`; }
        if (kind === "clapboard") { const m = Math.max(tall ? 3 : 2, Math.round((h - rise) / (tall ? 25 : 14))), s = (h - i - rise) / m, o = tall ? 3.6 : 2; let d = `M${i + o} ${rise}H${w - i - o}`; for (let n = 1; n <= m; n++) d += `L${w - i} ${rise + n * s}` + (n < m ? `H${w - i - o}` : ""); d += `H${i}`; for (let n = m - 1; n >= 0; n--) d += `L${i + o} ${rise + n * s}` + (n ? `H${i}` : ""); return d + "Z"; }
        if (kind === "awning") { const e = tall ? 8 : 3; return `M${i + e} ${rise - 3}H${w - i - e}L${w - i} ${h - i}H${i}Z`; }
        if (kind === "grate") { const c = tall ? 7 : 3; return `M${i + c} ${i}H${w - i - c}L${w - i} ${i + c}V${h - i}H${i}V${i + c}Z`; }
        if (kind === "girder") return `M${i} ${rise - 1}H${w - i}V${h - (tall ? 7 : 2)}H${i}Z`;
        if (kind === "quoins") return `M${i} ${i}H${w - i}V${h - i}H${i}Z`;
        if (kind === "turf") { const c = tall ? 12 : 5; return `M${i} ${rise}H${w - i}V${h - c * 1.3}L${w - i - c * 0.4} ${h - c * 0.6}L${w - i - c * 1.4} ${h - i}H${i + c * 1.1}L${i + c * 0.7} ${h - c * 0.5}L${i} ${h - c * 0.9}Z`; }
        if (kind === "habitat") { const k = tall ? 3 : 1, b = tall ? 5 : 2, z = (h - 2 * i) / k; let d = `M${i + b} ${i}H${w - i - b}`; for (let n = 0; n < k; n++) d += `Q${w - i + b} ${i + (n + 0.5) * z} ${w - i - b} ${i + (n + 1) * z}`; d += `H${i + b}`; for (let n = k; n > 0; n--) d += `Q${i - b} ${i + (n - 0.5) * z} ${i + b} ${i + (n - 1) * z}`; return d + "Z"; }
        if (kind === "mat" || kind === "peeling") return `M${i} ${i}H${w - i}V${h - i}H${i}Z`;
        if (kind === "timbered" || kind === "tracery") return `M${i} ${rise}H${w - i}V${h - i}H${i}Z`;
        if (kind === "impasto") { const k = tall ? 1 : 0.5; return `M${i} ${3 * k + i}L${w * 0.3} ${i}L${w - 5 * k - i} ${2 * k + i}L${w - i} ${h * 0.42}L${w - 2 * k - i} ${h - 2 * k - i}L${w * 0.6} ${h - i}L${2 * k + i} ${h - 3 * k - i}L${1.4 * k + i} ${h * 0.82}Z`; }
        if (kind === "crooked") { const l = tall ? 3 : 1.5, s = tall ? 3 : 1.2; return `M${i + l} ${rise}L${w - i} ${rise + s}L${w - i - l} ${h - i}H${i}Z`; }
        if (kind === "sailcloth") {
            const y = rise, b = tall ? Math.min(14, h * 0.08) : 5, f = h - (tall || plain ? y : 1);
            return `M${i} ${y}H${w - i}Q${w - i - b} ${h / 2} ${w - i} ${f}H${i}Q${i + b} ${h / 2} ${i} ${y}Z`;
        }
        if (kind === "suitcase") {
            const q = Math.max(0, Math.min(radius, h / 2, w / 2) - i);
            return `M${i + q} ${i}H${w - i - q}A${q} ${q} 0 0 1 ${w - i} ${i + q}V${h - i - q}A${q} ${q} 0 0 1 ${w - i - q} ${h - i}`
                + `H${i + q}A${q} ${q} 0 0 1 ${i} ${h - i - q}V${i + q}A${q} ${q} 0 0 1 ${i + q} ${i}Z`;
        }
        if (kind === "gable")
            return `M${i} ${rise + i * 0.5}L${w / 2} ${i}L${w - i} ${rise + i * 0.5}L${w - i} ${h - i}L${i} ${h - i}Z`;
        if (kind === "skew")
            return `M${cut + i} ${i}L${w - i} ${i}L${w - cut - i} ${h - i}L${i} ${h - i}Z`;
        if (tall) {
            const f = foot - i;
            return `M${i} ${i}L${w - i} ${i}L${w - i} ${h}C${w - i} ${h + f * 0.45} ${w * 0.62} ${h + f * 0.8} ${w / 2} ${h + f}`
                + `C${w * 0.38} ${h + f * 0.8} ${i} ${h + f * 0.45} ${i} ${h}Z`;
        }
        const c = cut + i * 0.5;
        return `M${c} ${i}L${w - c} ${i}L${w - i} ${h / 2}L${w - c} ${h - i}L${c} ${h - i}L${i} ${h / 2}Z`;
    }

    // the cartoon's hard drop, under the panel
    Shape {
        visible: root.kind === "inked"
        x: 3
        y: 3
        z: -1
        width: root.width
        height: root.height
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: Theme.dark ? "#000000" : Theme.c.ink
            strokeColor: "transparent"
            PathSvg { path: root.kind === "inked" && root.width > 0 ? root.d(root.width, root.height, 0) : "" }
        }
    }
    // group four's parts behind the body
    ShapePath {
        fillColor: root.kind === "knobs" ? Theme.c.liquid : root.kind === "shards" ? Theme.c.foam : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.behind(0) }
    }
    ShapePath {
        fillColor: root.kind === "knobs" ? Theme.c.brass : root.kind === "shards" ? Theme.c.liquid : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.behind(1) }
    }
    ShapePath {
        fillColor: root.kind === "knobs" ? Theme.c.accent : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.kind === "knobs" ? root.behind(2) : "" }
    }
    ShapePath {
        fillColor: root.kind === "knobs" ? Theme.c.sage : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.kind === "knobs" ? root.behind(3) : "" }
    }
    // group five's parts behind the body: the dome's legs, the carton's inside; then the glass, the flaps
    readonly property string fifth: ["airlock", "dome", "falsefront", "carton", "ledges", "ruin", "noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning"].concat(Older.OUTLINES).includes(kind) ? kind : ""
    ShapePath {
        fillColor: root.fifth === "dome" ? root.line : root.fifth === "ruin" ? Theme.c.brass : root.fifth === "carton" ? Qt.darker(Theme.c.brass, 1.6) : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.fifth ? root.five(0) : "" }
    }
    ShapePath {
        fillColor: root.fifth === "dome" ? Qt.rgba(Theme.c.liquid.r, Theme.c.liquid.g, Theme.c.liquid.b, 0.6) : root.fifth === "carton" ? (Theme.dark ? Qt.lighter(Theme.c.raised, 1.6) : Theme.c.raised) : root.fifth === "noren" ? root.fill : "transparent"
        strokeColor: ["dome", "carton", "noren"].includes(root.fifth) ? root.line : "transparent"
        strokeWidth: root.edge
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.fifth ? root.five(1) : "" }
    }
    ShapePath {
        fillColor: root.fill
        strokeColor: root.kind === "brushed" || root.kind === "block" ? "transparent" : root.kind === "ledges" ? Theme.c.accent : root.ink
        strokeWidth: root.edge
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.drawn && root.width > 0 ? root.d(root.width, root.height, root.edge / 2) : "" }
    }
    // group three's second colour: the brush stroke, the block's top face, the brass shells (their ribs are lines, below)
    ShapePath {
        readonly property string k: root.drawn && root.width > 0 ? root.kind : ""
        fillColor: k === "brushed" ? Theme.c.ink : k === "block" ? Theme.c.accentSoft : k === "fan" ? Theme.c.brass : "transparent"
        strokeColor: "transparent"
        PathSvg {
            path: {
                const w = root.width, h = root.height, t = root.tall, s = root.slab;
                if (root.kind === "block" && w > 0) return `M0 ${s}L${s} 0H${w}L${w - s} ${s}Z`;
                if (root.kind === "fan" && w > 0) { // the two shells, filled
                    const R = t ? 21 : Math.min(15, h * 0.32), q = R - 0.5, r = q * 0.3, T = Math.PI / 6, X = n => R - q * Math.cos(n * T), Y = n => R - q * Math.sin(n * T);
                    const half = (f, s) => `M${f(R)} ${R}L${f(0.5)} ${R}` + [1, 2, 3].map(n => `A${r} ${r} 0 0 ${s} ${f(X(n))} ${Y(n)}`).join("") + "Z";
                    return half(x => x, 1) + half(x => w - x, 0);
                }
                if (root.kind !== "brushed" || w <= 0) return "";
                const a = t ? 10 : 5, b = a * 0.75, e = w * (t ? 0.94 : 0.9), f = h * (t ? 0.86 : 0.8), o = t ? 3 : 1.5; // the two arms' weight, their ends, the overshoot
                return `M${-o} ${a * 0.4}Q${-o} ${-o} ${a} ${-o}C${w * 0.3} ${-o - 0.6} ${w * 0.6} ${0.4} ${e} ${-0.4}L${e - a * 2.2} ${a * 0.16}H${e + a}L${e - a * 1.4} ${a * 0.42}L${e - a * 0.4} ${a * 0.6}`
                    + `C${w * 0.6} ${a * 0.62} ${w * 0.3} ${a * 0.8} ${b + 2} ${a - o * 0.4}Q${b - 0.4} ${a} ${b - 0.6} ${a + 3}C${b - 0.2} ${h * 0.35} ${b * 0.7} ${h * 0.6} ${b * 0.6} ${f - a}`
                    + `L${b * 0.35} ${f + a * 0.8}L${b * 0.2} ${f - a * 0.6}L${-0.4} ${f + a * 0.2}C${-o * 0.8} ${h * 0.6} ${-o * 0.4} ${h * 0.3} ${-o} ${a * 0.4}Z`;
            }
        }
    }
    ShapePath { // the shells' ribs, cut into the brass
        fillColor: "transparent"
        strokeColor: root.drawn && root.kind === "fan" ? Theme.c.surface : "transparent"
        strokeWidth: root.tall ? 1.2 : 0.9
        PathSvg {
            path: {
                if (root.kind !== "fan" || root.width <= 0) return "";
                const w = root.width, R = root.tall ? 21 : Math.min(15, root.height * 0.32), q = R - 1;
                return [15, 30, 45, 60, 75].map(g => { const c = R - q * Math.cos(g * Math.PI / 180), y = R - q * Math.sin(g * Math.PI / 180); return `M${R} ${R}L${c} ${y}M${w - R} ${R}L${w - c} ${y}`; }).join("");
            }
        }
    }
    ShapePath { // the block's right face, in its own shade
        fillColor: root.kind === "block" ? Theme.c.accent : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.kind === "block" && root.width > 0 ? `M${root.width - root.slab} ${root.slab}L${root.width} 0V${root.height - root.slab}L${root.width - root.slab} ${root.height}Z` : "" }
    }
    // the iron stands on the wallpaper: a thin light edge by day, or it is lost on a dark one
    ShapePath {
        fillColor: "transparent"
        strokeColor: root.kind === "ironwork" ? Qt.rgba(Theme.c.surface.r, Theme.c.surface.g, Theme.c.surface.b, 0.55) : "transparent"
        strokeWidth: 1.5
        PathSvg { path: root.kind === "ironwork" ? iron.path : "" }
    }
    ShapePath {
        fillColor: "transparent"
        strokeColor: root.kind === "ironwork" ? Qt.rgba(Theme.c.surface.r, Theme.c.surface.g, Theme.c.surface.b, 0.55) : "transparent"
        strokeWidth: root.tall ? 3.5 : 2.7
        capStyle: ShapePath.RoundCap
        PathSvg { path: bracket.path }
    }
    ShapePath { // group four over the body's edge: the rail and its clips, the roof, the floor beam, the iron
        fillColor: root.kind === "ticket" || root.kind === "cabin" || root.kind === "ironwork" ? Theme.c.brass : "transparent"
        strokeColor: "transparent"
        PathSvg {
            id: iron
            path: {
                const w = root.width, h = root.height, t = root.tall, b = root.beam;
                if (w <= 0) return "";
                if (root.kind === "ticket") return `M0 0H${w}V${b}H0Z` + [0.2, 0.8].map(p => `M${w * p - (t ? 9 : 5)} ${b}H${w * p + (t ? 9 : 5)}V${b + (t ? 5 : 2)}H${w * p - (t ? 9 : 5)}Z`).join("");
                if (root.kind === "cabin") return `M0 ${b}L${t ? 5 : 2} 0H${w - (t ? 5 : 2)}L${w} ${b}ZM${root.stand - 2} ${h - root.legs}H${w - root.stand + 2}V${h - root.legs + (t ? 3 : 2)}H${root.stand - 2}Z`;
                if (root.kind === "ironwork") { // spears with wide gaps, none under the lantern; the lantern's cap and foot
                    const y = root.rise, up = t ? 13 : 7, n = Math.max(2, Math.round((w - (t ? 72 : 42)) / 34)), g = (w - (t ? 72 : 42)) / n, r = t ? 1 : 0.7, x = w - (t ? 30 : 18), c = t ? 8 : 5.2, top = y - (t ? 16.5 : 11.5);
                    let d = "";
                    for (let k = 0; k <= n; k++) { const p = (t ? 5 : 3) + k * g; d += `M${p - r} ${y}V${y - up * 0.55}L${p - 2.4 * r} ${y - up * 0.6}L${p} ${y - up}L${p + 2.4 * r} ${y - up * 0.6}L${p + r} ${y - up * 0.55}V${y}Z`; }
                    return d + `M${x} ${top}L${x + c} ${top + c * 0.75}H${x - c}ZM${x - c * 0.7} ${y - (t ? 1.5 : 0.8)}H${x + c * 0.7}V${y}H${x - c * 0.7}Z`;
                }
                return "";
            }
        }
    }
    ShapePath { // the crossed legs, the bracket and its scroll, the lantern's glass
        fillColor: root.kind === "ironwork" ? Theme.c.liquid : "transparent"
        strokeColor: root.kind === "cabin" || root.kind === "ironwork" ? Theme.c.brass : "transparent"
        strokeWidth: root.tall ? (root.kind === "cabin" ? 2.5 : 1.5) : root.kind === "cabin" ? 1.5 : 1
        PathSvg {
            path: {
                const w = root.width, h = root.height, t = root.tall;
                if (w <= 0) return "";
                if (root.kind === "cabin") { // posts, a cross in each bay
                    const o = root.stand + 2, y = h - root.legs + 2, n = Math.max(2, Math.round((w - 2 * o) / (t ? 30 : 16))), p = (w - 2 * o) / n;
                    let d = "";
                    for (let k = 0; k <= n; k++) d += `M${o + k * p} ${y}V${h}`;
                    for (let k = 0; k < n; k++) d += `M${o + k * p} ${y}L${o + (k + 1) * p} ${h}M${o + (k + 1) * p} ${y}L${o + k * p} ${h}`;
                    return d;
                }
                if (root.kind === "ironwork") {
                    const y = root.rise, x = w - (t ? 30 : 18), c = t ? 8 : 5.2, top = y - (t ? 16.5 : 11.5);
                    return `M${x - c * 0.8} ${top + c * 0.75}H${x + c * 0.8}L${x + c * 0.5} ${y - 1}H${x - c * 0.5}Z`;
                }
                return "";
            }
        }
    }
    ShapePath { // the bracket: a post at the corner, an arm over the lantern, its end rolled up
        fillColor: "transparent"
        strokeColor: root.kind === "ironwork" ? Theme.c.brass : "transparent"
        strokeWidth: root.tall ? 2 : 1.2
        capStyle: ShapePath.RoundCap
        PathSvg {
            id: bracket
            path: {
                if (root.kind !== "ironwork" || root.width <= 0) return "";
                const w = root.width, y = root.rise, t = root.tall, u = t ? 1 : 0.68, p = w - 4 * u, a = y - 20 * u, x = w - (t ? 30 : 18);
                return `M${p} ${y}V${a + 5 * u}Q${p} ${a} ${p - 6 * u} ${a}H${x - 8 * u}q${-6 * u} 0 ${-6 * u} ${5 * u}q0 ${4 * u} ${4 * u} ${4 * u}q${3 * u} 0 ${3 * u} ${-3 * u}M${x} ${a}V${y - 16.5 * u}M${p} ${a + 12 * u}Q${p - 8 * u} ${a + 10 * u} ${p - 9 * u} ${a}`;
            }
        }
    }
    // group five over the body's edge: the hazard band and its stripes, the dome's collar, the timber, the tape, the ledges
    ShapePath {
        fillRule: ["sprigs", "rosette"].includes(root.kind) ? ShapePath.WindingFill : ShapePath.OddEvenFill // buds and pleats overlap
        fillColor: root.older ? root.older[0] : root.fifth === "airlock" ? (Theme.dark ? Theme.c.sunken : Theme.c.ink) : root.fifth === "dome" ? Theme.c.foam : root.fifth === "falsefront" ? Theme.c.brass
            : root.fifth === "carton" ? Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 0.6) : root.fifth === "ledges" ? root.neon : root.fifth === "ruin" ? (Theme.dark ? Theme.c.liquid : Theme.c.accent) : ["noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "timbered", "impasto", "tracery", "girder", "quoins", "habitat", "vanity", "outrigger", "clapboard", "awning"].includes(root.fifth) ? Theme.c.brass : root.fifth === "turf" ? Theme.c.sage : root.fifth === "peeling" || root.fifth === "grate" ? Theme.c.liquid : "transparent"
        strokeColor: root.older ? root.mid : ["dome", "airlock", "noren", "sailcloth", "rooftile", "hatchway", "timbered", "tracery", "girder", "quoins", "vanity", "outrigger", "clapboard", "awning"].includes(root.fifth) ? root.line : "transparent"
        strokeWidth: 1
        PathSvg { path: root.fifth ? root.five(2) : "" }
    }
    ShapePath {
        fillColor: root.older ? root.older[1] : ["airlock", "crooked", "command", "mat", "timbered", "impasto", "tracery", "girder", "habitat", "awning"].includes(root.fifth) ? Theme.c.foam : root.fifth === "clapboard" ? Theme.c.cherry : root.fifth === "peeling" ? Qt.rgba(0, 0, 0, 0.45) : root.fifth === "rooftile" || root.fifth === "grate" ? (Theme.dark ? Theme.c.sunken : Theme.c.ink) : root.fifth === "hatchway" ? Theme.c.liquid : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.fifth ? root.five(3) : "" }
    }
    ShapePath {
        fillColor: "transparent"
        strokeColor: root.older ? root.older[2] : root.fifth === "dome" ? (Theme.dark ? Theme.c.foam : Theme.c.ink) : root.fifth === "falsefront" ? Theme.c.surface : root.fifth === "ledges" ? root.neon : root.fifth === "carton" ? root.line : root.fifth === "ruin" ? (Theme.dark ? Theme.c.liquid : Theme.c.accent) : root.fifth === "noren" ? Theme.c.inkFaint : root.fifth === "sailcloth" ? Theme.c.foam : root.fifth === "rooftile" ? (Theme.dark ? Theme.c.sunken : Theme.c.ink) : root.fifth === "command" ? root.line : root.fifth === "hide" ? (Theme.dark ? Theme.c.foam : Theme.c.ink) : root.fifth === "grate" || root.fifth === "turf" || root.fifth === "habitat" || root.fifth === "clapboard" || root.fifth === "awning" ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.45) : root.fifth === "timbered" || root.fifth === "tracery" || root.fifth === "quoins" || root.fifth === "outrigger" || root.fifth === "collar" ? (Theme.dark ? Theme.c.sunken : Theme.c.ink) : root.fifth === "crooked" || root.fifth === "mat" ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, root.fifth === "mat" ? 0.09 : 0.19) : "transparent"
        strokeWidth: root.fifth === "rooftile" ? (root.tall ? 2 : 1.2) : root.fifth === "ledges" ? (root.tall ? 2 : 1.4) : root.fifth === "dome" ? 1.4 : 1
        PathSvg { path: root.fifth ? root.five(4) : "" }
    }
    // groups seven and eight, on top: the plate's bolts and what lies in shadow; the nailed plank, its nails and the crack; the curls of paint; the wedges
    ShapePath {
        fillColor: ["peeling", "vanity", "collar"].includes(root.fifth) ? Theme.c.foam : ["hatchway", "crooked", "timbered"].includes(root.fifth) ? Theme.c.brass : "transparent"
        strokeColor: ["hatchway", "crooked", "peeling", "timbered", "vanity", "collar"].includes(root.fifth) ? (Theme.dark ? Theme.c.sunken : Theme.c.ink) : "transparent"
        strokeWidth: 1
        PathSvg { path: ["hatchway", "crooked", "peeling", "timbered", "vanity", "collar"].includes(root.fifth) ? root.five(5) : "" }
    }
    ShapePath {
        fillColor: root.fifth === "hatchway" ? (Theme.dark ? "#000000" : Qt.rgba(0, 0, 0, 0.4)) : root.fifth === "crooked" ? (Theme.dark ? "#000000" : Theme.c.ink) : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.fifth === "hatchway" || root.fifth === "crooked" ? root.five(6) : "" }
    }
    // the double rule (a notched frame's only on a tall panel: a short piece's text would sit on it), or the needle's dashed line
    ShapePath {
        id: rule
        readonly property bool pricked: root.kind === "pricked"
        fillColor: "transparent"
        strokeColor: pricked ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.6) : root.double ? root.line : "transparent"
        strokeWidth: pricked ? 1.5 : Math.max(1, root.edge - 1)
        strokeStyle: pricked ? ShapePath.DashLine : ShapePath.SolidLine
        dashPattern: [2, 2]
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.drawn && (root.double && (root.tall || root.kind !== "notched") || rule.pricked) && root.width > 0 ? root.d(root.width, root.height, root.edge + (rule.pricked ? 3 : 2.5)) : "" }
    }
    // the tape: a strip across the top-right and the bottom-left corner, laid over the edge
    ShapePath {
        id: tape
        readonly property bool on: root.kind === "taped"
        readonly property real a: root.tapeFrom
        readonly property real b: root.tapeTo
        fillColor: on ? (Theme.dark ? Qt.rgba(0.78, 0.72, 0.56, 0.8) : Qt.rgba(0.88, 0.8, 0.54, 0.85)) : "transparent"
        strokeColor: "transparent"
        PathSvg {
            // each strip runs 2 px past both edges, its torn ends nicked in the middle
            path: {
                if (!tape.on || root.width <= 0) return "";
                const w = root.width, h = root.height, a = tape.a, b = tape.b, e = 2, m = (a + b) / 2;
                return `M${w - a - e} ${-e}L${w - m - e} ${-e + 1.2}L${w - b - e} ${-e}L${w + e} ${b + e}L${w + e - 1.2} ${m + e}L${w + e} ${a + e}Z`
                    + `M${-e} ${h - a - e}L${-e + 1.2} ${h - m - e}L${-e} ${h - b - e}L${b + e} ${h + e}L${m + e} ${h + e - 1.2}L${a + e} ${h + e}Z`;
            }
        }
    }
    // the hull's rivets: one in each chamfered corner of a tall plate, in the line's colour
    ShapePath {
        id: rivets
        readonly property bool on: root.kind === "hull" && root.tall
        readonly property real o: root.chamfer / 2 + 3.5
        function dot(x: real, y: real): string { return `M${x - 1.5} ${y}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z`; }
        fillColor: on ? root.line : "transparent"
        strokeColor: "transparent"
        PathSvg {
            path: !rivets.on ? "" : rivets.dot(rivets.o, rivets.o) + rivets.dot(root.width - rivets.o, rivets.o)
                + rivets.dot(rivets.o, root.height - rivets.o) + rivets.dot(root.width - rivets.o, root.height - rivets.o)
        }
    }
    // the shaped looks' marks inside the outline, under the content: the hull band (faint) under its wavy line, the
    // suitcase's straps, the box's string, the dossier's folded corner
    ShapePath {
        id: marks
        readonly property string k: root.drawn && root.width > 0 && (!root.plain || root.kind === "dossier") ? root.kind : ""
        fillColor: k === "dossier" ? Theme.c.sunken : k === "waterline" ? root.faint : k === "suitcase" ? root.strap : "transparent"
        strokeColor: k === "box" ? root.strap : k === "pillars" ? root.faint : k === "fan" || k === "picket" ? root.line : ["dossier", "waterline", "ogee", "pauldron"].includes(k) ? root.mid : "transparent"
        strokeWidth: k === "box" ? 1.5 : k === "waterline" ? 1.5 : root.edge
        joinStyle: ShapePath.MiterJoin
        PathSvg {
            path: {
                const k = marks.k, w = root.width, h = root.height, e = root.edge;
                if (k === "waterline") { // the band, its top a wave, its sides along the leaning hull
                    const top = h - root.band, b = Math.max(0, Math.min(root.band, h / 2) - e), L = root.lean, a = root.swell;
                    const side = L * Math.max(0, top - e) / Math.max(1, h - e - b - e), x0 = e + side, x1 = w - e - side;
                    let d = `M${x0} ${top}`;
                    for (let x = x0; x < x1; x += 16)
                        d += `Q${Math.min(x + 4, x1)} ${top - a} ${Math.min(x + 8, x1)} ${top}Q${Math.min(x + 12, x1)} ${top + a} ${Math.min(x + 16, x1)} ${top}`;
                    return d + `L${w - e - L} ${h - e - b}Q${w - e - L} ${h - e} ${w - e - L - b} ${h - e}H${e + L + b}Q${e + L} ${h - e} ${e + L} ${h - e - b}Z`;
                }
                if (k === "suitcase" && root.tall) { // the two straps only where they wrap the top and the foot, never behind the content
                    let d = "";
                    for (const c of [w / 4, w * 3 / 4])
                        d += `M${c - 5} ${e}H${c + 5}V12H${c - 5}ZM${c - 5} ${h - 12}H${c + 5}V${h - e}H${c - 5}Z`;
                    return d;
                }
                if (k === "box" && root.tall) { // the string only where it wraps the edges, never behind the content
                    const cx = w / 2, my = (root.lid + h) / 2, o = root.overhang + e;
                    return `M${cx} 0V10M${cx} ${h - 10}V${h - e}M${o} ${my}H${o + 10}M${w - o - 10} ${my}H${w - o}`;
                }
                if (k === "ogee" && root.tall) // roots curling out of the lower corners
                    return `M${e} ${h - 30}Q${e + 3} ${h - 6} ${e + 30} ${h - e}M${e} ${h - 18}Q${e + 3} ${h - 5} ${e + 18} ${h - e}`
                        + `M${w - e} ${h - 30}Q${w - e - 3} ${h - 6} ${w - e - 30} ${h - e}M${w - e} ${h - 18}Q${w - e - 3} ${h - 5} ${w - e - 18} ${h - e}`;
                if (k === "pillars" && root.tall) // a flute down each shaft, clear of the content
                    return [8.5, w - 8.5].map(x => `M${x} 14V${h - 14}`).join("");
                if (k === "fan") // two more upright lines inside each side
                    return root.tall ? `M4 22V${h}M7 22V${h}M${w - 4} 22V${h}M${w - 7} 22V${h}` : "";
                if (k === "picket" && root.tall) // grass at the foot of both ends
                    return `M4 ${h - 1}Q3 ${h - 10} 1 ${h - 14}M7 ${h - 1}Q7 ${h - 12} 9 ${h - 17}M11 ${h - 1}Q12 ${h - 7} 16 ${h - 10}`
                        + `M${w - 4} ${h - 1}Q${w - 3} ${h - 10} ${w - 1} ${h - 14}M${w - 7} ${h - 1}Q${w - 7} ${h - 12} ${w - 9} ${h - 17}M${w - 11} ${h - 1}Q${w - 12} ${h - 7} ${w - 16} ${h - 10}`;
                if (k === "pauldron" && root.tall) // the seam under each shoulder
                    return `M7 34H26L30 30M${w - 7} 34H${w - 26}L${w - 30} 30`;
                if (k === "dossier") // the folded corner, its tip down and left
                    return `M${w - root.ear} ${e / 2}V${root.ear}H${w - e / 2}Z`;
                return "";
            }
        }
    }
    // the suitcase's handle in the ink under its brass core, so it shows on light ground and on a dark one
    ShapePath {
        readonly property bool on: root.kind === "suitcase" && root.drawn && root.width > 0 && !root.plain
        fillColor: "transparent"
        strokeColor: on ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75) : "transparent"
        strokeWidth: root.edge + 3
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg {
            path: {
                if (root.kind !== "suitcase" || root.width <= 0 || root.plain) return "";
                const cx = root.width / 2, hw = root.tall ? 30 : 12, up = root.tall ? 12 : 6;
                return `M${cx - hw} 0V${-up + 4}Q${cx - hw} ${-up} ${cx - hw + 4} ${-up}H${cx + hw - 4}Q${cx + hw} ${-up} ${cx + hw} ${-up + 4}V0`;
            }
        }
    }
    // the straps' edges and buckles, the dossier's staple, the suitcase's handle (standing up above the top)
    ShapePath {
        id: fittings
        readonly property string k: root.drawn && root.width > 0 && !root.plain ? root.kind : ""
        fillColor: "transparent"
        strokeColor: k === "suitcase" ? root.ink : k === "dossier" || k === "box" && root.tall ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75) : "transparent"
        strokeWidth: k === "dossier" ? (root.tall ? 2.5 : 2) : k === "box" ? 2 : root.edge + 1
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg {
            path: {
                const k = fittings.k, w = root.width, h = root.height, t = root.tall;
                if (k === "suitcase") {
                    const cx = w / 2, hw = t ? 30 : 12, up = t ? 12 : 6;
                    let d = `M${cx - hw} 0V${-up + 4}Q${cx - hw} ${-up} ${cx - hw + 4} ${-up}H${cx + hw - 4}Q${cx + hw} ${-up} ${cx + hw} ${-up + 4}V0`;
                    if (t) // a buckle on each strap's top piece
                        for (const c of [w / 4, w * 3 / 4])
                            d += `M${c - 6} 3H${c + 6}V11H${c - 6}Z`;
                    return d;
                }
                if (k === "box" && t) { // the bow tied on the lid's top edge: two loops either side of a knot, the ends hanging
                    const cx = w / 2;
                    return `M${cx} 0C${cx - 10} -12 ${cx - 22} -6 ${cx - 18} 0C${cx - 15} 5 ${cx - 6} 3 ${cx} 0`
                        + `C${cx + 10} -12 ${cx + 22} -6 ${cx + 18} 0C${cx + 15} 5 ${cx + 6} 3 ${cx} 0`
                        + `M${cx} 0L${cx - 7} 12M${cx} 0L${cx + 7} 12`;
                }
                if (k === "dossier") { // a staple slanting across the top left corner, its legs folded under; tight in the corner, clear of a heading
                    const a = t ? 4 : 3, b = t ? 16 : 11, y0 = t ? 9 : 7, y1 = t ? 3 : 3;
                    return `M${a} ${y0}L${b} ${y1}`;
                }
                return "";
            }
        }
    }
    // the box's knot and the dossier's shadow under its folded corner
    ShapePath {
        id: shade
        readonly property string k: root.drawn && root.width > 0 ? root.kind : ""
        fillColor: k === "box" && root.tall ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.75)
            : k === "dossier" ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.3) : "transparent"
        strokeColor: "transparent"
        PathSvg {
            path: {
                const k = shade.k, w = root.width, E = root.ear, t = root.tall ? 3 : 2;
                if (k === "box" && root.tall) return `M${w / 2 - 4} 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z`;
                if (k === "dossier") return `M${w - E - t} ${root.edge}H${w - E}V${E}H${w - root.edge}V${E + t}H${w - E - t}Z`;
                return "";
            }
        }
    }
    // the tag's eyelet: a brass ring on its end, the hole through it
    ShapePath {
        id: eye
        readonly property bool on: root.kind === "tag" && root.eyelet
        readonly property real cx: root.tall ? root.width / 2 : root.edge / 2
        readonly property real cy: root.tall ? root.edge / 2 : root.height / 2
        fillColor: on ? Theme.c.sunken : "transparent"
        strokeColor: on ? Qt.rgba(root.line.r, root.line.g, root.line.b, 1) : "transparent"
        strokeWidth: 2
        PathSvg { path: eye.on ? `M${eye.cx - 4} ${eye.cy}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z` : "" }
    }
}
