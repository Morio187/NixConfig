import QtQuick
import qs.theme
import qs.components
import "../bar"
import "../bar/ToyArt.js" as A

// The toy basket in the cat's place: click it to tidy every toy into it, click again to tip them back out.
// Full (every toy away, or the ones past the floor's ten), the tops of up to three peek over its rim.
Item {
    id: root

    property real k: 1 // px a cat unit
    property bool full: false
    property var toys: [] // the Club.js furniture entries it holds, for the ones peeking out
    signal picked

    width: 26 * k
    height: 15 * k

    // a little hop when something goes in or comes out
    property real t: 0.6 // seconds into it; past the end at rest
    readonly property var pose: A.basketPose(t)
    onToysChanged: bump.restart()
    NumberAnimation on t { id: bump; running: false; from: 0; to: 0.6; duration: Theme.pace * 600 }
    transform: [
        Scale { origin.x: root.width / 2; origin.y: root.height; xScale: root.pose.sx; yScale: root.pose.sy },
        Translate { y: root.pose.y * root.k }
    ]

    PropShape {
        kind: "roomBasketBack"
        scale: root.k
        transformOrigin: Item.TopLeft
    }
    // the toys peeking out, behind the front of the basket
    Repeater {
        model: root.full ? root.toys.slice(0, 3) : []
        PropShape { // drawn about its centre, as on the floor
            required property var modelData
            required property int index
            kind: modelData.id
            scale: 3.5 * root.k / Math.max(modelData.w, 1.5) // each about 7 cat units across
            transformOrigin: Item.TopLeft
            x: (6.5 + index * 6.5) * root.k
            y: 1.5 * root.k
            rotation: [-14, 8, -4][index]
        }
    }

    PropShape {
        kind: "roomBasket"
        scale: root.k
        transformOrigin: Item.TopLeft
    }
    Tap {
        anchors.fill: parent
        anchors.topMargin: -6 * root.k // the toys peeking out count as the basket
        tint: false
        onClicked: root.picked()
    }
}
