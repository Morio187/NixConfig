import QtQuick
import QtQuick.Effects
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services

// Wallpaper-layer clock, lower left, under the café window (weather). The wallpaper is dark in both modes, so the text is
// milk and foam with a soft shadow whatever the palette. No input.
PanelWindow {
    id: win

    readonly property int bleed: 28   // room for the shadow blur around the text
    readonly property color milk: "#f6ecda"
    readonly property color foam: "#e6d5b8"

    readonly property string hm: Time.format("hh:mm")

    color: "transparent"
    anchors { left: true; bottom: true }
    margins { left: 60 - bleed; bottom: 80 - bleed }
    implicitWidth: face.width + 2 * bleed
    implicitHeight: face.height + 2 * bleed
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-desktop"
    WlrLayershell.layer: WlrLayer.Bottom
    mask: Region {}

    Item {
        id: face
        x: win.bleed
        y: win.bleed
        width: Math.max(digits.width, date.implicitWidth, cafe.implicitWidth)
        height: digits.y + digits.height + date.implicitHeight - 36

        layer.enabled: true
        layer.effect: MultiEffect {
            shadowEnabled: true
            shadowColor: "#000000"
            shadowOpacity: 0.6
            shadowBlur: 0.7
            shadowHorizontalOffset: 2
            shadowVerticalOffset: 5
        }

        CafeWindow {
            id: cafe
            visible: Weather.ok
            milk: win.milk
            foam: win.foam
        }

        Row {
            id: digits
            y: cafe.visible ? cafe.implicitHeight + 20 : 0
            RollDigit { color: win.milk; char: win.hm[0] }
            RollDigit { color: win.milk; char: win.hm[1] }
            RollDigit { color: win.milk; char: ":"; sample: ":" }
            RollDigit { color: win.milk; char: win.hm[3] }
            RollDigit { color: win.milk; char: win.hm[4] }
        }

        Txt {
            id: date
            y: digits.y + digits.height - 36
            text: Time.format("dddd, d MMMM")
            color: win.foam
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
            elide: Text.ElideNone
        }
    }
}
