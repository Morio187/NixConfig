import QtQuick
import QtQuick.Effects
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// The forecast: a small slate lowered from the clock on two cords while the pointer rests on it,
// chalked with Berlin's next six hours (from the same Open-Meteo call as the weather on the glass).
PanelWindow {
    id: win

    required property real cx    // x of the hanging point (the clock's centre)
    required property real hangY // y of the island's bottom edge
    property bool clockHovered: false

    readonly property color chalk: Theme.espresso.ink
    readonly property int boardW: 6 * 40 + 20
    readonly property int boardH: 66
    readonly property int rope: 10
    readonly property int pad: 12 // room for the shadow

    readonly property bool want: Weather.ok && Weather.hours.length > 0 && Svc.State.open === "" && (clockHovered || hover.hovered)
    property bool shown: false
    onWantChanged: {
        if (want) {
            grace.stop();
            shown = true;
        } else {
            grace.restart();
        }
    }
    Timer { id: grace; interval: 250; onTriggered: win.shown = false }

    // 0 = up out of sight, 1 = hanging
    property real t: shown ? 1 : 0
    Behavior on t {
        Anim {
            duration: win.shown ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.shown ? Theme.anim.curve : Theme.anim.exit
        }
    }

    function glyph(h: var): string {
        return ({
                clear: h.day ? "sunny" : "clear_night",
                partly: h.day ? "partly_cloudy_day" : "partly_cloudy_night",
                cloudy: "cloud",
                fog: "foggy",
                drizzle: "rainy",
                rain: "rainy",
                snow: "weather_snowy",
                storm: "thunderstorm"
            })[h.kind];
    }

    anchors { top: true; left: true }
    margins.left: Math.round(Math.min(cx - implicitWidth / 2, (screen?.width ?? 1920) - implicitWidth))
    margins.top: hangY
    implicitWidth: boardW + 2 * pad
    implicitHeight: rope + boardH + pad
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-forecast"
    WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
    color: "transparent"
    visible: shown || t > 0
    mask: Region { item: win.shown ? board : null }

    // the cords, from the island down to the slate's top edge
    Repeater {
        model: [0.25, 0.75]
        Rectangle {
            required property real modelData
            x: win.pad + win.boardW * modelData - 1
            width: 2
            height: Math.max(0, board.y + 4)
            radius: Theme.r(1)
            color: Theme.c.inkSoft
        }
    }

    MultiEffect {
        source: board
        anchors.fill: board
        shadowEnabled: true
        shadowColor: Theme.c.shadow
        shadowBlur: Theme.blur(0.5)
        shadowVerticalOffset: 3
    }

    Slate {
        id: board

        x: win.pad
        y: -win.boardH + (win.rope + win.boardH) * win.t
        width: win.boardW
        height: win.boardH

        HoverHandler { id: hover }

        Row {
            anchors.centerIn: parent
            Repeater {
                model: Weather.hours
                Column {
                    required property var modelData
                    width: 40
                    spacing: 2
                    Txt {
                        anchors.horizontalCenter: parent.horizontalCenter
                        text: modelData.hour
                        color: Qt.alpha(win.chalk, 0.7)
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                    }
                    MIcon {
                        anchors.horizontalCenter: parent.horizontalCenter
                        icon: win.glyph(modelData)
                        size: 18
                        color: win.chalk
                    }
                    Txt {
                        anchors.horizontalCenter: parent.horizontalCenter
                        display: true
                        text: Math.round(modelData.temp) + "°"
                        color: win.chalk
                        font.pixelSize: Theme.size.small + 1
                        font.weight: Font.Medium
                    }
                }
            }
        }
    }
}
