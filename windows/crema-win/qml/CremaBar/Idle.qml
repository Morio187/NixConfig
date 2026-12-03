import QtQuick
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// crema/modules/lock/Idle.qml on Windows: lock after 10 minutes, and half a minute before, a cup goes
// cold at the top of the screen; any input keeps working. Sys.idle reads 0 while an app keeps the display on
// (a playing video), and a Double shot pauses it. Turning the screen off stays with Windows' power plan.
// Windows' blur fills the whole window, so the card is the window: it fades, without the drop or the shadow.
Window {
    id: root

    readonly property int lockAfter: 600
    readonly property int warnFor: 30
    property int idle: Sys.idle() // read now, so a start after ten idle minutes does not lock at once
    readonly property int left: Math.max(0, lockAfter - idle)
    readonly property bool cooling: !Svc.State.caffeine && idle >= lockAfter - warnFor

    Timer {
        interval: 1000
        running: true
        repeat: true
        onTriggered: {
            const was = root.idle;
            root.idle = Sys.idle();
            if (!Svc.State.caffeine && was < root.lockAfter && root.idle >= root.lockAfter)
                Svc.State.lock();
        }
    }

    title: "crema-idle"
    width: 380
    height: 64
    x: Screen.virtualX + (Screen.width - width) / 2
    y: Screen.virtualY + Theme.barHeight + 14
    color: "transparent"
    flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput
    visible: cooling || card.opacity > 0

    Component.onCompleted: Sys.decorate(root)

    Item {
        id: card

        property real warm: root.left / root.warnFor // 1 just poured, 0 cold

        anchors.fill: parent
        opacity: root.cooling ? 1 : 0
        Behavior on opacity { Anim {} }
        Behavior on warm { Anim { duration: 1000; easing.type: Easing.Linear } }

        Glass {
            anchors.fill: parent
            strong: true
        }

        // the steam thins out as the cup cools
        Item {
            anchors.verticalCenter: parent.verticalCenter
            x: 16
            width: 30
            height: 30
            CoffeeIcon { name: "cupHot"; size: 30; opacity: card.warm }
            CoffeeIcon { name: "cup"; size: 30; color: Theme.c.inkFaint; opacity: 1 - card.warm }
        }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            x: 62
            spacing: 2
            Txt {
                display: true
                text: "Your coffee is getting cold"
                font.pixelSize: Theme.size.label
                font.weight: Font.DemiBold
            }
            Txt {
                text: `Locking in ${root.left} s · move the mouse to keep working`
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
        }
    }
}
