import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import qs.services

// The café window on the desktop wall: a cream-painted frame with four panes and a sill, Berlin's
// sky behind the glass (Weather), the temperature beside it. Drawn in code and still: it changes
// when the weather does. Fixed colours like any real object; the text is milk like the clock.
Item {
    id: root

    required property color milk
    required property color foam

    readonly property string kind: Weather.kind
    readonly property bool day: Weather.day
    readonly property bool wet: ["drizzle", "rain", "storm"].includes(kind)
    readonly property bool open: kind === "clear" || kind === "partly" // sun, or moon and stars
    readonly property color paint: "#ece0cb"
    readonly property color shade: "#b9a78b"

    readonly property var sky: day ? ({
            clear: ["#6f9fc4", "#c3d9e6"], partly: ["#7fa4c0", "#c8d8e0"], cloudy: ["#9ea8af", "#c9cdcd"],
            fog: ["#aab1b3", "#d3d5d1"], drizzle: ["#7d8a93", "#adb5b9"], rain: ["#6c7881", "#9ba4aa"],
            storm: ["#4c545c", "#78818a"], snow: ["#a7b2ba", "#dde2e4"]
        })[kind] : ({
            clear: ["#111a2c", "#2b3552"], partly: ["#141c2c", "#2e3649"], storm: ["#101317", "#2a2f36"],
            snow: ["#262c36", "#4a525c"]
        })[kind] ?? ["#1b2026", "#353c45"]
    readonly property color cloud: day ? ({ partly: "#f4f6f6", cloudy: "#e2e5e6", fog: "#e2e5e6", snow: "#e8ebec", storm: "#8e969c" })[kind] ?? "#c3c9cd"
        : kind === "storm" ? "#383e46" : "#4b535d"
    readonly property var clouds: kind === "clear" || kind === "fog" ? []
        : kind === "partly" ? [[64, 34, 1]]
        : [[-12, 10, 1.25], [76, 20, 1.05], [22, 40, 0.85]]

    // A pseudo-random but fixed scatter, so rain and snow keep their places between redraws.
    function rnd(i: int, k: int): real {
        const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
        return v - Math.floor(v);
    }

    implicitWidth: frame.width + 18 + words.width
    implicitHeight: frame.height + 10

    Item {
        id: frame
        width: 172
        height: 128

        // The sky behind the glass.
        Item {
            id: glass
            x: 9
            y: 9
            width: parent.width - 18
            height: parent.height - 18
            clip: true

            Rectangle {
                anchors.fill: parent
                gradient: Gradient {
                    GradientStop { position: 0; color: root.sky[0] }
                    GradientStop { position: 1; color: root.sky[1] }
                }
            }

            // The sun with a soft halo, or the moon and a few stars.
            Rectangle {
                visible: root.open && root.day
                x: 98; y: 4; width: 46; height: 46; radius: 23
                color: "#59fff8e6" // a warm white glow, not yellow: yellow on blue turns grey
                Rectangle { anchors.centerIn: parent; width: 30; height: 30; radius: 15; color: "#f8d97e" }
            }
            Shape {
                visible: root.open && !root.day
                x: 108; y: 12
                preferredRendererType: Shape.CurveRenderer
                ShapePath { // a waxing crescent: the outer edge, then the shadow's edge back
                    strokeWidth: -1
                    fillColor: "#eee4c8"
                    startX: 11; startY: 0
                    PathArc { x: 11; y: 22; radiusX: 11; radiusY: 11 }
                    PathArc { x: 11; y: 0; radiusX: 7; radiusY: 11; direction: PathArc.Counterclockwise }
                }
            }
            Repeater {
                model: root.open && !root.day ? 7 : 0
                Rectangle {
                    required property int index
                    x: 6 + root.rnd(index, 1) * 92
                    y: 4 + root.rnd(index, 2) * 50
                    width: index % 3 ? 2 : 3
                    height: width
                    radius: width / 2
                    color: "#e8e2d0"
                    opacity: 0.6 + 0.4 * root.rnd(index, 3)
                }
            }

            // Clouds: a flat base with three puffs, scaled.
            Repeater {
                model: root.clouds
                Item {
                    required property var modelData
                    x: modelData[0]
                    y: modelData[1]
                    scale: modelData[2]
                    transformOrigin: Item.TopLeft
                    width: 70
                    height: 30
                    Rectangle { x: 4; y: 14; width: 62; height: 16; radius: 8; color: root.cloud }
                    Rectangle { x: 10; y: 5; width: 22; height: 22; radius: 11; color: root.cloud }
                    Rectangle { x: 25; y: 0; width: 28; height: 28; radius: 14; color: root.cloud }
                    Rectangle { x: 45; y: 8; width: 18; height: 18; radius: 9; color: root.cloud }
                }
            }

            // Fog lies in bands.
            Repeater {
                model: root.kind === "fog" ? [30, 52, 74] : []
                Rectangle {
                    required property int modelData
                    required property int index
                    x: index % 2 ? -10 : 12
                    y: modelData
                    width: glass.width
                    height: 12
                    radius: 6
                    color: "#eef0ee"
                    opacity: 0.55
                }
            }

            // Rain falls in slanted streaks; snow in flakes.
            Shape {
                anchors.fill: parent
                visible: root.wet
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeColor: root.day ? "#b3eef2f4" : "#80aeb8c2"
                    strokeWidth: 1.2
                    fillColor: "transparent"
                    capStyle: ShapePath.RoundCap
                    PathSvg {
                        path: {
                            let p = "";
                            const n = root.kind === "drizzle" ? 16 : 30, len = root.kind === "drizzle" ? 5 : 10;
                            for (let i = 0; i < n; i++) {
                                const x = root.rnd(i, 4) * (glass.width + 10), y = 34 + root.rnd(i, 5) * (glass.height - 34);
                                p += `M${x} ${y}l${-len * 0.3} ${len}`;
                            }
                            return p;
                        }
                    }
                }
            }
            Repeater {
                model: root.kind === "snow" ? 26 : 0
                Rectangle {
                    required property int index
                    x: root.rnd(index, 6) * glass.width
                    y: 30 + root.rnd(index, 7) * (glass.height - 30)
                    width: 2 + Math.round(root.rnd(index, 8) * 2)
                    height: width
                    radius: width / 2
                    color: "#f8f8f6"
                }
            }
            Shape { // the storm's bolt
                visible: root.kind === "storm"
                x: 92; y: 36
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeWidth: -1
                    fillColor: "#f2d36b"
                    PathSvg { path: "M10 0 L0 20 L8 20 L3 36 L18 14 L10 14 L16 0 Z" }
                }
            }

            // Drops on the glass when it is wet.
            Repeater {
                model: root.wet ? 9 : 0
                Rectangle {
                    required property int index
                    x: 4 + root.rnd(index, 9) * (glass.width - 10)
                    y: 4 + root.rnd(index, 10) * (glass.height - 10)
                    width: 3 + Math.round(root.rnd(index, 11) * 3)
                    height: width + 1
                    radius: width / 2
                    color: "#33ffffff"
                    border.width: 1
                    border.color: "#4dffffff"
                }
            }

            // The glass: a faint diagonal sheen, and the frame's shadow along the top.
            Rectangle {
                x: 34; y: -40
                width: 16; height: 200
                rotation: 32
                color: "#ffffff"
                opacity: 0.09
            }
            Rectangle {
                width: parent.width
                height: 6
                gradient: Gradient {
                    GradientStop { position: 0; color: "#40000000" }
                    GradientStop { position: 1; color: "transparent" }
                }
            }
        }

        // The painted frame: the outside, a cross of glazing bars, and the sill.
        Rectangle {
            anchors.fill: parent
            radius: 3
            color: "transparent"
            border.width: 9
            border.color: root.paint
        }
        Rectangle {
            x: glass.x - 1; y: glass.y - 1
            width: glass.width + 2; height: glass.height + 2
            color: "transparent"
            border.width: 1
            border.color: root.shade
        }
        Rectangle { x: (parent.width - width) / 2; y: 0; width: 5; height: parent.height; color: root.paint }
        Rectangle { x: 0; y: glass.y + (glass.height - height) / 2; width: parent.width; height: 5; color: root.paint }
        Rectangle {
            x: -8; y: parent.height - 2
            width: parent.width + 16; height: 12
            radius: 2
            color: root.paint
            Rectangle { y: parent.height - 3; width: parent.width; height: 3; radius: 2; color: root.shade }
        }
    }

    Column {
        id: words
        x: frame.width + 18
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 2

        Txt {
            text: Math.round(Weather.temp) + "°"
            display: true
            color: root.milk
            font.pixelSize: Theme.size.huge
            font.weight: Font.Medium
            elide: Text.ElideNone
        }
        Txt {
            text: Weather.label + " · Berlin"
            color: root.foam
            font.pixelSize: Theme.size.label
            font.weight: Font.Medium
            elide: Text.ElideNone
        }
    }
}
