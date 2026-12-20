import QtQuick
import QtQuick.Effects
import Quickshell
import qs.theme
import qs.components

// A screenshot as an instant print: it ejects up out of the bottom edge of the screen, then the photo
// develops out of a murky brown. Resting the pointer on it holds it; click opens it in swappy,
// right-click puts it away. The paper keeps its latte colours at night: it is a physical print.
Item {
    id: root

    property string file: ""
    signal done

    property string showing: ""
    property date taken: new Date()
    property real p: 0   // 0 below the screen edge, 1 out
    property real dev: 0 // 0 murky, 1 developed
    readonly property bool lifted: mouse.containsMouse && !leave.running
    readonly property real ratio: photo.implicitWidth > 0 ? photo.implicitHeight / photo.implicitWidth : 0.75

    // Called on creation and for every new shot; a new shot ejects a fresh print.
    function eject(): void {
        if (!file || file === showing)
            return;
        showing = file;
        taken = new Date();
        leave.stop();
        enter.restart();
    }
    onFileChanged: eject()
    Component.onCompleted: eject()

    visible: file !== ""
    width: 244
    height: frame.height
    transform: [
        Rotation {
            origin.x: root.width / 2
            origin.y: root.height / 2
            angle: root.lifted ? 0 : -2
            Behavior on angle { Anim { duration: Theme.anim.fast } }
        },
        Translate {
            y: (1 - root.p) * (root.height + 40) - (root.lifted ? 4 : 0)
            Behavior on y { enabled: !enter.running && !leave.running; Anim { duration: Theme.anim.fast } }
        }
    ]

    SequentialAnimation {
        id: enter
        Anim { target: root; property: "p"; from: 0; to: 1; duration: Theme.anim.slow }
        Anim { target: root; property: "dev"; from: 0; to: 1; duration: Theme.anim.slow }
    }
    SequentialAnimation {
        id: leave
        Anim { target: root; property: "p"; to: 0; duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.exit }
        ScriptAction { script: { root.showing = ""; root.done(); } }
    }
    Timer {
        running: root.p === 1 && !enter.running && !leave.running && !mouse.containsMouse
        interval: 8000
        onTriggered: leave.start()
    }

    Item {
        id: frame
        width: parent.width
        height: 12 + box.height + 52

        Rectangle {
            id: paper
            anchors.fill: parent
            radius: 2
            color: Theme.latte.foam
            border.width: 1
            border.color: Theme.latte.raised
            visible: false
        }
        MultiEffect {
            source: paper
            anchors.fill: paper
            shadowEnabled: true
            shadowColor: Theme.c.shadow
            shadowBlur: Theme.blur(root.lifted ? 0.9 : 0.6)
            shadowVerticalOffset: root.lifted ? 8 : 4
            Behavior on shadowVerticalOffset { Anim { duration: Theme.anim.fast } }
        }

        Rectangle {
            id: box
            x: 12
            y: 12
            width: parent.width - 24
            // between 4:3 across and 3:4 tall; the print crops the rest, as a real one would
            height: Math.round(width * Math.min(Math.max(root.ratio, 0.75), 4 / 3))
            color: Theme.espresso.sunken
            clip: true

            Image {
                id: photo
                anchors.fill: parent
                source: root.file ? "file://" + root.file : ""
                sourceSize.width: 440
                fillMode: Image.PreserveAspectCrop
                asynchronous: true
                cache: false
            }
            Rectangle { // the emulsion before it develops
                anchors.fill: parent
                color: Theme.espresso.raised
                opacity: 1 - root.dev
            }
            Rectangle { // the photo sits a hair below the paper
                anchors.fill: parent
                color: "transparent"
                border.width: 1
                border.color: "#26000000"
            }
        }

        Column {
            x: 14
            anchors.verticalCenter: parent.bottom
            anchors.verticalCenterOffset: -26
            spacing: 1

            Txt {
                display: true
                text: Qt.formatDateTime(root.taken, "hh:mm")
                color: Theme.latte.ink
                font.pixelSize: Theme.size.title
            }
            Txt {
                text: "Saved and copied"
                color: Theme.latte.inkFaint
                font.pixelSize: Theme.size.small
            }
        }
        MIcon {
            anchors.right: parent.right
            anchors.rightMargin: 14
            anchors.verticalCenter: parent.bottom
            anchors.verticalCenterOffset: -26
            icon: "edit"
            size: 20
            color: root.lifted ? Theme.latte.ink : Theme.latte.inkFaint
        }
    }

    MouseArea {
        id: mouse
        anchors.fill: parent
        hoverEnabled: true
        acceptedButtons: Qt.LeftButton | Qt.RightButton
        cursorShape: Qt.PointingHandCursor
        onClicked: event => {
            if (event.button === Qt.LeftButton)
                Quickshell.execDetached(["swappy", "-f", root.file]);
            leave.start();
        }
    }
}
