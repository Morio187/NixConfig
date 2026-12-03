import QtQuick
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components

// crema/modules/capture/Prints.qml on Windows: the bottom-right corner where the screen tools hand over
// what they made, a polaroid for a screenshot and a cup for a picked colour. The prints are crema's.
// A window has no input mask here, so it is as tall as what it holds and takes clicks only while the
// polaroid is out; with just the cup, clicks pass through.
Window {
    id: root

    property string snap: ""
    property string colour: ""

    Connections {
        target: Capture
        function onShot(file: string): void {
            root.snap = file;
        }
        function onTasted(hex: string): void {
            root.colour = hex;
        }
    }

    title: "crema-capture"
    width: 320
    height: prints.height + 24 + 20 // the margin, and room for the polaroid's tilt
    x: Screen.virtualX + Screen.width - width
    y: Screen.virtualY + Screen.height - height
    color: "transparent"
    flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus
        | (polaroid.visible ? 0 : Qt.WindowTransparentForInput)
    visible: snap !== "" || colour !== ""

    Column {
        id: prints
        anchors { right: parent.right; bottom: parent.bottom; margins: 24 }
        spacing: 14

        TasteCard {
            anchors.right: parent.right
            hex: root.colour
            onDone: root.colour = ""
        }
        Polaroid {
            id: polaroid
            anchors.right: parent.right
            file: root.snap
            onDone: root.snap = ""
        }
    }
}
