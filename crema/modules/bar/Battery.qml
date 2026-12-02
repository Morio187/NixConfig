import QtQuick
import Quickshell.Services.UPower
import Quickshell.Services.Notifications
import qs.theme
import qs.components
import qs.services

// Battery as a mug: the crema line is the charge, the percentage beside it. Beans hop out while charging.
// Below 15% the coffee turns cherry and a ticket prints; at 5% a second ticket stays until dismissed.
Item {
    id: root

    readonly property var dev: UPower.displayDevice
    readonly property real level: dev.percentage
    readonly property bool charging: dev.state === UPowerDeviceState.Charging
    property int warned: 100 // the last warning printed, in percent

    implicitWidth: pct.x + pct.implicitWidth
    implicitHeight: mug.height

    function check(): void {
        if (charging || !dev.isPresent || level <= 0) { // 0 = UPower not read yet
            warned = 100;
        } else if (level <= 0.05 && warned > 5) {
            warned = 5;
            Notifs.fake("Last drops", "5% battery left. Plug in now or the laptop will shut down.", "Battery", { urgency: NotificationUrgency.Critical });
        } else if (level <= 0.15 && warned > 15) {
            warned = 15;
            Notifs.fake("Running on fumes", `${Math.round(level * 100)}% battery left. Plug in soon.`, "Battery");
        }
    }
    onLevelChanged: check()
    onChargingChanged: check()
    Component.onCompleted: check()

    Mug {
        id: mug
        level: root.level
        alert: root.level < 0.15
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
        text: Math.round(root.level * 100) + "%"
        color: root.level < 0.15 && !root.charging ? Theme.c.cherry : Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        font.weight: Font.DemiBold
        font.features: { "tnum": 1 }
        elide: Text.ElideNone
    }
}
