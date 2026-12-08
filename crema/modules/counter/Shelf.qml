import QtQuick
import QtQuick.Shapes

// The shelf on the café's wall, the decor bought on the board: mugs hung under it and stacked on it, a row of
// books, or trailing plants (bare: no shelf at all). Its plank sits along the bottom.
Item {
    id: root

    visible: kind !== "bare"
    property string kind: "bare"
    property color wood: "#9a6433"
    property color woodDark: "#7a4a24"

    readonly property real plankY: kind === "mugs" ? height - 30 : height - 8

    // the plank and its two brackets
    Rectangle {
        y: root.plankY
        width: parent.width
        height: 8
        radius: 2
        color: root.wood
        Rectangle {
            y: 6
            width: parent.width
            height: 2
            color: root.woodDark
        }
    }
    Repeater {
        model: [24, root.width - 38]
        Shape {
            required property real modelData
            x: modelData
            y: root.plankY + 8
            width: 14
            height: 16
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillColor: "#2a2523"
                PathSvg { path: "M0 0 L14 0 L14 3 C8 4 4 8 3 16 L0 16 Z" }
            }
        }
    }

    // mugs: three stacked on the plank, five on hooks under it
    Repeater {
        model: root.kind === "mugs" ? 8 : 0
        Item {
            required property int index
            readonly property bool hung: index >= 3
            readonly property color tone: ["#f4ede0", "#d8553a", "#4f9a8a", "#f0b43c", "#f4ede0", "#7c5aa8", "#3a3634", "#e8a0a0"][index]
            x: hung ? 14 + (index - 3) * 50 : root.width * 0.55 + index * 6
            y: hung ? root.plankY + 10 : root.plankY - 18 - index * 14 + 0
            width: 24
            height: 18
            rotation: hung ? 0 : 0
            Rectangle { // the hook
                visible: parent.hung
                x: 9
                y: -10
                width: 2
                height: 10
                color: "#6a5a48"
            }
            Rectangle { // the handle
                x: parent.hung ? 14 : 16
                y: 3
                width: 9
                height: 10
                radius: 5
                color: "transparent"
                border.width: 2.5
                border.color: parent.tone
            }
            Rectangle {
                width: 18
                height: 18
                radius: 3
                color: parent.tone
                Rectangle { // the rim's shadow, the glaze's shine
                    width: parent.width
                    height: 3
                    radius: 1.5
                    color: Qt.darker(parent.color, 1.15)
                }
                Rectangle { x: 3; y: 5; width: 3; height: 9; radius: 1.5; color: "#40ffffff" }
            }
        }
    }

    // books: a row of spines, a bookend, one lying flat
    Row {
        visible: root.kind === "books"
        x: 14
        y: root.plankY
        spacing: 1
        Repeater {
            model: 13
            Rectangle {
                required property int index
                readonly property real hh: 28 + (index * 37 % 17)
                anchors.bottom: parent.bottom
                width: 9 + index * 5 % 6
                height: hh
                radius: 1
                color: ["#7a2e2a", "#2f4a6a", "#3b5a3a", "#c9a25a", "#5b3f6b", "#a85a3a", "#2a2a3a"][index % 7]
                Rectangle { y: 5; width: parent.width; height: 2; color: "#50f0d090" } // the gilt bands
                Rectangle { y: parent.hh - 8; width: parent.width; height: 2; color: "#50f0d090" }
            }
        }
        Rectangle { // the bookend
            anchors.bottom: parent.bottom
            width: 6
            height: 26
            color: "#5a5a5a"
        }
    }
    Rectangle {
        visible: root.kind === "books"
        x: root.width - 86
        y: root.plankY - 10
        width: 54
        height: 10
        radius: 1
        color: "#4f9a8a"
        Rectangle { x: 2; y: 2; width: parent.width - 4; height: 2; color: "#e8e0d0" }
    }

    // hanging: two pots with vines trailing down past the plank
    Repeater {
        model: root.kind === "hanging" ? 3 : 0
        Item {
            id: pot
            required property int index
            x: 20 + index * 86
            y: root.plankY - 24
            width: 40
            height: 24 + 70
            Rectangle { x: 6; width: 28; height: 24; radius: 3; color: ["#b5653a", "#e8e0d0", "#4f6a8a"][pot.index] }
            Repeater { // the vines, each a line of leaves swaying slowly
                model: 3
                Item {
                    id: vine
                    required property int index
                    readonly property int leaves: 4 + (index + pot.index) % 3
                    x: 8 + index * 10
                    y: 18
                    width: 10
                    height: leaves * 12
                    transformOrigin: Item.Top
                    SequentialAnimation on rotation {
                        loops: Animation.Infinite
                        NumberAnimation { to: 3; duration: 3000 + vine.index * 500; easing.type: Easing.InOutSine }
                        NumberAnimation { to: -3; duration: 3000 + vine.index * 500; easing.type: Easing.InOutSine }
                    }
                    Rectangle { x: 4.5; width: 1; height: parent.height; color: "#4a6a2a" }
                    Repeater {
                        model: vine.leaves
                        Rectangle {
                            required property int index
                            x: index % 2 ? 5 : -1
                            y: 6 + index * 12
                            width: 7
                            height: 5
                            radius: 2.5
                            rotation: index % 2 ? 30 : -30
                            color: index % 3 ? "#5d7a3a" : "#76964a"
                        }
                    }
                }
            }
        }
    }
}
