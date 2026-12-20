import QtQuick
import qs.theme
import qs.components

// A filter in the club: a tin's or a tier's colour, its name and how many are won.
Tap {
    id: chip
    property string text
    property string dot
    property string count
    property bool on: false
    implicitWidth: row.implicitWidth + 18
    implicitHeight: 26
    Rectangle {
        anchors.fill: parent
        z: -2
        radius: Theme.r(height / 2)
        color: chip.on ? Theme.c.raised : "transparent"
        border.width: 1
        border.color: chip.on ? Theme.c.accent : Theme.c.raised
    }
    Row {
        id: row
        anchors.centerIn: parent
        spacing: 5
        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            visible: chip.dot !== ""
            width: 7
            height: 7
            radius: Theme.r(3.5)
            color: chip.dot || "transparent"
        }
        Item { // as wide as the bold name, so picking a chip never shifts the ones after it
            width: bold.implicitWidth
            height: bold.implicitHeight
            Txt {
                id: bold
                visible: false
                text: chip.text
                font.pixelSize: Theme.size.small
                font.weight: Font.DemiBold
            }
            Txt {
                anchors.centerIn: parent
                text: chip.text
                font.pixelSize: Theme.size.small
                font.weight: chip.on ? Font.DemiBold : Font.Normal
            }
        }
        Txt {
            visible: chip.count !== ""
            text: chip.count
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
            font.features: { "tnum": 1 }
        }
    }
}
