import QtQuick
import QtQuick.Shapes

// A house across the street from the café: its own roof (pitched, flat or stepped, by n), two rows of windows
// lit warm after dark (one with a cat on the sill), a door, a chimney smoking on cold or dark days, snow on the
// roof when it snows. Street lines six of them up.
Item {
    id: root

    property int n: 0
    property real light: 1
    property real lampsOn: 0
    property real grey: 0
    property bool snowy: false
    property color wall: "#d9b49a"
    property color night: "#3b3243"
    property real flutter: 0 // Street's slow clock, for the smoke

    readonly property int roofKind: [0, 1, 2, 0, 2, 1][n % 6] // pitched, flat, stepped
    readonly property color face: mix(mix(night, wall, light), "#a7a6a4", grey * 0.3 * light)
    readonly property color roof: mix(mix("#241e26", ["#7c4a3a", "#5d5a5e", "#6a4a3a"][roofKind], light), "#7a7a7a", grey * 0.2)
    readonly property color trim: mix("#2a2430", "#f1e9dc", light)
    readonly property real doorH: Math.min(height * 0.24, width * 0.26 * 1.8)
    // two rows of windows that end above the door, however short the house
    readonly property real winH: Math.max(8, Math.min(width * 0.24 * 1.3, (height - 20 - doorH - 14) / 2))

    function mix(a: color, b: color, t: real): color {
        return Qt.rgba(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t, 1);
    }
    // whether a window is lit tonight: most are, a few stay dark
    function lit(i: int): bool {
        return (n * 7 + i * 3) % 5 !== 0;
    }

    Rectangle { // the face
        y: 14
        width: parent.width
        height: parent.height - 14
        color: root.face
    }
    Shape { // the roof
        width: parent.width
        height: 16
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillColor: root.roof
            PathSvg {
                path: root.roofKind === 0 ? `M-4 16 L${root.width / 2} 0 L${root.width + 4} 16 Z`
                    : root.roofKind === 1 ? `M-3 10 L${root.width + 3} 10 L${root.width + 3} 16 L-3 16 Z`
                    : `M0 16 L0 6 L${root.width * 0.3} 6 L${root.width * 0.3} 0 L${root.width * 0.7} 0 L${root.width * 0.7} 6 L${root.width} 6 L${root.width} 16 Z`
            }
        }
        ShapePath { // snow along it
            strokeColor: root.snowy ? root.mix("#b8c2d2", "#ffffff", root.light) : "transparent"
            strokeWidth: 3
            capStyle: ShapePath.RoundCap
            fillColor: "transparent"
            PathSvg {
                path: root.roofKind === 0 ? `M-3 15 L${root.width / 2} 1 L${root.width + 3} 15`
                    : root.roofKind === 1 ? `M-2 10 L${root.width + 2} 10`
                    : `M1 6 L${root.width * 0.3} 6 M${root.width * 0.3} 1 L${root.width * 0.7} 1 M${root.width * 0.7} 6 L${root.width - 1} 6`
            }
        }
    }
    Rectangle { // the chimney
        id: chimney
        x: root.width * 0.72
        y: root.roofKind === 0 ? 0 : -6
        width: 8
        height: 14
        color: root.mix("#2c2229", "#8a4f3c", root.light)
        Rectangle {
            visible: root.snowy
            y: -2
            width: 8
            height: 3
            radius: 1.5
            color: "#f4f6f8"
        }
    }
    Repeater { // its smoke, curling up
        model: root.snowy || root.light < 0.5 || root.grey > 0.4 ? 4 : 0
        Rectangle {
            required property int index
            readonly property real t: (root.flutter * 60 + index / 4 + root.n * 0.13) % 1
            x: chimney.x + 4 - width / 2 + Math.sin(t * Math.PI * 2) * 4 + t * 10
            y: chimney.y - 4 - t * 34
            width: 5 + t * 10
            height: width
            radius: width / 2
            color: root.mix("#5a5766", "#e6e2dc", root.light)
            opacity: 0.5 * (1 - t)
        }
    }

    // ---- the windows, two rows ----
    Grid {
        x: (root.width - width) / 2
        y: 20
        columns: 2
        columnSpacing: root.width * 0.14
        rowSpacing: 6
        Repeater {
            model: 4
            Rectangle {
                id: win
                required property int index
                readonly property bool on: root.lit(index)
                width: root.winH / 1.3
                height: root.winH
                color: root.mix(root.mix("#1c2030", "#8fb3c8", root.light), root.mix("#2a2330", "#f2c46a", on ? 1 : 0), root.lampsOn * 0.95)
                border.width: 2
                border.color: root.trim
                Rectangle { // the light's falloff, warm at the top of the window
                    anchors.fill: parent
                    anchors.margins: 2
                    opacity: win.on ? root.lampsOn * 0.6 : 0
                    gradient: Gradient {
                        GradientStop { position: 0; color: "#fff0c0" }
                        GradientStop { position: 1; color: "transparent" }
                    }
                }
                Rectangle { // the cross bar
                    x: parent.width / 2 - 1
                    width: 2
                    height: parent.height
                    color: root.trim
                }
                Shape { // a cat on one sill, in silhouette after dark
                    visible: win.index === 2 && root.n % 3 === 1
                    x: 3
                    y: parent.height - 9
                    width: 10
                    height: 9
                    preferredRendererType: Shape.CurveRenderer
                    ShapePath {
                        strokeColor: "transparent"
                        fillColor: root.mix("#4a3d36", "#1c1418", root.lampsOn)
                        PathSvg { path: "M1 9 C0 5 2 3 3 3 L3 0 L4.5 2 L6 2 L7.5 0 L7.5 3 C9 4 10 6 9 9 Z" }
                    }
                }
                Rectangle { // the sill
                    x: -2
                    y: parent.height
                    width: parent.width + 4
                    height: 2
                    color: root.snowy ? "#f4f6f8" : root.trim
                }
            }
        }
    }
    Rectangle { // the door
        x: root.n % 2 ? root.width * 0.12 : root.width * 0.6
        y: root.height - height
        width: root.width * 0.26
        height: root.doorH
        radius: 2
        color: root.mix("#1e1820", ["#3f5d6a", "#7a2e2a", "#3b5a3a", "#5b3f6b", "#2f4a6a", "#7a5a2a"][root.n % 6], root.light)
        Rectangle { // the fanlight
            anchors.horizontalCenter: parent.horizontalCenter
            y: 2
            width: parent.width - 4
            height: 4
            color: root.mix("#33303a", "#f2c46a", root.lampsOn)
        }
    }
}
