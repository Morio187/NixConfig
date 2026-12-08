import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../../services/Counter.js" as K

// The glass being made, from the side: the drink mixed from the espresso and what was poured over it, crema or
// milk foam on top, the syrup sunk to the bottom, the topping dusted on the surface, and a dashed line where the
// order wants it to reach. The glass stands on the item's bottom edge; its mouth is at mouthY, between mouthL and
// mouthR, and the drink's surface at surfaceY (all in the item's own coordinates). Any other ware (a cup and saucer,
// a demitasse, a mug, a paper cup) is opaque and seen a little from above instead: Porcelain draws it. Over it all:
// the steam off a hot drink (Wisps), the bead of cold on an iced glass, a tea bag's string and tag over the rim.
Item {
    id: root

    property string ware: "glass"
    property string size: "M"
    property bool lid: false // a paper cup that is done
    property real shotFill: 0 // of the glass the shots take
    property string liquid: ""
    property real fill: 0 // all of it, 0..1
    property string syrup: ""
    property string topping: ""
    property real dust: 1 // how thick the topping lies, 0..1
    property bool ice: false
    property string tea: "" // the bag steeping in it
    property real temp: 62 // the milk's heat, °C
    property real foam: 0.3 // the milk's foam, 0..1
    property real target: -1 // the order's line, -1 none
    property bool shadow: true

    readonly property bool glassy: ware === "glass"
    // height, mouth, foot, saucer, handle's reach; a glass or a paper cup by its size
    readonly property var form: ({ demitasse: [52, 56, 30, 100, 11], cup: [66, 86, 44, 136, 15], mug: [96, 82, 72, 0, 20] })[ware] ?? null
    readonly property real h: form ? form[0] : ({ S: 96, M: 122, L: 148 })[size] ?? 122
    readonly property real w: form ? form[1] : ({ S: 66, M: 76, L: 86 })[size] ?? 76 // across the mouth
    readonly property real foot: form ? form[2] : w * (ware === "paper" ? 0.68 : 0.78)
    readonly property real saucer: form ? form[3] : 0
    readonly property real handle: form ? form[4] : 0
    readonly property real k: 0.26 // how round the mouth looks from a little above
    readonly property real drop: w / 2 * k * 1.5 // how far below the rim the floor shows: the drink stays in sight
    readonly property real below: glassy ? 0 : saucer ? saucer / 2 * k + 8 : 2
    readonly property real cx: width / 2
    readonly property real mouthY: glassy ? 8 : Math.round(w / 2 * k) + 12
    readonly property real mouthL: cx - w / 2
    readonly property real mouthR: cx + w / 2
    readonly property real bottomY: mouthY + h
    readonly property real innerTop: mouthY + 3
    readonly property real innerBottom: bottomY - 9 // the thick glass foot
    readonly property real surfaceY: glassy ? innerBottom - (innerBottom - innerTop) * shown : mouthY + (1 - shown) * drop
    readonly property real markY: innerBottom - (innerBottom - innerTop) * target

    property real shown: fill
    Behavior on shown { Anim { duration: Theme.anim.tap } }

    // milk turns it to a warm tan, water only thins it; the more of it, the more so (eased, so a little milk shows).
    // Water with a tea bag in it is the tea; chocolate syrup in milk browns it all through.
    readonly property color espresso: "#3d2416"
    readonly property color teaTone: ({ black: "#8a4a1c", green: "#a8a04a", mint: "#9cae6a" })[tea] ?? "#6e3f22"
    readonly property color poured: ({ water: tea ? teaTone : "#6e3f22", whole: "#ecd8bd", oat: "#e4cba3", almond: "#efe2cc",
        soy: "#f1e8d2", mixed: "#c9a47e" })[liquid] ?? espresso
    readonly property real coffee: fill > 0 ? Math.min(1, shotFill / fill) : 1
    readonly property color plain: mix(espresso, poured, liquid ? Math.sqrt(1 - coffee) : 0)
    readonly property bool milky: ["whole", "oat", "almond", "soy"].includes(liquid)
    readonly property color drink: milky && syrup === "chocolate" ? mix(plain, "#5a2e18", 0.45) : plain
    readonly property color crown: milky ? (syrup === "chocolate" && !shotFill ? "#e9d6c0" : "#f7f0e4") // foam on milk,
        : tea ? Qt.lighter(teaTone, 1.12) : "#c38a55" // crema on coffee, a paler skin on tea
    readonly property real crownH: milky ? (ice ? 2 : 3 + foam * 24) : tea ? 2 : 4
    readonly property color dustTone: ({ cocoa: "#5a3422", cinnamon: "#a8642c", nutmeg: "#8a5a34", shavings: "#3a1e10" })[topping] ?? "#a8642c"
    // steaming: anything warm that is not over ice; milk once it is steamed
    readonly property bool hot: !ice && shown > 0.02 && (!milky || temp > 40)

    implicitWidth: glassy ? w + 16 : Math.max(w + handle * 2.8, saucer) + 8
    implicitHeight: h + mouthY + below

    function mix(a: color, b: color, t: real): color {
        return Qt.rgba(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t, 1);
    }
    // the inside's half width at a height
    function half(y: real): real {
        const t = (y - mouthY) / h;
        return w / 2 - 3 - t * (w - foot) / 2;
    }

    // its shadow on the counter
    Rectangle {
        visible: root.shadow
        x: root.cx - width / 2
        y: root.height - (root.saucer ? 8 : 4)
        width: Math.max(root.foot, root.saucer * 0.9) + 14
        height: 8
        radius: 4
        color: "#38000000"
    }

    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        visible: root.glassy && root.shown > 0.005

        ShapePath { // the drink
            strokeColor: "transparent"
            fillGradient: LinearGradient {
                x1: 0; y1: root.surfaceY; x2: 0; y2: root.innerBottom
                GradientStop { position: 0; color: root.drink }
                GradientStop { position: 1; color: Qt.darker(root.drink, 1.25) }
            }
            startX: root.cx - root.half(root.surfaceY); startY: root.surfaceY
            PathLine { x: root.cx + root.half(root.surfaceY); y: root.surfaceY }
            PathLine { x: root.cx + root.half(root.innerBottom); y: root.innerBottom }
            PathLine { x: root.cx - root.half(root.innerBottom); y: root.innerBottom }
            PathLine { x: root.cx - root.half(root.surfaceY); y: root.surfaceY }
        }
        ShapePath { // the syrup, sunk to the bottom
            id: syrupPath
            readonly property real top: Math.max(root.surfaceY, root.innerBottom - 16)
            strokeColor: "transparent"
            fillGradient: LinearGradient {
                x1: 0; y1: root.innerBottom - 16; x2: 0; y2: root.innerBottom
                GradientStop { position: 0; color: "transparent" }
                GradientStop { position: 1; color: root.syrup === "chocolate" ? "#2a140a" : K.syrupTones[root.syrup] ?? "transparent" }
            }
            startX: root.cx - root.half(syrupPath.top); startY: syrupPath.top
            PathLine { x: root.cx + root.half(syrupPath.top); y: syrupPath.top }
            PathLine { x: root.cx + root.half(root.innerBottom); y: root.innerBottom }
            PathLine { x: root.cx - root.half(root.innerBottom); y: root.innerBottom }
            PathLine { x: root.cx - root.half(syrupPath.top); y: syrupPath.top }
        }
        ShapePath { // crema or foam, a band under the surface
            id: crownPath
            readonly property real low: Math.min(root.innerBottom, root.surfaceY + root.crownH)
            strokeColor: "transparent"
            fillGradient: LinearGradient {
                x1: 0; y1: root.surfaceY; x2: 0; y2: root.surfaceY + root.crownH
                GradientStop { position: 0; color: root.crown }
                GradientStop { position: 1; color: Qt.rgba(root.crown.r, root.crown.g, root.crown.b, 0) }
            }
            startX: root.cx - root.half(root.surfaceY); startY: root.surfaceY
            PathLine { x: root.cx + root.half(root.surfaceY); y: root.surfaceY }
            PathLine { x: root.cx + root.half(crownPath.low); y: crownPath.low }
            PathLine { x: root.cx - root.half(crownPath.low); y: crownPath.low }
            PathLine { x: root.cx - root.half(root.surfaceY); y: root.surfaceY }
        }
    }

    // ice in a glass: cubes heaped from the foot, the top ones floating a little proud of the drink
    Repeater {
        model: root.glassy && root.ice ? 5 : 0
        Rectangle {
            required property int index
            readonly property real s: root.w * 0.3
            readonly property int row: [0, 0, 1, 1, 2][index]
            readonly property real heaped: root.innerBottom - s - row * s * 0.82 - (index % 2) * 3
            readonly property real afloat: root.surfaceY - s * 0.3 + row * s * 0.78
            x: root.cx + [-0.42, 0.06, -0.2, 0.26, -0.02][index] * root.w * 0.82 - s / 2
            y: Math.min(heaped, afloat)
            width: s
            height: s
            radius: s * 0.22
            rotation: [-14, 9, 22, -6, 31][index]
            color: "#38eaf6fa"
            border.width: 1.2
            border.color: "#b0ffffff"
            Rectangle { // the light caught on one face
                x: parent.width * 0.16
                y: parent.height * 0.14
                width: parent.width * 0.42
                height: 2
                radius: 1
                color: "#c0ffffff"
            }
            Rectangle { // the cloudy heart of the cube
                anchors.centerIn: parent
                width: parent.width * 0.4
                height: parent.height * 0.34
                radius: height / 2
                color: "#30ffffff"
            }
        }
    }

    // the surface, seen a little from above, the topping dusted on it: a tint where it lies thickest, and its
    // grains, more the longer it was shaken
    Rectangle {
        id: surface
        visible: root.glassy && root.shown > 0.01
        readonly property color tone: root.dustTone
        x: root.cx - width / 2
        y: root.surfaceY - height / 2
        width: root.half(root.surfaceY) * 2
        height: 10
        radius: 5
        color: Qt.lighter(root.crown, 1.06)
        Rectangle { // thinning out toward the rim
            anchors.centerIn: parent
            width: parent.width * 0.94
            height: 9
            radius: 4.5
            color: surface.tone
            opacity: root.topping ? 0.08 + 0.12 * root.dust : 0
        }
        Rectangle {
            anchors.centerIn: parent
            width: parent.width * 0.8
            height: 7
            radius: 3.5
            color: surface.tone
            opacity: root.topping ? 0.15 + 0.35 * root.dust : 0
        }
        Repeater {
            model: root.topping ? Math.round(70 * root.dust) : 0
            Rectangle {
                required property int index
                // spread like seeds in a sunflower, so they fill the ellipse evenly
                readonly property real r: Math.sqrt((index + 0.5) / 70)
                readonly property real a: index * 2.39996
                x: surface.width / 2 + Math.cos(a) * r * (surface.width / 2 - 3) - width / 2
                y: surface.height / 2 + Math.sin(a) * r * (surface.height / 2 - 1.5) - height / 2
                width: index % 5 ? 1.5 : 2.5
                height: width
                radius: width / 2
                color: index % 3 ? Qt.darker(surface.tone, 1.2) : Qt.lighter(surface.tone, 1.25)
                opacity: 0.55 + (index * 7 % 10) / 22
            }
        }
    }

    // the order's line
    Repeater {
        model: root.glassy && root.target > 0 ? Math.floor(root.half(root.markY) * 2 / 8) : 0
        Rectangle {
            required property int index
            x: root.cx - root.half(root.markY) + 2 + index * 8
            y: root.markY - 1
            width: 4
            height: 2
            color: Theme.c.cherry
        }
    }

    // the glass over it all: a faint body, a thick foot, the rim and two highlights
    Shape {
        visible: root.glassy
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: "#1cffffff"
            strokeColor: "#a8bcc2"
            strokeWidth: 1.5
            joinStyle: ShapePath.RoundJoin
            startX: root.mouthL; startY: root.mouthY
            PathLine { x: root.mouthR; y: root.mouthY }
            PathLine { x: root.cx + root.foot / 2; y: root.bottomY - 3 }
            PathQuad { x: root.cx + root.foot / 2 - 4; y: root.bottomY; controlX: root.cx + root.foot / 2; controlY: root.bottomY }
            PathLine { x: root.cx - root.foot / 2 + 4; y: root.bottomY }
            PathQuad { x: root.cx - root.foot / 2; y: root.bottomY - 3; controlX: root.cx - root.foot / 2; controlY: root.bottomY }
            PathLine { x: root.mouthL; y: root.mouthY }
        }
        ShapePath { // the foot
            fillColor: "#40ffffff"
            strokeColor: "transparent"
            startX: root.cx - root.half(root.innerBottom) - 1; startY: root.innerBottom
            PathLine { x: root.cx + root.half(root.innerBottom) + 1; y: root.innerBottom }
            PathLine { x: root.cx + root.foot / 2 - 2; y: root.bottomY - 1 }
            PathLine { x: root.cx - root.foot / 2 + 2; y: root.bottomY - 1 }
        }
        ShapePath { // highlights
            fillColor: "transparent"
            strokeColor: "#a0ffffff"
            strokeWidth: 3
            capStyle: ShapePath.RoundCap
            startX: root.mouthL + 7; startY: root.mouthY + 10
            PathLine { x: root.cx - root.foot / 2 + 6; y: root.bottomY - 16 }
        }
        ShapePath {
            fillColor: "transparent"
            strokeColor: "#50ffffff"
            strokeWidth: 2
            capStyle: ShapePath.RoundCap
            startX: root.mouthR - 8; startY: root.mouthY + 14
            PathLine { x: root.mouthR - 10; y: root.mouthY + 34 }
        }
    }
    Rectangle { // the rim
        visible: root.glassy
        x: root.mouthL
        y: root.mouthY - 3
        width: root.w
        height: 6
        radius: 3
        color: "transparent"
        border.width: 1.5
        border.color: "#c4d4d8"
    }

    // an iced glass sweats: beads of cold over the glass below the drink's line, one running down now and then
    Repeater {
        model: root.glassy && root.ice ? 22 : 0
        Rectangle {
            required property int index
            readonly property real fy: ((index * 37) % 100) / 100
            readonly property real yy: Math.max(root.surfaceY + 4, root.innerTop + 6) + fy * (root.innerBottom - Math.max(root.surfaceY + 4, root.innerTop + 6))
            readonly property real fx: (((index * 61) % 100) / 100 - 0.5) * 1.8
            x: root.cx + fx * root.half(yy) - width / 2
            y: yy
            width: index % 4 ? 2.4 : 3.6
            height: width * 1.25
            radius: width / 2
            color: "#50ffffff"
            border.width: 0.6
            border.color: "#70a8c8d0"
            Rectangle {
                x: 0.5
                y: 0.4
                width: 1
                height: 1
                radius: 0.5
                color: "#ffffff"
            }
        }
    }
    Rectangle { // the drop that runs
        id: runner
        visible: root.glassy && root.ice && root.shown > 0.1
        x: root.cx + root.half(y) * 0.55
        width: 3
        height: 5
        radius: 1.5
        color: "#70ffffff"
        border.width: 0.6
        border.color: "#80a8c8d0"
        NumberAnimation on y {
            running: runner.visible
            loops: Animation.Infinite
            from: root.surfaceY + 6
            to: root.innerBottom - 4
            duration: 5200
            easing.type: Easing.InQuad
        }
    }

    Loader {
        active: !root.glassy
        anchors.fill: parent
        sourceComponent: Porcelain {
            cup: root
        }
    }

    // a tea bag steeping: its string over the near rim on the right, its paper tag hanging outside
    Item {
        visible: root.tea !== ""
        anchors.fill: parent
        readonly property real sx: root.mouthR - root.w * 0.22
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: "transparent"
                strokeColor: "#efe6d4"
                strokeWidth: 1
                startX: root.mouthR - root.w * 0.3; startY: root.mouthY + 4
                PathQuad { x: root.mouthR - 1; y: root.mouthY - 2; controlX: root.mouthR - root.w * 0.12; controlY: root.mouthY - 5 }
                PathQuad { x: root.mouthR + 4; y: root.mouthY + 22; controlX: root.mouthR + 5; controlY: root.mouthY + 6 }
            }
        }
        Rectangle { // the tag, in the tea's colour, a white edge and a leaf on it
            x: root.mouthR - 3
            y: root.mouthY + 22
            width: 14
            height: 16
            radius: 2
            rotation: 6
            color: ({ black: "#6a2a1c", green: "#5e7a2e", mint: "#3e8a6a" })[root.tea] ?? "#6a2a1c"
            border.width: 1
            border.color: "#f4ece0"
            Shape {
                anchors.centerIn: parent
                width: 8
                height: 8
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    fillColor: "#f4ece0"
                    strokeColor: "transparent"
                    startX: 4; startY: 0
                    PathQuad { x: 4; y: 8; controlX: 9; controlY: 4 }
                    PathQuad { x: 4; y: 0; controlX: -1; controlY: 4 }
                }
            }
        }
    }

    // the steam off a hot drink
    Wisps {
        visible: root.hot
        x: root.cx - width / 2
        y: (root.glassy ? root.mouthY : root.mouthY - root.w / 2 * root.k) - height + 4
        width: root.w * 0.8
        height: Math.min(70, root.w)
        heat: root.milky ? Math.min(1, (root.temp - 40) / 30) : 1
    }
}
