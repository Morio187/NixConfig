import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Services.UPower
import Quickshell.Services.Notifications
import qs.theme
import qs.components
import qs.services
import "Days.js" as D

// Battery as a mug: the crema line is the charge, the percentage beside it. Beans hop out while charging.
// Below 15% the coffee turns cherry and a ticket prints; at 5% a second ticket stays until dismissed.
// Plugging in pours the mug full again with a splash and a soft chime (the charger splash).
Item {
    id: root

    readonly property var dev: UPower.displayDevice
    readonly property real level: dev.percentage
    readonly property bool charging: dev.state === UPowerDeviceState.Charging
    property int warned: parseInt(warnFile.text()) || 100 // the last warning printed, in percent; kept so a reload doesn't print it again
    property real tilt: 0 // the mug alone, pushed by the café cat
    property bool hovered: false // then the time to full or empty shows instead of the percentage, once UPower knows it
    readonly property string remain: charging ? D.timeLeft(dev.timeToFull) : dev.state === UPowerDeviceState.Discharging ? D.timeLeft(dev.timeToEmpty) : ""
    readonly property alias cup: mug // where it is, for the copy the cat dunks into (Bar.qml)

    implicitWidth: pct.x + pct.implicitWidth
    implicitHeight: mug.height

    function check(): void {
        if (!dev.isPresent || level <= 0) // 0 = UPower not read yet
            return;
        if (charging) {
            if (warned !== 100)
                warn(100);
        } else if (level <= 0.05 && warned > 5) {
            warn(5);
            Notifs.fake("Last drops", "5% battery left. Plug in now or the laptop will shut down.", "Battery", { urgency: NotificationUrgency.Critical });
        } else if (level <= 0.15 && warned > 15) {
            warn(15);
            Notifs.fake("Running on fumes", `${Math.round(level * 100)}% battery left. Plug in soon.`, "Battery");
        }
    }
    function warn(n: int): void {
        warned = n;
        warnFile.setText(String(n));
    }
    FileView {
        id: warnFile
        path: Quickshell.statePath("battery-warned")
        printErrors: false // none until the first warning
        blockLoading: true
    }
    onLevelChanged: check()
    onChargingChanged: check()
    Component.onCompleted: check()

    property real fill: 1 // share of the level poured so far: the splash pours it from empty
    Connections {
        target: UPower
        function onOnBatteryChanged(): void {
            if (!UPower.onBattery)
                splash.restart();
        }
    }
    SequentialAnimation {
        id: splash
        ScriptAction {
            script: if (!Notifs.dnd)
                Quickshell.execDetached(["pw-play", "--volume", "0.3", "/run/current-system/sw/share/sounds/freedesktop/stereo/power-plug.oga"])
        }
        Anim { target: root; property: "fill"; from: 0; to: 1; duration: Theme.anim.slow; easing.type: Easing.OutCubic }
    }

    Mug {
        id: mug
        level: root.level * root.fill
        alert: root.level < 0.15
        rotation: root.tilt
        transformOrigin: Item.BottomLeft
    }
    // three drops jump out of the mouth as the pour lands
    Repeater {
        model: 3

        Rectangle {
            id: drop
            required property int index
            readonly property real dx: (index - 1) * 4 * mug.k
            width: 2.5 * mug.k
            height: width
            radius: width / 2
            color: Theme.c.liquid
            x: 10.5 * mug.k - width / 2
            y: mug.rim
            opacity: 0

            Connections {
                target: splash
                function onStarted(): void {
                    hop.restart();
                }
            }
            SequentialAnimation {
                id: hop
                PauseAnimation { duration: 140 }
                ParallelAnimation {
                    Anim { target: drop; property: "opacity"; from: 1; to: 0; duration: Theme.anim.slow; easing.type: Easing.InQuad }
                    Anim { target: drop; property: "x"; from: 10.5 * mug.k - drop.width / 2; to: 10.5 * mug.k - drop.width / 2 + drop.dx; duration: Theme.anim.slow }
                    SequentialAnimation {
                        Anim { target: drop; property: "y"; from: mug.rim; to: mug.rim - (drop.index === 1 ? 9 : 6) * mug.k; duration: 140; easing.type: Easing.OutQuad }
                        Anim { target: drop; property: "y"; to: mug.rim; duration: 140; easing.type: Easing.InQuad }
                    }
                }
            }
        }
    }
    BeanPop {
        x: 5 * mug.k
        width: 11 * mug.k
        height: mug.rim
        y: -2
        running: root.charging
    }
    // The charge in numbers, chalked beside the mug like the layout tag.
    Txt {
        id: pct
        x: mug.width + 3
        anchors.verticalCenter: mug.verticalCenter
        text: root.hovered && root.remain ? root.remain + (root.charging ? " to full" : " left") : Math.round(root.level * 100) + "%"
        color: root.level < 0.15 && !root.charging ? Theme.c.cherry : Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        font.weight: Font.DemiBold
        font.features: { "tnum": 1 }
        elide: Text.ElideNone
    }
}
