import QtQuick
import QtQuick.Effects
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// Volume / brightness feedback: a glass plate with a crema line, bottom centre.
// The microphone and the lock keys say their state in words instead: a lid on the cup when the
// microphone is muted, a chalk tag for Caps and Num Lock, a bell for Do not disturb, the scale for Big order.
Scope {
    id: root

    readonly property int pad: 16      // room around the plate for its shadow
    property string kind: "volume"     // "volume" | "mic" | "brightness" | "caps" | "num" | "dnd" | "scale"
    property bool active: false
    property bool armed: false         // the values that arrive at startup are not changes

    readonly property bool muted: kind === "volume" ? Audio.muted : kind === "mic" ? Audio.micMuted : false
    readonly property bool lockKey: kind === "caps" || kind === "num"
    readonly property bool worded: kind === "mic" || kind === "dnd" || kind === "scale" || lockKey
    readonly property string words: kind === "mic" ? (muted ? "Microphone muted" : "Microphone on")
        : kind === "dnd" ? (Notifs.dnd ? "Do not disturb on" : "Do not disturb off")
        : kind === "scale" ? `Scale ${Prefs.scale}×`
        : kind === "caps" ? (Keyboard.caps ? "Caps Lock on" : "Caps Lock off")
        : (Keyboard.num ? "Num Lock on" : "Num Lock off")
    readonly property real level: kind === "volume" ? Audio.volume : kind === "mic" ? Audio.micVolume : Brightness.value
    readonly property string symbol: kind === "brightness" ? (level < 0.34 ? "brightness_low" : level < 0.67 ? "brightness_medium" : "brightness_high")
        : kind === "dnd" ? (Notifs.dnd ? "notifications_off" : "notifications")
        : kind === "scale" ? "aspect_ratio"
        : "volume_off"

    function show(k: string): void {
        if (!armed)
            return;
        kind = k;
        active = true;
        if (k === "volume" || k === "brightness")
            Sounds.play("tick");
        hideTimer.restart();
    }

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
        target: Notifs
        function onDndChanged(): void { root.show("dnd") }
    }
    Connections {
        target: Prefs
        function onScaleStepped(): void { root.show("scale") }
    }
    Connections {
        target: Brightness
        function onValueChanged(): void { root.show("brightness") }
    }

    PanelWindow {
        WlrLayershell.namespace: "crema-osd"
        WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
        anchors.bottom: true
        margins.bottom: 80 - root.pad
        implicitWidth: 260 + 2 * root.pad
        implicitHeight: 48 + 2 * root.pad
        exclusionMode: ExclusionMode.Ignore
        color: "transparent"
        mask: Region {}
        visible: root.active || plate.opacity > 0

        Item {
            id: plate

            property real rise: root.active ? 0 : 10

            anchors.horizontalCenter: parent.horizontalCenter
            anchors.bottom: parent.bottom
            anchors.bottomMargin: root.pad
            width: 260
            height: 48
            opacity: root.active ? 1 : 0
            transform: Translate { y: plate.rise }

            // Rise and fade in on the theme curve, leave on the exit curve.
            Behavior on opacity {
                Anim { duration: Theme.pace * 140; easing.bezierCurve: root.active ? Theme.anim.curve : Theme.anim.exit }
            }
            Behavior on rise {
                Anim { duration: Theme.pace * 140; easing.bezierCurve: root.active ? Theme.anim.curve : Theme.anim.exit }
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

            CoffeeIcon {
                id: cup
                anchors.verticalCenter: parent.verticalCenter
                x: 14
                size: 24
                name: root.kind === "mic" ? (root.muted ? "cupLid" : "micOn") : "cup"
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
                liquid: root.muted ? Theme.c.inkFaint : root.kind === "volume" && Theme.world.second ? Theme.world.second[Theme.dark ? 1 : 0] : Theme.c.liquid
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
}
