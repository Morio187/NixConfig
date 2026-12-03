import QtQuick
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components
import qs.services

// crema/modules/osd/Osd.qml on Windows: the same glass plate with its crema line, bottom centre, in a
// window of its own that clicks pass through. The plate fades; Windows' blur behind it cannot rise with it,
// so it does not rise.
Window {
    id: root

    property string kind: "volume"     // "volume" | "mic" | "brightness" | "caps" | "num"
    property bool active: false
    property bool armed: false         // the values that arrive at startup are not changes

    readonly property bool muted: kind === "volume" ? Audio.muted : kind === "mic" ? Audio.micMuted : false
    readonly property bool lockKey: kind === "caps" || kind === "num"
    readonly property bool worded: kind === "mic" || lockKey
    readonly property string words: kind === "mic" ? (muted ? "Microphone muted" : "Microphone on")
        : kind === "caps" ? (Keyboard.caps ? "Caps Lock on" : "Caps Lock off")
        : (Keyboard.num ? "Num Lock on" : "Num Lock off")
    readonly property real level: kind === "volume" ? Audio.volume : kind === "mic" ? Audio.micVolume : Brightness.value
    readonly property string symbol: kind === "brightness" ? (level < 0.34 ? "brightness_low" : level < 0.67 ? "brightness_medium" : "brightness_high")
        : "volume_off"

    function show(k: string): void {
        if (!armed)
            return;
        kind = k;
        active = true;
        hideTimer.restart();
    }

    title: "crema-osd"
    width: 260
    height: 48
    x: Screen.virtualX + (Screen.width - width) / 2
    y: Screen.virtualY + Screen.height - 80 - height
    color: "transparent"
    flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput
    visible: active || plate.opacity > 0

    Component.onCompleted: Sys.decorate(root)

    Timer {
        interval: 800
        running: Audio.ready && !root.armed
        onTriggered: root.armed = true
    }
    Timer {
        id: hideTimer
        interval: 1200
        onTriggered: root.active = false
    }
    Connections {
        target: Audio
        function onVolumeChanged(): void { root.show("volume") }
        function onMutedChanged(): void { root.show("volume") }
        function onMicMutedChanged(): void { root.show("mic") }
    }
    Connections {
        target: Keyboard
        function onLockToggled(key: string): void { root.show(key) }
    }
    Connections {
        target: Brightness
        function onValueChanged(): void { root.show("brightness") }
    }

    Item {
        id: plate

        anchors.fill: parent
        opacity: root.active ? 1 : 0

        // Fade in on the theme curve, out on the exit curve.
        Behavior on opacity {
            Anim { duration: 140; easing.bezierCurve: root.active ? Theme.anim.curve : Theme.anim.exit }
        }

        Glass {
            anchors.fill: parent
            strong: true
        }

        CoffeeIcon {
            id: cup
            anchors.verticalCenter: parent.verticalCenter
            x: 14
            size: 24
            name: root.kind === "mic" ? (root.muted ? "cupLid" : "cupHot") : "cup"
            visible: (root.kind === "volume" && !root.muted) || root.kind === "mic"
        }
        Slate {
            id: slate
            anchors.verticalCenter: parent.verticalCenter
            x: 12
            width: 46
            height: 26
            rotation: -4
            visible: root.lockKey

            Txt {
                anchors.centerIn: parent
                display: true
                text: root.kind === "caps" ? "CAPS" : "NUM"
                color: parent.chalk
                font.pixelSize: Theme.size.small
                font.weight: Font.DemiBold
                font.letterSpacing: 1
                opacity: (root.kind === "caps" ? Keyboard.caps : Keyboard.num) ? 1 : 0.45
            }
        }
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            x: slate.visible ? 72 : 50
            visible: root.worded
            display: true
            text: root.words
            font.pixelSize: Theme.size.label
            font.weight: Font.Medium
        }
        MIcon {
            anchors.centerIn: cup
            size: 24
            icon: root.symbol
            visible: !cup.visible && !slate.visible
            color: root.muted ? Theme.c.inkFaint : Theme.c.ink
        }
        CremaFill {
            visible: !root.worded
            anchors.verticalCenter: parent.verticalCenter
            x: 50
            width: parent.width - 50 - 72
            height: 12
            value: root.level
            liquid: root.muted ? Theme.c.inkFaint : Theme.c.liquid
            foam: root.muted ? Theme.c.inkFaint : Theme.c.foam
        }
        Txt {
            visible: !root.worded
            anchors.verticalCenter: parent.verticalCenter
            anchors.right: parent.right
            anchors.rightMargin: 14
            width: 48
            display: true
            horizontalAlignment: Text.AlignRight
            text: Math.round(root.level * 100) + "%"
            color: root.muted ? Theme.c.inkFaint : Theme.c.ink
            font.pixelSize: Theme.size.label
            font.weight: Font.Medium
        }
    }
}
