import QtQuick
import QtQuick.Shapes
import qs.theme

// The café dressed for the holiday tins' weeks (holidays, Club's ids) and the coffee festival (fest): garlands
// over the window and the door and, by them, pumpkins, a tree, a wreath, an egg basket, lanterns, balloons, and
// the festival's banner. Fill CafeBack with it, over the room's shade: it darkens itself with the room at night
// (night, 0..1) and what is lit (bulbs, lanterns, the pumpkins' faces) glows instead.
Item {
    id: root

    property var holidays: []
    property bool fest: false
    property real night: 0
    property rect win // the window's frame
    property rect door
    property real sillY // the top of the window's sill
    property real floorY
    property int year: new Date(Date.now() + 7 * 864e5).getFullYear() // the new year from its first garland on

    readonly property real dim: night * 0.6 // the lamps are on: the room never goes as dark as the street
    readonly property bool lit: night > 0.35
    function has(id: string): bool {
        return holidays.includes(id);
    }
    function dimmed(c: color): color {
        return Qt.rgba(c.r + (0.07 - c.r) * dim, c.g + (0.03 - c.g) * dim, c.b + (0.02 - c.b) * dim, c.a);
    }

    // ---- over the window ----
    Garland {
        visible: root.has("halloween")
        x: root.win.x - 10; y: root.win.y + 6; width: root.win.width + 20; height: 60
        kind: "pennant"; count: 13; sag: 18; dim: root.dim
        colors: ["#e8792a", "#2a2228", "#8a5ab0", "#f0c050"]
    }
    Garland {
        visible: root.has("christmas")
        x: root.win.x - 8; y: root.win.y + 4; width: root.win.width + 16; height: 50
        kind: "bulb"; count: 22; sag: 16; dim: root.dim; lit: root.lit
        colors: ["#e8402c", "#f0c050", "#3fae6a", "#4a8ae8", "#f4f0e0"]
    }
    Garland {
        visible: root.has("valentine")
        x: root.win.x - 6; y: root.win.y + 6; width: root.win.width + 12; height: 50
        kind: "heart"; count: 11; sag: 20; dim: root.dim
        colors: ["#e0485a", "#f08aa0", "#c8283c", "#fbd0da"]
    }
    Garland {
        visible: root.has("easter")
        x: root.win.x - 6; y: root.win.y + 6; width: root.win.width + 12; height: 50
        kind: "egg"; count: 11; sag: 18; dim: root.dim
        colors: ["#9ad0e8", "#f4c0d0", "#f0e08a", "#b8e0a8", "#d0b8f0"]
    }
    Garland {
        visible: root.has("newyear")
        x: root.win.x + root.win.width * 0.2; y: root.win.y + 4; width: root.win.width * 0.6; height: 50
        kind: "letter"; text: `HAPPY ${root.year}`; sag: 14; dim: root.dim
        colors: ["#2a2a3a", "#c9a25a"]
    }
    Garland {
        visible: root.has("lunar")
        x: root.win.x - 10; y: root.win.y + 4; width: root.win.width + 20; height: 60
        kind: "lantern"; count: 7; sag: 18; dim: root.dim; lit: root.lit
    }
    Garland {
        visible: root.has("midsummer")
        x: root.win.x - 10; y: root.win.y + 6; width: root.win.width + 20; height: 60
        kind: "pennant"; count: 15; sag: 22; dim: root.dim
        colors: ["#f2a65a", "#5ab8c8", "#f4e08a", "#e86a5a", "#8ac87a"]
    }
    Garland {
        visible: root.has("birthday")
        x: root.win.x + root.win.width * 0.08; y: root.win.y + 4; width: root.win.width * 0.84; height: 50
        kind: "letter"; text: "HAPPY BIRTHDAY"; sag: 16; dim: root.dim
        colors: ["#e86a8a", "#5ab8c8", "#f0c050", "#8a6ad0", "#6ac08a"]
    }
    Repeater { // valentine: hearts hanging down the window on strings
        model: root.has("valentine") ? 5 : 0
        Item {
            required property int index
            readonly property real len: 30 + (index * 37) % 60
            x: root.win.x + root.win.width * (0.12 + index * 0.19)
            y: root.win.y + 10
            width: 18
            height: len + 18
            transformOrigin: Item.Top
            SequentialAnimation on rotation {
                loops: Animation.Infinite
                NumberAnimation { to: 5; duration: 2200 + index * 300; easing.type: Easing.InOutSine }
                NumberAnimation { to: -5; duration: 2200 + index * 300; easing.type: Easing.InOutSine }
            }
            Rectangle {
                x: 8.5
                width: 1
                height: parent.len
                color: root.dimmed("#c8b0a0")
            }
            Shape {
                y: parent.len
                width: 18
                height: 16
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeColor: "transparent"
                    fillColor: root.dimmed(["#e0485a", "#f08aa0", "#c8283c"][index % 3])
                    scale: Qt.size(0.9, 0.9)
                    PathSvg { path: "M10 18 C4 13 0 10 0 6 C0 2 3 0 6 0 C8 0 9 1 10 3 C11 1 12 0 14 0 C17 0 20 2 20 6 C20 10 16 13 10 18 Z" }
                }
            }
        }
    }
    Repeater { // newyear: streamers curling down the window's sides
        model: root.has("newyear") ? 4 : 0
        Shape {
            required property int index
            x: index < 2 ? root.win.x + 4 + index * 14 : root.win.x + root.win.width - 18 - (index - 2) * 14
            y: root.win.y + 2
            width: 14
            height: 90 + index * 12
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: root.dimmed(["#c9a25a", "#d0d4dc", "#e86a8a", "#5ab8c8"][index])
                strokeWidth: 2.5
                capStyle: ShapePath.RoundCap
                fillColor: "transparent"
                PathSvg { path: `M7 0 C14 10 0 20 7 30 C14 40 0 50 7 60 C14 70 0 80 7 ${90 + index * 12}` }
            }
        }
    }

    // ---- on the sill ----
    Repeater { // halloween: pumpkins on the sill
        model: root.has("halloween") ? 2 : 0
        Pumpkin {
            required property int index
            x: root.win.x + root.win.width * (index ? 0.78 : 0.1)
            y: root.sillY - height + 2
            width: index ? 34 : 44
            height: index ? 28 : 36
            face: index
            glow: root.night
            dim: root.dim
        }
    }

    // ---- over and by the door ----
    Garland {
        visible: root.has("halloween") || root.has("midsummer") || root.has("newyear")
        x: root.door.x - 6; y: root.door.y - 4; width: root.door.width + 12; height: 40
        kind: root.has("newyear") ? "star" : "pennant"; count: 6; sag: 12; small: !root.has("newyear"); dim: root.dim
        colors: root.has("halloween") ? ["#e8792a", "#2a2228", "#8a5ab0"] : root.has("newyear") ? ["#c9a25a", "#d0d4dc"] : ["#f2a65a", "#5ab8c8", "#f4e08a", "#e86a5a"]
    }
    Pumpkin { // halloween: a big one by the door
        visible: root.has("halloween")
        x: root.door.x - 64
        y: root.floorY - height + 4
        width: 58
        height: 48
        glow: root.night
        dim: root.dim
    }
    Item { // christmas: a wreath on the door, a red bow
        visible: root.has("christmas")
        x: root.door.x + root.door.width / 2 - 30
        y: root.door.y + root.door.height * 0.5
        width: 60
        height: 60
        Rectangle {
            anchors.fill: parent
            radius: 30
            color: "transparent"
            border.width: 13
            border.color: root.dimmed("#2f6a3a")
        }
        Repeater { // its needles, in tufts
            model: 16
            Rectangle {
                required property int index
                readonly property real a: index / 16 * Math.PI * 2
                x: 30 + Math.cos(a) * 23.5 - 5
                y: 30 + Math.sin(a) * 23.5 - 5
                width: 10
                height: 10
                radius: 5
                color: root.dimmed(index % 2 ? "#3f8a4a" : "#2a5a32")
            }
        }
        Repeater { // berries
            model: 6
            Rectangle {
                required property int index
                readonly property real a: index / 6 * Math.PI * 2 + 0.3
                x: 30 + Math.cos(a) * 24 - 3
                y: 30 + Math.sin(a) * 24 - 3
                width: 6
                height: 6
                radius: 3
                color: root.dimmed("#d0282c")
            }
        }
        Shape { // the bow
            x: 16
            y: 44
            width: 28
            height: 22
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillColor: root.dimmed("#c8281e")
                PathSvg { path: "M14 6 L2 0 L2 12 Z M14 6 L26 0 L26 12 Z M12 6 L6 22 L10 22 L14 10 L18 22 L22 22 L16 6 Z" }
            }
        }
    }
    Item { // christmas: a tree by the door, baubles and lights
        visible: root.has("christmas")
        x: root.door.x - 110
        y: root.floorY - 170
        width: 100
        height: 170
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // the trunk and pot
                strokeColor: "transparent"
                fillColor: root.dimmed("#8a4a2a")
                PathSvg { path: "M44 140 L56 140 L56 150 L44 150 Z M30 148 L70 148 L66 170 L34 170 Z" }
            }
            ShapePath { // three tiers
                strokeColor: "transparent"
                fillColor: root.dimmed("#2f6a3a")
                PathSvg { path: "M50 6 L80 60 L66 58 L92 104 L74 102 L100 144 L0 144 L26 102 L8 104 L34 58 L20 60 Z" }
            }
            ShapePath { // the lit side
                strokeColor: "transparent"
                fillColor: root.dimmed("#3f8a4a")
                PathSvg { path: "M50 6 L80 60 L66 58 L92 104 L74 102 L100 144 L56 144 Z" }
            }
            ShapePath { // the star
                strokeColor: "transparent"
                fillColor: root.lit ? "#ffe08a" : root.dimmed("#e8c050")
                PathSvg { path: "M50 -6 L53 2 L61 2 L55 7 L57 15 L50 10 L43 15 L45 7 L39 2 L47 2 Z" }
            }
        }
        Repeater { // baubles
            model: [[34, 52, "#d0282c"], [62, 80, "#f0c050"], [40, 96, "#4a8ae8"], [70, 122, "#d0282c"], [24, 126, "#f0c050"], [52, 112, "#d0d4dc"], [50, 40, "#4a8ae8"]]
            Rectangle {
                required property var modelData
                x: modelData[0] - 4
                y: modelData[1] - 4
                width: 8
                height: 8
                radius: 4
                color: root.dimmed(modelData[2])
                Rectangle {
                    x: 1.5; y: 1.5; width: 2.5; height: 2.5; radius: 1.25
                    color: "#a0ffffff"
                }
            }
        }
        Repeater { // its lights, twinkling at night
            model: 12
            Rectangle {
                id: tl
                required property int index
                property real tw: 1
                x: 50 + Math.sin(index * 2.1) * (8 + index * 3.6) - 2
                y: 24 + index * 10 - 2
                width: 4
                height: 4
                radius: 2
                color: root.lit ? "#ffe9a0" : root.dimmed("#d8d0b0")
                opacity: root.lit ? tw : 0.6
                SequentialAnimation on tw {
                    running: root.lit && root.has("christmas")
                    loops: Animation.Infinite
                    PauseAnimation { duration: (tl.index * 523) % 1700 }
                    NumberAnimation { to: 0.3; duration: Theme.anim.slow }
                    NumberAnimation { to: 1; duration: Theme.anim.slow }
                }
            }
        }
    }
    Item { // easter: a basket of eggs by the door
        visible: root.has("easter")
        x: root.door.x - 80
        y: root.floorY - 50
        width: 70
        height: 50
        Repeater {
            model: [[8, "#9ad0e8"], [22, "#f4c0d0"], [36, "#f0e08a"], [48, "#b8e0a8"], [15, "#d0b8f0"], [30, "#f4c0d0"]]
            Rectangle {
                required property var modelData
                required property int index
                x: modelData[0]
                y: index > 3 ? 12 : 16
                width: 14
                height: 18
                radius: 7
                color: root.dimmed(modelData[1])
                Rectangle { // a painted band
                    y: 8; width: 14; height: 2
                    color: root.dimmed("#fbf4e4")
                }
            }
        }
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // the handle
                strokeColor: root.dimmed("#a87a40")
                strokeWidth: 3
                fillColor: "transparent"
                PathSvg { path: "M6 26 C6 0 64 0 64 26" }
            }
            ShapePath { // the basket, woven
                strokeColor: root.dimmed("#8a5a2a")
                strokeWidth: 1
                fillColor: root.dimmed("#c8964a")
                PathSvg { path: "M2 26 L68 26 L60 50 L10 50 Z M6 34 L64 34 M8 42 L62 42" }
            }
        }
    }
    Repeater { // lunar: two big lanterns by the door
        model: root.has("lunar") ? 2 : 0
        Item {
            required property int index
            x: index ? root.door.x + root.door.width + 6 : root.door.x - 46
            y: root.door.y + 10
            width: 40
            height: 80
            transformOrigin: Item.Top
            SequentialAnimation on rotation {
                loops: Animation.Infinite
                NumberAnimation { to: 3; duration: 2600; easing.type: Easing.InOutSine }
                NumberAnimation { to: -3; duration: 2600; easing.type: Easing.InOutSine }
            }
            Rectangle { x: 19.5; width: 1; height: 14; color: root.dimmed("#6b5a48") }
            Rectangle { // the glow
                anchors.centerIn: body
                width: 90; height: 90; radius: 45
                color: "#ff8a4a"
                opacity: root.lit ? 0.16 : 0
            }
            Rectangle { x: 10; y: 12; width: 20; height: 5; radius: 1; color: root.dimmed("#c9a25a") }
            Rectangle {
                id: body
                y: 16
                width: 40
                height: 40
                radius: 18
                color: root.lit ? "#e8402c" : root.dimmed("#c8281e")
                Repeater {
                    model: 3
                    Rectangle {
                        required property int index
                        x: 10 + index * 10 - 0.5
                        y: 3
                        width: 1
                        height: 34
                        color: root.dimmed("#f0c050")
                        opacity: 0.7
                    }
                }
            }
            Rectangle { x: 10; y: 55; width: 20; height: 5; radius: 1; color: root.dimmed("#c9a25a") }
            Rectangle { x: 18.5; y: 60; width: 3; height: 18; radius: 1.5; color: root.dimmed("#e8402c") }
        }
    }
    Repeater { // birthday: balloons tied by the door
        model: root.has("birthday") ? 4 : 0
        Item {
            id: bal
            required property int index
            x: root.door.x - 70 + index * 16
            y: root.door.y + 20 + (index % 2) * 26
            width: 30
            height: root.floorY - 20 - y
            transformOrigin: Item.Bottom
            SequentialAnimation on rotation {
                loops: Animation.Infinite
                NumberAnimation { to: 4; duration: 2000 + bal.index * 350; easing.type: Easing.InOutSine }
                NumberAnimation { to: -4; duration: 2000 + bal.index * 350; easing.type: Easing.InOutSine }
            }
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath { // the string
                    strokeColor: root.dimmed("#8a7a6a")
                    strokeWidth: 1
                    fillColor: "transparent"
                    PathSvg { path: `M15 38 C10 ${bal.height * 0.5} 20 ${bal.height * 0.7} 15 ${bal.height}` }
                }
                ShapePath { // the balloon and its knot
                    strokeColor: "transparent"
                    fillColor: root.dimmed(["#e86a8a", "#5ab8c8", "#f0c050", "#8a6ad0"][bal.index])
                    PathSvg { path: "M15 0 C24 0 30 8 30 16 C30 26 22 34 15 36 C8 34 0 26 0 16 C0 8 6 0 15 0 Z M12 39 L15 35 L18 39 Z" }
                }
            }
            Rectangle { // the shine
                x: 7; y: 6; width: 5; height: 9; radius: 2.5
                rotation: 25
                color: "#60ffffff"
            }
        }
    }

    // ---- the coffee festival: bunting along the top, a banner over the window ----
    Garland {
        visible: root.fest
        x: 0; y: 0; width: root.width; height: 40
        kind: "pennant"; count: Math.round(root.width / 34); sag: 10; small: true; dim: root.dim
        colors: ["#d8553a", "#f0b43c", "#4f9a8a", "#f4ead4", "#7c5aa8"]
    }
    Item {
        id: banner
        visible: root.fest
        x: root.win.x + root.win.width / 2 - width / 2 // over the window's middle: the board covers the door's side
        y: Math.max(30, root.win.y - 30)
        width: festLabel.implicitWidth + 60
        height: 34
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // the cords up to the ceiling
                strokeColor: root.dimmed("#6b5a48")
                strokeWidth: 1.2
                fillColor: "transparent"
                PathSvg { path: `M10 4 L-6 -40 M${banner.width - 10} 4 L${banner.width + 6} -40` }
            }
            ShapePath { // the cloth, swallow-tailed
                strokeColor: "transparent"
                fillColor: root.dimmed("#c8402c")
                PathSvg { path: `M0 2 L${banner.width} 2 L${banner.width - 10} 17 L${banner.width} 32 L0 32 L10 17 Z` }
            }
            ShapePath { // a stitched border
                strokeColor: root.dimmed("#f0c050")
                strokeWidth: 1
                dashPattern: [3, 2]
                strokeStyle: ShapePath.DashLine
                fillColor: "transparent"
                PathSvg { path: `M12 6 L${banner.width - 12} 6 M12 28 L${banner.width - 12} 28` }
            }
        }
        Text {
            id: festLabel
            anchors.centerIn: parent
            text: "Coffee festival · double pay"
            font.family: Theme.display
            font.pixelSize: 15
            font.weight: Font.DemiBold
            color: root.dimmed("#fbf4e4")
        }
    }
}
