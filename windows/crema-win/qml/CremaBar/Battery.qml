import QtQuick
import CremaWin
import qs.theme
import qs.components

// crema/modules/bar/Battery.qml on Windows' power status: the crema line is the charge, the percentage
// beside it, beans hop out while charging. Windows prints its own low-battery warnings, so no tickets here.
Item {
    id: root

    readonly property real level: Sys.battery
    readonly property bool charging: Sys.charging

    implicitWidth: pct.x + pct.implicitWidth
    implicitHeight: mug.height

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
