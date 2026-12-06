import QtQuick
import qs.theme

// A café tin in its colour: a can with a lid and a label band.
Item {
    property color tint
    width: 46
    height: 54
    Rectangle { // the can
        y: 8
        width: parent.width
        height: parent.height - 8
        radius: 6
        color: parent.tint
        Rectangle { // the label
            y: parent.height * 0.34
            width: parent.width
            height: parent.height * 0.3
            color: Qt.lighter(parent.color, 1.35)
            opacity: 0.9
        }
    }
    Rectangle { // the lid
        x: -3
        width: parent.width + 6
        height: 12
        radius: 4
        color: Qt.darker(parent.tint, 1.2)
    }
}
