import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import qs.theme
import qs.components

// One line on a control-centre page, set like a café menu: the name, a dotted leader, then the
// details at the end where a menu prints the price. current = the one in use (roast icon, medium name).
Tap {
    id: root

    property string icon // leading Material symbol; "" keeps the slot empty so names stay aligned
    property string title
    property string sub
    property bool current: false
    property bool alert: false // sub in cherry
    property int subLines: 1 // how many lines sub may take; the row grows with them
    default property alias trailing: end.data

    Layout.fillWidth: true
    implicitHeight: sub !== "" ? 44 + (under.lineCount - 1) * Math.ceil(under.contentHeight / under.lineCount) : 34

    RowLayout {
        anchors.fill: parent
        anchors.leftMargin: 6
        anchors.rightMargin: 8
        spacing: 8

        Item {
            Layout.preferredWidth: 22
            Layout.preferredHeight: 22

            MIcon {
                anchors.centerIn: parent
                visible: root.icon !== ""
                icon: root.icon
                size: 20
                fill: root.current ? 1 : 0
                color: root.current ? Theme.c.accent : Theme.c.ink
            }
        }

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 0

            // name, leader, details: placed by hand, since a layout squeezes the name to make room for the dots
            Item {
                Layout.fillWidth: true
                implicitHeight: Math.max(name.implicitHeight, end.implicitHeight)

                TextMetrics {
                    id: natural
                    font: name.font
                    text: root.title
                }
                Txt {
                    id: name
                    anchors.verticalCenter: parent.verticalCenter
                    width: Math.min(Math.ceil(natural.advanceWidth) + 1, parent.width - end.width - 16)
                    text: root.title
                    font.weight: root.current ? Font.Medium : Font.Normal
                }
                // the dotted leader, sitting on the name's baseline
                Shape {
                    id: leader
                    x: name.width + 6
                    y: name.y
                    width: Math.max(0, end.x - 6 - x)
                    height: name.height
                    preferredRendererType: Shape.CurveRenderer

                    ShapePath {
                        strokeColor: Theme.c.inkFaint
                        strokeWidth: 1.4
                        strokeStyle: ShapePath.DashLine
                        dashPattern: [0.01, 3]
                        capStyle: ShapePath.RoundCap
                        fillColor: "transparent"
                        startX: 2
                        startY: name.baselineOffset
                        PathLine { x: Math.max(2, leader.width - 2); y: name.baselineOffset }
                    }
                }
                Row {
                    id: end
                    anchors.right: parent.right
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 4
                }
            }
            Txt {
                id: under
                Layout.fillWidth: true
                wrapMode: root.subLines > 1 ? Text.WordWrap : Text.NoWrap
                maximumLineCount: root.subLines
                visible: root.sub !== ""
                text: root.sub
                color: root.alert ? Theme.c.cherry : Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
        }
    }
}
