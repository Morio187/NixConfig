import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../bar"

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
    property real hop: 0
    onToysChanged: bump.restart()
    SequentialAnimation {
        id: bump
        NumberAnimation { target: root; property: "hop"; to: -2 * root.k; duration: Theme.pace * 90; easing.type: Easing.OutQuad }
        NumberAnimation { target: root; property: "hop"; to: 0; duration: Theme.pace * 160; easing.type: Easing.OutBounce }
    }
    transform: Translate { y: root.hop }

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

    Shape { // the woven basket: a tapered body, its weave and a rolled rim
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: 0.6 * root.k
            strokeColor: "#6e4a28"
            fillColor: "#b98a52"
            PathSvg { path: `M ${1 * root.k} ${3 * root.k} L ${25 * root.k} ${3 * root.k} L ${22.5 * root.k} ${15 * root.k} L ${3.5 * root.k} ${15 * root.k} Z` }
        }
        ShapePath { // the weave: three bands across, ribs down
            strokeWidth: 0.5 * root.k
            strokeColor: "#8a6236"
            fillColor: "transparent"
            PathSvg {
                path: {
                    const k = root.k;
                    let p = "";
                    for (const y of [6.5, 9.5, 12.5]) {
                        const t = (y - 3) / 12; // the taper at this height
                        p += `M ${(1 + 2.5 * t) * k} ${y * k} L ${(25 - 2.5 * t) * k} ${y * k} `;
                    }
                    for (let x = 5; x <= 21; x += 4)
                        p += `M ${x * k} ${4 * k} L ${(13 + (x - 13) * 0.88) * k} ${14.5 * k} `;
                    return p;
                }
            }
        }
        ShapePath { // the rim
            strokeWidth: 0.6 * root.k
            strokeColor: "#6e4a28"
            fillColor: "#d1a468"
            PathSvg { path: `M ${0.5 * root.k} ${3 * root.k} Q ${0.5 * root.k} ${1.4 * root.k} ${2 * root.k} ${1.4 * root.k} L ${24 * root.k} ${1.4 * root.k} Q ${25.5 * root.k} ${1.4 * root.k} ${25.5 * root.k} ${3 * root.k} Q ${25.5 * root.k} ${4.4 * root.k} ${24 * root.k} ${4.4 * root.k} L ${2 * root.k} ${4.4 * root.k} Q ${0.5 * root.k} ${4.4 * root.k} ${0.5 * root.k} ${3 * root.k} Z` }
        }
    }
    Tap {
        anchors.fill: parent
        anchors.topMargin: -6 * root.k // the toys peeking out count as the basket
        tint: false
        onClicked: root.picked()
    }
}
