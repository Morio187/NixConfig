import QtQuick
import QtQuick.Shapes
import qs.theme
import "Older.js" as Older

// The crema line: a liquid level with a foam edge. Shows any 0..1 value
// (volume, brightness, battery, progress). Set `live` while a finger drags it so it tracks 1:1.
Rectangle {
    id: root

    property real value: 0
    property bool vertical: false
    property bool live: false
    property color liquid: Theme.c.liquid
    property color foam: Theme.c.foam
    property int foamWidth: 3

    readonly property real level: Math.max(0, Math.min(1, value))
    property real shown: level
    // the shaped looks' own sliders (Theme.world.slider), on a lying track tall enough for a thumb; a standing fill (the
    // mug's coffee) and a thin bar keep the house's liquid
    readonly property string kind: !vertical && height >= 10 && ["bridge", "barrel", "strap", "funicular", "shutter", "bough", "river", "dial", "tanks", "strike", "roller", "stroke", "stairs", "hose", "gauge", "belt", "clump", "climb", "trail", "wick", "wires", "depth", "lasso", "radar", "boulevard", "march", "ivy", "pieces", "reeds", "pennants", "leap", "facetbar", "spit", "conduit", "footprints", "combo", "static", "pitline", "smear", "coils", "coalbed", "downpour", "embers", "updraft", "furrow", "lipstick", "starpath", "plait", "bunch", "bobber", "candles", "chop", "anchorchain", "smokerings", "corridor", "busroute", "segments", "stream", "thaw", "rolling", "maze", "delivery", "noodle", "fairylights", "healthbar", "bowdraw", "abacus", "eggtray", "compactor", "printout", "savanna", "meadhorn", "dusttrail", "threadpins", "hovertraffic", "waxswirl", "current", "condenser", "bathtag", "percolator", "improbability", "jet", "jukebox", "chain", "sledrun", "monorail", "firetracks", "helix", "pelletrow", "boostpads", "inlay", "roadsticks", "treadtrack", "racerail", "steppingstones", "chiptray", "lutestrings", "spineship", "gunbelt", "arcrod", "starlines", "hopcoins", "lightbridge", "ribbonwall", "wetsign", "portraits", "squares", "litfloor", "gutter", "wheatrow", "chalkline", "powder", "teatag", "milkcarton", "budstem", "pressure", "chives", "cuprow", "wormsand", "boards", "deal", "blueglass", "tape", "launch"].includes(Theme.world.slider) ? Theme.world.slider : ""
    readonly property bool open: kind !== "" && kind !== "strap" && kind !== "shutter" // no trough: the ropes, the line, the rail

    color: open ? "transparent" : Theme.c.sunken
    radius: Theme.radiusSmall
    clip: true

    Behavior on shown {
        enabled: !root.live
        Anim { duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.overshoot }
    }
    Behavior on color { CAnim {} }

    Rectangle {
        id: body
        color: root.liquid
        radius: root.radius // follow the trough's corners; clip alone is square
        x: 0
        y: root.vertical ? root.height * (1 - root.shown) : 0
        width: root.vertical ? root.width : root.width * root.shown
        height: root.vertical ? root.height * root.shown : root.height
        visible: root.shown > 0.001 && !root.open

        Behavior on color { CAnim {} }

        Rectangle {
            color: root.foam
            width: root.vertical ? parent.width : Math.min(root.foamWidth, parent.width)
            height: root.vertical ? Math.min(root.foamWidth, parent.height) : parent.height
            x: root.vertical ? 0 : parent.width - width
            y: 0

            Behavior on color { CAnim {} }
        }
    }
    // the shaped looks' sliders: what is filled, the lines, then the thumb at the level, so the value reads at a glance
    // "bridge" planks between two ropes, those up to the level laid dark, the thumb a plank standing proud; "barrel" a
    // line, thick up to the level, a barrel float on it; "strap" punched holes along the strap, a buckle at the level;
    // "funicular" a rail rising to the right, the ground under it filled to the level, a cable car on it; "shutter"
    // slats over the filled part, a pull at its edge; "bough" a branch in leaf up to the level, bare twigs after it, a tall
    // leaf; "river" waves filled to the level, a ferry boat on them; "dial" a scale of ticks, a needle; "tanks" a row of
    // square cells, the one being filled framed; "strike" bars growing towards the middle, a double bar; "roller" a wet track
    // behind a paint roller; "stroke" one heavy brush stroke, split where it dries, a blank seal; "stairs" steps up to the
    // level, flat ground after, a domed pillar; "hose" water in a garden hose, a nozzle; "gauge" bubbles in a ringed glass pipe;
    // "belt" a conveyor on its rollers, an onion riding it; "clump" a ball that grows as it rolls, things stuck to it; "climb" a
    // rope on ice pegs, a strawberry; "trail" a winding path in dashes, dots after the pin; "wick" a wick burnt up to a flame that grows;
    // "wires" three wires joined up to the level, cut ends after the spark; "depth" floats on a diver's line, full or empty, a
    // flare; "lasso" a slack rope, a thin line ahead, its loop; "radar" sweeps running out from the left, a blip on its line; "boulevard" a road
    // with a dashed middle, an open car; "march" small critters in step, dots ahead, a cannon under them; "ivy" a brick wall grown over up to the
    // level, a moth; "pieces" a jigsaw's strip joined up to the level, loose ahead; "reeds" grass bent by the wind up to the level, upright
    // ahead, a maple leaf; "pennants" a line with its flags up to the level, knots ahead, a spyglass; "leap" the way down from a beam into straw, a
    // feather; "facetbar" slanted facets, a pointing glove; "spit" flames up to the level, cold logs ahead, meat on its bone; "conduit" plugs in
    // a cable tray, empty sockets ahead, a plug; "footprints" small wet steps, dry boards ahead, a lighter;
    // group eight: "combo" slanted hits that grow, a wrapped fist; "static" noise on a radio's scale, a flat line ahead, a pointer; "pitline" a rope
    // with knots, dashes ahead, a hook; "smear" one knife stroke that thins out, a palette knife; "coils" a whip in waves, straight ahead, its handle;
    // group nine: "coalbed" lumps that glow, cold ones ahead, a shovel; "downpour" rain under a ledge, dry ground ahead, a pipe's mouth; "embers" ash with
    // glowing dots, a sword laid flat; "updraft" small clouds, a thread of wind ahead, a little plane; "furrow" plants, bare earth ahead, a trowel;
    // the older looks' first five: "lipstick" the stick turned out of its case, its slanted tip; "starpath" knots on a cord, open ones ahead, a star; "plait"
    // a plait, loose hair ahead, a tied end; "bunch" balloons on a cord, limp strings ahead, one that pulls; "bobber" water, the line ahead, a float;
    // their second eight are in Older.js: "candles" in the air, a winged ball; "chop" slices, the vegetable ahead, a cleaver; "anchorchain" links, rope ahead, an
    // anchor; "smokerings" rings, the pipe's long stem ahead; "corridor" wall lights, a lift car; "busroute" stops, a bus; "segments" blocks; "stream" a bolt, its gun. Group ten is there too: "thaw" a groove in ice,
    // an axe; "rolling" lane boards, pins ahead, a ball; "maze" a path of equal steps, a clipped bush in a pot; "delivery" roofs, a broom with a parcel; "noodle" pulled straight, chopsticks. Group eleven: "meadhorn" a long horn filling, an iron band;
    // "dusttrail" a cloud, a farm truck; "threadpins" a thread from pin to pin; "hovertraffic" cars nose to tail, a pod; "waxswirl" paint wiped in circles, a cloth. Their third eight:
    // "fairylights" bulbs on a wire, a big one; "healthbar" a bar in a notched frame, an arrow over its end; "bowdraw" an arrow's shaft, a bow; "abacus" beads on a rod; "eggtray" eggs in
    // hollows; "compactor" pressed layers, loose bits ahead, the plate; "printout" lines on holed paper, the print head; "savanna" flat trees, a low sun. Their fourth group:
    // "current" a school of fish, bubbles ahead, a turtle; "condenser" a glass spiral filling, a flask; "bathtag" wooden tags on a cord, bare hooks, a big tag; "percolator" coffee in a
    // glass tube, a mug; "improbability" shapes that change, a needle; "jet" three trails, stars, a rocket pack; "jukebox" keys lit and unlit, a record; "chain" flat links, a thread, a clasp. Their sixth: "starlines" stars drawn into lines, a ship; "hopcoins" footprints, coins ahead, a pair of boots;
    // "lightbridge" a bridge of light, a cube; "ribbonwall" a wall of light over a grid, a baton; "wetsign" arrows lit and dark, a noodle cart; "portraits" faces and empty frames, a candle.
    // Their seventh: "sledrun" a sledge's two tracks, untouched snow ahead; "monorail" a beam on its pillars, bare pillars ahead; "firetracks" two burning tyre lines, a car;
    // "helix" a twisted ladder, its rungs still missing ahead, a pipette; "pelletrow" an eaten row, the big pellet; "boostpads" lit and dark pads, a ball in spin.
    // Group thirteen: "squares" a floor walked square by square, a pawn; "litfloor" windows lit and dark, a hand torch; "gutter" rain and a dry kerb, a paper boat; "wheatrow" wheat and
    // stubble, a wooden horse; "chalkline" a line on the grass, its marker.
    // Group fourteen: "inlay" light and dark veneer, a bishop; "roadsticks" painted sticks laid as a road, an ox cart; "treadtrack" a tyre's track, a tank lorry; "racerail" a white rail,
    // a horse at full gallop; "steppingstones" stones swept and under snow, a wooden sandal.
    // Group fifteen: "chiptray" chips on edge, a card; "lutestrings" a lute's neck, a lute; "spineship" a ship's long spine, its round head; "gunbelt" cartridges in a belt, its
    // buckle; "arcrod" a spark along a rod, a brass ball. Their fifth: "powder" sifted on a tray, a scoop; "teatag" tea in a glass, a tag;
    // "milkcarton" filling, its cap; "budstem" buds on a stem, a bee; "pressure" a brass tube, its gauge; "chives" cut and whole, a knife; "cuprow" cups, saucers ahead, a big cup; "wormsand" rings in the sand, a thumper. Group twelve: "boards" broken in two, whole ones ahead, a steel dart; "deal" cards face down, a chip; "blueglass" a
    // sheet of glass broken small, a hammer; "tape" striped tape off its roll; "launch" steam along a rail, a jet
    Shape {
        id: shaped
        readonly property real w: root.width
        readonly property real h: root.height
        readonly property real x0: Math.round(w * root.shown)
        readonly property int cells: Math.max(4, Math.round(w / (h + 3)))
        readonly property real cell: (w + 3) / cells - 3
        function tall(p: real): real { return (h / 2 - 1) * (0.35 + 0.65 * (1 - Math.abs(2 * p / Math.max(1, w) - 1))); }
        function bend(x: real): real { return h * 0.66 - Math.sin(x / 11) * 2.5; } // the trail
        function slack(x: real): real { return h / 2 + Math.sin(x / 19) * 1.6; } // the lasso
        readonly property var critters: [[[4, 0, "h3v1h2v1h1v2h1v3h-1v-2h-1v4h-1v-2h-2v2h-1v-2h-2v2h-1v-4h-1v2h-1v-3h1v-2h1v-1h2z"], [4, 4, "v2h3v-3h-3z"], [5, 4, "h1v1h-1z"]], [[4, 0, "h3v1h2v1h1v-1h1v2h-1v3h-1v2h-1v-1h-2v2h-1v-2h-2v1h-1v-2h-1v-3h-1v-2h1v1h1v-1h2z"], [4, 4, "v2h3v-3h-3z"], [5, 4, "h1v1h-1z"], [9, 8, "h1v1h-1z"], [2, 8, "v1h-1v-1z"]]] // arms down, arms up: 11 x 9
        function critter(p: real, y: real, n: int): string { return critters[n % 2].map(([a, b, d]) => `M${p + a * dot} ${y + b * dot}${d.replace(/-?\d+/g, v => v * dot)}`).join(""); }
        readonly property int dot: h >= 24 ? 2 : 1 // a critter's pixel
        function ivy(p: real, y: real): string { return `M${p} ${y + 5}Q${p - 2} ${y + 2} ${p - 5} ${y + 2}Q${p - 3.5} ${y} ${p - 4} ${y - 3}Q${p - 1.5} ${y - 2.5} ${p} ${y - 5}Q${p + 1.5} ${y - 2.5} ${p + 4} ${y - 3}Q${p + 3.5} ${y} ${p + 5} ${y + 2}Q${p + 2} ${y + 2} ${p} ${y + 5}Z`; }
        // a jigsaw piece's right edge from (p, a) down to (p, b), its knob standing out to the right
        function knob(p: real, a: real, b: real): string { const m = (a + b) / 2; return `V${m - 1.6}A3 3 0 1 1 ${p} ${m + 1.6}V${b}`; }
        function dive(p: real): real { return 5 + (h - 13) * (p / w) * (p / w); } // the leap's way down
        function big(): real { return 4.5 + (h / 2 - 7.5) * root.shown; } // the ball's radius
        function rail(x: real): real { return h - 4 - (h - 8) * x / Math.max(1, w); }
        anchors.fill: parent
        visible: root.kind !== ""
        preferredRendererType: Shape.CurveRenderer
        ShapePath { // the filled part
            fillColor: root.kind === "lasso" ? Theme.c.brass : root.kind === "bobber" ? Theme.c.accent : root.kind === "chives" ? (Theme.dark ? "#8fc878" : "#5f9a4a") : root.kind === "gutter" ? (Theme.dark ? "#5f8296" : "#6f93a8") : root.kind === "lutestrings" ? Qt.tint(Theme.c.brass, Qt.rgba(0, 0, 0, Theme.dark ? 0 : 0.25)) : root.kind === "spineship" ? Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.45)) : root.kind === "gunbelt" ? Theme.c.brass : root.kind === "racerail" ? (Theme.dark ? Theme.c.foam : "#93a3b5") : root.kind === "steppingstones" ? (Theme.dark ? "#8f8a7c" : "#8a8578") : ["wheatrow", "monorail", "pelletrow"].includes(root.kind) ? Theme.c.brass : ["sledrun", "firetracks"].includes(root.kind) ? Theme.c.accent : root.kind === "chalkline" ? (Theme.dark ? Theme.c.foam : "#93a3b5") : root.liquid // a rope is not the drink's colour, nor is the sea
            strokeColor: "transparent"
            PathSvg {
                path: {
                    const k = root.kind, w = shaped.w, h = shaped.h, x = shaped.x0;
                    if (k === "bridge") {
                        let d = "";
                        for (let p = 2; p + 4 <= x; p += 7) d += `M${p} 5H${p + 4}V${h - 5}H${p}Z`;
                        return d;
                    }
                    if (k === "barrel") return x > 0 ? `M0 ${h / 2 - 2}H${x}V${h / 2 + 2}H0Z` : "";
                    if (k === "bough") {
                        let d = "", s = 1;
                        for (let p = 2; p + 8 <= x; p += 7, s = -s) { const m = h / 2, a = s * (h / 2 - 1); d += `M${p} ${m}Q${p + 1} ${m - a} ${p + 8} ${m - a}Q${p + 8} ${m - a * 0.2} ${p} ${m}Z`; }
                        return d;
                    }
                    if (k === "river") { // the water under a wave, cut off at the level
                        const m = h * 0.55;
                        let d = `M0 ${h}V${m}`;
                        for (let p = 0; p < x; p += 8) { const e = Math.min(p + 8, x); d += `Q${(p + e) / 2} ${m + ((p / 8) % 2 ? 3 : -3)} ${e} ${m}`; }
                        return x > 0 ? d + `V${h}Z` : "";
                    }
                    if (k === "dial") return x > 0 ? `M0 ${h - 4}H${x}V${h}H0Z` : "";
                    if (k === "tanks") {
                        let d = "";
                        for (let c = 0; c < shaped.cells; c++) { const p = c * (shaped.cell + 3), f = Math.min(shaped.cell - 5, x - p - 2.5); if (f > 0) d += `M${p + 2.5} 3.5H${p + 2.5 + f}V${h - 3.5}H${p + 2.5}Z`; }
                        return d;
                    }
                    if (k === "strike") {
                        let d = "";
                        for (let p = 1; p + 3 <= x; p += 5) { const a = shaped.tall(p + 1.5); d += `M${p} ${h / 2 - a}H${p + 3}V${h / 2 + a}H${p}Z`; }
                        return d;
                    }
                    if (k === "roller") { // the track, its ends ragged
                        if (x < 4) return "";
                        const t = 3, b = h - 3, u = (b - t) / 4;
                        return `M0 ${t + 1}Q1 ${t} 3 ${t}H${x}V${b}H4L0 ${b - u * 0.6}L3 ${b - u}L0.5 ${b - u * 2}L2.5 ${b - u * 3}Z`;
                    }
                    if (k === "stroke") { // heavy where it starts, splitting into hairs at the level
                        if (x < 6) return "";
                        const m = h / 2, a = Math.min(h / 2 - 2, 8), e = Math.min(14, x * 0.4);
                        return `M0 ${m - a * 0.4}Q1 ${m - a} ${Math.min(8, x * 0.3)} ${m - a}Q${x * 0.5} ${m - a * 0.75} ${x - e} ${m - a * 0.7}L${x} ${m - a * 0.55}L${x - e * 0.7} ${m - a * 0.25}L${x} ${m + a * 0.05}L${x - e * 0.8} ${m + a * 0.3}L${x - 2} ${m + a * 0.6}Q${x * 0.5} ${m + a * 0.7} ${Math.min(8, x * 0.3)} ${m + a}Q1 ${m + a} 0 ${m + a * 0.4}Z`;
                    }
                    if (k === "stairs") { // up to the level, a step at a time
                        const n = Math.max(1, Math.round(w / 30)), s = w / n;
                        let d = `M0 ${h}V${h - 3}`, y = 0;
                        for (let c = 0; c * s < x; c++) { y = h - 3 - (h - 7) * (c + 1) / n; d += `H${c * s}V${y}H${Math.min(x, (c + 1) * s)}`; }
                        return x > 0 ? d + `V${h}Z` : "";
                    }
                    if (k === "hose") return x > 0 ? `M2 ${h / 2 - 2.5}H${x}V${h / 2 + 2.5}H2Z` : "";
                    if (k === "gauge") { // the water, bubbles left out of it
                        if (x < 3) return "";
                        let d = `M3 4H${x}V${h - 4}H3Z`;
                        for (let p = 9, i = 0; p + 4 < x; p += 11, i++) { const r = 1.2 + i % 3 * 0.6, y = h / 2 + [2, -2.5, 0.5][i % 3]; d += `M${p - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; }
                        return d;
                    }
                    if (k === "belt") { const y = h - 4.5, e = Math.max(4, x); return x > 0 ? `M4 ${y - 3.5}H${e}V${y + 3.5}H4A3.5 3.5 0 0 1 4 ${y - 3.5}Z` : ""; }
                    if (k === "clump") return x > 0 ? `M0 ${h - 4}H${x}V${h - 1}H0Z` : "";
                    if (k === "climb") { // the rope's twisted strands
                        let d = "";
                        for (let p = 0; p + 5 <= x; p += 5) d += `M${p} ${h / 2 + 2.5}L${p + 3} ${h / 2 - 2.5}H${p + 6}L${p + 3} ${h / 2 + 2.5}Z`;
                        return d;
                    }
                    if (k === "trail") {
                        let d = "";
                        for (let p = 1; p + 6 <= x; p += 9) { const a = shaped.bend(p), b = shaped.bend(p + 6); d += `M${p} ${a - 2}L${p + 6} ${b - 2}V${b + 2}L${p} ${a + 2}Z`; }
                        return d;
                    }
                    if (k === "wick") { return x > 0 ? `M0 ${h - 5}H${x}V${h - 2}H0Z` : ""; }
                    if (k === "wires") return x > 1 ? [-6.5, -1.5, 3.5].map(o => `M0 ${h / 2 + o}H${x}V${h / 2 + o + 3}H0Z`).join("") : "";
                    if (k === "depth") { let d = ""; for (let p = 6; p + 4 <= x; p += 13) d += `M${p - 4} ${h / 2}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z`; return d; }
                    if (k === "lasso") { // the rope, 4.5 px thick, hanging a little slack
                        if (x < 1) return "";
                        const at = [...Array(Math.ceil(x / 6) + 1).keys()].map(i => Math.min(x, i * 6));
                        return "M" + at.map(p => `${p} ${(shaped.slack(p) - 2.3).toFixed(1)}`).join("L") + "L" + at.reverse().map(p => `${p} ${(shaped.slack(p) + 2.3).toFixed(1)}`).join("L") + "Z";
                    }
                    if (k === "radar") { let d = ""; for (let p = 1; p + 8 <= x; p += 11) d += `M${p} 1.5Q${p + 11} ${h / 2} ${p} ${h - 1.5}Q${p + 4} ${h / 2} ${p} 1.5Z`; return d; }
                    if (k === "boulevard") { // the road, its middle line left open
                        let d = x > 0 ? `M0 ${h - 9}H${x}V${h - 0.5}H0Z` : "";
                        for (let p = 4; p + 7 <= x; p += 13) d += `M${p} ${h - 5.6}H${p + 7}V${h - 3.9}H${p}Z`;
                        return d;
                    }
                    if (k === "march") { let d = ""; const s = 13.5 * shaped.dot; for (let p = 1, n = 0; p + 11 * shaped.dot <= x; p += s, n++) d += shaped.critter(p, 0, n); return d; }
                    if (k === "ivy") { let d = ""; for (let p = 5, n = 0; p + 5 <= x; p += 5.5, n++) d += shaped.ivy(p, n % 2 ? h * 0.72 : h * 0.3); return d; }
                    if (k === "pieces") { const a = h / 2 - 7, b = h / 2 + 7; return x > 1 ? `M0 ${a}H${x}V${b}H0Z` : ""; }
                    if (k === "reeds") { let d = ""; for (let p = 1, n = 0; p + 4 <= x; p += 5, n++) { const t = [0.3, 0.16, 0.38][n % 3] * h; d += `M${p} ${h}Q${p + 0.5} ${h * 0.45} ${p + 11} ${t}Q${p + 3.4} ${h * 0.55} ${p + 2.6} ${h}Z`; } return d; }
                    if (k === "leap") { if (x < 1) return ""; let d = `M0 ${shaped.dive(0) - 2}`, b = ""; for (let p = 0; p < x; p += 4) { d += `L${p} ${shaped.dive(p) - 2}`; b = `L${p} ${shaped.dive(p) + 2}` + b; } return `${d}L${x} ${shaped.dive(x) - 2}V${shaped.dive(x) + 2}${b}Z`; }
                    if (k === "facetbar") { let d = ""; for (let p = 1; p + 14 <= x + 6; p += 12) d += `M${p + 5} ${h / 2 - 8}H${p + 14}L${p + 9} ${h / 2 + 8}H${p}Z`; return d; }
                    if (k === "spit") { let d = ""; for (let p = 1, n = 0; p + 7 <= x; p += 8, n++) d += `M${p} ${h}Q${p - 0.5} ${h - 5} ${p + 3.5} ${h - (n % 2 ? 12 : 9)}Q${p + 7.5} ${h - 5} ${p + 7} ${h}Z`; return d; }
                    if (k === "conduit") { let d = ""; for (let p = 3; p + 9 <= x; p += 14) d += `M${p} 9H${p + 1.6}V5H${p + 3.2}V9H${p + 5.8}V5H${p + 7.4}V9H${p + 9}V18H${p + 5.5}V${h - 2}H${p + 3.5}V18H${p}Z`; return d; }
                    if (k === "footprints") { let d = ""; for (let p = 2, n = 0; p + 10 <= x; p += 12, n++) { const y = h * (n % 2 ? 0.27 : 0.73); d += `M${p + 2.4} ${y - 1.9}V${y + 1.9}Q${p} ${y + 2} ${p} ${y}Q${p} ${y - 2} ${p + 2.4} ${y - 1.9}ZM${p + 3.6} ${y - 1.7}Q${p + 9.6} ${y - 4} ${p + 9.8} ${y}Q${p + 9.6} ${y + 3.6} ${p + 3.6} ${y + 1.7}Z`; } return d; }
                    if (k === "combo") { let d = ""; for (let p = 1; p + 8 <= x; p += 11) { const a = 5 + 8 * p / w; d += `M${p + 4} ${h / 2 - a}H${p + 11}L${p + 7} ${h / 2 + a}H${p}Z`; } return d; }
                    if (k === "static") { let d = ""; for (let p = 1, n = 0; p + 2.4 <= x; p += 4, n++) { const a = 1.5 + 9 * Math.abs(Math.sin(n * 2.4) * Math.cos(n * 0.7)); d += `M${p} ${h / 2 - a}H${p + 2.4}V${h / 2 + a}H${p}Z`; } return d; }
                    if (k === "pitline") { if (x < 1) return ""; let d = `M0 ${h / 2 - 2.6}H${x}V${h / 2 + 2.6}H0Z`; for (let p = 16; p + 5 <= x; p += 30) d += `M${p - 4} ${h / 2 - 2.6}V${h / 2 + 2.6}Q${p} ${h / 2 + 8} ${p + 4} ${h / 2 + 2.6}V${h / 2 - 2.6}Q${p} ${h / 2 - 8} ${p - 4} ${h / 2 - 2.6}Z`; return d; }
                    if (k === "smear") return x < 3 ? "" : `M0 ${h / 2 - 8}Q${x * 0.3} ${h / 2 - 11} ${x * 0.6} ${h / 2 - 7}T${x} ${h / 2 - 2.6}V${h / 2 + 2.6}Q${x * 0.7} ${h / 2 + 5} ${x * 0.42} ${h / 2 + 7.4}T0 ${h / 2 + 8.6}L3 ${h / 2 + 4}L0 ${h / 2 + 1}L4 ${h / 2 - 3}Z`;
                    if (k === "coils") { if (x < 2) return ""; let d = "", b = ""; for (let p = 0; ; p += 2) { const u = Math.min(p, x), y = h / 2 - 6.5 * Math.sin(u / 4.2); d += `${p ? "L" : "M"}${u} ${y - 2.1}`; b = `L${u} ${y + 2.1}` + b; if (p >= x) break; } return d + b + "Z"; }
                    if (k === "coalbed") { let d = ""; for (let p = 0, n = 0; p + 10 <= x; p += 10.5, n++) { const a = h / 2 + (n % 2 ? -2.4 : 2), b = 5 + n % 3; d += `M${p + 0.4} ${a + 1}L${p + 2.6} ${a - b}L${p + 7} ${a - b - 0.8}L${p + 10} ${a - 1}L${p + 8.4} ${a + b}L${p + 3} ${a + b + 0.6}Z`; } return d; }
                    if (k === "downpour") { let d = x < 2 ? "" : `M0 ${h / 2 - 11}H${x}V${h / 2 - 8.4}H0Z`; for (let p = 5, n = 0; p + 2 <= x; p += 4.6, n++) for (let i = 0; i < 2; i++) { const a = h / 2 - 6 + (n * 5 % 7) + i * 8.4, b = Math.min(a + 5.6, h / 2 + 11); d += `M${p} ${a}H${p + 1.9}L${p + 0.4} ${b}H${p - 1.5}Z`; } return d; }
                    if (k === "embers") { let d = x < 2 ? "" : `M0 ${h / 2 + 9}V${h / 2 + 5.4}Q${x * 0.25} ${h / 2 + 3.6} ${x * 0.5} ${h / 2 + 5}T${x} ${h / 2 + 5.4}V${h / 2 + 9}Z`; for (let p = 5, n = 0; p + 3 <= x; p += 7.6, n++) { const r = 1.5 + (n * 3 % 4) * 0.55, y = h / 2 - 7 + (n * 5 % 8) * 1.2; d += `M${p + r} ${y}A${r} ${r} 0 1 1 ${p - r} ${y}A${r} ${r} 0 1 1 ${p + r} ${y}Z`; } return d; }
                    if (k === "updraft") { let d = ""; for (let p = 0, n = 0; p + 17 <= x; p += 19, n++) { const y = h / 2 + (n % 2 ? 1.6 : 6); d += `M${p + 3} ${y}A3.6 3.6 0 0 1 ${p + 4} ${y - 7}A4.6 4.6 0 0 1 ${p + 12.6} ${y - 7.6}A3.9 3.9 0 0 1 ${p + 14.4} ${y}Z`; } return d; }
                    if (k === "furrow") { let d = x < 2 ? "" : `M0 ${h / 2 + 7}H${x}V${h / 2 + 10}H0Z`; for (let p = 7; p + 6 <= x; p += 13) { const y = h / 2 + 7; d += `M${p - 0.8} ${y}V${y - 9}H${p + 0.8}V${y}ZM${p} ${y - 2}Q${p - 6} ${y - 2.6} ${p - 6} ${y - 8.6}Q${p - 0.6} ${y - 8} ${p} ${y - 2}ZM${p} ${y - 2}Q${p + 6} ${y - 2.6} ${p + 6} ${y - 8.6}Q${p + 0.6} ${y - 8} ${p} ${y - 2}ZM${p} ${y - 8}Q${p - 3.4} ${y - 11.6} ${p} ${y - 16}Q${p + 3.4} ${y - 11.6} ${p} ${y - 8}Z`; } return d; }
                    if (k === "lipstick") { if (x < 4) return ""; const c = Math.min(x, 18); let d = `M0 ${h / 2 - 9.4}H${c}V${h / 2 + 9.4}H0Z`; if (x > 22) d += `M19.6 ${h / 2 - 8}H22V${h / 2 + 8}H19.6Z`; if (x > 30) d += `M23.6 ${h / 2 - 6}H${x - 5}V${h / 2 + 6}H23.6Z`; return d; }
                    if (k === "starpath") { let d = "", p = 0; for (let q = 9; q + 4 <= x; q += 16) { d += `M${p} ${h / 2 - 1.2}H${q - 3.2}V${h / 2 + 1.2}H${p}ZM${q + 3.4} ${h / 2}A3.4 5 0 1 1 ${q - 3.4} ${h / 2}A3.4 5 0 1 1 ${q + 3.4} ${h / 2}Z`; p = q + 3.2; } return x > p ? d + `M${p} ${h / 2 - 1.2}H${x}V${h / 2 + 1.2}H${p}Z` : d; }
                    if (k === "plait") { let d = ""; for (let p = 0, n = 0; p + 10 <= x; p += 4.8, n++) { const y = v => h / 2 + (n % 2 ? -v : v); d += `M${p} ${y(-6.4)}Q${p + 3.4} ${y(-9.6)} ${p + 7} ${y(-7.6)}L${p + 11.6} ${y(0)}Q${p + 8.4} ${y(1.2)} ${p + 5.6} ${y(0.2)}Z`; } return d; }
                    if (k === "bunch") { let d = x < 2 ? "" : `M0 ${h / 2 + 9}H${x}V${h / 2 + 11}H0Z`; for (let p = 6, n = 0; p + 6 <= x; p += 11, n++) { const y = h / 2 - (n % 3 === 1 ? 7 : n % 3 ? 4.4 : 2); d += `M${p - 4.7} ${y}A4.7 5 0 0 1 ${p + 4.7} ${y}Q${p + 4.4} ${y + 4} ${p + 0.7} ${y + 6}L${p + 2.2} ${y + 8}H${p + 0.5}V${h / 2 + 9}H${p - 0.5}V${y + 8}H${p - 2.2}L${p - 0.7} ${y + 6}Q${p - 4.4} ${y + 4} ${p - 4.7} ${y}Z`; } return d; }
                    if (k === "bobber") { if (x < 2) return ""; let d = `M0 ${h / 2 + 10}`; for (let p = 0; ; p = Math.min(x, p + 2)) { d += `L${p} ${h / 2 + 0.6 - 2.4 * Math.abs(Math.sin(p * Math.PI / 14))}`; if (p >= x) break; } return d + `V${h / 2 + 10}Z`; }
                    if (Older.SLIDERS.includes(k)) return Older.done(k, w, h, x);
                    if (k === "pennants") { let d = ""; for (let p = 2; p + 9 <= x; p += 12) d += `M${p} 4H${p + 9}L${p + 4.5} ${h - 5}Z`; return d; }
                    if (k === "funicular") return x > 0 ? `M0 ${h}V${shaped.rail(0)}L${x} ${shaped.rail(x)}V${h}Z` : "";
                    return "";
                }
            }
        }
        ShapePath { // the lines: ropes, the fishing line, the rail, the slats, the strap's holes
            fillColor: root.kind === "strap" ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.45) : "transparent"
            strokeColor: root.kind === "strap" ? "transparent" : Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, root.kind === "shutter" ? 0.4 : 0.6)
            strokeWidth: ["barrel", "river", "tanks", "bough"].includes(root.kind) ? 1.5 : ["shutter", "dial", "strike", "stroke"].includes(root.kind) ? 1 : ["hose", "gauge", "roller", "belt", "clump", "climb", "wick", "wires", "depth", "lasso", "radar", "boulevard", "march", "pieces", "reeds", "pennants", "leap", "facetbar", "spit", "conduit", "footprints", "combo", "static", "pitline", "smear", "coils", "coalbed", "downpour", "embers", "updraft", "furrow", "lipstick", "starpath", "plait", "bunch", "bobber", "candles", "chop", "anchorchain", "smokerings", "corridor", "busroute", "segments", "stream", "thaw", "rolling", "maze", "delivery", "noodle", "fairylights", "healthbar", "bowdraw", "abacus", "eggtray", "compactor", "printout", "savanna", "meadhorn", "dusttrail", "threadpins", "hovertraffic", "waxswirl", "current", "condenser", "bathtag", "percolator", "improbability", "jet", "jukebox", "chain", "sledrun", "monorail", "firetracks", "helix", "pelletrow", "boostpads", "inlay", "roadsticks", "treadtrack", "racerail", "steppingstones", "chiptray", "lutestrings", "spineship", "gunbelt", "arcrod", "starlines", "hopcoins", "lightbridge", "ribbonwall", "wetsign", "portraits", "squares", "litfloor", "gutter", "wheatrow", "chalkline", "powder", "teatag", "milkcarton", "budstem", "pressure", "chives", "cuprow", "wormsand", "boards", "deal", "blueglass", "tape", "launch"].includes(root.kind) ? 1.5 : root.kind === "ivy" ? 1 : 2
            PathSvg {
                path: {
                    const k = root.kind, w = shaped.w, h = shaped.h, x = shaped.x0;
                    if (k === "bridge") {
                        let d = `M0 3H${w}M0 ${h - 3}H${w}`;
                        for (let p = 2 + Math.ceil((x - 2) / 7) * 7; p + 4 <= w; p += 7) d += `M${p + 2} 6V${h - 6}`;
                        return d;
                    }
                    if (k === "barrel") return `M0 ${h / 2}H${w}`;
                    if (k === "funicular") return `M0 ${shaped.rail(0)}L${w} ${shaped.rail(w)}`;
                    if (k === "bough") {
                        let d = `M0 ${h / 2}H${w}`, n = Math.max(0, Math.ceil((x - 10) / 7));
                        for (let p = 2 + n * 7, s = n % 2 ? -1 : 1; p + 4 <= w; p += 7, s = -s) d += `M${p} ${h / 2}L${p + 4} ${h / 2 - s * h * 0.25}`;
                        return d;
                    }
                    if (k === "river") {
                        let d = `M0 ${h * 0.55}`;
                        for (let p = 0, s = -3; p < w; p += 8, s = -s) d += `Q${p + 4} ${h * 0.55 + s} ${p + 8} ${h * 0.55}`;
                        return d;
                    }
                    if (k === "dial") {
                        let d = `M0 ${h - 4.5}H${w}`;
                        for (let p = 0.5, i = 0; p < w; p += 6, i++) d += `M${p} ${h - 4}V${i % 5 ? h - 8 : Math.max(1, h - 13)}`;
                        return d;
                    }
                    if (k === "tanks") {
                        let d = "";
                        for (let c = 0; c < shaped.cells; c++) { const p = c * (shaped.cell + 3); d += `M${p + 0.75} 1.75H${p + shaped.cell - 0.75}V${h - 1.75}H${p + 0.75}Z`; }
                        return d;
                    }
                    if (k === "strike") {
                        let d = "";
                        for (let p = 1 + Math.max(0, Math.floor((x - 4) / 5) + 1) * 5; p + 3 <= w; p += 5) { const a = shaped.tall(p + 1.5); d += `M${p + 1.5} ${h / 2 - a}V${h / 2 + a}`; }
                        return d;
                    }
                    if (k === "roller") return `M${x} ${h / 2}H${w}`;
                    if (k === "stroke") return `M${x} ${h / 2}H${w}`;
                    if (k === "stairs") return `M${x} ${h - 1.5}H${w}`;
                    if (k === "belt") { // the belt round its rollers
                        const y = h - 4.5;
                        let d = `M4 ${y - 3.5}H${w - 4}A3.5 3.5 0 0 1 ${w - 4} ${y + 3.5}H4A3.5 3.5 0 0 1 4 ${y - 3.5}Z`;
                        for (let p = 4.5, n = Math.max(2, Math.round((w - 9) / 12)), i = 0; i <= n; i++) { const c = p + i * (w - 9) / n; d += `M${c - 1} ${y}a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z`; }
                        return d;
                    }
                    if (k === "clump") return `M0 ${h - 1}H${w}`;
                    if (k === "climb") { // the thin rope ahead, the pegs that hold it
                        let d = `M${x} ${h / 2}H${w}`;
                        for (let p = 12; p < w - 4; p += 26) d += `M${p - 3} ${h / 2 + 3.5}H${p + 3}L${p} ${h - 0.5}Z`;
                        return d;
                    }
                    if (k === "trail") {
                        let d = "";
                        for (let p = 1 + Math.ceil(x / 9) * 9; p < w; p += 9) d += `M${p} ${shaped.bend(p)}h1.5`;
                        return d;
                    }
                    if (k === "wick") return `M0 ${h - 2}H${w}`;
                    if (k === "march") { let d = ""; const s = 13.5 * shaped.dot, m = 5.5 * shaped.dot; for (let p = 1 + m; p + m <= w; p += s) if (p + m > x) d += `M${p - shaped.dot} ${4.5 * shaped.dot}h${2 * shaped.dot}`; return d; }
                    if (k === "ivy") { // the wall's bricks, three courses
                        const r = (h - 2) / 3; let d = `M0.5 1H${w - 0.5}V${h - 1}H0.5ZM0 ${1 + r}H${w}M0 ${1 + 2 * r}H${w}`;
                        for (let n = 0; n < 3; n++) for (let p = n % 2 ? 8 : 16; p < w - 2; p += 16) if (p > x) d += `M${p} ${1 + n * r}V${1 + (n + 1) * r}`;
                        return d;
                    }
                    if (k === "pieces") { // the seams of the joined ones; the loose ones apart, every other a little lower
                        const a = h / 2 - 7, b = h / 2 + 7; let d = "";
                        for (let p = 17; p < x - 3; p += 17) d += `M${p} ${a}${shaped.knob(p, a, b)}`;
                        for (let p = Math.ceil(x / 17) * 17 + 4, n = 0; p + 15 <= w; p += 19, n++) { const o = n % 2 ? 2 : -2; d += `M${p} ${a + o}H${p + 12}${shaped.knob(p + 12, a + o, b + o)}H${p}Z`; }
                        return d;
                    }
                    if (k === "reeds") { let d = ""; for (let p = 2, n = 0; p < w; p += 5, n++) if (p + 3 > x) d += `M${p} ${h}Q${p + 0.6} ${h * 0.5} ${p + 1.2} ${[0.3, 0.1, 0.4][n % 3] * h}`; return d; }
                    if (k === "leap") { // the beam, the rest of the way, the straw at its end
                        let d = `M0 1.5H10M3 1.5V${h}`; for (let p = Math.ceil(x / 8) * 8 + 4; p + 4 < w - 14; p += 8) d += `M${p} ${shaped.dive(p)}L${p + 4} ${shaped.dive(p + 4)}`;
                        for (let n = 0; n < 6; n++) d += `M${w - 15 + n * 2.6} ${h}L${w - 17 + n * 3.4} ${h - [4, 8, 7, 9, 7, 4][n]}`;
                        return d;
                    }
                    if (k === "facetbar") { let d = ""; for (let p = 1; p + 14 <= w; p += 12) if (p + 14 > x + 6) d += `M${p + 5} ${h / 2 - 7}H${p + 13}L${p + 8.4} ${h / 2 + 7}H${p + 0.4}Z`; return d; }
                    if (k === "spit") { let d = `M0 9H${w}M2 5L4 9L6 5M4 9V${h}M${w - 6} 5L${w - 4} 9L${w - 2} 5M${w - 4} 9V${h}`; for (let p = 7; p + 10 <= w - 6; p += 13) if (p > x) d += `M${p} ${h - 1}V${h - 5}H${p + 9}V${h - 1}Z`; return d; }
                    if (k === "conduit") { let d = `M0 3H${w}M0 ${h - 1}H${w}`; for (let p = 3; p + 9 <= w; p += 14) if (p + 9 > x) d += `M${p} 9H${p + 9}V18H${p}ZM${p + 2.8} 11.6V15M${p + 6.2} 11.6V15`; return d; }
                    if (k === "footprints") { let d = `M0 1H${w}M0 ${h - 1}H${w}M${x} ${h / 2}H${w}`; for (let p = 34, n = 0; p < w - 8; p += 52, n++) if (p > x) d += n % 2 ? `M${p} 1V${h / 2}` : `M${p} ${h / 2}V${h - 1}`; return d; }
                    if (k === "combo") { let d = ""; for (let p = 1; p + 8 <= w; p += 11) if (p + 8 > x) { const a = 4 + 8 * p / w; d += `M${p + 3.6} ${h / 2 - a}H${p + 10}L${p + 6.4} ${h / 2 + a}H${p}Z`; } return d; }
                    if (k === "static") { let d = `M${x} ${h / 2}H${w}`; for (let p = 1, n = 0; p < w; p += 13, n++) d += `M${p} ${h - 0.5}V${h - (n % 4 ? 3 : 6)}`; return d; }
                    if (k === "pitline") { let d = `M1 ${h / 2 - 8}V${h / 2 + 8}`; for (let p = Math.ceil(x / 9) * 9 + 9; p + 5 <= w; p += 9) d += `M${p} ${h / 2}H${p + 5}`; return d; }
                    if (k === "smear") return `M${x} ${h / 2 - 9}H${w}V${h / 2 + 9}H${x}`;
                    if (k === "coils") return `M${x} ${h / 2}H${w}M${w - 0.7} ${h / 2 - 5}V${h / 2 + 5}`;
                    if (k === "coalbed") { let d = ""; for (let p = 0, n = 0; p + 10 <= w; p += 10.5, n++) if (p + 10 > x) { const a = h / 2 + (n % 2 ? -2.4 : 2), b = 4 + n % 3; d += `M${p + 1.2} ${a + 1}L${p + 3} ${a - b}L${p + 7} ${a - b - 0.6}L${p + 9.4} ${a - 1}L${p + 8} ${a + b}L${p + 3.2} ${a + b}Z`; } return d; }
                    if (k === "downpour") return `M${x} ${h / 2 - 9.7}H${w}M${x} ${h / 2 + 10}H${w}`;
                    if (k === "embers") { let d = ""; for (let p = Math.ceil(x / 11) * 11; p + 7 <= w; p += 11) d += `M${p} ${h / 2 + 7.6}q3.5 -3.4 7 0`; return d; }
                    if (k === "updraft") { let d = `M${x} ${h / 2 + 2}`; for (let p = x; p + 16 <= w; p += 16) d += "q4 -4.4 8 0t8 0"; return d; }
                    if (k === "furrow") { let d = `M${x} ${h / 2 + 9.4}H${w}`; for (let p = Math.ceil((x - 7) / 13) * 13 + 7; p + 5 <= w; p += 13) d += `M${p - 4} ${h / 2 + 9}q4 -6 8 0`; return d; }
                    if (k === "lipstick") return `M${x} ${h / 2}H${w}`;
                    if (k === "starpath") { let d = "", p = x; for (let q = 9; q + 4 <= w; q += 16) if (q - 3 > x) { d += `M${p} ${h / 2}H${q - 2.6}M${q + 2.6} ${h / 2}A2.6 4 0 1 1 ${q - 2.6} ${h / 2}A2.6 4 0 1 1 ${q + 2.6} ${h / 2}Z`; p = q + 2.6; } return d + `M${p} ${h / 2}H${w}`; }
                    if (k === "plait") { let d = ""; for (const y of [-4.5, -1.5, 1.5, 4.5]) d += `M${x} ${h / 2 + y * 0.7}Q${(x + w) / 2} ${h / 2 + y * 1.1} ${w} ${h / 2 + y * 2}`; return d; }
                    if (k === "bunch") { let d = `M${x} ${h / 2 + 10}H${w}`; for (let p = Math.ceil((x - 6) / 22) * 22 + 6; p + 9 <= w; p += 22) d += `M${p} ${h / 2 + 10}q-1 -7 3.4 -7t4.4 5`; return d; }
                    if (k === "bobber") return `M${x} ${h / 2 - 11}Q${(x + w) / 2} ${h / 2 - 5} ${w} ${h / 2 - 12}M${x} ${h / 2 + 1}H${w}`;
                    if (Older.SLIDERS.includes(k)) return Older.ahead(k, w, h, x);
                    if (k === "pennants") { let d = `M0 4H${w}`; for (let p = 6.5; p < w - 2; p += 12) if (p + 4.5 > x) d += `M${p - 2} 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z`; return d; }
                    if (k === "wires") { // the cut ends bent apart, the block they go to
                        const m = h / 2, e = Math.min(w - 5, x + 20), n = Math.min(w - 5, x + 11);
                        return x > w - 14 ? `M${w - 1.5} ${m - 8}V${m + 8}` : `M${n} ${m - 8.5}Q${n + 4} ${m - 5} ${e} ${m - 5}H${w - 3}M${n + 3} ${m}H${w - 3}M${n} ${m + 8.5}Q${n + 4} ${m + 5} ${e} ${m + 5}H${w - 3}M${w - 1.5} ${m - 8}V${m + 8}`;
                    }
                    if (k === "depth") { // the line, the floats still empty
                        let d = `M0 ${h / 2}H2`, last = 0;
                        for (let p = 6; p + 4 <= w; p += 13) { if (p + 4 > x) d += `M${p - 4} ${h / 2}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z`; if (p + 13 + 4 <= w) d += `M${p + 4} ${h / 2}H${p + 9}`; else last = p + 4; }
                        return d + `M${last} ${h / 2}H${w}`;
                    }
                    if (k === "lasso") { // the twist across the rope, then the line ahead
                        let d = "";
                        for (let p = 3; p + 2 < x; p += 5) d += `M${p - 1.8} ${shaped.slack(p) + 2.1}L${p + 1.8} ${shaped.slack(p) - 2.1}`;
                        for (let p = x; p < w; p += 6) d += `${p === x ? "M" : "L"}${p} ${shaped.slack(p)}`;
                        return d;
                    }
                    if (k === "radar") { let d = ""; for (let p = 1; p + 8 <= w; p += 11) if (p + 8 > x) d += `M${p} 1.5Q${p + 9} ${h / 2} ${p} ${h - 1.5}`; return d; }
                    if (k === "boulevard") {
                        let d = `M${x} ${h - 8.4}H${w}M${x} ${h - 1.1}H${w}`;
                        for (let p = 4; p + 7 <= w; p += 13) if (p + 7 > x) d += `M${p} ${h - 4.7}H${p + 7}`;
                        return d;
                    }
                    if (k === "hose") { // the hose's two walls, a ring every 24 px
                        let d = `M1 ${h / 2 - 4}H${w - 1}M1 ${h / 2 + 4}H${w - 1}`;
                        for (let p = 14; p < w - 4; p += 24) d += `M${p} ${h / 2 - 4}V${h / 2 + 4}`;
                        return d;
                    }
                    if (k === "gauge") { // the pipe and its rings
                        let d = `M1 2.5H${w - 1}V${h - 2.5}H1Z`;
                        for (const p of [0.25, 0.5, 0.75]) d += `M${w * p} 0.5V${h - 0.5}`;
                        return d;
                    }
                    if (k === "shutter") {
                        let d = "";
                        for (let p = 5; p < x; p += 5) d += `M${p} 2V${h - 2}`;
                        return d;
                    }
                    if (k === "strap") {
                        let d = "";
                        for (let p = 8; p < w - 4; p += 12) d += `M${p - 2} ${h / 2}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z`;
                        return d;
                    }
                    return "";
                }
            }
        }
        ShapePath { // the thumb
            fillColor: root.kind === "strap" || root.kind === "tanks" ? "transparent" : root.kind === "sledrun" ? (Theme.dark ? "#c08a52" : "#a06a38") : root.kind === "pelletrow" ? (Theme.dark ? Theme.c.accent : Theme.c.liquid) : root.kind === "stroke" || ["climb", "trail", "depth", "radar", "reeds", "spit", "static", "lipstick", "bunch", "bobber", "busroute", "segments", "rolling", "fairylights", "healthbar", "abacus", "savanna", "dusttrail", "threadpins", "current", "improbability", "jet", "hopcoins", "wetsign", "chalkline", "monorail"].includes(root.kind) ? Theme.c.cherry : ["waxswirl", "launch", "chives"].includes(root.kind) ? Theme.c.foam : ["meadhorn", "hovertraffic", "bathtag", "percolator", "condenser", "jukebox", "chain", "boards", "tape", "powder", "budstem", "teatag", "pressure", "cuprow", "wormsand", "ribbonwall", "portraits", "squares", "litfloor", "wheatrow", "firetracks", "roadsticks", "treadtrack", "racerail", "steppingstones", "chiptray", "gunbelt", "lutestrings", "arcrod"].includes(root.kind) ? Theme.c.brass : root.kind === "spineship" ? Theme.c.foam : root.kind === "maze" ? Theme.c.sage : ["leap", "facetbar", "combo", "embers", "starpath", "chop", "candles", "thaw", "eggtray"].includes(root.kind) ? Theme.c.foam : ["pennants", "pitline", "smear", "coils", "coalbed", "downpour", "furrow", "plait", "anchorchain", "smokerings", "corridor", "stream", "delivery", "noodle", "bowdraw", "compactor", "printout"].includes(root.kind) ? Theme.c.brass : ["boulevard", "march", "pieces", "conduit", "footprints"].includes(root.kind) ? Theme.c.accent : root.kind === "boostpads" ? Theme.c.brass : root.kind === "lasso" ? Theme.c.brass : root.kind === "clump" ? Theme.c.brass : root.kind === "wick" ? Theme.c.liquid : root.kind === "hose" ? Theme.c.brass : ["funicular", "shutter", "bridge", "dial", "strike"].includes(root.kind) ? Theme.c.ink : Theme.c.foam
            strokeColor: Theme.c.ink
            strokeWidth: root.kind === "strap" || root.kind === "tanks" ? 2.5 : root.kind === "dial" || root.kind === "strike" ? 0.5 : 1.5
            joinStyle: ShapePath.MiterJoin
            PathSvg {
                path: {
                    const k = root.kind, w = shaped.w, h = shaped.h, x = Math.max(0, Math.min(w, shaped.x0));
                    if (k === "bridge") { const c = Math.max(4, Math.min(w - 4, x)); return `M${c - 3} 1H${c + 3}V${h - 1}H${c - 3}Z`; }
                    if (k === "barrel") { // a barrel lying on the line, two hoops round it
                        const c = Math.max(9, Math.min(w - 9, x)), t = 3, b = h - 3;
                        return `M${c - 8} ${t + 3}Q${c - 8} ${t} ${c - 5} ${t}H${c + 5}Q${c + 8} ${t} ${c + 8} ${t + 3}V${b - 3}Q${c + 8} ${b} ${c + 5} ${b}H${c - 5}Q${c - 8} ${b} ${c - 8} ${b - 3}Z`
                            + `M${c - 4} ${t}V${b}M${c + 4} ${t}V${b}`;
                    }
                    if (k === "strap") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c - 6} 2H${c + 6}V${h - 2}H${c - 6}ZM${c - 6} ${h / 2}H${c + 3}`; }
                    if (k === "funicular") { // a car standing on the rail, its floor along it, a window band
                        const c = Math.max(10, Math.min(w - 10, x)), y = shaped.rail(c), top = Math.max(1, y - 14);
                        return `M${c - 9} ${y + 1}L${c + 9} ${y - 1}V${top}H${c - 9}Z`;
                    }
                    if (k === "bough") { const c = Math.max(6, Math.min(w - 6, x)); return `M${c} ${h - 1}Q${c - 9} ${h * 0.55} ${c} 1Q${c + 9} ${h * 0.55} ${c} ${h - 1}ZM${c} ${h - 1}V${h * 0.4}`; }
                    if (k === "river") { // a boat, both ends turned up, its pole standing in it
                        const c = Math.max(12, Math.min(w - 12, x)), m = h * 0.6;
                        return `M${c - 11} ${m - 5}Q${c - 8} ${m - 1} ${c - 5} ${m - 1}H${c + 5}Q${c + 8} ${m - 1} ${c + 11} ${m - 6}Q${c + 10} ${m + 4} ${c + 5} ${m + 4}H${c - 5}Q${c - 10} ${m + 4} ${c - 11} ${m - 5}ZM${c - 2} ${m - 1}V1`;
                    }
                    if (k === "dial") { const c = Math.max(5, Math.min(w - 5, x)); return `M${c - 4.5} 0.5H${c + 4.5}L${c + 1.2} ${h * 0.55}V${h}H${c - 1.2}V${h * 0.55}Z`; }
                    if (k === "tanks") { const p = Math.min(shaped.cells - 1, Math.floor(x / (shaped.cell + 3))) * (shaped.cell + 3); return `M${p + 1.25} 1.25H${p + shaped.cell - 1.25}V${h - 1.25}H${p + 1.25}Z`; }
                    if (k === "strike") { const c = Math.max(5, Math.min(w - 5, x)); return `M${c - 4} 0H${c - 1}V${h}H${c - 4}ZM${c + 1} 0H${c + 4}V${h}H${c + 1}Z`; }
                    if (k === "roller") { // the roller standing on the track, its handle bent up over it
                        const c = Math.max(6, Math.min(w - 6, x)); return `M${c - 5} 1.5Q${c - 5} 1 ${c - 4} 1H${c + 4}Q${c + 5} 1 ${c + 5} 1.5V${h - 1.5}Q${c + 5} ${h - 1} ${c + 4} ${h - 1}H${c - 4}Q${c - 5} ${h - 1} ${c - 5} ${h - 1.5}ZM${c - 1.5} 1V${h - 1}`; }
                    if (k === "stroke") { const c = Math.max(6, Math.min(w - 6, x)), m = h / 2; return `M${c - 5.5} ${m - 5.5}H${c + 5.5}V${m + 5.5}H${c - 5.5}Z`; }
                    if (k === "stairs") { // a pillar with a dome, standing on its step
                        const c = Math.max(5, Math.min(w - 5, x)), n = Math.max(1, Math.round(w / 30)), b = x > 0 ? h - 3 - (h - 7) * Math.ceil(c / w * n) / n : h - 3, t = Math.max(1, b - 13); return `M${c - 3.5} ${b + 2}V${t + 5}Q${c - 3.5} ${t} ${c} ${t}Q${c + 3.5} ${t} ${c + 3.5} ${t + 5}V${b + 2}Z`; }
                    if (k === "hose") { const c = Math.max(9, Math.min(w - 9, x)), m = h / 2; return `M${c - 8} ${m - 5.5}H${c - 1}L${c + 7} ${m - 3}V${m + 3}L${c - 1} ${m + 5.5}H${c - 8}Z`; }
                    if (k === "gauge") { const c = Math.max(4, Math.min(w - 4, x)); return `M${c - 3} 0.75H${c + 3}V${h - 0.75}H${c - 3}ZM${c - 1} 3V${h - 3}M${c + 1} 3V${h - 3}`; }
                    if (k === "belt") { // an onion, its sprout up, two skins showing
                        const c = Math.max(8, Math.min(w - 8, x)), b = h - 8; return `M${c} ${b - 10}Q${c + 0.8} ${b - 8} ${c + 4} ${b - 7}Q${c + 7} ${b - 5} ${c + 6} ${b - 2}Q${c + 5} ${b} ${c + 2} ${b}H${c - 2}Q${c - 5} ${b} ${c - 6} ${b - 2}Q${c - 7} ${b - 5} ${c - 4} ${b - 7}Q${c - 0.8} ${b - 8} ${c} ${b - 10}ZM${c - 1} ${b - 7}Q${c - 3.5} ${b - 4} ${c - 1.5} ${b}M${c + 1} ${b - 7}Q${c + 3.5} ${b - 4} ${c + 1.5} ${b}`; }
                    if (k === "clump") { // a stripe across it, two uneven things stuck to its upper half once it has rolled
                        const r = shaped.big(), c = Math.max(r + 1, Math.min(w - r - 2.5, x)), y = h - 2 - r, q = r * 0.5, e = r * 0.2;
                        return `M${c - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0ZM${c - q - e} ${y + q - e}L${c - q + e} ${y + q + e}L${c + q + e} ${y - q + e}L${c + q - e} ${y - q - e}Z`
                            + (root.shown < 0.15 ? "" : `M${c - r * 0.78} ${y - r * 0.62}L${c - r * 0.6 - 1.4} ${y - r * 0.8 - 2.6}L${c - r * 0.3} ${y - r * 0.95}ZM${c + r * 0.93} ${y - r * 0.36}H${c + r + 1.8}V${y + r * 0.05}H${c + r}Z`);
                    }
                    if (k === "climb") { const c = Math.max(7, Math.min(w - 7, x)), t = h / 2 - 5; return `M${c - 6} ${t + 4}Q${c - 6} ${t + 1} ${c - 3} ${t + 1}H${c + 3}Q${c + 6} ${t + 1} ${c + 6} ${t + 4}Q${c + 5} ${t + 10} ${c} ${t + 13}Q${c - 5} ${t + 10} ${c - 6} ${t + 4}Z`; }
                    if (k === "trail") { const c = Math.max(6, Math.min(w - 6, x)), b = Math.min(h - 1, shaped.bend(c) + 1), t = Math.max(1, b - 15); return `M${c} ${b}Q${c - 5.5} ${t + 9} ${c - 5.5} ${t + 5.5}A5.5 5.5 0 0 1 ${c + 5.5} ${t + 5.5}Q${c + 5.5} ${t + 9} ${c} ${b}ZM${c - 1.5} ${t + 5.5}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z`; }
                    if (k === "wick") { const f = 6 + (h - 8) * root.shown, b = h - 2, q = 2.2 + f * 0.2, c = Math.max(q * 1.4, Math.min(w - q * 1.4, x)); return `M${c} ${b}Q${c - q * 1.8} ${b - f * 0.15} ${c - q} ${b - f * 0.5}Q${c - q * 0.3} ${b - f * 0.72} ${c + q * 0.2} ${b - f}Q${c + q * 1.7} ${b - f * 0.55} ${c + q} ${b - f * 0.2}Q${c + q * 0.6} ${b} ${c} ${b}Z`; }
                    if (k === "wires") { // the spark between the ends: eight points, four long
                        const c = Math.max(10, Math.min(w - 10, x)), m = h / 2;
                        return "M" + [...Array(16).keys()].map(i => { const a = i * Math.PI / 8, r = i % 2 ? 3 : i % 4 ? 5.5 : 9.2; return `${(c + r * Math.sin(a)).toFixed(1)} ${(m - r * Math.cos(a)).toFixed(1)}`; }).join("L") + "Z";
                    }
                    if (k === "depth") { // a flare held up: the stick, the burst at its head
                        const c = Math.max(9, Math.min(w - 9, x)), y = 8.2;
                        return `M${c - 2.6} ${y + 4.6}H${c + 2.6}V${h}H${c - 2.6}ZM` + [...Array(12).keys()].map(i => { const a = i * Math.PI / 6, r = i % 2 ? 4 : 8; return `${(c + r * Math.sin(a)).toFixed(1)} ${(y - r * Math.cos(a)).toFixed(1)}`; }).join("L") + "Z";
                    }
                    if (k === "lasso") { // the open loop, the knot the rope runs through
                        const c = Math.max(14, Math.min(w - 12, x)), m = h / 2, e = (a, b) => `M${c - a} ${m}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
                        return e(11.5, m - 0.8) + e(8, m - 4.2) + `M${c - 14} ${m - 3}H${c - 9.5}V${m + 3}H${c - 14}Z`;
                    }
                    if (k === "radar") { const c = Math.max(5, Math.min(w - 5, x)), m = h / 2; return `M${c} 0.5V${h - 0.5}M${c - 4.5} ${m}a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z`; }
                    if (k === "boulevard") { // a low open car: long bonnet, raked windscreen, two wheels
                        const c = Math.max(13, Math.min(w - 13, x)), b = h - 5;
                        return `M${c - 12} ${b - 1.5}V${b - 5}Q${c - 11} ${b - 6.5} ${c - 8} ${b - 6.5}H${c + 1}L${c - 1} ${b - 11}L${c + 4.5} ${b - 6.5}Q${c + 11} ${b - 6} ${c + 12} ${b - 1.5}Z`
                            + `M${c - 9.5} ${b - 1.5}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0ZM${c + 4.3} ${b - 1.5}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z`;
                    }
                    if (k === "march") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c - 1.5} ${h - 9}H${c + 1.5}V${h - 6.5}H${c + 4.5}V${h - 4.5}H${c + 8}V${h - 0.8}H${c - 8}V${h - 4.5}H${c - 4.5}V${h - 6.5}H${c - 1.5}Z`; }
                    if (k === "ivy") { // a moth, wings spread
                        const c = Math.max(11, Math.min(w - 11, x)), y = h / 2;
                        return `M${c} ${y - 3}Q${c + 4} ${y - 9.5} ${c + 10.5} ${y - 8}Q${c + 10.5} ${y - 0.5} ${c + 4} ${y + 1}Q${c + 8} ${y + 2.5} ${c + 6.5} ${y + 8.5}Q${c + 2} ${y + 8} ${c} ${y + 3.5}Q${c - 2} ${y + 8} ${c - 6.5} ${y + 8.5}Q${c - 8} ${y + 2.5} ${c - 4} ${y + 1}Q${c - 10.5} ${y - 0.5} ${c - 10.5} ${y - 8}Q${c - 4} ${y - 9.5} ${c} ${y - 3}Z`;
                    }
                    if (k === "pieces") { // the one being set: a knob on top and at the right, a hollow at the left
                        const c = Math.max(9, Math.min(w - 12, x)), a = h / 2 - 6, b = h / 2 + 10;
                        return `M${c - 8} ${a}H${c - 1.8}A3.4 3.4 0 1 1 ${c + 1.8} ${a}H${c + 8}V${a + 6.2}A3.4 3.4 0 1 1 ${c + 8} ${a + 9.8}V${b}H${c - 8}V${a + 9.8}A3.4 3.4 0 1 0 ${c - 8} ${a + 6.2}Z`;
                    }
                    if (k === "reeds") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c} ${h / 2 + 3}l1.9 -0.5l1.7 0.2l2.8 -0.7l-1.6 -2.5l-0.4 -0.6l1.3 -0.9l1.3 -3.3l-3.5 -0.1l-1.4 0.7l0.1 -2.2l-2.3 -3.2l-2.3 3.2l0.1 2.2l-1.4 -0.7l-3.5 0.1l1.3 3.3l1.3 0.9l-0.4 0.6l-1.6 2.5l2.8 0.7l1.7 -0.2z`; }
                    if (k === "leap") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -5.24} ${shaped.dive(x) + 4.09}l-0.32 -0.54l-0.48 -0.77l-0.39 -0.9l-0.05 -0.92l0.39 -0.95l0.69 -1.04l0.88 -1.03l0.96 -0.95l1.04 -0.88l1.16 -0.85l1.27 -0.74l1.38 -0.59l1.68 -0.38l1.92 -0.22l1.77 -0.12l1.22 -0.09l-1.73 6.42l-2.85 0.05l1.07 2.3l-1.03 0.92l-1.49 1.26l-1.64 0.83l-1.92 -0.02l-2.07 -0.44l-1.46 -0.35l-2.53 2.94l-0.7 -0.9z`; }
                    if (k === "facetbar") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -11.0} ${h / 2 + -5.0}h3.4v1.2q3.6 -2.6 8 -0.8h9q2 1.8 0 3.6h-5q1.2 1.8 -0.8 3q0.4 2 -1.8 2.6q-1 1.8 -3.8 1.4q-3.4 0 -5.6 -1.4v1.4h-3.4z`; }
                    if (k === "spit") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + 4.76} ${9 + -2.59}l0.54 -0.08l0.72 -0.13l0.48 -0.23l-0.08 -0.4l-0.32 -0.5l-0.16 -0.47l0.17 -0.44l0.33 -0.4l0.41 -0.26l0.52 -0.06l0.58 0.08l0.48 0.24l0.33 0.46l0.22 0.63l0.09 0.59l-0.15 0.51l-0.27 0.48l-0.09 0.44l0.28 0.34l0.47 0.29l0.37 0.39l0.2 0.56l0.09 0.66l-0.06 0.56l-0.32 0.44l-0.47 0.34l-0.49 0.19l-0.48 -0.04l-0.49 -0.2l-0.35 -0.3l-0.08 -0.49l0.05 -0.6l-0.12 -0.39l-0.53 -0.05l-0.7 0.15l-0.51 0.33l-0.02 0.55l0.18 0.73l-0.08 0.76l-0.5 0.83l-0.75 0.87l-0.97 0.69l-1.27 0.47l-1.48 0.28l-1.37 0.07l-1.2 -0.23l-1.08 -0.46l-0.83 -0.49l-0.41 -0.55l-0.15 -0.6l-0.25 -0.38l-0.6 -0.03l-0.69 0.18l-0.45 0.29l0.08 0.4l0.32 0.5l0.16 0.47l-0.17 0.44l-0.33 0.4l-0.41 0.26l-0.52 0.06l-0.58 -0.08l-0.48 -0.24l-0.33 -0.46l-0.22 -0.63l-0.09 -0.59l0.15 -0.51l0.27 -0.48l0.09 -0.44l-0.28 -0.34l-0.47 -0.29l-0.37 -0.39l-0.2 -0.56l-0.09 -0.66l0.06 -0.56l0.32 -0.44l0.47 -0.34l0.49 -0.19l0.48 0.04l0.49 0.2l0.35 0.3l0.08 0.49l-0.05 0.6l0.12 0.39l0.53 0.07l0.7 -0.14l0.51 -0.36l0.02 -0.69l-0.17 -0.91l0.17 -0.9l0.76 -0.87l1.1 -0.87l1.23 -0.65l1.39 -0.37l1.53 -0.17l1.28 0.03l0.88 0.27l0.64 0.45l0.51 0.51l0.4 0.57l0.27 0.62z`; }
                    if (k === "conduit") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -3.6} ${h / 2 + -3.4}v-6.6h2.2v6.6h2.8v-6.6h2.2v6.6h2v7.4q0 3.4 -3.6 3.8v4.2h-4v-4.2q-3.6 -0.4 -3.6 -3.8v-7.4z`; }
                    if (k === "footprints") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + -5.0} ${h / 2 + 1.6}h2.2v-2.6h5.6v2.6h2.2v10.8h-10zm10 0l4.6 -4l-2.4 -3l-4.4 4zm-5.6 -14.2q3.8 3.8 2.6 7.6q-1 2.2 -2.8 2.2q-2.2 0 -3 -2.2q-0.6 -3.6 3.2 -7.6z`; }
                    if (k === "combo") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -9.0} ${h / 2 + -4.6}h2.2v9.2h-2.2zm3 0h2.2v9.2h-2.2zm3 -0.6q2 -1.8 4.4 -1.2q2 -0.6 3.6 0.8q2.6 0 2.8 2.4q1.4 1.2 0.6 3q0.8 1.8 -0.8 3q-0.2 2.4 -2.8 2.4h-7.8z`; }
                    if (k === "static") { const c = Math.max(5, Math.min(w - 5, x)); return `M${c + -1.4} ${h / 2 + -9.6}h2.8v14.8h-2.8zm-3 14.8h8.8v5.2h-8.8z`; }
                    if (k === "pitline") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -5.97} ${h / 2 + -0.9}l1.72 -0.03l2.48 -0.06l2.59 -0.01l2.06 0.1l1.42 0.17l1.08 0.22l0.72 0.27l0.53 0.25l0.38 0.5l0.3 0.74l0.14 0.82l-0.02 0.66l-0.25 0.7l-0.26 1.02l-0.65 0.75l-0.49 0.38l-0.49 0.05l-0.99 0.22l-0.99 -0.31l-0.83 0.17l-0.16 0.58l0.59 0.59l1.06 0.32l1.24 0.63l1.41 -0.21l1.16 -0.81l0.93 -1.08l1 -1.1l0.46 -1.36l0.07 -1.4l-0.25 -1.4l-0.54 -1.33l-0.88 -1.15l-1.08 -0.88l-1.29 -0.5l-1.42 -0.3l-1.66 -0.21l-2.24 -0.1l-2.69 0.01l-2.5 0.06l-1.72 0.03zm0.17 -1.5a3.2 3.2 0 1 1 -6.4 0a3.2 3.2 0 1 1 6.4 0zm-2 0a1.2 1.2 0 1 0 -2.4 0a1.2 1.2 0 1 0 2.4 0z`; }
                    if (k === "smear") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -11.0} ${h / 2 + -2.2}h7v1.2h3.4l2 -3.6h5.6q3 0 4 4.6q-1 4.6 -4 4.6h-5.6l-2 -3.6h-3.4v1.2h-7z`; }
                    if (k === "coils") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -10.4} ${h / 2 + -3.0}q-2 3 0 6h2.4v-1h2.4v-4h-2.4v-1zm5.6 1h2.4v4h-2.4zm3.2 0h2.4v4h-2.4zm3.2 -0.8h2.4v1.2l6.6 0.8v1.6l-6.6 0.8v1.2h-2.4z`; }
                    if (k === "coalbed") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -11.0} ${h / 2 + -3.4}h3.4v2.2h6.6v-3.6h6.4l5.6 2.2v5.2l-5.6 2.2h-6.4v-3.6h-6.6v2.2h-3.4z`; }
                    if (k === "downpour") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -9.0} ${h / 2 + -8.4}h9q6 0 6 6v5h2v4h-12v-4h2v-3h-7z`; }
                    if (k === "embers") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -11.6} ${h / 2 + -2.0}h2.4v0.9h3.2v-3.9h2.4v3h11.2l4 2l-4 2h-11.2v3h-2.4v-3.9h-3.2v0.9h-2.4z`; }
                    if (k === "updraft") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -9.6} ${h / 2 + -4.0}h2l1.6 2.7h3.8l-2.2 -8.7h3l4.8 8.4h3.2v-2.4h2v8h-2v-2.4h-3.2l-4.8 8.4h-3l2.2 -8.7h-3.8l-1.6 2.7h-2z`; }
                    if (k === "furrow") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -11.6} ${h / 2 + -2.2}h6.2v1.2h4q2 -3.8 6 -3.6l7 4.6l-7 4.6q-4 0.2 -6 -3.6h-4v1.2h-6.2z`; }
                    if (k === "lipstick") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -5.0} ${h / 2 + -7.0}h5.6q8.2 1.2 9.4 14h-15z`; }
                    if (k === "starpath") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + 0.0} ${h / 2 + -12.0}l1.49 8.4l3.88 -1.77l-1.77 3.88l8.4 1.49l-8.4 1.49l1.77 3.88l-3.88 -1.77l-1.49 8.4l-1.49 -8.4l-3.88 1.77l1.77 -3.88l-8.4 -1.49l8.4 -1.49l-1.77 -3.88l3.88 1.77z`; }
                    if (k === "plait") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -7.0} ${h / 2 + -6.0}h4.2v1.6q6.8 -3 15.2 2l-4.8 1.8l4.4 4q-8 3.6 -14.8 1v1.6h-4.2z`; }
                    if (k === "bunch") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + 2.0} ${h / 2 + -12.0}q7.8 0.4 7 8.4q-1.4 6.4 -8 8.6l0.6 3.4l-5 -1.8l2 -2.2q-5.6 -3.6 -5 -9.4q1.4 -7 8.4 -7z`; }
                    if (k === "bobber") { const c = Math.max(8, Math.min(w - 8, x)); return `M${c + -1.1} ${h / 2 + -13.0}h2.2v5.6q5.9 0.8 6.3 6.5h-14.8q0.4 -5.7 6.3 -6.5zm-6.3 14h14.8q-0.4 5.8 -6.3 6.6v4h-2.2v-4q-5.9 -0.8 -6.3 -6.6z`; }
                    if (k === "candles") { const c = Math.max(13, Math.min(w - 13, x)); return `M${c + 6.9} ${h / 2 + -2.6}q4.1 -5 12.1 -6.2q-0.8 2.2 -3.4 2.8q0.8 1.4 -2.4 2.2q0.2 1.6 -2.8 2q-1 1.6 -3 2a7.4 7.4 0 1 1 -14.8 0q-2 -0.4 -3 -2q-3 -0.4 -2.8 -2q-3.2 -0.8 -2.4 -2.2q-2.6 -0.6 -3.4 -2.8q8 1.2 12.1 6.2a7.4 7.4 0 0 1 13.8 0z`; }
                    if (k === "chop") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -1.7} ${h / 2 + -14.0}h3.4v8h4.9v18.6h-11.6q-1.6 0 -1.6 -1.6v-17h4.9zm3.7 10.4v2.6h2.4v-2.6z`; }
                    if (k === "anchorchain") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + -1.5} ${h / 2 + -6.2}a3.2 3.2 0 1 1 3 0v1.6h4.5v2.8h-4.5v9.2q3.9 -0.8 4.9 -4.2l-2.4 0.6l4 -5l2.4 6l-1.8 -0.8q-1.6 6.8 -8.6 7.6q-7 -0.8 -8.6 -7.6l-1.8 0.8l2.4 -6l4 5l-2.4 -0.6q1 3.4 4.9 4.2v-9.2h-4.5v-2.8h4.5z`; }
                    if (k === "smokerings") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -8.0} ${h / 2 + -9.4}h13.4v3h-1q0.2 5 3.6 4.8h5v3.8h-4.4q-3 7.4 -9.8 7.4q-6.2 -0.6 -6 -8.2l0.2 -7.8h-1z`; }
                    if (k === "corridor") { const c = Math.max(8, Math.min(w - 8, x)); return `M${c + -5.0} ${h / 2 + -12.0}h10l3 3.4v17.2l-3 3.4h-10l-3 -3.4v-17.2zm1 4.6v2.2h8v-2.2zm0 4.4v2.2h8v-2.2z`; }
                    if (k === "busroute") { const c = Math.max(14, Math.min(w - 14, x)); return `M${c + -14.0} ${h / 2 + -7.4}q0 -3 3 -3h17q2.4 0 2.8 2.8l0.6 4.2l3.6 0.8q1.2 0.4 1.2 2v5.8h-28.2zm2.6 -0.2v4.8h4.6v-4.8zm6.6 0v4.8h4.6v-4.8zm6.6 0v4.8h4.8l-0.6 -4.8zm-12.4 12.8a3.3 3.3 0 1 0 6.6 0zm15.2 0a3.3 3.3 0 1 0 6.6 0z`; }
                    if (k === "segments") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -6.6} ${h / 2 + -11.0}h6.6q6.6 0 6.6 6.6v6.4h-13.2zm0 15.6h13.2v6.4h-13.2z`; }
                    if (k === "stream") { const c = Math.max(14, Math.min(w - 14, x)); return `M${c + -14.0} ${h / 2 + -2.4}h6v-3.2h3v2h3v-6h12v6h3.6v9.6h-18.6v1.4h-3v-5h-6zm14.6 -4.6v3.4h6.8v-3.4z`; }
                    if (k === "thaw") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -3.83} ${h / 2 + -7.74}l2.46 0l0 1.12l3.7 -2.01l2.91 -0.67l1.01 4.03l-0.79 4.7l-2.46 4.26l-1.57 -4.48l-2.8 -1.57l0 12.32l-2.46 0l0 -12.32l-1.91 0l0 -4.26l1.91 0z`; }
                    if (k === "rolling") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + 8.8} ${h / 2 + -1.6}a8.8 8.8 0 1 1 -17.6 0a8.8 8.8 0 1 1 17.6 0zm-9.5 -5.05a1.21 1.21 0 1 1 -2.42 0a1.21 1.21 0 1 1 2.42 0zm3.25 -0.95a1.21 1.21 0 1 1 -2.41 0a1.21 1.21 0 1 1 2.41 0zm-0.31 3.26a1.21 1.21 0 1 1 -2.42 0a1.21 1.21 0 1 1 2.42 0z`; }
                    if (k === "maze") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + 8.4} ${h / 2 + -4.4}l0.31 0.76l0.19 0.81l0.02 0.82l-0.18 0.79l-0.37 0.72l-0.54 0.62l-0.67 0.5l-0.73 0.38l-0.25 0.78l-0.37 0.74l-0.52 0.64l-0.64 0.49l-0.75 0.32l-0.81 0.12l-0.83 -0.04l-0.8 -0.18l-0.7 0.44l-0.76 0.33l-0.8 0.16l-0.81 -0.04l-0.78 -0.24l-0.7 -0.43l-0.61 -0.56l-0.5 -0.66l-0.82 -0.11l-0.79 -0.24l-0.72 -0.39l-0.59 -0.55l-0.44 -0.69l-0.27 -0.77l-0.1 -0.82l0.04 -0.83l-0.56 -0.61l-0.45 -0.69l-0.3 -0.77l-0.1 -0.8l0.1 -0.8l0.3 -0.77l0.45 -0.69l0.56 -0.61l-0.04 -0.83l0.1 -0.82l0.27 -0.77l0.44 -0.69l0.59 -0.55l0.72 -0.39l0.79 -0.24l0.82 -0.11l0.5 -0.66l0.61 -0.56l0.7 -0.43l0.78 -0.24l0.81 -0.04l0.8 0.16l0.76 0.33l0.7 0.44l0.8 -0.18l0.83 -0.04l0.81 0.12l0.75 0.32l0.64 0.49l0.52 0.64l0.37 0.74l0.25 0.78l0.73 0.38l0.67 0.5l0.54 0.62l0.37 0.72l0.18 0.79l-0.02 0.82l-0.19 0.81zm-14.6 10.6l12.4 0l0 2.2l-1.4 0l-1 4.6l-7.6 0l-1 -4.6l-1.4 0zm5 -1.2l2.4 0l0 1.2l-2.4 0z`; }
                    if (k === "delivery") { const c = Math.max(17, Math.min(w - 17, x)); return `M${c + -18.0} ${h / 2 + -12.4}l9.6 2.8l2 0l0 1l23.4 0l0 2.6l-23.4 0l0 1l-2 0l-9.6 2.8l1.6 -2.8l-1.8 -2.3l1.8 -2.3zm24.4 6.4l1.2 0l4 7l-1.4 0l-3.2 -5.6l-3.2 5.6l-1.4 0zm-5.8 7l12.8 0l0 10.4l-12.8 0zm5.6 0l1.6 0l0 10.4l-1.6 0z`; }
                    if (k === "noodle") { const c = Math.max(8, Math.min(w - 8, x)); return `M${c + -4.4} ${h / 2 + 11.4}l3.6 -23.4h3l-4 23.4zm5.6 0l6.8 -23.4h3l-7.2 23.4z`; }
                    if (k === "meadhorn") { const c = Math.max(5, Math.min(w - 5, x)); return `M${c + -4.0} ${h / 2 + -12.6}h8v25.2h-8zm0 5.2h8v1.6h-8zm0 13.2h8v1.6h-8zm5.7 -5.8a1.7 1.7 0 1 1 -3.4 0a1.7 1.7 0 1 1 3.4 0z`; }
                    if (k === "dusttrail") { const c = Math.max(15, Math.min(w - 15, x)); return `M${c + -15.0} ${h / 2 + 4.0}v-6.6h12.4v-5.8h7.6q1.6 0.2 2.6 5.6l6 1q1.4 0.8 1.4 2.8v3zm19.4 -10.6h-5v3.8h6.4q-0.6 -3.2 -1.4 -3.8zm-9.7 11a3.3 3.3 0 1 1 -6.6 0a3.3 3.3 0 1 1 6.6 0zm17.6 0a3.3 3.3 0 1 1 -6.6 0a3.3 3.3 0 1 1 6.6 0zm-19.8 0a1.1 1.1 0 1 1 -2.2 0a1.1 1.1 0 1 1 2.2 0zm17.6 0a1.1 1.1 0 1 1 -2.2 0a1.1 1.1 0 1 1 2.2 0z`; }
                    if (k === "threadpins") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -5.0} ${h / 2 + -12.0}h10v2.6h-1.6l0.6 6q2.6 1.4 2.6 4.2h-13.2q0 -2.8 2.6 -4.2l0.6 -6h-1.6zm4 12.8h2l-0.6 11.8h-0.8z`; }
                    if (k === "hovertraffic") { const c = Math.max(15, Math.min(w - 15, x)); return `M${c + -11.0} ${h / 2 + -6.4}h22q2 0 2 2v8.8q0 2 -2 2h-22q-2 0 -2 -2v-8.8q0 -2 2 -2zm5 2.4h12q1.6 0 1.6 1.6v4.8q0 1.6 -1.6 1.6h-12q-1.6 0 -1.6 -1.6v-4.8q0 -1.6 1.6 -1.6zm-8.6 -3.6h4v15.2h-4zm25.2 0h4v15.2h-4z`; }
                    if (k === "waxswirl") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -7.4} ${h / 2 + -8.0}h17v4.8h-17q-2 0.4 -2 1.8q0 1.4 2 1.8h18.4v7.2h-18.4q-3.2 -0.6 -3.2 -4q0 -2.6 1.6 -4q-1.6 -1.2 -1.6 -3.2q0 -3.8 3.2 -4.4zm0.6 5.8h17.2v1.6h-17.2z`; }
                    if (k === "current") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + 8.4} ${h / 2 + 0.0}l-0.41 2.1l-1.19 1.9l-1.86 1.5l-2.34 0.97l-2.6 0.33l-2.6 -0.33l-2.34 -0.97l-1.86 -1.5l-1.19 -1.9l-0.41 -2.1l0.41 -2.1l1.19 -1.9l1.86 -1.5l2.34 -0.97l2.6 -0.33l2.6 0.33l2.34 0.97l1.86 1.5l1.19 1.9zm-11 -3.6l5.2 0l1.6 3.6l-1.6 3.6l-5.2 0l-1.6 -3.6zm0.8 1.2l3.6 0l1 2.4l-1 2.4l-3.6 0l-1 -2.4zm6.4 -3.2l1.16 -1.06l1.59 -1.48l1.05 -1.26l0.13 -0.87l-0.41 -0.64l-0.72 -0.29l-1.13 0.18l-1.43 0.53l-1.24 0.69l-0.99 0.88l-0.78 1.04l-0.23 0.88l0.74 0.62l1.3 0.47zm0 11.2l1.16 1.06l1.59 1.48l1.05 1.26l0.13 0.87l-0.41 0.64l-0.72 0.29l-1.13 -0.18l-1.43 -0.53l-1.24 -0.69l-0.99 -0.88l-0.78 -1.04l-0.23 -0.88l0.74 -0.62l1.3 -0.47zm-10 -10.8l-1.05 -0.77l-1.45 -1.04l-1.1 -0.59l-0.47 0.21l-0.11 0.66l0.18 0.73l0.56 0.82l0.84 0.89l0.8 0.49l0.7 -0.25l0.65 -0.65zm0 10.4l-1.05 0.77l-1.45 1.04l-1.1 0.59l-0.47 -0.21l-0.11 -0.66l0.18 -0.73l0.56 -0.82l0.84 -0.89l0.8 -0.49l0.7 0.25l0.65 0.65zm14.2 -7.2l0.78 -0.07l1.09 -0.08l0.93 0.15l0.67 0.52l0.52 0.74l0.21 0.74l-0.21 0.74l-0.52 0.74l-0.67 0.52l-0.93 0.3l-1.09 0.07l-0.78 -0.37l-0.21 -1.19l0.11 -1.62z`; }
                    if (k === "condenser") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -3.6} ${h / 2 + -13.0}h7.2v2.4h-7.2zm1.2 3.2h4.8v5.2q6.2 2 6.2 8.2q0 8.4 -8.6 8.4q-8.6 0 -8.6 -8.4q0 -6.2 6.2 -8.2zm-4 12.4h12.8q-0.4 -4.2 -4.8 -5.4h-3.2q-4.4 1.2 -4.8 5.4z`; }
                    if (k === "bathtag") { const c = Math.max(8, Math.min(w - 8, x)); return `M${c + -3.6} ${h / 2 + -10.0}h7.2l3.8 4.6v18.4h-14.8v-18.4zm2.1 2.6h3v3h-3zm-3.9 15.4h10.8v1.8h-10.8zm4.6 -21h1.6v2.4h-1.6z`; }
                    if (k === "percolator") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -9.0} ${h / 2 + -9.0}h15v2.4h1.6q4.4 0 4.4 5q0 5 -4.4 5h-1.6v2q0 3.6 -3.6 3.6h-7.8q-3.6 0 -3.6 -3.6zm15 4.8v5.2h1.4q2.2 0 2.2 -2.6q0 -2.6 -2.2 -2.6zm-12.4 -2.4v1.8h9.8v-1.8zm-3.6 16.8h17v1.8h-17z`; }
                    if (k === "improbability") { const c = Math.max(6, Math.min(w - 6, x)); return `M${c + 0.0} ${h / 2 + -13.0}l2.6 15l-2.6 6l-2.6 -6zm4.4 21.6a4.4 4.4 0 1 1 -8.8 0a4.4 4.4 0 1 1 8.8 0zm-2.7 0a1.7 1.7 0 1 1 -3.4 0a1.7 1.7 0 1 1 3.4 0z`; }
                    if (k === "jet") { const c = Math.max(14, Math.min(w - 14, x)); return `M${c + -9.0} ${h / 2 + -8.6}h15q6 0.6 7 4q-1 3.4 -7 3.8h-15zm0 9.4h15q6 0.4 7 3.8q-1 3.4 -7 4h-15zm4 -6.8h2v2.6h-2zm0 9.4h2v2.6h-2zm-5 -10.8v5.4l-4 1.2v-7.8zm0 9.4v5.4l-4 1.2v-7.8zm4 -11.4l-4 -3.2h6l5 3.2zm0 18.8l-4 3.2h6l5 -3.2z`; }
                    if (k === "jukebox") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + 12.0} ${h / 2 + 0.0}a12 12 0 1 1 -24 0a12 12 0 1 1 24 0zm-2.2 0a9.8 9.8 0 1 1 -19.6 0a9.8 9.8 0 1 1 19.6 0zm-0.8 0a9 9 0 1 1 -18 0a9 9 0 1 1 18 0zm-2 0a7 7 0 1 1 -14 0a7 7 0 1 1 14 0zm-0.8 0a6.2 6.2 0 1 1 -12.4 0a6.2 6.2 0 1 1 12.4 0zm-4.7 0a1.5 1.5 0 1 1 -3 0a1.5 1.5 0 1 1 3 0z`; }
                    if (k === "chain") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + 8.4} ${h / 2 + 0.0}a8.4 8.4 0 1 1 -16.8 0a8.4 8.4 0 1 1 16.8 0zm-2.6 0a5.8 5.8 0 1 1 -11.6 0a5.8 5.8 0 1 1 11.6 0zm-18.4 -1.6h4v3.2h-4zm21.2 0h4v3.2h-4zm-7 -10h3.6v4.2h-3.6z`; }
                    if (k === "chiptray") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -5} ${h / 2 + -10}h10q2 0 2 2v16q0 2 -2 2h-10q-2 0 -2 -2v-16q0 -2 2 -2zm5 4.5l4.62 4.84q1.32 3.74 -1.76 3.96q-1.54 0 -2.2 -1.1l1.32 3.3h-3.96l1.32 -3.3q-0.66 1.1 -2.2 1.1q-3.08 -0.22 -1.76 -3.96z`; }
                    if (k === "lutestrings") { const c = Math.max(13.6, Math.min(w - 13.6, x)); return `M${c + -13.4} ${h / 2 + 1.4}q0.6 -8 8.4 -7.8q6 1 9.4 4.9h5.8l2 -5.5l1.8 0.6l-1.8 7.9h-7.8q-3.4 5.1 -9.4 5.9q-7.6 0.2 -8.4 -6zm9 -3.5a2.4 2.4 0 1 0 0 4.8a2.4 2.4 0 1 0 0 -4.8zm-6 -0.3v5.6h1.2v-5.6z`; }
                    if (k === "spineship") { const c = Math.max(12.4, Math.min(w - 12.4, x)); return `M${c + 0} ${h / 2 + -8.6}a8.6 8.6 0 1 1 -0.01 0zm1 5v2.2h6.4q-0.2 -1.2 -0.6 -2.2zm-13.4 0.2h3v6.8h-3z`; }
                    if (k === "gunbelt") { const c = Math.max(13, Math.min(w - 13, x)); return `M${c + -13} ${h / 2 + -5}h3v10h-3zm23 0h3v10h-3zm-16 -3h12q3 0 3 3v10q0 3 -3 3h-12q-3 0 -3 -3v-10q0 -3 3 -3zm6 3.6l4.4 4.4l-4.4 4.4l-4.4 -4.4z`; }
                    if (k === "arcrod") { const c = Math.max(13, Math.min(w - 13, x)); return `M${c + -12.6} ${h / 2 + 0}a6.2 6.2 0 1 1 12.4 0a6.2 6.2 0 1 1 -12.4 0zm13 -1.3h4.2v2.6h-4.2zm5 -1.3h7.6v5.2h-7.6zm2 0v5.2h1v-5.2zm2.6 0v5.2h1v-5.2z`; }
                    if (k === "inlay") { const c = Math.max(5.6, Math.min(w - 5.6, x)); return `M${c + -5.4} ${h / 2 + 7.4}h10.8v2.6h-10.8zm1.2 -2.2h8.4v1.4h-8.4zm1.6 -0.8q1.2 -2.8 1.2 -5.6h2.8q0 2.8 1.2 5.6zm-0.6 -7.2h6.4v1.2h-6.4zm3.2 -6.8q3.6 2.8 2.2 6.2h-4.4q-1.4 -3.4 2.2 -6.2zm0.4 2l2.2 2.4l-0.6 0.6l-2.2 -2.4zm-1.3 -2.2a0.9 0.9 0 1 1 1.8 0a0.9 0.9 0 1 1 -1.8 0z`; }
                    if (k === "roadsticks") { const c = Math.max(12.2, Math.min(w - 12.2, x)); return `M${c + -12} ${h / 2 + -6.4}l1.4 -0.4l1 3.4h9v4.6h-11.4zm1.6 4.4v1.6h8.4v-1.6zm-0.2 6.4a4.2 4.2 0 1 1 8.4 0a4.2 4.2 0 1 1 -8.4 0zm1.3 0a2.9 2.9 0 1 1 5.8 0a2.9 2.9 0 1 1 -5.8 0zm2.4 -4h1v8h-1zm-3.5 3.5h8v1h-8zm9.8 -5.1h2q0.6 -2.2 2.6 -3q1.6 -1.6 3 -0.2l1.6 -0.2q0.2 -1.4 -1 -2.8q2.4 0.2 2.6 2.2l2 2.6l-0.8 1.7l-2.2 -0.7l-0.6 3.2l0.2 7h-1.4l-0.6 -5.2h-2.8l-0.4 5.2h-1.4l-0.4 -5.2l-0.6 -3h-1.8z`; }
                    if (k === "treadtrack") { const c = Math.max(12.6, Math.min(w - 12.6, x)); return `M${c + -12.4} ${h / 2 + -4}q0 -2.4 2.4 -2.4h10.6q2.4 0 2.4 2.4v4.4q0 2.2 -2.4 2.2h-10.6q-2.4 0 -2.4 -2.2zm3.2 -2.4v9h0.9v-9zm4.2 0v9h0.9v-9zm4.2 0v9h0.9v-9zm4.8 -1.2h3.8l1 4.4h3.8v6.2h-8.6zm1.2 1.6v2.8h2.2l-0.6 -2.8zm-17.3 11.6a2.3 2.3 0 1 1 4.6 0a2.3 2.3 0 1 1 -4.6 0zm1.5 0a0.8 0.8 0 1 1 1.6 0a0.8 0.8 0 1 1 -1.6 0zm3.7 0a2.3 2.3 0 1 1 4.6 0a2.3 2.3 0 1 1 -4.6 0zm1.5 0a0.8 0.8 0 1 1 1.6 0a0.8 0.8 0 1 1 -1.6 0zm3.7 0a2.3 2.3 0 1 1 4.6 0a2.3 2.3 0 1 1 -4.6 0zm1.5 0a0.8 0.8 0 1 1 1.6 0a0.8 0.8 0 1 1 -1.6 0zm6.9 0a2.3 2.3 0 1 1 4.6 0a2.3 2.3 0 1 1 -4.6 0zm1.5 0a0.8 0.8 0 1 1 1.6 0a0.8 0.8 0 1 1 -1.6 0zm-20.6 -2.2h25v0.6h-1a3 3 0 0 0 -5.2 0h-3.2a3 3 0 0 0 -5.2 0a3 3 0 0 0 -5.2 0a3 3 0 0 0 -5.2 0z`; }
                    if (k === "racerail") { const c = Math.max(13, Math.min(w - 13, x)); return `M${c + 12.6} ${h / 2 + -4.4}l-2.8 -3.8l-0.6 -1.6l-1 1.4q-2.8 0.8 -5.6 3.6q-2.2 1 -4.6 0.6q-3 -1.2 -5.2 -0.2q-2.4 -1.6 -5.8 0.6q3 0 4.8 1.4q-0.2 1.8 -2.2 4.2l-3.2 2.8l1.2 1.2l3.6 -2.8l3.2 -2l-1 3l-2.8 3.4l1.4 1l3.6 -3.6l2 -3.6q3.4 0.8 6.4 0l3.6 2.8l-1.2 3.6l1.4 0.6l1.8 -4.8l-3 -3.8l3.8 0.8l2.4 2.8l1 -1.2l-2.6 -3.4l-4.8 -0.8q1.2 -1.2 1.8 -3l3.4 1.8z`; }
                    if (k === "steppingstones") { const c = Math.max(12.4, Math.min(w - 12.4, x)); return `M${c + -12} ${h / 2 + -1.2}q0 -0.8 1 -0.8h21.6q2 0 1.8 1.6l-0.8 1.8h-23q-0.6 -0.2 -0.6 -1zm4.2 3.2h5.2l-0.6 5.4h-4zm10.4 0h5.2l-0.6 5.4h-4zm4.8 -4.6l-2.2 0q-1.2 -3.2 -5.8 -3.6q-4.4 0 -6.8 3.6h-2.2q2.6 -5.8 9 -5.6q6.6 0.6 8 5.6z`; }
                    if (k === "sledrun") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -11} ${h / 2 + -3.4}h18.6v2.2h-18.6zm2.6 2.2h1.8v6.2h-1.8zm10.4 0h1.8v6.2h-1.8zm-13 6.2h16.6q4.8 0 4.8 -6q0 -4.6 -3.4 -4.6q-2.6 0 -2.4 2.2h1.8q0 -0.6 0.6 -0.6q1.6 0 1.6 3q0 4.2 -3 4.2h-16.6z`; }
                    if (k === "monorail") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -12} ${h / 2 + -7.6}h10.4q6.2 0.4 11.2 5q2.4 2.2 2.4 3.6q-0.2 1.4 -2.2 1.4h-21.8zm1.4 2v2.8h3.4v-2.8zm4.6 0v2.8h3.4v-2.8zm4.6 0v2.8h8.6q-3.6 -2.8 -8.6 -2.8zm-10.6 4.7v1h22.9v-1zm1.6 4.3h17.8v3.4h-17.8z`; }
                    if (k === "firetracks") { const c = Math.max(12.2, Math.min(w - 12.2, x)); return `M${c + -12} ${h / 2 + 3.4}l-0.2 -4.4l1.2 -0.6l6.4 -3.4h5.2l5 3.6l5.8 1.6l0.8 1.2l-0.2 2h-2.2a3.1 3.1 0 0 0 -6 0h-7.6a3.1 3.1 0 0 0 -6 0zm8.2 -7.2l-2.4 2.2h4v-2.2zm2.6 0v2.2h4.8l-3.4 -2.2zm-9.8 4v0.9h22v-0.9zm1.8 3.8a2.4 2.4 0 1 1 4.8 0a2.4 2.4 0 1 1 -4.8 0zm13.6 0a2.4 2.4 0 1 1 4.8 0a2.4 2.4 0 1 1 -4.8 0z`; }
                    if (k === "helix") { const c = Math.max(9.6, Math.min(w - 9.6, x)); return `M${c + -9.35} ${h / 2 + 7.54}l3.36 -3.75l0.52 -2.45l6.01 -5.27l3.43 3.91l-6.01 5.27l-2.5 0.19l-4.15 2.85zm5.55 -5.8l4.51 -3.96l1.19 1.35l-4.51 3.96zm3.53 -6.29l1.2 -1.06l4.75 5.42l-1.2 1.05zm2.93 -0.31l0.79 -2.43l2.56 -2.24l2.77 -0.17l1.98 2.26l-0.53 2.72l-2.56 2.25l-2.51 0.47z`; }
                    if (k === "pelletrow") { const c = Math.max(10.6, Math.min(w - 10.6, x)); return `M${c + -6.6} ${h / 2 + 0}a6.6 6.6 0 1 1 13.2 0a6.6 6.6 0 1 1 -13.2 0zm-4 0a10.6 10.6 0 1 1 21.2 0a10.6 10.6 0 1 1 -21.2 0zm1.4 0a9.2 9.2 0 1 1 18.4 0a9.2 9.2 0 1 1 -18.4 0z`; }
                    if (k === "boostpads") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -5} ${h / 2 + 0}a8 8 0 1 1 16 0a8 8 0 1 1 -16 0zm9.4 -5.22l1.81 0.41l1.64 1.09l1.14 1.69l0.41 2.03l-0.41 2.03l-1.14 1.69l-1.64 1.09l-1.81 0.41l0 0l1.39 -1.05l0.93 -1.31l0.52 -1.42l0.16 -1.44l-0.16 -1.44l-0.52 -1.42l-0.93 -1.31l-1.39 -1.05zm-1.59 3.03l1 -0.18l1.06 0.33l0.82 0.86l0.31 1.18l-0.31 1.18l-0.82 0.86l-1.06 0.33l-1 -0.18l0 0l0.8 -0.4l0.49 -0.59l0.24 -0.61l0.06 -0.59l-0.06 -0.59l-0.24 -0.61l-0.49 -0.59l-0.8 -0.4zm-14.01 -2.66h2.7a0.25 0.25 0 0 1 0 0.5h-2.7a0.25 0.25 0 0 1 0 -0.5zm-5.4 4.6h8.1a0.25 0.25 0 0 1 0 0.5h-8.1a0.25 0.25 0 0 1 0 -0.5zm3.2 4.6h4.9a0.25 0.25 0 0 1 0 0.5h-4.9a0.25 0.25 0 0 1 0 -0.5z`; }
                    if (k === "starlines") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + 11} ${h / 2 + 1.2}l-7.6 -2.6l-2.8 -3h-3.6l-1.4 2.2l-5.6 -2.4v9.6l5.6 -1.4h9.4zm-12.8 -4.4h2l1.6 1.8h-4.4z`; }
                    if (k === "hopcoins") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -10.4} ${h / 2 + -0.4}h5v3.4q5.4 0.4 5.4 3.6h-10.4zm-0.4 8h11.2v1.6h-11.2zm10.6 -17h5v3.4q5.4 0.4 5.4 3.6h-10.4zm-0.4 8h11.2v1.6h-11.2z`; }
                    if (k === "lightbridge") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -5} ${h / 2 + -9}h10v1.6h-10zm0 16.4h10v1.6h-10zm-4 -12.4h1.6v10h-1.6zm16.4 0h1.6v10h-1.6zm-13.8 -1.4h12.8v12.8h-12.8zm1.8 6.4a4.6 4.6 0 1 1 9.2 0a4.6 4.6 0 1 1 -9.2 0zm2.2 0a2.4 2.4 0 1 1 4.8 0a2.4 2.4 0 1 1 -4.8 0zm-6.6 -9h3v1.6h-1.4v1.4h-1.6zm18 0v3h-1.6v-1.4h-1.4v-1.6zm-18 18v-3h1.6v1.4h1.4v1.6zm18 0h-3v-1.6h1.4v-1.4h1.6z`; }
                    if (k === "ribbonwall") { const c = Math.max(5, Math.min(w - 5, x)); return `M${c + -2.4} ${h / 2 + -10.6}h4.8v2.2h-4.8zm-1 3.2h6.8v4.4h-6.8zm1 5.4h4.8v4h-4.8zm-1 5h6.8v4.4h-6.8zm1 5.4h4.8v2.2h-4.8z`; }
                    if (k === "wetsign") { const c = Math.max(11.6, Math.min(w - 11.6, x)); return `M${c + -12} ${h / 2 + -6.4}l3.6 -3.6h15.4l3.4 3.6v1.6h-22.4zm2.2 1.6h1.6v5h-1.6zm16.4 0h1.6v5h-1.6zm-17.6 5h23.4v1.6h-3v3.2h-20.4zm17.2 4.8h1.8v5h-1.8zm-11.8 -9.8h3.2v3.6h-3.2zm5 2.4h5q-0.4 2 -2 2h-1q-1.6 0 -2 -2zm-8.4 8.4a4.4 4.4 0 1 1 8.8 0a4.4 4.4 0 1 1 -8.8 0zm1.7 0a2.7 2.7 0 1 1 5.4 0a2.7 2.7 0 1 1 -5.4 0zm1.8 0a0.9 0.9 0 1 1 1.8 0a0.9 0.9 0 1 1 -1.8 0z`; }
                    if (k === "portraits") { const c = Math.max(8.4, Math.min(w - 8.4, x)); return `M${c + -2} ${h / 2 + -10.6}h4l0.4 3q3 3 0.4 7.2h-5.6q-2.6 -4.2 0.4 -7.2zm2 3.8q-2 2.8 0 4.8q2 -2 0 -4.8zm-3.6 7.3h7.2v1.7h-7.2zm-3.2 2.5h13.6l-1.8 4.8h-10zm-0.8 5.6h15.2v1.8h-15.2zm14 -4a2.6 2.6 0 1 1 5.2 0a2.6 2.6 0 1 1 -5.2 0zm1.4 0a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1 -2.4 0z`; }
                    if (k === "squares") { const c = Math.max(7.4, Math.min(w - 7.4, x)); return `M${c + -3.7} ${h / 2 + -6.4}a3.7 3.7 0 1 1 7.4 0a3.7 3.7 0 1 1 -7.4 0zm-0.7 4h8.8v1.6h-8.8zm1.8 2.6h5.2q0.2 3.6 2.8 5.8h-10.8q2.6 -2.2 2.8 -5.8zm-4.4 6.8h14v2.8h-14z`; }
                    if (k === "litfloor") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -12} ${h / 2 + -2}h6.6l2.2 -1.8h1.8v7.6h-1.8l-2.2 -1.8h-6.6zm2.2 1.2v1.6h2.2v-1.6zm10.4 -2.2l1.4 -0.3v6.6l-1.4 -0.3zm2.6 -0.8l1.8 -0.6v8.8l-1.8 -0.6zm3 -1l1.8 -0.7v11l-1.8 -0.7zm3 -1.2l1.8 -0.8v13.6l-1.8 -0.8z`; }
                    if (k === "gutter") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -12} ${h / 2 + -1.6}l7.6 2.8l4.4 -7.6l4.4 7.6l7.6 -2.8l-4.4 9h-15.2zm9.1 2.9l2.9 1l2.9 -1l-2.9 -4.9z`; }
                    if (k === "wheatrow") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + -9.6} ${h / 2 + 7.6}h19.2v2.4h-19.2zm3 -0.8v-6q-1.8 -3.2 1.6 -4.4l6.6 0.4l1.8 -5.8l1.6 -1.4l0.6 1.8l4.4 3.8l-1.4 2l-2.8 -1.4l-0.4 5.2l0.8 5.8h-2.6l-1 -5h-5.6l-1 5z`; }
                    if (k === "chalkline") { const c = Math.max(11.6, Math.min(w - 11.6, x)); return `M${c + -11.6} ${h / 2 + -10.25}l3.58 0.23l4.34 6.97l-1.44 0.9l-4.06 -6.63l-2.42 0.23zm4.8 2.85h14.6v1.6h-14.6zm0.8 2.4h13v8.4h-13zm-1.2 11.6a2.6 2.6 0 1 1 5.2 0a2.6 2.6 0 1 1 -5.2 0zm10 0a2.6 2.6 0 1 1 5.2 0a2.6 2.6 0 1 1 -5.2 0zm-4.2 -2.4h3.4v2.4h-3.4zm-10.2 3.8h3.4v2h-3.4zm10.2 -0.6h3.4v2.6h-3.4z`; }
                    if (k === "powder") { const c = Math.max(8, Math.min(w - 8, x)); return `M${c + -1.5} ${h / 2 + 11.4}l0.4 -15.4q-0.3 -5.6 4.5 -7.6q3.6 -0.4 3.4 2.2q-3.8 0.8 -4.9 5.4l-0.4 15.4z`; }
                    if (k === "teatag") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -0.6} ${h / 2 + -12}h1.2v6.4h-1.2zm-5 8.6l2.6 -2.6h6l2.6 2.6v9.8h-11.2zm4.3 -0.2a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0zm-2.1 4.6h6.8v1.4h-6.8z`; }
                    if (k === "milkcarton") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -4.6} ${h / 2 + -9}h10.6v18h-10.6zm-2.8 2h1.8v14h-1.8zm5 0.8h6.4v1.4h-6.4zm0 3.4h6.4v1.4h-6.4zm0 3.7h6.4v1.4h-6.4zm0 3.7h6.4v1.4h-6.4z`; }
                    if (k === "budstem") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -8.6} ${h / 2 + 1}q0 -5.4 6 -5.4h6q5.4 0 5.4 5q0 4.8 -5.4 4.8h-6q-4 0 -6 -4.4zm4.2 -4v7.4h2v-7.4zm4.6 0v7.6h2v-7.6zm-1.2 -2.2q-6 -1.8 -4.6 -5.2q3.6 -2 5.8 5.2zm2.4 0q-0.8 -6.4 3.2 -6.2q2.8 2.4 -1.6 6.2z`; }
                    if (k === "pressure") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + -10} ${h / 2 + 0}a10 10 0 1 0 20 0a10 10 0 1 0 -20 0zm2.4 0a7.6 7.6 0 1 0 15.2 0a7.6 7.6 0 1 0 -15.2 0zm6.4 1.2l5.2 -6.6l-2.6 7.4zm-4.8 0.2a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0zm2.2 -4.8a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0z`; }
                    if (k === "chives") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -2} ${h / 2 + -12.4}h4.4v7.4h-4.4zm-4 7.8h9v17.2q-8.4 -4.2 -9 -17.2zm5.4 -6.4a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0zm0 4a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0z`; }
                    if (k === "cuprow") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + -9} ${h / 2 + -5.4}h15v7.4q0 7 -6.6 7h-1.8q-6.6 0 -6.6 -7zm15.8 1.8h4.8v8.6h-4.8v-2.2h2.6v-4.2h-2.6zm-13.4 0.2v1.8h10.2v-1.8z`; }
                    if (k === "wormsand") { const c = Math.max(8, Math.min(w - 8, x)); return `M${c + -1.2} ${h / 2 + -6}h2.4v16h-2.4zm-3.4 -6h9.2v6h-9.2zm3.4 14l-5.8 8.4h2.2l3.6 -5.2zm2.4 0l5.8 8.4h-2.2l-3.6 -5.2z`; }
                    if (k === "boards") { const c = Math.max(12, Math.min(w - 12, x)); return `M${c + 13.0} ${h / 2 + 0.0}l-12.4 -7l-6.6 7l6.6 7zm-2.6 0.6h-15v-1.2h15zm-16 -0.6a3.4 3.4 0 1 1 -6.8 0a3.4 3.4 0 1 1 6.8 0zm-1.9 0a1.5 1.5 0 1 1 -3 0a1.5 1.5 0 1 1 3 0z`; }
                    if (k === "deal") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + -9.6} ${h / 2 + -2.6}q0 -4.8 9.6 -4.8q9.6 0 9.6 4.8v5.2q0 4.8 -9.6 4.8q-9.6 0 -9.6 -4.8zm4.6 -0.2q0 -1.8 5 -1.8q5 0 5 1.8q0 1.8 -5 1.8q-5 0 -5 -1.8zm-1.4 4.2l2.4 0.6v4l-2.4 -0.6zm5.1 1h2.6v4.2h-2.6zm7.7 -1l-2.4 0.6v4l2.4 -0.6z`; }
                    if (k === "blueglass") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -9.0} ${h / 2 + -9.6}h4.4v-1h6.4l7.6 2.2v1.2l-7.6 2.8h-6.4v-1h-4.4zm7.4 5.2h3.2l0.6 15.8h-4.4z`; }
                    if (k === "tape") { const c = Math.max(10, Math.min(w - 10, x)); return `M${c + 10.0} ${h / 2 + 0.0}a10 10 0 1 1 -20 0a10 10 0 1 1 20 0zm-2.6 0a7.4 7.4 0 1 1 -14.8 0a7.4 7.4 0 1 1 14.8 0zm-1.2 0a6.2 6.2 0 1 1 -12.4 0a6.2 6.2 0 1 1 12.4 0zm-2.6 0a3.6 3.6 0 1 1 -7.2 0a3.6 3.6 0 1 1 7.2 0z`; }
                    if (k === "launch") { const c = Math.max(13, Math.min(w - 13, x)); return `M${c + 13.0} ${h / 2 + 0.0}l-4.4 -1.7l-3.6 -0.2l-2 -0.7l-8 -7l-2.4 0l2.8 6.8l-2.4 0l-3.4 -3l-1.6 0l1.4 4.4l0 2.8l-1.4 4.4l1.6 0l3.4 -3l2.4 0l-2.8 6.8l2.4 0l8 -7l2 -0.7l3.6 -0.2zm-4.4 0l-2.2 -0.9l-3 0.2v1.4l3 0.2z`; }
                    if (k === "fairylights") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -3.9} ${h / 2 + -8.4}v-4.5h7.8v4.5zm-0.6 1.5h9q4.2 5.4 1.5 12q-3 6.9 -6 7.8q-3 -0.9 -6 -7.8q-2.7 -6.6 1.5 -12z`; }
                    if (k === "healthbar") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c + -6.6} ${h / 2 + -14.0}h13.2v2.2l-5.2 6.8h-2.8l-5.2 -6.8z`; }
                    if (k === "bowdraw") { const c = Math.max(16, Math.min(w - 16, x)); return `M${c + -3.48} ${h / 2 + -13.4}l0.35 0.04l0.42 0.04l0.44 0.11l0.52 0.3l0.69 0.57l0.47 1.13l0.79 0.87l0.67 0.93l0.56 1.03l0.51 1.18l0.44 1.25l-0.03 1.32l0.25 1.15l0.17 1.15l-0.2 1.18l0.03 1.15l-0.03 1.15l0.2 1.18l-0.17 1.15l-0.25 1.15l0.03 1.32l-0.44 1.25l-0.51 1.18l-0.56 1.03l-0.67 0.93l-0.79 0.87l-0.47 1.13l-0.69 0.57l-0.52 0.3l-0.44 0.11l-0.42 0.04l-0.35 0.04l0.16 1.2l0.32 -0.05l0.51 -0.05l0.69 -0.19l0.75 -0.42l0.79 -0.66l1.25 -0.49l0.92 -1.02l0.82 -1.13l0.68 -1.25l0.58 -1.34l0.48 -1.38l0.78 -1.25l0.3 -1.35l0.2 -1.35l0.41 -1.32l0.04 -1.35l-0.04 -1.35l-0.41 -1.32l-0.2 -1.35l-0.3 -1.35l-0.78 -1.25l-0.48 -1.38l-0.58 -1.34l-0.68 -1.25l-0.82 -1.13l-0.92 -1.02l-1.25 -0.49l-0.79 -0.66l-0.75 -0.42l-0.69 -0.19l-0.51 -0.05l-0.32 -0.05zm0.88 0.4l-7 12.5l7 13.5l-1.2 0l-7.2 -13l7.2 -13zm9.6 11.8h3.4v-2.8l5.6 4l-5.6 4v-2.8h-3.4z`; }
                    if (k === "abacus") { const c = Math.max(6, Math.min(w - 6, x)); return `M${c + -5.6} ${h / 2 + 0.0}l2.8 -12h5.6l2.8 12l-2.8 12h-5.6z`; }
                    if (k === "eggtray") { const c = Math.max(8, Math.min(w - 8, x)); return `M${c + 0.0} ${h / 2 + -11.6}q3.8 0 6 6.2q2.2 6 1.4 9.8q-1.4 6.4 -7.4 6.4q-6 0 -7.4 -6.4q-0.8 -3.8 1.4 -9.8q2.2 -6.2 6 -6.2zm-1.6 3q-3.4 4 -3.6 9.2h1.8q0.2 -4.6 3 -8z`; }
                    if (k === "compactor") { const c = Math.max(13, Math.min(w - 13, x)); return `M${c + -6.4} ${h / 2 + -13.0}h6.4v8.4h4v2.2h9v4.8h-9v2.2h-4v8.4h-6.4zm2 2.4v1.8h2.4v-1.8zm0 19.4v1.8h2.4v-1.8z`; }
                    if (k === "printout") { const c = Math.max(9, Math.min(w - 9, x)); return `M${c + -6.0} ${h / 2 + -13.0}h12q2 0 2 2v22q0 2 -2 2h-12v-7l-2.6 -2.6v-6.8l2.6 -2.6zm4.4 6v14h3v-14z`; }
                    if (k === "savanna") { const c = Math.max(11, Math.min(w - 11, x)); return `M${c + -9.9} ${h / 2 + 2.4}a10.4 10.4 0 1 1 19.8 0zm1.3 3.2h17.2a10.4 10.4 0 0 1 -17.2 0z`; }
                    if (k === "pennants") { // a spyglass pulled out, its wide end ahead
                        const c = Math.max(11, Math.min(w - 11, x)), m = h / 2 + 1;
                        return `M${c - 11} ${m - 2.5}H${c - 4}V${m - 4}H${c + 3}V${m - 5.5}H${c + 11}V${m + 5.5}H${c + 3}V${m + 4}H${c - 4}V${m + 2.5}H${c - 11}ZM${c - 4} ${m - 2.5}V${m + 2.5}M${c + 3} ${m - 4}V${m + 4}`;
                    }
                    if (k === "shutter") { const c = Math.max(3, Math.min(w - 3, x)); return `M${c - 2} 0H${c + 2}V${h}H${c - 2}ZM${c - 5} ${h / 2 - 2}H${c + 5}V${h / 2 + 2}H${c - 5}Z`; }
                    return "";
                }
            }
        }
        ShapePath { // the strawberry's leaves and seeds
            fillColor: root.kind === "climb" ? root.liquid : "transparent"
            strokeColor: root.kind === "climb" ? Theme.c.ink : "transparent"
            strokeWidth: 0.6
            PathSvg {
                path: {
                    if (root.kind !== "climb") return "";
                    const c = Math.max(7, Math.min(shaped.w - 7, shaped.x0)), t = shaped.h / 2 - 5, seed = (x, y) => `M${c + x} ${t + y}L${c + x + 0.8} ${t + y + 1}L${c + x} ${t + y + 2.2}L${c + x - 0.8} ${t + y + 1}Z`;
                    return `M${c - 7} ${t - 1}L${c - 2.5} ${t - 0.4}L${c} ${t - 3.5}L${c + 2.5} ${t - 0.4}L${c + 7} ${t - 1}L${c + 3.8} ${t + 3}L${c + 1.4} ${t + 1.8}L${c} ${t + 4}L${c - 1.4} ${t + 1.8}L${c - 3.8} ${t + 3}Z` + seed(-2.8, 5) + seed(2.8, 5) + seed(0, 7.4);
                }
            }
        }
    }
    // Cup and saucer's slider is a bendy straw (Theme.world.slider "straw"): ink stripes slanting across it every 10 px,
    // over the liquid and the trough alike
    Repeater {
        model: Theme.world.slider === "straw" ? Math.ceil((root.vertical ? root.height : root.width) / 10) + 2 : 0
        Rectangle {
            required property int index
            readonly property real across: root.vertical ? root.width : root.height
            width: 4
            height: across * 3
            rotation: root.vertical ? 55 : 35
            x: root.vertical ? (root.width - width) / 2 : index * 10 - 10
            y: root.vertical ? index * 10 - 10 - height / 2 : (root.height - height) / 2
            color: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.28)
        }
    }
    // Matcha's slider is a bamboo stalk (Theme.world.slider): a node across it every 36 px or so, a dark ring and a
    // light one beside it, over the liquid and the trough alike
    Repeater {
        id: nodes
        readonly property real length: root.vertical ? root.height : root.width
        readonly property int n: Math.max(1, Math.round(length / 36))
        model: Theme.world.slider === "bamboo" ? n - 1 : 0
        Item {
            required property int index
            readonly property real at: Math.round((index + 1) * nodes.length / nodes.n)
            x: root.vertical ? 0 : at
            y: root.vertical ? at : 0
            width: root.vertical ? root.width : 3
            height: root.vertical ? 3 : root.height
            Rectangle {
                width: root.vertical ? parent.width : 2
                height: root.vertical ? 2 : parent.height
                color: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.45)
            }
            Rectangle {
                x: root.vertical ? 0 : 2
                y: root.vertical ? 2 : 0
                width: root.vertical ? parent.width : 1
                height: root.vertical ? 1 : parent.height
                color: Qt.rgba(Theme.c.foam.r, Theme.c.foam.g, Theme.c.foam.b, 0.6)
            }
        }
    }
}
