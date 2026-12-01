import QtQuick

// Small text/icon button: hover tint, 70 ms press dip, keyboard focus ring.
Rectangle {
    id: btn

    property string text
    property string iconPath
    property string family: "Literata"
    property int px: 13
    property color fg
    property color tint
    property color ring
    property bool alignLeft: false
    signal clicked

    implicitWidth: row.implicitWidth + 16
    implicitHeight: Math.max(30, row.implicitHeight + 6)
    radius: 4
    color: area.containsMouse || area.pressed ? tint : Qt.rgba(tint.r, tint.g, tint.b, 0)
    border.width: activeFocus ? 1 : 0
    border.color: ring
    scale: area.pressed ? 0.94 : 1
    activeFocusOnTab: true

    Behavior on color { ColorAnimation { duration: 70 } }
    Behavior on scale { NumberAnimation { duration: 70; easing.type: Easing.OutQuint } }

    Keys.onReturnPressed: clicked()
    Keys.onSpacePressed: clicked()

    Row {
        id: row
        x: btn.alignLeft ? 8 : (btn.width - width) / 2
        y: (btn.height - height) / 2
        spacing: 6

        Icon {
            visible: btn.iconPath !== ""
            path: btn.iconPath
            color: btn.fg
            anchors.verticalCenter: parent.verticalCenter
        }
        Text {
            text: btn.text
            color: btn.fg
            font.family: btn.family
            font.pixelSize: btn.px
            renderType: Text.QtRendering
            anchors.verticalCenter: parent.verticalCenter
        }
    }

    MouseArea {
        id: area
        anchors.fill: parent
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor
        onClicked: btn.clicked()
    }
}
