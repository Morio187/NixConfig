import QtQuick
import qs.theme
import qs.components
import qs.services

// Weather on the glass: raindrops sit on an island while it rains in Berlin, frost gathers in its corners while
// it snows. Seeded and laid out in pixels from the island's fixed end, so the drops stay put as it grows or
// shrinks (new ones show at the moving end); it never takes clicks.
Item {
    id: root

    property int seed: 1
    property bool fromRight: false // the island is pinned at its right end (the bar's right island)
    readonly property int span: 640 // drops are scattered over this many px; those past the island's width hide
    readonly property bool wet: Weather.ok && ["drizzle", "rain", "storm"].includes(Weather.kind)
    readonly property bool frosty: Weather.ok && Weather.kind === "snow"


    anchors.fill: parent
    clip: true
    opacity: wet || frosty ? 1 : 0
    visible: opacity > 0
    Behavior on opacity { Anim { duration: Theme.anim.slow } }

    // [x fraction, y fraction, size 0..1], ~one per 22px of glass
    function scatter(n: int): var {
        let s = seed * 7919;
        const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
        return Array.from({ length: n }, () => [rnd(), rnd(), rnd()]);
    }

    Repeater {
        model: root.wet ? root.scatter(Math.round(root.span / (Weather.kind === "drizzle" ? 30 : 18))) : []

        // a bead of water: darker body, a pale glint up top-left
        Rectangle {
            required property var modelData
            width: 3 + modelData[2] * 3
            height: width * 1.25
            radius: width / 2
            readonly property real at: modelData[0] * (root.span - width) // px from the fixed end
            visible: at + width <= root.width
            x: root.fromRight ? root.width - at - width : at
            y: 4 + modelData[1] * (root.height - height - 8)
            color: Qt.alpha(Theme.c.ink, 0.12)
            border.width: 1
            border.color: Qt.alpha(Theme.c.ink, 0.16)

            Rectangle {
                x: 1
                y: 1
                width: Math.max(1, parent.width / 3)
                height: width
                radius: width / 2
                color: Qt.alpha("#ffffff", 0.7)
            }
        }
    }

    Repeater {
        // rime: specks crowding the four corners, thinning towards the middle
        model: root.frosty ? root.scatter(48) : []

        Rectangle {
            required property var modelData
            readonly property real reach: Math.pow(modelData[0], 2.2) * Math.min(root.width / 2, 60)
            readonly property bool rightSide: modelData[2] > 0.5
            readonly property bool low: modelData[1] > 0.5
            width: modelData[2] > 0.85 ? 2 : 1.5
            height: width
            radius: width / 2
            x: rightSide ? root.width - 3 - reach : 3 + reach
            y: (low ? root.height - 3 - width : 3) + (low ? -1 : 1) * Math.pow((modelData[1] * 2) % 1, 1.6) * 10 * (1 - reach / 60)
            color: Qt.alpha("#ffffff", 0.95 - reach / 150)
            border.width: Theme.dark ? 0 : 0.5 // a hair of shadow lets white rime show on milk glass
            border.color: Qt.alpha(Theme.c.ink, 0.25)
        }
    }
}
