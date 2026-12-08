import QtQuick
import qs.theme

// What falls from a carried prop (Prop) into the glass, from its spout down to the drink's surface at toY: a
// stream (water, milk), a thin drizzle that wavers (syrup), or a dust of powder falling from the holes.
Item {
    id: root

    property Item from: null // the prop pouring, or null
    property real toY: 0

    readonly property string kind: from?.pours ?? ""
    readonly property real len: Math.max(0, toY - y)
    x: from?.spout.x ?? 0
    y: from?.spout.y ?? 0
    visible: from !== null

    // the dust and the drizzle move: one phase, round and round
    property real t: 0
    NumberAnimation on t {
        running: root.visible && root.kind !== "stream"
        from: 0
        to: 1
        loops: Animation.Infinite
        duration: Theme.anim.slow
    }

    Rectangle {
        visible: root.kind === "stream"
        x: -2.5
        width: 5
        height: root.len
        radius: 2.5
        color: root.from?.stream ?? "white"
        Rectangle { // light down it
            x: 1
            width: 1.5
            height: parent.height
            color: "#70ffffff"
        }
    }
    Rectangle {
        visible: root.kind === "drizzle"
        x: -1.5 + Math.sin(root.t * Math.PI * 2) * 0.8
        width: 3
        height: root.len
        radius: 1.5
        color: root.from?.stream ?? "white"
    }
    Repeater { // the powder, each grain falling at its own place and time
        model: root.kind === "dust" ? 26 : 0
        Rectangle {
            required property int index
            readonly property real f: (root.t + index * 0.618) % 1
            x: ((index * 37) % 13 - 6) * (0.4 + f)
            y: f * root.len
            width: index % 3 ? 2 : 3
            height: width
            radius: width / 2
            color: index % 4 ? root.from.stream : Qt.lighter(root.from.stream, 1.3)
            opacity: 1 - f * 0.4
        }
    }
}
