import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.services
import qs.components

// The cat's place, the room behind it: a café wall with a big window, and a plank floor with a rug.
// Outside the window, hills under the real sky: day or night and the weather from Weather.qml.
// It only paints; floorY is where the cat and its things stand, sunX where the sun falls on the floor, holeX the
// mouse hole in the skirting. thunder fires with each flash of a storm.
Item {
    id: root

    property bool lamp: true // the lamp by the wall (Lamp.qml); off after dark, the room goes dim
    signal thunder

    readonly property real floorY: Math.round(height * 0.76)
    readonly property real holeX: width * 0.05
    readonly property real sillY: pane.y + pane.height + 10 // the window sill's top, and the glass's span
    readonly property real paneX: pane.x
    readonly property real paneW: pane.width
    readonly property int month: new Date().getMonth()
    // an hour after the rain, with the sky clearing: a rainbow
    readonly property bool rainbow: day && Weather.ok && !wet && !["fog", "snow"].includes(kind) && Date.now() - Weather.wetAt < 3600000
    // the rug changes with the season: winter berry, spring sage, summer sea, autumn pumpkin
    readonly property var rug: month === 11 || month < 2 ? ["#9e2f36", "#f1e6d4"] : month < 5 ? ["#7d9a6a", "#efe2b8"] : month < 8 ? ["#4f86a8", "#f3dcb4"] : ["#c0652b", "#e8c890"]
    readonly property color rugColor: rug[0]
    // the sun through the window: a patch on the floor that slides from right to left as the day goes
    readonly property bool sunny: day && Weather.ok && ["clear", "partly"].includes(kind)
    property real hour: new Date().getHours() + new Date().getMinutes() / 60
    Timer {
        running: root.visible
        interval: 60000
        repeat: true
        onTriggered: root.hour = new Date().getHours() + new Date().getMinutes() / 60
    }
    readonly property real sunX: pane.x + pane.width * (0.85 - 0.7 * Math.max(0, Math.min(1, (hour - 7) / 12)))
    readonly property string kind: Weather.ok ? Weather.kind : "clear"
    readonly property bool day: !Weather.ok || Weather.day
    readonly property bool wet: ["drizzle", "rain", "storm"].includes(kind)
    readonly property bool grey: ["cloudy", "fog", "drizzle", "rain", "snow", "storm"].includes(kind)
    // the room keeps its own wood and plaster, warm in the day and lamp-lit at night, like the order board
    readonly property color wall: day ? "#e9d9c0" : "#3b2a20"
    readonly property color wood: day ? "#9a6433" : "#5c3a20"
    readonly property color woodDark: day ? "#7a4a24" : "#3e2715"

    // ---- the wall ----
    Rectangle {
        width: parent.width
        height: root.floorY
        color: root.wall
    }
    Rectangle { // wainscot, below the window
        y: root.floorY - root.height * 0.13
        width: parent.width
        height: root.height * 0.13
        color: root.woodDark
        opacity: 0.55
    }

    // ---- the window ----
    Item {
        id: pane
        x: parent.width * 0.2
        y: parent.height * 0.09
        width: parent.width * 0.6
        height: root.floorY - root.height * 0.13 - y - 22
        clip: true

        Rectangle { // the sky
            anchors.fill: parent
            gradient: Gradient {
                GradientStop { position: 0; color: root.day ? (root.grey ? "#9aa7ad" : "#7fb3d8") : (root.grey ? "#232a33" : "#141c33") }
                GradientStop { position: 1; color: root.day ? (root.grey ? "#c9cfcf" : "#f3dcb4") : (root.grey ? "#3a3d44" : "#3a2f4a") }
            }
        }
        Rectangle { // the sun or the moon
            visible: !root.grey
            x: parent.width * 0.72
            y: parent.height * 0.14
            width: parent.height * 0.16
            height: width
            radius: width / 2
            color: root.day ? "#fff0c0" : "#e9e4d4"
        }
        Repeater { // stars on a clear night
            model: root.day || root.grey ? 0 : 24
            Rectangle {
                required property int index
                x: (index * 137.5 % 100) / 100 * pane.width
                y: (index * 61.8 % 100) / 100 * pane.height * 0.45
                width: 2
                height: 2
                radius: 1
                color: "#f4eedc"
                opacity: 0.5 + (index % 3) * 0.2
            }
        }
        Repeater { // clouds
            model: root.kind === "partly" ? 2 : root.grey ? 5 : 0
            Rectangle {
                required property int index
                x: (index * 0.23 + 0.04) * pane.width
                y: pane.height * (0.08 + (index % 2) * 0.12)
                width: pane.width * 0.24
                height: pane.height * 0.09
                radius: height / 2
                color: root.day ? "#f4f1ea" : "#59606b"
                opacity: 0.85
            }
        }
        Repeater { // a rainbow over the hills, after the rain
            model: root.rainbow ? ["#e05a4f", "#ef9a3c", "#f2d04b", "#6fb36a", "#4f8fd0", "#8a6cc8"] : []
            Shape {
                required property string modelData
                required property int index
                readonly property real r: pane.width * 0.42 - index * 7
                anchors.fill: parent
                opacity: 0.55
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    fillColor: "transparent"
                    strokeColor: modelData
                    strokeWidth: 7
                    capStyle: ShapePath.FlatCap
                    PathSvg { path: `M ${pane.width * 0.45 - r} ${pane.height * 0.75} A ${r} ${r * 0.8} 0 0 1 ${pane.width * 0.45 + r} ${pane.height * 0.75}` }
                }
            }
        }
        Shape { // two hills, the far one paler
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: -1
                fillColor: root.day ? "#8fa86a" : "#2c3a2a"
                startX: 0; startY: pane.height * 0.62
                PathQuad { x: pane.width * 0.55; y: pane.height * 0.58; controlX: pane.width * 0.3; controlY: pane.height * 0.42 }
                PathQuad { x: pane.width; y: pane.height * 0.55; controlX: pane.width * 0.8; controlY: pane.height * 0.7 }
                PathLine { x: pane.width; y: pane.height }
                PathLine { x: 0; y: pane.height }
            }
            ShapePath {
                strokeWidth: -1
                fillColor: root.day ? "#5f7f43" : "#1d2a1c"
                startX: 0; startY: pane.height * 0.8
                PathQuad { x: pane.width * 0.6; y: pane.height * 0.78; controlX: pane.width * 0.25; controlY: pane.height * 0.62 }
                PathQuad { x: pane.width; y: pane.height * 0.72; controlX: pane.width * 0.85; controlY: pane.height * 0.86 }
                PathLine { x: pane.width; y: pane.height }
                PathLine { x: 0; y: pane.height }
            }
        }
        Rectangle { // snow lying on the hills
            visible: root.kind === "snow"
            y: pane.height * 0.82
            width: pane.width
            height: pane.height * 0.18
            color: "#eef2f4"
            opacity: 0.85
        }
        Rectangle { // fog
            anchors.fill: parent
            visible: root.kind === "fog"
            color: root.day ? "#e8ebea" : "#5a5f66"
            opacity: 0.55
        }
        Repeater { // rain streaks or snowflakes, set on the glass; still, like the bar's beads
            model: root.wet || root.kind === "snow" ? 60 : 0
            Rectangle {
                required property int index
                readonly property bool snow: root.kind === "snow"
                x: (index * 97.3 % 100) / 100 * pane.width
                y: (index * 38.2 % 100) / 100 * pane.height
                width: snow ? 5 : 2
                height: snow ? 5 : 14
                radius: snow ? 2.5 : 1
                rotation: snow ? 0 : 12
                color: snow ? "#ffffff" : "#d8e4ec"
                opacity: snow ? 0.9 : 0.45
            }
        }
        Drift { // autumn leaves, falling past
            kind: "leaf"
            count: root.month >= 8 && root.month <= 10 ? 7 : 0
            s: root.height / 60
            sway: 14
            fall: pane.height / 9
            area: Qt.size(pane.width, pane.height)
        }
        Drift { // drops running down the glass
            kind: "drop"
            count: root.wet ? 5 : 0
            s: root.height / 110
            sway: 0
            fall: pane.height / 14
            area: Qt.size(pane.width, pane.height)
        }
        Rectangle { // a flash now and then in a storm
            id: flash
            anchors.fill: parent
            color: "#ffffff"
            opacity: 0
            Timer {
                running: root.kind === "storm" && root.visible
                interval: 7000 + Math.random() * 9000
                repeat: true
                onTriggered: {
                    interval = 7000 + Math.random() * 9000;
                    bolt.restart();
                    root.thunder();
                }
            }
            SequentialAnimation {
                id: bolt
                NumberAnimation { target: flash; property: "opacity"; to: 0.55; duration: Theme.anim.fast }
                NumberAnimation { target: flash; property: "opacity"; to: 0; duration: Theme.anim.slow }
            }
        }
    }
    // the frame: wood round the glass, a cross of glazing bars and a deep sill
    Rectangle {
        x: pane.x - 14
        y: pane.y - 14
        width: pane.width + 28
        height: pane.height + 28
        color: "transparent"
        border.width: 14
        border.color: root.wood
        radius: 3
    }
    Rectangle { x: pane.x + pane.width / 2 - 5; y: pane.y; width: 10; height: pane.height; color: root.wood }
    Rectangle { x: pane.x; y: pane.y + pane.height * 0.45 - 5; width: pane.width; height: 10; color: root.wood }
    Rectangle { // the sill
        x: pane.x - 34
        y: pane.y + pane.height + 10
        width: pane.width + 68
        height: 16
        radius: 3
        color: root.woodDark
    }

    // ---- the floor ----
    Rectangle {
        y: root.floorY
        width: parent.width
        height: parent.height - root.floorY
        color: root.wood
    }
    Repeater { // plank seams, closer together toward the wall
        model: 6
        Rectangle {
            required property int index
            y: root.floorY + (root.height - root.floorY) * Math.pow(index / 6, 1.4)
            width: root.width
            height: 2
            color: root.woodDark
            opacity: 0.6
        }
    }
    Rectangle { // skirting
        y: root.floorY - 6
        width: parent.width
        height: 8
        color: root.woodDark
    }
    Shape { // the mouse hole, an arch in the skirting
        x: root.holeX - width / 2
        y: root.floorY - height + 2
        width: root.height * 0.034
        height: root.height * 0.04
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillColor: "#1e140e"
            PathSvg {
                readonly property real w: root.height * 0.034
                readonly property real h: root.height * 0.04
                path: `M 0 ${h} L 0 ${w / 2} A ${w / 2} ${w / 2} 0 0 1 ${w} ${w / 2} L ${w} ${h} Z`
            }
        }
    }
    Shape { // a sun patch on the floor, the window's light, its cross of bars in it
        visible: root.sunny
        anchors.fill: parent
        opacity: 0.3
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            id: patch
            strokeWidth: -1
            fillColor: "#fff3c8"
            readonly property real w: pane.width * 0.32
            readonly property real top: root.floorY + 4
            readonly property real low: root.floorY + (root.height - root.floorY) * 0.75
            PathSvg { path: `M ${root.sunX - patch.w / 2} ${patch.top} L ${root.sunX + patch.w / 2} ${patch.top} L ${root.sunX + patch.w * 0.7} ${patch.low} L ${root.sunX - patch.w * 0.7} ${patch.low} Z` }
        }
    }
    Rectangle { // the rug the cat comes home to
        x: parent.width * 0.3
        y: root.floorY + (root.height - root.floorY) * 0.22
        width: parent.width * 0.4
        height: (root.height - root.floorY) * 0.5
        radius: height / 2
        color: root.rugColor
        opacity: 0.8
        border.width: 6
        border.color: root.rug[1]
    }
    Rectangle { // the lamp off after dark: the room goes dim
        anchors.fill: parent
        color: "#0c0806"
        opacity: !root.day && !root.lamp ? 0.4 : 0
        Behavior on opacity { Anim { duration: Theme.anim.slow } }
    }
}
