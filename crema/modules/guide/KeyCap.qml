import QtQuick
import qs.theme
import qs.components

// One key as a raised cap on a darker lip, as on the menu card.
Rectangle {
    id: keyCap
    required property string modelData
    width: Math.max(20, cap.implicitWidth + 10)
    height: 19
    radius: Theme.r(4)
    color: Qt.darker(Theme.c.raised, 1.12)

    Rectangle {
        width: parent.width
        height: 17
        radius: Theme.r(4)
        color: Theme.c.raised
        border.width: 1
        border.color: Qt.alpha(Theme.c.ink, 0.12)

        Txt {
            id: cap
            anchors.centerIn: parent
            text: keyCap.modelData
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
            font.weight: Font.Medium
        }
    }
}
