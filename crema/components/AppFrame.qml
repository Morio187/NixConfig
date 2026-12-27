import QtQuick
import QtQuick.Shapes
import qs.theme

// What a hand-drawn app tile sits in, per theme world (Theme.world.frame). block: the app's own colour
// (from the world's pieces). ink: the colour its glyph is drawn in; fit: how much of the tile the glyph takes.
//   block   a lit block in the piece colour (Falling blocks)      screen  a small terminal window (Green rain)
//   rivet   a riveted block (Overworld)                           slot    a sunken inventory slot (Block by block)
//   party   a rounded party slot with a health bar (Pocket)       maze    a double-walled cell (Power pellet)
//   ring    a gold ring (Gotta go roast)                          circuit a black chip on a light trail (Light cycle)
//   sign    a dark board ringed in a neon tube (Neon rain)        panel   a white wall panel, a portal at two corners (Test chamber)
//   plate   a steel plate with four screws (Eighty-eight)         crate   a crate with two slats in the app's colour (Trash planet)
//   porthole a round window, bolted (Hyperspace)                  deck    a black panel with a row of buttons (Dark side)
//   key     a console key, a bar of the app's colour on top (Final frontier)
//   towel   a towel with a stripe and a fringe (Towel day)        nest    squares inside squares (Police box)
//   bulbs   a dark tile under a wire of three lit bulbs (The other side)
//   collar  a black tile with a white collar (Woe)                portrait a gilded frame round a dark canvas (Ghost tour)
//   slime   a tile with goo dripping from its top (Slime green)   dish    a round dish with a rim (Damn fine coffee)
//   banner  a hanging banner with a swallowtail, in a house colour (Great hall)
//   flask   a round glass flask, filled with the app's colour (Dungeon potions)
//   door    a round door with a brass knob (Second breakfast)     suns    two suns over a dune (Spice harvest)
//   shield  a heater shield in the app's colour (Hero of the wilds)
//   lantern a paper lantern with ribs, a cap and a foot (Spirit bathhouse)
//   leaf    a broad leaf with a midrib (Forest spirit)            tag     a name tag on a string (Island life)
//   plank   a board of planks with two nails (Valley farm)        amber   a drop of amber (Island park)
//   barrel  a barrel with iron hoops (Cursed rum)                 fish    a fish in the app's colour, its tail behind (Reef swim)
//   sail    a sail over a hull (Wayfinder)                        ice     a block of ice, lit along one edge (Let it snow)
//   donut   an iced donut, sprinkles on the icing (Donut town)    mug     a big mug with its handle (Orange couch)
//   folder  a manila folder with a tab (Paper company)            mirror  an oval vanity mirror ringed with bulbs (Dream house)
//   sunset  a low sun over the grass line (Pride rock)            visor   a bubble helmet visor with a glint (Space ranger)
//   balloon a balloon on its string (Balloon house)               pan     a copper pan with its handle (Little chef)
Item {
    id: root

    property color block: "transparent"
    readonly property bool pieces: Theme.world.pieces.length > 0
    readonly property string kind: Theme.world.frame || (pieces ? "block" : "screen")
    // not "onBlock": QML reads an on + capital name as a signal handler, and the property came out black
    readonly property color blockInk: contrast("#15122b", block) >= contrast("#ffffff", block) ? "#15122b" : "#ffffff" // whichever stands off more
    // the glyph sits on the block in these frames, so its ink must stand off whatever piece colour the app drew
    readonly property bool sitsOnFace: ["block", "rivet", "banner", "shield", "door", "lantern", "leaf", "fish", "balloon", "plate", "folder"].includes(kind)
    readonly property color face: kind === "folder" ? (Theme.world.pieces[0] ?? "#e8c060") : block // what the glyph sits on
    function lum(c: color): real {
        const f = v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    }
    function contrast(a: color, b: color): real {
        const x = lum(a), y = lum(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    }
    readonly property color ink: !sitsOnFace || contrast(drawn, face) >= 3 ? drawn : contrast("#15122b", face) >= contrast("#ffffff", face) ? "#15122b" : "#ffffff"
    readonly property color drawn: kind === "block" || kind === "rivet" ? blockInk : kind === "screen" ? Theme.c.accent : kind === "ring" ? "#ffffff"
        : kind === "panel" || kind === "crate" || kind === "towel" ? Theme.c.ink : (kind === "plate" || kind === "slime") && !Theme.dark ? Qt.darker(block, 1.7)
        : kind === "nest" ? Theme.c.accent : kind === "collar" ? "#f2f2f2" : kind === "dish" || kind === "suns" ? Theme.c.ink
        : kind === "banner" || kind === "shield" || kind === "door" || kind === "lantern" ? blockInk : kind === "flask" ? Theme.c.ink
        : kind === "leaf" ? "#ffffff" : kind === "tag" || kind === "plank" ? Theme.c.ink : kind === "amber" ? "#3a2006"
        : kind === "barrel" ? "#f0e6d2" : kind === "fish" ? blockInk : kind === "sail" || kind === "ice" ? Theme.c.ink
        : kind === "donut" ? "#3a1a0a" : kind === "mug" || kind === "folder" || kind === "mirror" ? Theme.c.ink
        : kind === "sunset" ? "#2a1a0a" : kind === "visor" ? Theme.c.ink : kind === "balloon" ? blockInk : kind === "pan" ? "#fff4e8" : block
    readonly property real fit: kind === "ring" ? 0.72 : kind === "party" || kind === "sign" || kind === "panel" ? 0.8 : kind === "crate" ? 0.74 : kind === "circuit" ? 0.86
        : kind === "porthole" ? 0.66 : kind === "deck" || kind === "towel" ? 0.76 : kind === "key" || kind === "nest" ? 0.7
        : kind === "bulbs" || kind === "slime" ? 0.74 : kind === "collar" ? 0.56 : kind === "portrait" ? 0.68 : kind === "dish" ? 0.64
        : kind === "banner" || kind === "shield" ? 0.62 : kind === "flask" ? 0.56 : kind === "door" ? 0.6 : kind === "suns" ? 0.66
        : kind === "lantern" ? 0.56 : kind === "leaf" ? 0.5 : kind === "tag" ? 0.62 : kind === "plank" ? 0.66 : kind === "amber" ? 0.58
        : kind === "barrel" ? 0.56 : kind === "fish" ? 0.48 : kind === "sail" ? 0.5 : kind === "ice" ? 0.64
        : kind === "donut" ? 0.4 : kind === "mug" ? 0.52 : kind === "folder" ? 0.6 : kind === "mirror" ? 0.5
        : kind === "sunset" ? 0.5 : kind === "visor" ? 0.56 : kind === "balloon" ? 0.5 : kind === "pan" ? 0.46 : 1
    readonly property real lower: kind === "collar" || kind === "flask" ? 0.14 : kind === "suns" ? 0.1 : kind === "banner" ? -0.08 : kind === "shield" ? -0.06 : kind === "tag" ? 0.08 : kind === "amber" ? 0.06 : kind === "sail" ? -0.08 : kind === "mug" || kind === "folder" ? 0.06 : kind === "balloon" ? -0.1 : kind === "sunset" ? -0.06 : 0 // how far below the middle the glyph sits, of the tile's height
    readonly property int u: Math.max(1, Math.round(width / 12)) // one cell of the tile

    // block, rivet, screen, maze: a square body
    Rectangle {
        visible: ["block", "rivet", "screen", "maze"].includes(root.kind)
        anchors.fill: parent
        radius: Theme.r(4)
        color: root.kind === "block" || root.kind === "rivet" ? root.block : Theme.c.sunken
        border.width: 1
        border.color: root.kind === "block" || root.kind === "rivet" ? Qt.darker(root.block, 1.7) : root.kind === "maze" ? Theme.c.brass : Theme.c.accent
        antialiasing: Theme.world.round > 0
        Rectangle { // a lit top edge on a block
            visible: root.kind === "block" || root.kind === "rivet"
            x: 1 + parent.radius / 2
            y: 1
            width: parent.width - 3 - parent.radius
            height: root.u
            color: Qt.lighter(root.block, 1.45)
        }
        Rectangle { // the maze's inner wall
            visible: root.kind === "maze"
            anchors.fill: parent
            anchors.margins: 1 + root.u
            radius: Math.max(0, parent.radius - root.u)
            color: "transparent"
            border.width: 1
            border.color: Theme.c.brass
        }
        Repeater { // four rivets
            model: root.kind === "rivet" ? 4 : 0
            Rectangle {
                width: root.u
                height: root.u
                radius: root.u / 2
                x: index % 2 ? root.width - 2 * root.u : root.u
                y: index < 2 ? root.u * 1.6 : root.height - 2 * root.u
                color: Qt.darker(root.block, 1.9)
            }
        }
    }

    // slot: grey, its top and left in shadow, its bottom and right lit
    Rectangle {
        visible: root.kind === "slot"
        anchors.fill: parent
        color: Theme.dark ? "#3a3a3a" : "#8b8b8b"
        Rectangle { width: parent.width; height: root.u; color: Theme.dark ? "#141414" : "#373737" }
        Rectangle { width: root.u; height: parent.height; color: Theme.dark ? "#141414" : "#373737" }
        Rectangle { y: parent.height - height; width: parent.width; height: root.u; color: Theme.dark ? "#5c5c5c" : "#ffffff" }
        Rectangle { x: parent.width - width; y: root.u; width: root.u; height: parent.height - root.u; color: Theme.dark ? "#5c5c5c" : "#ffffff" }
    }

    // party: a rounded card, the glyph above a short health bar
    Rectangle {
        visible: root.kind === "party"
        anchors.fill: parent
        radius: width * 0.26
        color: Theme.c.raised
        border.width: Math.max(1, root.u / 2)
        border.color: Theme.c.brass
        Rectangle {
            x: parent.width * 0.2
            y: parent.height - 2.4 * root.u
            width: parent.width * 0.6
            height: root.u
            radius: height / 2
            color: Theme.c.sunken
            Rectangle {
                width: parent.width * 0.7
                height: parent.height
                radius: height / 2
                color: Theme.c.sage
            }
        }
    }

    // ring: a gold ring around a cobalt disc
    Rectangle {
        visible: root.kind === "ring"
        anchors.fill: parent
        radius: width / 2
        color: Theme.dark ? Theme.c.liquid : Theme.c.accent
        border.width: Math.max(2, root.u * 1.2)
        border.color: Theme.world.pieces[0] ?? Theme.c.liquid
        Rectangle { // the ring's lit inner edge
            anchors.fill: parent
            anchors.margins: parent.border.width
            radius: width / 2
            color: "transparent"
            border.width: 1
            border.color: Qt.lighter(parent.border.color, 1.5)
            opacity: 0.6
        }
    }
    // circuit: a black chip, a light ribbon along its foot in the app's colour
    Rectangle {
        visible: root.kind === "circuit"
        anchors.fill: parent
        color: Theme.c.sunken
        border.width: 1
        border.color: Theme.c.brass
        Rectangle { x: root.u; y: parent.height - 2 * root.u; width: parent.width - 2 * root.u; height: root.u; color: root.block }
    }

    // sign: a dark board, a neon tube bent round its edge
    Rectangle {
        visible: root.kind === "sign"
        anchors.fill: parent
        radius: width * 0.2
        color: "#0c0a18"
        border.width: Math.max(1.5, root.u)
        border.color: root.block
        Rectangle { // the tube's lit core
            anchors.fill: parent
            anchors.margins: parent.border.width / 2 - 0.5
            radius: parent.radius - anchors.margins
            color: "transparent"
            border.width: 1
            border.color: Qt.lighter(root.block, 1.5)
            opacity: 0.7
        }
    }

    // panel: a wall panel with a seam, an orange portal mark top left and a blue one bottom right
    Rectangle {
        visible: root.kind === "panel"
        anchors.fill: parent
        radius: Theme.r(3)
        color: Theme.c.raised
        border.width: 1
        border.color: Theme.c.brass
        Rectangle { x: 1; y: parent.height * 0.5; width: parent.width - 2; height: 1; color: Theme.c.sunken }
        Rectangle { x: root.u; y: root.u; width: root.u * 1.4; height: root.u * 2; radius: width / 2; color: Theme.world.pieces[0] ?? Theme.c.accent }
        Rectangle { x: parent.width - root.u * 2.4; y: parent.height - root.u * 3; width: root.u * 1.4; height: root.u * 2; radius: width / 2; color: Theme.world.pieces[1] ?? Theme.c.liquid }
    }

    // plate: brushed steel, its upper half catching the light, a slotted screw in each corner
    Rectangle {
        visible: root.kind === "plate"
        anchors.fill: parent
        radius: Theme.r(2)
        color: Theme.dark ? "#3a3e44" : "#c4c8ce"
        border.width: 1
        border.color: Theme.dark ? "#16181b" : "#6a717a"
        Rectangle { x: 1; y: 1; width: parent.width - 2; height: parent.height * 0.42; color: Theme.dark ? "#464b52" : "#d8dbe0" }
        Repeater {
            model: root.kind === "plate" ? 4 : 0
            Rectangle {
                width: root.u * 1.2
                height: width
                radius: width / 2
                x: index % 2 ? root.width - root.u * 2 : root.u * 0.8
                y: index < 2 ? root.u * 0.8 : root.height - root.u * 2
                color: Theme.dark ? "#6a7078" : "#9aa0a8"
                Rectangle { anchors.centerIn: parent; width: parent.width; height: 1; rotation: 45; color: Theme.dark ? "#16181b" : "#4a5058" }
            }
        }
    }

    // crate: boards with a slat across the top and the foot in the app's colour
    Rectangle {
        visible: root.kind === "crate"
        anchors.fill: parent
        radius: Theme.r(2)
        color: Theme.c.raised
        border.width: Math.max(1, root.u / 1.5)
        border.color: Qt.darker(root.block, 1.4)
        Rectangle { x: 0; y: 0; width: parent.width; height: root.u * 1.5; color: root.block }
        Rectangle { x: 0; y: parent.height - height; width: parent.width; height: root.u * 1.5; color: root.block }
    }

    // porthole: a dark round window in a thick rim, six bolts round it
    Rectangle {
        visible: root.kind === "porthole"
        anchors.fill: parent
        radius: width / 2
        color: Theme.dark ? "#000000" : "#1a1610"
        border.width: Math.max(2, root.u * 1.3)
        border.color: Theme.dark ? "#5a6080" : "#a08a60"
        Repeater {
            model: root.kind === "porthole" ? 6 : 0
            Rectangle {
                readonly property real a: index * Math.PI / 3
                width: Math.max(1.5, root.u * 0.6)
                height: width
                radius: width / 2
                x: root.width / 2 + Math.cos(a) * (root.width / 2 - root.u * 0.65) - width / 2
                y: root.height / 2 + Math.sin(a) * (root.height / 2 - root.u * 0.65) - height / 2
                color: Theme.dark ? "#9096b8" : "#5a4830"
            }
        }
    }

    // deck: a black panel, three small buttons along its foot
    Rectangle {
        visible: root.kind === "deck"
        anchors.fill: parent
        radius: Theme.r(2)
        color: "#0a0a0b"
        border.width: 1
        border.color: Theme.dark ? "#4a4a50" : "#2e2e33"
        Row {
            x: root.u * 1.5
            y: parent.height - root.u * 2
            spacing: root.u * 0.8
            Repeater {
                model: root.kind === "deck" ? 3 : 0
                Rectangle { width: root.u * 1.4; height: root.u; color: [Theme.world.pieces[0] ?? "#ff3030", Theme.world.pieces[2] ?? "#5ad07a", Theme.world.pieces[3] ?? "#4a8aff"][index] }
            }
        }
    }

    // key: a rounded console key, dark, the app's colour as a bar across its top
    Rectangle {
        visible: root.kind === "key"
        anchors.fill: parent
        radius: width * 0.3
        color: Theme.dark ? "#11131e" : "#e1ddd0"
        clip: true
        Rectangle { width: parent.width; height: root.u * 2.2; color: root.block }
    }

    // towel: soft cloth, a stripe in the app's colour near its foot, a fringe below
    Item {
        visible: root.kind === "towel"
        anchors.fill: parent
        Rectangle {
            width: parent.width
            height: parent.height - root.u
            radius: Theme.r(3)
            color: Theme.c.raised
            border.width: 1
            border.color: Theme.c.brass
            Rectangle { x: 1; y: parent.height - root.u * 3; width: parent.width - 2; height: root.u; color: root.block }
            Rectangle { x: 1; y: parent.height - root.u * 1.6; width: parent.width - 2; height: root.u * 0.5; color: root.block; opacity: 0.6 }
        }
        Row {
            x: root.u
            y: parent.height - root.u
            spacing: root.u
            Repeater {
                model: root.kind === "towel" ? 5 : 0
                Rectangle { width: Math.max(1, root.u / 2); height: root.u; color: Theme.c.brass }
            }
        }
    }

    // nest: three squares, each inside the last, the innermost holding the glyph
    Repeater {
        model: root.kind === "nest" ? 3 : 0
        Rectangle {
            x: index * root.u
            y: index * root.u
            width: root.width - 2 * x
            height: root.height - 2 * y
            color: index === 0 ? Theme.c.raised : "transparent" // a solid back, so the glyph reads on any row, highlighted or not
            border.width: 1
            border.color: Theme.c.brass
            opacity: 1 - index * 0.2
        }
    }

    // bulbs: a dark tile, a wire across its top with three bulbs, the middle one in the app's colour
    Rectangle {
        visible: root.kind === "bulbs"
        anchors.fill: parent
        radius: Theme.r(3)
        color: Theme.dark ? "#1a0c0f" : "#2a1e1a"
        Rectangle { y: root.u; width: parent.width; height: 1; color: Theme.dark ? "#5a2a28" : "#8a6a5a" }
        Repeater {
            model: root.kind === "bulbs" ? 3 : 0
            Rectangle {
                x: root.width * (0.2 + index * 0.3) - width / 2
                y: root.u
                width: root.u * 1.2
                height: root.u * 1.6
                radius: width / 2
                color: index === 1 ? root.block : [Theme.world.pieces[0] ?? root.block, Theme.world.pieces[1] ?? root.block, Theme.world.pieces[2] ?? root.block][index]
            }
        }
    }

    // collar: a black square, a white collar folded down from its top edge
    Rectangle {
        visible: root.kind === "collar"
        anchors.fill: parent
        color: "#101012"
        border.width: 1
        border.color: Theme.dark ? "#3a3a40" : "#101012"
        Item { // below a black neckline, a round collar's two flaps
            y: root.u * 1.5
            width: parent.width
            height: parent.height - y
            clip: true
            Repeater {
                model: root.kind === "collar" ? 2 : 0
                Rectangle { // each flap: a white disc, its top half hidden under the neckline
                    width: root.width * 0.4
                    height: width
                    radius: width / 2
                    x: index ? root.width / 2 + root.u * 0.2 : root.width / 2 - width - root.u * 0.2
                    y: -height / 2
                    color: "#f2f2f2"
                }
            }
        }
    }

    // portrait: a gilded frame, a dark canvas inside it
    Rectangle {
        visible: root.kind === "portrait"
        anchors.fill: parent
        radius: Theme.r(1)
        color: Theme.dark ? "#0c0812" : "#2a2036"
        border.width: Math.max(2, root.u * 1.2)
        border.color: Theme.world.pieces[2] ?? Theme.c.brass
        Rectangle {
            anchors.fill: parent
            anchors.margins: parent.border.width
            color: "transparent"
            border.width: 1
            border.color: Qt.darker(Theme.world.pieces[2] ?? Theme.c.brass, 1.6)
        }
    }

    // slime: a tile in the app's colour with goo running down from its top
    Rectangle {
        visible: root.kind === "slime"
        anchors.fill: parent
        radius: width * 0.28
        color: Theme.c.raised
        border.width: Math.max(1, root.u / 2)
        border.color: Theme.c.accent
        clip: true
        Rectangle { width: parent.width; height: root.u * 1.6; color: Theme.c.accent }
        Repeater {
            model: root.kind === "slime" ? 3 : 0
            Rectangle {
                // the outer drips run down by the edges, the middle one stops above the app's mark
                x: root.width * [0.05, 0.45, 0.84][index]
                y: 0
                width: root.u * 1.3
                height: root.u * [3.4, 2.1, 2.8][index]
                radius: width / 2
                color: Theme.c.accent
            }
        }
    }

    // dish: a round dish with a rim, the food in the middle
    Rectangle {
        visible: root.kind === "dish"
        anchors.fill: parent
        radius: width / 2
        color: Theme.c.raised
        border.width: Math.max(1, root.u * 0.8)
        border.color: Theme.c.brass
        Rectangle {
            anchors.fill: parent
            anchors.margins: root.u * 1.6
            radius: width / 2
            color: "transparent"
            border.width: 1
            border.color: Theme.c.sunken
        }
    }

    // banner: hung from a rod, its foot cut into a swallowtail
    Shape {
        visible: root.kind === "banner"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: root.block
            strokeColor: Qt.darker(root.block, 1.5)
            strokeWidth: 1
            startX: root.width * 0.14; startY: root.u
            PathLine { x: root.width * 0.86; y: root.u }
            PathLine { x: root.width * 0.86; y: root.height - 1 }
            PathLine { x: root.width * 0.5; y: root.height - root.u * 3 }
            PathLine { x: root.width * 0.14; y: root.height - 1 }
            PathLine { x: root.width * 0.14; y: root.u }
        }
    }
    Rectangle { // the rod
        visible: root.kind === "banner"
        x: root.width * 0.06
        y: root.u * 0.4
        width: root.width * 0.88
        height: Math.max(1.5, root.u * 0.7)
        radius: height / 2
        color: Theme.world.pieces[3] ?? Theme.c.brass
    }

    // flask: a round body with a neck, filled with the app's colour below its glass
    Item {
        visible: root.kind === "flask"
        anchors.fill: parent
        Rectangle { // the neck
            x: root.width * 0.38
            y: 0
            width: root.width * 0.24
            height: root.height * 0.36
            color: "transparent"
            border.width: 1
            border.color: Theme.c.liquid
        }
        Rectangle { // the body
            x: root.width * 0.08
            y: root.height * 0.24
            width: root.width * 0.84
            height: width
            radius: width / 2
            color: Qt.alpha(root.block, 0.55)
            border.width: Math.max(1, root.u * 0.6)
            border.color: Theme.c.liquid
        }
    }

    // door: a round door painted in the app's colour, a brass knob in its middle
    Rectangle {
        visible: root.kind === "door"
        anchors.fill: parent
        radius: width / 2
        color: root.block
        border.width: Math.max(1.5, root.u * 0.8)
        border.color: Theme.world.pieces[2] ?? Theme.c.brass
        Rectangle {
            x: parent.width - root.u * 2.6
            y: parent.height / 2 - height / 2
            width: root.u * 1.2
            height: width
            radius: width / 2
            color: Theme.world.pieces[1] ?? Theme.c.liquid
        }
    }

    // suns: a pale sky, two suns low in it, a dune across the foot
    Rectangle {
        visible: root.kind === "suns"
        anchors.fill: parent
        radius: Theme.r(2)
        color: Theme.c.raised
        border.width: 1
        border.color: Theme.c.brass
        clip: true
        Rectangle { x: root.u * 1.2; y: root.u; width: root.u * 2.4; height: width; radius: width / 2; color: Theme.world.pieces[0] ?? Theme.c.liquid }
        Rectangle { x: root.u * 4.2; y: root.u * 1.6; width: root.u * 1.4; height: width; radius: width / 2; color: Theme.world.pieces[1] ?? Theme.c.foam }
        Rectangle { x: -root.width * 0.2; y: root.height - root.u * 2.2; width: root.width * 1.4; height: root.height; radius: width / 2; color: Theme.world.pieces[4] ?? Theme.c.sunken; opacity: 0.8 }
    }

    // shield: a heater shield, its face in the app's colour
    Shape {
        visible: root.kind === "shield"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: root.block
            strokeColor: Theme.world.pieces[1] ?? Theme.c.brass
            strokeWidth: Math.max(1.5, root.u * 0.7)
            startX: root.width * 0.1; startY: root.u * 0.6
            PathLine { x: root.width * 0.9; y: root.u * 0.6 }
            PathLine { x: root.width * 0.9; y: root.height * 0.45 }
            PathQuad { x: root.width * 0.5; y: root.height - 1; controlX: root.width * 0.88; controlY: root.height * 0.82 }
            PathQuad { x: root.width * 0.1; y: root.height * 0.45; controlX: root.width * 0.12; controlY: root.height * 0.82 }
            PathLine { x: root.width * 0.1; y: root.u * 0.6 }
        }
    }

    // lantern: a paper body in the app's colour, ribbed, with a dark cap and foot
    Item {
        visible: root.kind === "lantern"
        anchors.fill: parent
        Rectangle {
            x: root.width * 0.1; y: root.height * 0.12
            width: root.width * 0.8; height: root.height * 0.76
            radius: width * 0.42
            color: root.block
            clip: true
            Repeater {
                model: root.kind === "lantern" ? 3 : 0
                Rectangle { y: parent.height * (index + 1) / 4; width: parent.width; height: 1; color: Qt.darker(root.block, 1.35); opacity: 0.6 }
            }
        }
        Rectangle { x: root.width * 0.28; y: root.height * 0.05; width: root.width * 0.44; height: root.u * 1.3; radius: 1; color: "#2a2a2a" }
        Rectangle { x: root.width * 0.28; y: root.height * 0.95 - height; width: root.width * 0.44; height: root.u * 1.3; radius: 1; color: "#2a2a2a" }
    }

    // leaf: a broad leaf, tip up and to the right, a pale midrib down it
    Shape {
        visible: root.kind === "leaf"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: root.block
            strokeColor: Qt.darker(root.block, 1.4)
            strokeWidth: 1
            startX: root.width * 0.12; startY: root.height * 0.9
            PathQuad { x: root.width * 0.92; y: root.height * 0.08; controlX: root.width * 0.02; controlY: root.height * 0.1 }
            PathQuad { x: root.width * 0.12; y: root.height * 0.9; controlX: root.width * 0.9; controlY: root.height * 0.88 }
        }
        ShapePath {
            fillColor: "transparent"
            strokeColor: Qt.lighter(root.block, 1.5)
            strokeWidth: Math.max(1, root.u * 0.4)
            startX: root.width * 0.12; startY: root.height * 0.9
            PathLine { x: root.width * 0.86; y: root.height * 0.14 }
        }
    }

    // tag: a rounded card, a hole at its top on a loop of string, a band of the app's colour across the top
    Item {
        visible: root.kind === "tag"
        anchors.fill: parent
        Rectangle {
            y: root.u * 1.2
            width: parent.width; height: parent.height - y
            radius: Theme.r(4)
            color: Theme.c.raised
            border.width: 1
            border.color: Theme.c.brass
            clip: true
            Rectangle { width: parent.width; height: root.u * 2.6; color: root.block }
            Rectangle { x: parent.width / 2 - width / 2; y: root.u * 0.6; width: root.u * 1.2; height: width; radius: width / 2; color: Theme.c.raised }
        }
        Rectangle { x: parent.width / 2 - 0.5; y: 0; width: 1; height: root.u * 2; color: Theme.c.inkSoft }
    }

    // plank: three boards across, a nail at each end of the top one
    Rectangle {
        visible: root.kind === "plank"
        anchors.fill: parent
        radius: Theme.r(1)
        color: Theme.dark ? "#4a3420" : "#c8945a"
        border.width: 1
        border.color: Theme.dark ? "#1e140a" : "#6a4420"
        Repeater {
            model: root.kind === "plank" ? 2 : 0
            Rectangle { x: 1; y: root.height * (index + 1) / 3; width: root.width - 2; height: 1; color: Theme.dark ? "#1e140a" : "#8a5a2a" }
        }
        Rectangle { x: root.u; y: root.u; width: root.u * 0.8; height: width; color: Theme.dark ? "#a8a090" : "#4a3a2a" }
        Rectangle { x: root.width - root.u * 1.8; y: root.u; width: root.u * 0.8; height: width; color: Theme.dark ? "#a8a090" : "#4a3a2a" }
        Rectangle { x: root.u; y: root.height - root.u * 1.4; width: root.width - root.u * 2; height: Math.max(1, root.u * 0.5); color: root.block; opacity: 0.85 }
    }

    // amber: a rounded drop of amber, lit at its top left
    Rectangle {
        visible: root.kind === "amber"
        anchors.fill: parent
        anchors.topMargin: root.u * 0.5
        radius: width * 0.46
        color: Theme.world.pieces[0] ?? "#e89020"
        border.width: 1
        border.color: Qt.darker(Theme.world.pieces[0] ?? "#e89020", 1.6)
        Rectangle { x: root.u * 1.6; y: root.u * 1.4; width: root.u * 2.4; height: root.u * 1.2; radius: height / 2; rotation: -30; color: "#ffffff"; opacity: 0.5 }
    }

    // barrel: dark staves, two iron hoops, bellied at the middle
    Rectangle {
        visible: root.kind === "barrel"
        anchors.fill: parent
        anchors.leftMargin: root.u * 0.6
        anchors.rightMargin: root.u * 0.6
        radius: width * 0.3
        color: Theme.dark ? "#5a3a1e" : "#7a4a22"
        border.width: 1
        border.color: "#2a1a0c"
        Repeater {
            model: root.kind === "barrel" ? 2 : 0
            Rectangle { x: -1; y: index ? parent.height - root.u * 2.6 : root.u * 1.6; width: parent.width + 2; height: Math.max(1.5, root.u * 0.8); color: "#3a3a32" }
        }
        Repeater {
            model: root.kind === "barrel" ? 2 : 0
            Rectangle { x: parent.width * (index ? 0.68 : 0.32); y: 1; width: 1; height: parent.height - 2; color: "#2a1a0c"; opacity: 0.5 }
        }
    }

    // fish: a round body in the app's colour, a forked tail behind it, an eye
    Item {
        visible: root.kind === "fish"
        anchors.fill: parent
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // the tail
                fillColor: Qt.darker(root.block, 1.25)
                strokeColor: "transparent"
                startX: root.width * 0.02; startY: root.height * 0.2
                PathLine { x: root.width * 0.3; y: root.height * 0.5 }
                PathLine { x: root.width * 0.02; y: root.height * 0.8 }
                PathLine { x: root.width * 0.1; y: root.height * 0.5 }
                PathLine { x: root.width * 0.02; y: root.height * 0.2 }
            }
        }
        Rectangle {
            x: root.width * 0.2; y: root.height * 0.12
            width: root.width * 0.78; height: root.height * 0.76
            radius: height / 2
            color: root.block
            Rectangle { x: parent.width - root.u * 2.6; y: parent.height * 0.3; width: root.u; height: width; radius: width / 2; color: "#14141a" }
        }
    }

    // sail: a triangle of sailcloth over a curved hull
    Shape {
        visible: root.kind === "sail"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath { // the sail, its leech curved by the wind
            fillColor: Theme.c.raised
            strokeColor: Theme.c.brass
            strokeWidth: 1
            startX: root.width * 0.5; startY: root.height * 0.04
            PathQuad { x: root.width * 0.92; y: root.height * 0.72; controlX: root.width * 0.9; controlY: root.height * 0.28 }
            PathLine { x: root.width * 0.12; y: root.height * 0.72 }
            PathLine { x: root.width * 0.5; y: root.height * 0.04 }
        }
        ShapePath { // the hull, in the app's colour
            fillColor: root.block
            strokeColor: "transparent"
            startX: root.width * 0.02; startY: root.height * 0.76
            PathLine { x: root.width * 0.98; y: root.height * 0.76 }
            PathQuad { x: root.width * 0.02; y: root.height * 0.76; controlX: root.width * 0.5; controlY: root.height * 1.16 }
        }
    }

    // ice: a translucent block, a bright edge top and left, a crack of light across
    Rectangle {
        visible: root.kind === "ice"
        anchors.fill: parent
        radius: Theme.r(2)
        color: Qt.alpha(Theme.world.pieces[4] ?? "#c8e8ff", Theme.dark ? 0.32 : 0.7)
        border.width: 1
        border.color: Qt.alpha(Theme.world.pieces[0] ?? "#8ad0ff", 0.9)
        Rectangle { x: 1; y: 1; width: parent.width - 2; height: Math.max(1, root.u * 0.6); color: "#ffffff"; opacity: 0.8 }
        Rectangle { x: 1; y: 1; width: Math.max(1, root.u * 0.6); height: parent.height - 2; color: "#ffffff"; opacity: 0.6 }
    }

    // donut: a ring of dough, the app's colour iced over it, sprinkles, and a hole the glyph sits in
    Rectangle {
        visible: root.kind === "donut"
        anchors.fill: parent
        radius: width / 2
        color: "#d8a060"
        border.width: Math.max(1.5, root.u * 0.6)
        border.color: "#3a1a0a"
        Rectangle { // the icing
            anchors.fill: parent
            anchors.margins: root.u * 1.1
            radius: width / 2
            color: root.block
            Repeater {
                model: root.kind === "donut" ? 6 : 0
                Rectangle {
                    readonly property real turn: index * Math.PI / 3 + 0.4
                    width: root.u * 1.1
                    height: Math.max(1, root.u * 0.45)
                    radius: height / 2
                    rotation: index * 47
                    x: parent.width / 2 + Math.cos(turn) * parent.width * 0.34 - width / 2
                    y: parent.height / 2 + Math.sin(turn) * parent.height * 0.34 - height / 2
                    color: [Theme.world.pieces[1] ?? "#ffd83a", Theme.world.pieces[2] ?? "#7ac8ff", Theme.world.pieces[3] ?? "#7ad07a"][index % 3]
                }
            }
            Rectangle { // the hole
                anchors.centerIn: parent
                width: parent.width * 0.42
                height: width
                radius: width / 2
                color: "#f6e0b0"
                border.width: 1
                border.color: "#3a1a0a"
            }
        }
    }

    // mug: a tall mug in the app's colour, its handle on the right, coffee at the brim
    Item {
        visible: root.kind === "mug"
        anchors.fill: parent
        Rectangle { // the handle
            x: root.width * 0.62; y: root.height * 0.3
            width: root.width * 0.34; height: root.height * 0.4
            radius: height / 2
            color: "transparent"
            border.width: Math.max(1.5, root.u * 0.9)
            border.color: Qt.darker(root.block, 1.3)
        }
        Rectangle {
            x: root.width * 0.06; y: root.height * 0.1
            width: root.width * 0.66; height: root.height * 0.84
            radius: Theme.r(4)
            color: root.block
            Rectangle { x: root.u * 0.7; y: root.u * 0.7; width: parent.width - root.u * 1.4; height: root.u * 1.2; radius: height / 2; color: Theme.world.pieces[1] ?? "#6a3a1e" }
            Rectangle { x: root.u * 0.7; y: root.u * 3; width: parent.width - root.u * 1.4; height: parent.height - root.u * 4; radius: Theme.r(3); color: Theme.c.raised; opacity: 0.9 }
        }
    }

    // folder: a manila folder, its tab up at the left, the app's colour on the tab
    Item {
        visible: root.kind === "folder"
        anchors.fill: parent
        Rectangle { x: root.width * 0.06; y: root.height * 0.08; width: root.width * 0.42; height: root.u * 2.4; radius: Theme.r(2); color: root.block }
        Rectangle {
            x: 0; y: root.height * 0.18
            width: parent.width; height: parent.height * 0.82
            radius: Theme.r(2)
            color: Theme.world.pieces[0] ?? "#e8c060"
            border.width: 1
            border.color: Qt.darker(Theme.world.pieces[0] ?? "#e8c060", 1.5)
        }
    }

    // mirror: an oval glass in a frame, a ring of bulbs round it
    Rectangle {
        visible: root.kind === "mirror"
        anchors.fill: parent
        radius: width / 2
        color: Theme.world.pieces[2] ?? Theme.c.accentSoft
        border.width: Math.max(1.5, root.u * 0.8)
        border.color: Theme.world.pieces[3] ?? Theme.c.accent
        Rectangle {
            anchors.fill: parent
            anchors.margins: root.u * 1.8
            radius: width / 2
            color: Theme.c.raised
        }
        Repeater {
            model: root.kind === "mirror" ? 8 : 0
            Rectangle {
                readonly property real turn: index * Math.PI / 4
                width: Math.max(1.5, root.u * 0.7)
                height: width
                radius: width / 2
                x: root.width / 2 + Math.cos(turn) * (root.width / 2 - root.u * 1.1) - width / 2
                y: root.height / 2 + Math.sin(turn) * (root.height / 2 - root.u * 1.1) - height / 2
                color: "#ffffff"
            }
        }
    }

    // sunset: a sky going orange, a big sun low on it, the dark grass line across the foot
    Rectangle {
        visible: root.kind === "sunset"
        anchors.fill: parent
        radius: Theme.r(3)
        clip: true
        color: Theme.world.pieces[0] ?? "#ff9a3a"
        Rectangle { x: parent.width * 0.16; y: parent.height * 0.22; width: parent.width * 0.68; height: width; radius: width / 2; color: Theme.world.pieces[2] ?? "#f8d050" }
        Rectangle { y: parent.height * 0.78; width: parent.width; height: parent.height; color: Theme.world.pieces[3] ?? "#3a2a1a" }
    }

    // visor: a round helmet bubble, the app's colour as its rim, a glint across the glass
    Rectangle {
        visible: root.kind === "visor"
        anchors.fill: parent
        radius: width * 0.42
        color: Qt.alpha(Theme.c.raised, 0.9)
        border.width: Math.max(1.5, root.u)
        border.color: root.block
        Rectangle { x: root.u * 2; y: root.u * 1.5; width: root.u * 3; height: root.u; radius: height / 2; rotation: -25; color: "#ffffff"; opacity: 0.8 }
    }

    // balloon: a balloon in the app's colour, its knot and a string hanging from it
    Item {
        visible: root.kind === "balloon"
        anchors.fill: parent
        Rectangle { x: root.width / 2 - 0.5; y: root.height * 0.84; width: 1; height: root.height * 0.16; color: Theme.c.inkSoft }
        Rectangle { x: root.width / 2 - root.u * 0.6; y: root.height * 0.8; width: root.u * 1.2; height: root.u; color: Qt.darker(root.block, 1.3) }
        Rectangle {
            x: root.width * 0.1; y: 0
            width: root.width * 0.8; height: root.height * 0.82
            radius: width / 2
            color: root.block
            Rectangle { x: root.u * 1.6; y: root.u * 1.4; width: root.u * 1.4; height: root.u * 2.2; radius: width / 2; rotation: 25; color: "#ffffff"; opacity: 0.5 }
        }
    }

    // pan: a copper pan seen from above, its handle out to the right
    Item {
        visible: root.kind === "pan"
        anchors.fill: parent
        Rectangle { x: root.width * 0.66; y: root.height / 2 - height / 2; width: root.width * 0.34; height: root.u * 1.4; radius: height / 2; color: "#5a3a26" }
        Rectangle {
            x: 0; y: root.height * 0.12
            width: root.width * 0.76; height: width
            radius: width / 2
            color: Theme.world.pieces[0] ?? "#c8743a"
            border.width: Math.max(1, root.u * 0.7)
            border.color: Qt.darker(Theme.world.pieces[0] ?? "#c8743a", 1.4)
        }
    }
}
