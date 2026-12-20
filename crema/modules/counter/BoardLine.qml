import QtQuick
import qs.theme
import qs.components

// One line on the chalkboard shop: what it is, what it does, how far along, and its price on the right.
// Tap to buy; a price out of reach is chalked faint.
Tap {
    id: root

    property string title
    property string note
    property real progress: 0
    property string progressNote
    property real cost: 0 // 0: bought to the top
    property bool afford: false
    property bool free: false // owned already: tap to use, no price
    property string doneText: "Done"
    property bool bar: true
    property color chalk
    property color chalkSoft
    property color crema

    enabled: cost > 0 || free
    opacity: 1
    tint: false
    implicitHeight: col.implicitHeight + 14

    Rectangle {
        anchors.fill: parent
        radius: 4
        color: root.chalk
        opacity: root.containsMouse && root.afford ? 0.08 : 0
        Behavior on opacity { Anim { duration: Theme.anim.tap } }
    }
    Column {
        id: col
        x: 8
        y: 7
        width: parent.width - 16 - price.width - 12
        spacing: 3
        Txt {
            width: parent.width
            text: root.title
            font.pixelSize: Theme.size.label
            font.weight: Font.Medium
            color: root.chalk
        }
        Txt {
            width: parent.width
            text: root.note
            wrapMode: Text.WordWrap
            font.pixelSize: Theme.size.small
            color: root.chalkSoft
        }
        Row {
            visible: root.bar
            spacing: 8
            Rectangle { // how far to the next milestone, or the top
                anchors.verticalCenter: parent.verticalCenter
                width: 120
                height: 4
                radius: 2
                color: "#4b4845"
                Rectangle {
                    width: parent.width * Math.min(1, root.progress)
                    height: parent.height
                    radius: 2
                    color: root.crema
                    Behavior on width { Anim { duration: Theme.anim.normal } }
                }
            }
            Txt {
                text: root.progressNote
                font.pixelSize: Theme.size.small
                color: root.chalkSoft
            }
        }
    }
    Txt {
        id: price
        anchors.right: parent.right
        anchors.rightMargin: 8
        anchors.verticalCenter: parent.verticalCenter
        display: true
        text: root.free ? "Put up" : root.cost ? root.cost.toLocaleString(Qt.locale(), "f", 0) + " beans" : root.doneText
        font.pixelSize: Theme.size.label
        color: root.free ? root.chalk : !root.cost ? root.chalkSoft : root.afford ? root.crema : root.chalkSoft
        opacity: root.cost && !root.afford ? 0.6 : 1
    }
}
