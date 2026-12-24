import QtQuick
import QtQuick.Shapes
import "CatMoves.js" as M
import "ToyArt.js" as A

// One of the cat's props, centred on this item's origin, for things drawn outside the cat: the full drawing in ToyArt.js
// where there is one, else the plain one the cat holds (CatMoves.js).
Item {
    id: root
    property string kind
    property real px: scale // device px a prop unit, for the drawing's sharpness; set it where a parent scales too
    property var pose: null // how far it is moved from rest (ToyArt.js pose)
    property bool inside: false // the cat sits in it: its back is behind the cat
    readonly property var art: A.art(kind)
    width: 1
    height: 1

    Loader {
        active: !root.art
        sourceComponent: Shape {
            readonly property var l: M.propLayers(root.kind)
            id: plain
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: plain.l[0].f
                strokeColor: plain.l[0].s
                strokeWidth: plain.l[0].w || -1
                capStyle: ShapePath.RoundCap
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: plain.l[0].d }
            }
            ShapePath {
                fillColor: plain.l[1].f
                strokeColor: plain.l[1].s
                strokeWidth: plain.l[1].w || -1
                capStyle: ShapePath.RoundCap
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: plain.l[1].d }
            }
            ShapePath {
                fillColor: plain.l[2].f
                strokeColor: plain.l[2].s
                strokeWidth: plain.l[2].w || -1
                capStyle: ShapePath.RoundCap
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: plain.l[2].d }
            }
        }
    }

    component Moved: Item {
        id: moved
        property var q
        property real px
        property real py
        transform: [
            Scale { origin.x: moved.px - moved.x; origin.y: moved.py - moved.y; xScale: moved.q?.sx ?? 1; yScale: moved.q?.sy ?? 1 },
            Rotation { origin.x: moved.px - moved.x; origin.y: moved.py - moved.y; angle: moved.q?.r ?? 0 },
            Translate { x: moved.q?.x ?? 0; y: moved.q?.y ?? 0 }
        ]
    }
    Moved {
        q: root.pose
        px: root.pose?.px ?? 0
        py: root.pose?.py ?? root.art?.box[3] ?? 0
        Repeater {
            model: root.art?.parts ?? []
            Moved {
                id: part
                required property var modelData
                required property int index
                readonly property var box: root.art.box
                q: root.pose?.parts?.[modelData.n]
                px: q?.px ?? modelData.px
                py: q?.py ?? modelData.py
                x: box[0] - A.PAD
                y: box[1] - A.PAD
                width: box[2] - box[0] + 2 * A.PAD
                height: box[3] - box[1] + 2 * A.PAD
                opacity: q?.o ?? modelData.o ?? 1
                visible: opacity > 0 && !(root.inside && modelData.back)
                Image {
                    anchors.fill: parent
                    source: A.src(root.kind, part.index)
                    sourceSize: Qt.size(Math.ceil(part.width * root.px * Screen.devicePixelRatio), Math.ceil(part.height * root.px * Screen.devicePixelRatio))
                    retainWhileLoading: true
                }
            }
        }
    }
}
