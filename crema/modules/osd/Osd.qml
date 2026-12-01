import QtQuick
import QtQuick.Effects
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services

// Volume / mic / brightness feedback: a glass plate with a crema line, bottom centre.
Scope {
    id: root

    readonly property int pad: 16      // room around the plate for its shadow
    property string kind: "volume"     // "volume" | "mic" | "brightness"
    property bool active: false
    property bool armed: false         // the values that arrive at startup are not changes

    readonly property bool muted: kind === "volume" ? Audio.muted : kind === "mic" ? Audio.micMuted : false
    readonly property real level: kind === "volume" ? Audio.volume : kind === "mic" ? Audio.micVolume : Brightness.value
    readonly property string symbol: kind === "mic" ? (muted ? "mic_off" : "mic")
        : kind === "brightness" ? (level < 0.34 ? "brightness_low" : level < 0.67 ? "brightness_medium" : "brightness_high")
        : "volume_off"

    function show(k: string): void {
        if (!armed)
            return;
        kind = k;
        active = true;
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
        target: Brightness
        function onValueChanged(): void { root.show("brightness") }
    }

    PanelWindow {
        WlrLayershell.namespace: "crema-osd"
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
                Anim { duration: 140; easing.bezierCurve: root.active ? Theme.anim.curve : Theme.anim.exit }
            }
            Behavior on rise {
                Anim { duration: 140; easing.bezierCurve: root.active ? Theme.anim.curve : Theme.anim.exit }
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
                shadowBlur: 0.6
                shadowVerticalOffset: 4
            }

            CoffeeIcon {
                id: cup
                anchors.verticalCenter: parent.verticalCenter
                x: 14
                size: 24
                name: "cup"
                visible: root.kind === "volume" && !root.muted
            }
            MIcon {
                anchors.centerIn: cup
                size: 24
                icon: root.symbol
                visible: !cup.visible
                color: root.muted ? Theme.c.inkFaint : Theme.c.ink
            }
            CremaFill {
                anchors.verticalCenter: parent.verticalCenter
                x: 50
                width: parent.width - 50 - 72
                height: 12
                value: root.level
                liquid: root.muted ? Theme.c.inkFaint : Theme.c.liquid
                foam: root.muted ? Theme.c.inkFaint : Theme.c.foam
            }
            Txt {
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
