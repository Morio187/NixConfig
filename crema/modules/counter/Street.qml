import QtQuick
import QtQuick.Shapes
import qs.theme
import "../catplace"

// The street through the café window, by the clock and the weather: the sky goes from night through the
// sunrise's glow to day and back (light, warm), the sun crosses it (sun) or the moon and the stars are out; clouds
// drift over, rain falls and runs down the glass, snow settles on the roofs, fog hangs in the street, a storm
// flashes. The houses opposite light their windows after dark, a chimney smokes, the street lamp comes on and
// shines in the wet road. The delivery bike parks out front (bike), the coffee cart stands on the square (cart), the
// A-board on the pavement (board) and the tram stop at the kerb (tram); bats at Halloween, fireworks at New Year,
// bunting across the street on a festival weekend. Fill the window's pane with it.
Item {
    id: root

    property real light: 1 // 0 night .. 1 day
    property real warm: 0 // the sunrise's or the sunset's glow, 0..1
    property real sun: 0.5 // how far the sun is along its day, 0..1
    property string kind: "clear" // Weather.kind
    property bool bike: false
    property int board: 0 // the A-board's level, 0 none
    property int tram: 0 // the tram stop's level, 0 none
    property bool cart: false
    property var holidays: []
    property bool fest: false

    readonly property bool wet: ["drizzle", "rain", "storm"].includes(kind)
    readonly property bool snowy: kind === "snow"
    readonly property real grey: ({ partly: 0.1, cloudy: 0.5, fog: 0.6, drizzle: 0.45, rain: 0.6, storm: 0.75, snow: 0.45 })[kind] ?? 0
    readonly property real dark: 1 - light
    readonly property real tight: Math.min(1, width / 620) // what stands on the square shrinks in a narrow window
    readonly property real lampsOn: Math.max(0, Math.min(1, (0.65 - light) * 4)) // the street lamp and the windows, from dusk
    readonly property real ground: height * 0.72 // the pavement's kerb

    function mix(a: color, b: color, t: real): color {
        return Qt.rgba(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t, a.a + (b.a - a.a) * t);
    }
    // a steady pseudo-random 0..1 for the i-th thing, k-th draw
    function h(i: real, k: real): real {
        const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
        return x - Math.floor(x);
    }
    // a colour by day, by night, greyed by the weather
    function sky(d: color, n: color, dusk: color, overcast: color): color {
        return mix(mix(mix(n, d, light), dusk, warm * 0.75 * (1 - grey)), mix(Qt.darker(overcast, 3.6), overcast, light), grey);
    }

    clip: true

    // the slow clocks everything drifts and falls by (ambient, while the counter is open)
    property real drift: 0
    NumberAnimation on drift { from: 0; to: 1; duration: 600000; loops: Animation.Infinite }
    property real fall: 0
    NumberAnimation on fall { running: root.wet; from: 0; to: 1; duration: 650; loops: Animation.Infinite }
    property real flutter: 0
    NumberAnimation on flutter { running: root.snowy || root.holidays.includes("halloween"); from: 0; to: 1; duration: 9000; loops: Animation.Infinite }

    // ---- the sky ----
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0; color: root.sky("#6fa9d6", "#0c1326", "#3f4a7c", "#9aa4ad") }
            GradientStop { position: 0.55; color: root.sky("#b9d3e2", "#1c2140", "#c9788a", "#b4babd") }
            GradientStop { position: 1; color: root.sky("#e8e6d8", "#2c2846", "#f3a868", "#c9ccca") }
        }
    }
    Repeater { // the stars, twinkling on a clear night
        model: 40
        Rectangle {
            id: star
            required property int index
            property real tw: 1
            x: root.h(index, 1) * root.width
            y: root.h(index, 2) * root.height * 0.5
            width: 1 + root.h(index, 3) * 2
            height: width
            radius: width / 2
            color: "#f6f0dc"
            opacity: Math.max(0, root.dark - 0.3) * (1 - root.grey * 1.3) * tw
            visible: opacity > 0.01
            SequentialAnimation on tw {
                running: star.visible
                loops: Animation.Infinite
                NumberAnimation { to: 0.25; duration: 900 + root.h(star.index, 4) * 2400; easing.type: Easing.InOutSine }
                NumberAnimation { to: 1; duration: 900 + root.h(star.index, 5) * 2400; easing.type: Easing.InOutSine }
            }
        }
    }
    Item { // the sun, low in the sky, warmer near the roofs
        readonly property real s: 30
        x: root.width * (0.06 + 0.88 * root.sun) - s / 2
        y: root.height * 0.6 - root.height * 0.48 * Math.sin(Math.PI * root.sun) - s / 2
        width: s
        height: s
        opacity: Math.min(1, root.light * 2) * (1 - root.grey * 1.25)
        visible: opacity > 0.01
        Shape {
            x: -50
            y: -50
            width: 130
            height: 130
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillGradient: RadialGradient {
                    centerX: 65; centerY: 65; centerRadius: 65; focalX: 65; focalY: 65
                    GradientStop { position: 0; color: root.mix("#80fff1c8", "#90ffb070", root.warm) }
                    GradientStop { position: 1; color: "#00fff1c8" }
                }
                PathAngleArc { centerX: 65; centerY: 65; radiusX: 65; radiusY: 65; sweepAngle: 360 }
            }
        }
        Rectangle {
            anchors.fill: parent
            radius: width / 2
            color: root.mix("#fff6da", "#ffb26a", root.warm)
        }
    }
    Item { // the moon, a crescent with a faint halo
        x: root.width * 0.8
        y: root.height * 0.1
        width: 26
        height: 26
        opacity: Math.max(0, root.dark - 0.35) * 1.6 * (1 - root.grey * 1.2)
        visible: opacity > 0.01
        Shape { // the halo, soft to nothing
            anchors.centerIn: parent
            width: 80
            height: 80
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillGradient: RadialGradient {
                    centerX: 40; centerY: 40; centerRadius: 40; focalX: 40; focalY: 40
                    GradientStop { position: 0; color: "#30f6f0dc" }
                    GradientStop { position: 1; color: "#00f6f0dc" }
                }
                PathAngleArc { centerX: 40; centerY: 40; radiusX: 40; radiusY: 40; sweepAngle: 360 }
            }
        }
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillColor: "#f3ecd6"
                PathSvg { path: "M15 1 A12 12 0 1 0 15 25 A9 12 0 0 1 15 1 Z" }
            }
        }
    }
    Repeater { // fireworks over the roofs on New Year's nights
        model: root.holidays.includes("newyear") ? 3 : 0
        Burst {
            required property int index
            area: Qt.size(root.width, root.height * 0.45)
            delay: index * 1300
            visible: root.dark > 0.4
        }
    }
    Repeater { // the clouds, drifting over
        model: ({ partly: 3, cloudy: 6, drizzle: 6, rain: 7, storm: 8, snow: 6, fog: 3 })[root.kind] ?? 0
        Cloud {
            required property int index
            readonly property real speed: 1 + root.h(index, 7) * 1.5
            w: root.width * (0.22 + root.h(index, 8) * 0.18)
            x: ((root.h(index, 6) + root.drift * speed) % 1) * (root.width + w) - w
            y: root.height * (0.02 + root.h(index, 9) * 0.26)
            tone: root.mix(root.mix("#2b2f3c", "#fbfaf6", root.light), root.mix("#23252c", "#8e959c", root.light), Math.min(1, root.grey * 1.1))
            glow: root.mix("#00000000", "#90f2a070", root.warm * (1 - root.grey))
        }
    }
    Repeater { // bats at Halloween, flitting over the roofs
        model: root.holidays.includes("halloween") ? 3 : 0
        Shape {
            id: bat
            required property int index
            readonly property real t: (root.flutter * (1 + index * 0.4) + index * 0.33) % 1
            x: t * (root.width + 60) - 30
            y: root.height * (0.12 + 0.1 * index) + Math.sin(t * Math.PI * 6 + index) * 10
            width: 26
            height: 12
            preferredRendererType: Shape.CurveRenderer
            transform: Scale { origin.x: 13; origin.y: 6; yScale: Math.sin(root.flutter * Math.PI * 120 * (1 + bat.index * 0.2)) * 0.8 + 0.2 }
            ShapePath {
                strokeColor: "transparent"
                fillColor: root.mix("#3a2f3a", "#1a1418", root.light)
                PathSvg { path: "M13 4 C10 0 6 0 0 2 C4 4 5 7 6 9 C8 7 10 7 13 10 C16 7 18 7 20 9 C21 7 22 4 26 2 C20 0 16 0 13 4 Z" }
            }
        }
    }

    // ---- the houses opposite ----
    Repeater {
        model: 6
        House {
            required property int index
            n: index
            x: index * root.width / 6 + 5
            y: root.height * (0.24 + 0.09 * [1, 0, 2, 0, 1, 2][index])
            width: root.width / 6 - 10
            height: root.ground - y + 1
            light: root.light
            lampsOn: root.lampsOn
            grey: root.grey
            snowy: root.snowy
            wall: ["#d9b49a", "#cfc6b2", "#b99f88", "#d3a596", "#c2bcaa", "#c9ab8b"][index]
            night: ["#3b3243", "#33303f", "#40374a", "#3d3040", "#34333f", "#3f3644"][index]
            flutter: root.drift
        }
    }
    Garland { // bunting across the street on a festival weekend
        visible: root.fest
        x: -10
        y: root.height * 0.2
        width: root.width + 20
        height: 50
        sag: 20
        count: 16
        kind: "pennant"
        small: true
        dim: root.dark * 0.6
        colors: ["#d8553a", "#f0b43c", "#4f9a8a", "#f4ead4", "#7c5aa8"]
    }

    // ---- the street: pavement, road, the lamp and its pool of light ----
    Rectangle { // the pavement
        y: root.ground
        width: root.width
        height: root.height * 0.08
        color: root.snowy ? root.mix("#6c7383", "#f1f3f5", root.light) : root.mix(root.mix("#36333d", "#c4b8a2", root.light), "#77736e", root.wet ? 0.35 : 0)
        Rectangle { // the kerb
            anchors.bottom: parent.bottom
            width: parent.width
            height: 3
            color: root.mix("#24222a", "#8f8778", root.light)
        }
    }
    Rectangle { // the road
        y: root.ground + root.height * 0.08
        width: root.width
        height: root.height - y
        color: root.snowy ? root.mix("#4c5260", "#d9dde2", root.light) : root.mix("#1c1c23", root.wet ? "#6d6c6c" : "#8f8b86", root.light)
        Repeater { // tyre tracks in the snow, or the white line
            model: root.snowy ? [0.35, 0.6] : [0.55]
            Rectangle {
                required property real modelData
                y: parent.height * modelData
                width: parent.width
                height: root.snowy ? 4 : 2
                color: root.snowy ? root.mix("#3a3f4a", "#a8afb8", root.light) : root.mix("#5a5850", "#e8e2cf", root.light)
                opacity: root.snowy ? 0.7 : 0.55
            }
        }
    }
    Repeater { // the wet road shines: the lit windows and the lamp in it, smeared
        model: root.wet ? 7 : 0
        Rectangle {
            required property int index
            x: index < 6 ? index * root.width / 6 + root.width / 12 - 6 : lamp.x - 4
            y: root.ground + root.height * 0.09
            width: index < 6 ? 12 : 16
            height: root.height - y
            gradient: Gradient {
                GradientStop { position: 0; color: index < 6 ? root.mix("#30c9d4dc", "#90f4c56a", root.lampsOn) : root.mix("#20ffffff", "#c0ffd98a", root.lampsOn) }
                GradientStop { position: 1; color: "transparent" }
            }
        }
    }
    Item { // the street lamp
        id: lamp
        x: root.width * 0.3
        y: root.height * 0.3
        width: 8
        height: root.ground + root.height * 0.06 - y
        Shape { // the glow round the lantern, and its pool on the pavement
            x: -86
            y: -80
            width: 180
            height: 180
            opacity: root.lampsOn
            visible: opacity > 0.01
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillGradient: RadialGradient {
                    centerX: 90; centerY: 90; centerRadius: 90; focalX: 90; focalY: 90
                    GradientStop { position: 0; color: "#70ffd98a" }
                    GradientStop { position: 0.35; color: "#28ffd98a" }
                    GradientStop { position: 1; color: "#00ffd98a" }
                }
                PathAngleArc { centerX: 90; centerY: 90; radiusX: 90; radiusY: 90; sweepAngle: 360 }
            }
        }
        Rectangle {
            x: -40
            y: parent.height - 14
            width: 88
            height: 14
            radius: 7
            color: "#ffd98a"
            opacity: root.lampsOn * 0.35
        }
        Rectangle { // the post
            x: 2
            y: 14
            width: 4
            height: parent.height - 14
            color: root.mix("#1b1b20", "#3c3f44", root.light)
        }
        Rectangle { // its foot
            x: -2
            y: parent.height - 8
            width: 12
            height: 8
            radius: 2
            color: root.mix("#1b1b20", "#3c3f44", root.light)
        }
        Shape { // the lantern on top
            x: -8
            y: -8
            width: 24
            height: 24
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: root.mix("#1b1b20", "#3c3f44", root.light)
                strokeWidth: 2
                joinStyle: ShapePath.RoundJoin
                fillColor: root.mix(root.mix("#3b3a40", "#d8dde0", root.light), "#ffe3a0", root.lampsOn)
                PathSvg { path: "M6 6 L18 6 L20 20 L4 20 Z" }
            }
            ShapePath {
                strokeColor: "transparent"
                fillColor: root.mix("#1b1b20", "#3c3f44", root.light)
                PathSvg { path: "M3 6 L12 0 L21 6 Z M5 20 L19 20 L18 23 L6 23 Z" }
            }
        }
    }
    Drawn {
        visible: root.cart
        name: "cart"
        x: root.width * 0.05
        y: root.ground + root.height * 0.05 - height
        transformOrigin: Item.Bottom
        scale: root.tight
        dim: root.dark * 0.6
        Rectangle { // snow on it
            visible: root.snowy
            x: 30
            y: 3
            width: 56
            height: 5
            radius: 2.5
            color: "#eef2f4"
        }
    }
    Drawn {
        visible: root.board > 0
        name: "board"
        level: root.board
        x: root.width * 0.4
        y: root.ground + root.height * 0.05 - height
        transformOrigin: Item.Bottom
        scale: root.tight
        dim: root.dark * 0.6
    }
    Drawn {
        visible: root.tram > 0
        name: "tram"
        level: root.tram
        x: root.width * 0.88
        y: root.ground + root.height * 0.075 - height
        transformOrigin: Item.Bottom
        scale: root.tight
        dim: root.dark * 0.6
        Rectangle { // snow on it
            visible: root.snowy
            x: 12
            y: 0
            width: 20
            height: 5
            radius: 2.5
            color: "#eef2f4"
        }
    }
    Drawn {
        visible: root.bike
        name: "bike"
        x: root.width * 0.64
        y: root.ground + root.height * 0.05 - height
        transformOrigin: Item.Bottom
        scale: root.tight
        dim: root.dark * 0.6
        Rectangle { // snow on it
            visible: root.snowy
            x: 20
            y: 18
            width: 17
            height: 5
            radius: 2.5
            color: "#eef2f4"
        }
    }

    // ---- the weather ----
    Repeater { // fog, in slow soft banks along the street: a round glow squashed flat
        model: root.kind === "fog" ? 3 : 0
        Shape {
            required property int index
            x: ((root.h(index, 11) + root.drift * (2 + index)) % 1) * root.width * 1.6 - root.width * 0.8
            y: root.height * (0.3 + 0.2 * index) - width / 2 + root.height * 0.15
            width: root.width * 1.2
            height: width
            transform: Scale { origin.y: root.width * 0.6; yScale: 0.4 * root.height / root.width }
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillGradient: RadialGradient {
                    centerX: root.width * 0.6; centerY: root.width * 0.6; centerRadius: root.width * 0.6
                    focalX: root.width * 0.6; focalY: root.width * 0.6
                    GradientStop { position: 0; color: root.mix("#90545964", "#a0eceeec", root.light) }
                    GradientStop { position: 0.6; color: root.mix("#50545964", "#60eceeec", root.light) }
                    GradientStop { position: 1; color: "#00eceeec" }
                }
                PathAngleArc { centerX: root.width * 0.6; centerY: root.width * 0.6; radiusX: root.width * 0.6; radiusY: root.width * 0.6; sweepAngle: 360 }
            }
        }
    }
    Rectangle { // the haze over all of it, in fog
        anchors.fill: parent
        visible: root.kind === "fog"
        color: root.mix("#4a4f58", "#e4e7e6", root.light)
        opacity: 0.35
    }
    Repeater { // the rain, slanting down
        model: ({ drizzle: 26, rain: 64, storm: 96 })[root.kind] ?? 0
        Rectangle {
            required property int index
            readonly property real t: (root.h(index, 12) + root.fall * (0.85 + root.h(index, 13) * 0.3)) % 1
            x: root.h(index, 14) * (root.width + 60) - t * 40
            y: t * (root.height + 30) - 30
            width: 1.3
            height: root.kind === "drizzle" ? 8 : 16
            rotation: 14
            color: root.mix("#8ea2b8", "#e2ebf2", root.light)
            opacity: 0.35 + root.h(index, 15) * 0.3
        }
    }
    Repeater { // the snow, drifting down and sideways
        model: root.snowy ? 70 : 0
        Rectangle {
            required property int index
            readonly property real t: (root.h(index, 16) + root.flutter * (2.4 + root.h(index, 17) * 1.6)) % 1
            x: root.h(index, 18) * root.width + Math.sin((t * 3 + root.h(index, 19)) * Math.PI * 2) * 9
            y: t * (root.height + 10) - 10
            width: 2 + root.h(index, 20) * 3.5
            height: width
            radius: width / 2
            color: "#ffffff"
            opacity: 0.6 + root.h(index, 21) * 0.4
        }
    }
    Shape { // snow banked on the inside of the sill, in the bottom corners
        visible: root.snowy
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillColor: root.mix("#c8d0dc", "#f8fafc", root.light)
            startX: 0; startY: root.height - 16
            PathQuad { x: root.width * 0.18; y: root.height - 3; controlX: root.width * 0.04; controlY: root.height - 4 }
            PathLine { x: root.width * 0.82; y: root.height - 3 }
            PathQuad { x: root.width; y: root.height - 18; controlX: root.width * 0.96; controlY: root.height - 4 }
            PathLine { x: root.width; y: root.height }
            PathLine { x: 0; y: root.height }
        }
    }
    Drift { // autumn leaves blowing past
        kind: "leaf"
        count: root.holidays.includes("halloween") && !root.wet && !root.snowy ? 6 : 0
        s: 1.6
        sway: 14
        fall: root.height / 9
        area: Qt.size(root.width, root.height)
    }
    Drift { // drops running down the glass
        kind: "drop"
        count: root.wet ? 9 : 0
        s: 1.4
        sway: 0
        fall: root.height / 14
        area: Qt.size(root.width, root.height)
    }
    Rectangle { // a storm's flash, now and then
        id: flash
        anchors.fill: parent
        color: "#f4f6ff"
        opacity: 0
        Timer {
            running: root.kind === "storm"
            interval: 6000 + Math.random() * 9000
            repeat: true
            onTriggered: {
                interval = 6000 + Math.random() * 9000;
                bolt.x = root.width * (0.15 + Math.random() * 0.7);
                strike.restart();
            }
        }
        SequentialAnimation {
            id: strike
            NumberAnimation { target: flash; property: "opacity"; to: 0.6; duration: Theme.anim.tap }
            NumberAnimation { target: flash; property: "opacity"; to: 0.12; duration: Theme.anim.tap }
            NumberAnimation { target: flash; property: "opacity"; to: 0.5; duration: Theme.anim.tap }
            NumberAnimation { target: flash; property: "opacity"; to: 0; duration: Theme.anim.slow }
        }
    }
    Shape { // the bolt, in the flash
        id: bolt
        y: 0
        width: 40
        height: root.height * 0.5
        opacity: flash.opacity * 1.6
        visible: opacity > 0.01
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "#ffffff"
            strokeWidth: 2.5
            fillColor: "transparent"
            joinStyle: ShapePath.MiterJoin
            PathSvg { path: `M20 0 L14 ${bolt.height * 0.3} L24 ${bolt.height * 0.38} L12 ${bolt.height * 0.7} L22 ${bolt.height * 0.76} L8 ${bolt.height}` }
        }
    }
    Rectangle { // the glass itself: a faint sheen across it
        anchors.fill: parent
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#00ffffff" }
            GradientStop { position: 0.35; color: "#10ffffff" }
            GradientStop { position: 0.4; color: "#00ffffff" }
            GradientStop { position: 0.7; color: "#00ffffff" }
            GradientStop { position: 0.74; color: "#0cffffff" }
            GradientStop { position: 1; color: "#00ffffff" }
        }
    }
}
