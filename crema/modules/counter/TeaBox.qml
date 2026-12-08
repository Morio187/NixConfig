import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// The tea chest: a small wooden box, its lid tipped back, three compartments of sachets standing on end: black,
// green, mint. Tap one to drop its bag in the cup (dunk); the one in the cup is picked.
Item {
    id: root

    property string picked: ""
    signal dunk(string kind)

    implicitWidth: row.implicitWidth + 16
    implicitHeight: row.implicitHeight

    // the lid, open behind, a brass plate on it
    Rectangle {
        x: 4
        y: 4
        width: parent.width - 8
        height: 30
        radius: 3
        gradient: Gradient {
            GradientStop { position: 0; color: "#8a5a32" }
            GradientStop { position: 1; color: "#6a4222" }
        }
        border.width: 1
        border.color: "#4a2c14"
        Rectangle {
            anchors.centerIn: parent
            width: 34
            height: 12
            radius: 2
            color: "#c9a25a"
            border.width: 1
            border.color: "#8a6a32"
            Txt {
                anchors.centerIn: parent
                text: "TEA"
                font.pixelSize: 8
                font.weight: Font.Bold
                font.letterSpacing: 1.6
                color: "#4a2c14"
            }
        }
    }
    // the box itself, in front of the sachets' feet
    Rectangle {
        x: 0
        y: 54
        width: parent.width
        height: 40
        radius: 3
        z: 1
        gradient: Gradient {
            GradientStop { position: 0; color: "#b07a44" }
            GradientStop { position: 1; color: "#8a5a32" }
        }
        border.width: 1
        border.color: "#5a3418"
        Repeater { // the grain
            model: 4
            Rectangle {
                required property int index
                x: 6
                y: 8 + index * 8
                width: parent.width - 12
                height: 1
                color: "#22000000"
            }
        }
        Repeater { // the dividers' ends
            model: 2
            Rectangle {
                required property int index
                x: 8 + (index + 1) * (root.width - 16) / 3 - 1
                y: 0
                width: 2
                height: parent.height
                color: "#5a3418"
                opacity: 0.6
            }
        }
    }
    Row {
        id: row
        x: 8
        Repeater {
            model: ["black", "green", "mint"]
            Prop {
                id: slot
                required property string modelData
                readonly property color tone: ({ black: "#6a2a1c", green: "#5e7a2e", mint: "#3e8a6a" })[modelData]
                label: modelData.charAt(0).toUpperCase() + modelData.slice(1)
                picked: root.picked === modelData
                artWidth: 46
                artHeight: 94
                z: 2
                onClicked: root.dunk(modelData)
                Repeater { // the sachets, standing on end, fanned a little
                    model: 4
                    Rectangle {
                        required property int index
                        x: 5 + index * 3
                        y: 22 + index * 4
                        width: 30
                        height: 40
                        radius: 2
                        rotation: (index - 1.5) * 3
                        color: index === 3 ? Qt.lighter(slot.tone, 1.15) : Qt.darker(slot.tone, 1.1 + (3 - index) * 0.08)
                        border.width: 1
                        border.color: Qt.darker(slot.tone, 1.5)
                        Shape { // a leaf printed on the front one
                            visible: index === 3
                            x: 10
                            y: 9
                            width: 10
                            height: 14
                            preferredRendererType: Shape.CurveRenderer
                            ShapePath {
                                fillColor: "#f4ece0"
                                strokeColor: "transparent"
                                startX: 5; startY: 0
                                PathQuad { x: 5; y: 14; controlX: 12; controlY: 6 }
                                PathQuad { x: 5; y: 0; controlX: -2; controlY: 6 }
                            }
                        }
                        Rectangle { // the sealed top edge
                            width: parent.width
                            height: 3
                            radius: 1
                            color: Qt.lighter(parent.color, 1.2)
                        }
                    }
                }
            }
        }
    }
}
