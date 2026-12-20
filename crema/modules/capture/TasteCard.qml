import QtQuick
import QtQuick.Effects
import qs.theme
import qs.components

// A picked colour, served: a cup seen from above with the colour as the coffee, and its hex.
// The cup is china, so it stays light in both palettes.
Item {
    id: root

    property string hex: ""
    signal done

    readonly property color picked: hex || "transparent"
    property real p: 0

    onHexChanged: if (hex) {
        leave.stop();
        enter.restart();
        timer.restart();
    }
    Component.onCompleted: if (hex) {
        enter.restart();
        timer.restart();
    }

    visible: hex !== ""
    width: 272
    height: 76
    opacity: p
    transform: Translate { y: (1 - root.p) * 10 }

    Anim { id: enter; target: root; property: "p"; to: 1 }
    SequentialAnimation {
        id: leave
        Anim { target: root; property: "p"; to: 0; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
        ScriptAction { script: root.done() }
    }
    Timer {
        id: timer
        interval: 5000
        onTriggered: leave.start()
    }

    Glass {
        id: glass
        anchors.fill: parent
        strong: true
        visible: false
    }
    MultiEffect {
        source: glass
        anchors.fill: glass
        shadowEnabled: true
        shadowColor: Theme.c.shadow
        shadowBlur: Theme.blur(0.6)
        shadowVerticalOffset: 4
    }

    Item {
        id: cup
        x: 14
        anchors.verticalCenter: parent.verticalCenter
        width: 54
        height: 54

        Rectangle { // saucer
            anchors.fill: parent
            radius: width / 2
            color: Theme.latte.raised
            border.width: 1
            border.color: Theme.latte.sunken
        }
        Rectangle { // handle, under the rim, pointing down-right
            x: parent.width / 2
            y: parent.height / 2 - 4.5
            width: 28
            height: 9
            radius: 4.5
            color: Theme.latte.foam
            border.width: 1
            border.color: Theme.latte.inkFaint
            transform: Rotation { origin.x: 0; origin.y: 4.5; angle: 35 }
        }
        Rectangle { // rim
            anchors.centerIn: parent
            width: 38
            height: 38
            radius: 19
            color: Theme.latte.foam
            border.width: 1
            border.color: Theme.latte.inkFaint
        }
        Rectangle { // the coffee
            anchors.centerIn: parent
            width: 30
            height: 30
            radius: 15
            color: root.picked
            border.width: 1
            border.color: Qt.darker(root.picked, 1.3)
            Behavior on color { CAnim {} }

            Rectangle { // a glint off the surface
                x: 7
                y: 6
                width: 9
                height: 4
                radius: 2
                rotation: -30
                color: "#ffffff"
                opacity: 0.35
            }
        }
    }

    Column {
        x: 82
        anchors.verticalCenter: parent.verticalCenter
        spacing: 2

        Txt {
            display: true
            text: root.hex
            font.pixelSize: Theme.size.large
        }
        Txt {
            text: `rgb ${Math.round(root.picked.r * 255)} ${Math.round(root.picked.g * 255)} ${Math.round(root.picked.b * 255)} · copied`
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }
}
