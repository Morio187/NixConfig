import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// one menu line: label, leader, value
Item {
    id: d
    property string label
    property string value
    property color valueColor: Theme.c.ink
    width: parent?.width ?? 0
    height: 23
    Txt {
        id: l
        anchors.verticalCenter: parent.verticalCenter
        width: Math.min(implicitWidth, d.width * 0.5)
        text: d.label
    }
    MenuLeader {
        x: l.width + 6
        y: d.height / 2 + 4
        width: Math.max(0, v.x - 6 - x)
    }
    Txt {
        id: v
        anchors.right: parent.right
        anchors.verticalCenter: parent.verticalCenter
        width: Math.min(implicitWidth, d.width - l.width - 24)
        horizontalAlignment: Text.AlignRight
        text: d.value
        color: d.valueColor
    }
}
