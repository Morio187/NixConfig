import QtQuick
import qs.theme
import qs.components

// A note taped to the back of the counter, in the barista's hand: how the steam wand works, and how long to hold
// it near the top for each foam the tickets ask for (from cold milk; K.steam's rates).
Item {
    id: root

    readonly property color ink: "#3a271a"
    readonly property color soft: "#7a6450"

    width: 272
    height: paper.height
    rotation: -1.5

    Rectangle { // its shadow on the wall
        x: 3
        y: 4
        width: paper.width
        height: paper.height
        radius: 3
        color: "#30000000"
    }
    Rectangle {
        id: paper
        width: root.width
        height: col.implicitHeight + 16
        radius: 3
        gradient: Gradient {
            GradientStop { position: 0; color: "#fbf5e6" }
            GradientStop { position: 1; color: "#efe5cf" }
        }
        Rectangle { // a fold across the corner
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            width: 14
            height: 14
            color: "#e2d6bc"
            radius: 2
        }
        Column {
            id: col
            x: 12
            y: 8
            width: parent.width - 24
            spacing: 2
            Txt {
                display: true
                text: "Steaming"
                font.pixelSize: Theme.size.label
                color: root.ink
                Txt {
                    anchors.left: parent.right
                    anchors.leftMargin: 6
                    anchors.baseline: parent.baseline
                    text: "foam first, then heat"
                    font.pixelSize: Theme.size.small
                    font.italic: true
                    color: root.soft
                }
            }
            Repeater {
                model: ["Tip just under the top: foam, +10° a second",
                    "Deeper: heat only, +16° a second",
                    "Green: 62°, extra hot 70°. Scalds at 76°"]
                Txt {
                    required property string modelData
                    width: col.width
                    wrapMode: Text.WordWrap
                    text: modelData
                    font.pixelSize: Theme.size.small
                    color: root.ink
                }
            }
            Grid { // how long near the top, for each foam
                topPadding: 4
                columns: 4
                columnSpacing: 12
                rowSpacing: 1
                Repeater {
                    model: [["thin", "0.4 s"], ["some", "0.9 s"], ["deep", "2 s"], ["all", "2.9 s"]]
                    Row {
                        required property var modelData
                        spacing: 3
                        Txt {
                            text: modelData[0]
                            font.pixelSize: Theme.size.small
                            color: root.soft
                        }
                        Txt {
                            display: true
                            text: modelData[1]
                            font.pixelSize: Theme.size.small
                            font.weight: Font.DemiBold
                            color: root.ink
                        }
                    }
                }
            }
        }
    }
    Rectangle { // the tape holding it up
        anchors.horizontalCenter: parent.horizontalCenter
        y: -7
        width: 54
        height: 14
        rotation: 3
        color: "#a0f3ead2"
        border.width: 1
        border.color: "#30b8a888"
    }
}
