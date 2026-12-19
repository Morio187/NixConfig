import QtQuick
import qs.theme
import qs.components
import qs.services
import "../bar"

// What the screensaver shows (Saver.qml): dark espresso, the café cat asleep and the time, wandering a little
// each minute so nothing burns into an OLED panel.
Rectangle {
    id: night
    color: Theme.espresso.sunken
    opacity: 0
    Anim on opacity { from: 0; to: 1; duration: Theme.anim.slow }

    // where the pair sits this minute: a small step inside the middle third
    property real dx: 0
    property real dy: 0
    Timer {
        running: true
        interval: 60000
        repeat: true
        onTriggered: {
            night.dx = (Math.random() - 0.5) * night.width / 3;
            night.dy = (Math.random() - 0.5) * night.height / 4;
        }
    }

    Column {
        x: (night.width - width) / 2 + night.dx
        y: (night.height - height) / 2 + night.dy
        spacing: 28
        Behavior on x { Anim { duration: Theme.anim.slow } }
        Behavior on y { Anim { duration: Theme.anim.slow } }

        Item { // the cat, curled up and breathing
            readonly property real k: 7
            width: 30 * k
            height: 18 * k
            anchors.horizontalCenter: parent.horizontalCenter
            CafeCat {
                scale: parent.k
                transformOrigin: Item.TopLeft
                onBar: false
                fx: false
            }
        }
        Txt {
            anchors.horizontalCenter: parent.horizontalCenter
            display: true
            text: Qt.formatTime(Time.now, "HH:mm")
            font.pixelSize: 72
            color: Theme.espresso.ink
            opacity: 0.85
        }
        Txt {
            anchors.horizontalCenter: parent.horizontalCenter
            text: Qt.formatDate(Time.now, "dddd, d MMMM")
            font.pixelSize: Theme.size.label
            color: Theme.espresso.inkSoft
        }
    }
}
