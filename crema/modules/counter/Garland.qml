import QtQuick
import QtQuick.Shapes
import qs.theme

// A string of things hung across the café: a cord sagging in a curve and, along it, pennants, bulbs, hearts,
// eggs, stars, lanterns or lettered flags (kind; text spells one letter a flag). Bulbs and lanterns glow and
// twinkle when lit; everything sways a little. dim darkens it all with the room at night.
Item {
    id: root

    property string kind: "pennant" // pennant, bulb, heart, egg, star, lantern, letter
    property int count: 12
    property real sag: 24
    property var colors: ["#d8553a", "#f0b43c", "#4f9a8a"]
    property string text: "" // the letters, one a flag, for kind letter
    property bool lit: false // bulbs and lanterns glow
    property bool small: false
    property real dim: 0 // 0 .. 1, darker with the room

    readonly property int n: kind === "letter" ? text.length : count
    readonly property real size: small ? 10 : 18

    function dimmed(c: color): color {
        return Qt.rgba(c.r + (0.07 - c.r) * dim, c.g + (0.03 - c.g) * dim, c.b + (0.02 - c.b) * dim, c.a);
    }
    function at(t: real): point {
        return Qt.point(width * t, 4 * sag * t * (1 - t));
    }

    property real sway: 0
    SequentialAnimation on sway {
        loops: Animation.Infinite
        NumberAnimation { to: 1; duration: 2600; easing.type: Easing.InOutSine }
        NumberAnimation { to: -1; duration: 2600; easing.type: Easing.InOutSine }
    }

    Shape { // the cord
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: root.dimmed(root.kind === "bulb" ? "#2e3a2a" : "#6b5a48")
            strokeWidth: root.small ? 1 : 1.5
            fillColor: "transparent"
            startX: 0; startY: 0
            PathQuad { x: root.width; y: 0; controlX: root.width / 2; controlY: root.sag * 2 }
        }
    }
    Repeater {
        model: root.n
        Item {
            id: bit
            required property int index
            readonly property real t: (index + 0.5) / root.n
            readonly property point p: root.at(t)
            readonly property color tone: root.colors[index % root.colors.length]
            readonly property real s: root.size
            x: p.x - s / 2
            y: p.y
            width: s
            height: s * 1.4
            transformOrigin: Item.Top
            rotation: root.sway * (3 + (index % 3)) + (t - 0.5) * -20 * root.sag / Math.max(1, root.width) * 10

            Shape { // pennants and lettered flags
                visible: root.kind === "pennant" || root.kind === "letter"
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeColor: "transparent"
                    fillColor: root.dimmed(bit.tone)
                    PathSvg { path: root.kind === "letter" ? `M0 0 L${bit.s} 0 L${bit.s} ${bit.s * 1.15} L${bit.s / 2} ${bit.s * 1.4} L0 ${bit.s * 1.15} Z` : `M0 0 L${bit.s} 0 L${bit.s / 2} ${bit.s * 1.3} Z` }
                }
                ShapePath { // a fold of shade down one side
                    strokeColor: "transparent"
                    fillColor: "#22000000"
                    PathSvg { path: root.kind === "letter" ? `M${bit.s * 0.75} 0 L${bit.s} 0 L${bit.s} ${bit.s * 1.15} L${bit.s * 0.75} ${bit.s * 1.25} Z` : `M${bit.s * 0.7} 0 L${bit.s} 0 L${bit.s / 2} ${bit.s * 1.3} Z` }
                }
            }
            Text {
                visible: root.kind === "letter"
                anchors.horizontalCenter: parent.horizontalCenter
                y: bit.s * 0.12
                text: root.text[bit.index] ?? ""
                font.family: Theme.display
                font.pixelSize: bit.s * 0.8
                font.weight: Font.Bold
                color: root.dimmed("#fbf4e4")
            }
            Item { // a bulb: a cap, the glass, its glow when lit
                visible: root.kind === "bulb"
                anchors.fill: parent
                property real tw: 1
                SequentialAnimation on tw {
                    running: root.lit && root.kind === "bulb"
                    loops: Animation.Infinite
                    PauseAnimation { duration: 400 + (bit.index * 397) % 1900 }
                    NumberAnimation { to: 0.55; duration: Theme.anim.slow }
                    NumberAnimation { to: 1; duration: Theme.anim.slow }
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: bit.s * 0.3
                    width: bit.s * 1.6
                    height: width
                    radius: width / 2
                    color: bit.tone
                    opacity: root.lit ? 0.22 * parent.tw : 0
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: bit.s * 0.3
                    height: bit.s * 0.25
                    color: root.dimmed("#3a4030")
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: bit.s * 0.22
                    width: bit.s * 0.5
                    height: bit.s * 0.75
                    radius: width / 2
                    color: root.lit ? Qt.lighter(bit.tone, 1 + 0.25 * parent.tw) : root.dimmed(bit.tone)
                }
            }
            Shape { // a heart, an egg, a star
                visible: ["heart", "egg", "star"].includes(root.kind)
                y: bit.s * 0.2
                width: bit.s
                height: bit.s
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeColor: root.kind === "egg" ? root.dimmed("#fbf4e4") : "transparent"
                    strokeWidth: 1.5
                    fillColor: root.dimmed(bit.tone)
                    scale: Qt.size(bit.s / 20, bit.s / 20)
                    PathSvg {
                        path: root.kind === "heart" ? "M10 18 C4 13 0 10 0 6 C0 2 3 0 6 0 C8 0 9 1 10 3 C11 1 12 0 14 0 C17 0 20 2 20 6 C20 10 16 13 10 18 Z"
                            : root.kind === "egg" ? "M10 0 C15 0 18 8 18 13 C18 18 14 20 10 20 C6 20 2 18 2 13 C2 8 5 0 10 0 Z M3 10 L6 8 L10 10 L14 8 L17 10"
                            : "M10 0 L12.4 7 L20 7.3 L14 12 L16.2 19.5 L10 15 L3.8 19.5 L6 12 L0 7.3 L7.6 7 Z"
                    }
                }
            }
            Rectangle { // a string from the cord down to a heart, an egg or a star
                visible: ["heart", "egg", "star"].includes(root.kind)
                anchors.horizontalCenter: parent.horizontalCenter
                width: 1
                height: bit.s * 0.22
                color: root.dimmed("#6b5a48")
            }
            Item { // a paper lantern: a red drum ribbed in gold, a tassel, glowing when lit
                visible: root.kind === "lantern"
                anchors.fill: parent
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: bit.s * 0.25
                    width: bit.s * 2
                    height: width
                    radius: width / 2
                    color: "#ff8a4a"
                    opacity: root.lit ? 0.18 : 0
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: bit.s * 0.15
                    width: bit.s
                    height: bit.s * 0.8
                    radius: bit.s * 0.4
                    color: root.lit ? "#e8402c" : root.dimmed("#c8281e")
                    Repeater {
                        model: 3
                        Rectangle {
                            required property int index
                            x: parent.width * (0.25 + index * 0.25) - 0.5
                            y: 2
                            width: 1
                            height: parent.height - 4
                            color: root.dimmed("#f0c050")
                            opacity: 0.7
                        }
                    }
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: bit.s * 0.95
                    width: 1.5
                    height: bit.s * 0.4
                    color: root.dimmed("#f0c050")
                }
            }
        }
    }
}
