import QtQuick
import QtQuick.Shapes
import "CatMoves.js" as M

// A café cat's tail (CafeCat.qml): its fur, the rings of a ringed tail and the tip of a tipped one,
// in the colours of the skin the cat wears. front: only the part that lies in front of the cat.
Shape {
    id: tl

    required property var cat
    required property var line
    property bool front: false
    readonly property var d: M.tailD(line, cat.lk.tail.w)

    anchors.fill: parent
    preferredRendererType: Shape.CurveRenderer

    ShapePath {
        strokeColor: tl.front ? tl.cat.shade : "transparent" // told apart from the belly behind it
        strokeWidth: tl.front ? 0.3 : -1
        fillColor: tl.cat.tint(tl.cat.lk.tail.c)
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.front ? tl.d.front : tl.d.d }
    }
    ShapePath {
        strokeWidth: -1
        fillColor: tl.cat.lk.tail.ring || "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.cat.lk.tail.ring ? tl.d.rings : "M0 0" }
    }
    ShapePath {
        strokeWidth: -1
        fillColor: tl.cat.lk.tail.tip || "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.cat.lk.tail.tip ? tl.d.tip : "M0 0" }
    }
}
