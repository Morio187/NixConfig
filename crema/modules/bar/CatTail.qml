import QtQuick
import QtQuick.Shapes

// A café cat's tail (CafeCat.qml): its stroke, the rings of a ringed tail and the tip of a tipped one,
// in the colours of the skin the cat wears.
Shape {
    id: tl

    required property var cat
    property string d
    property string tipD: ""

    anchors.fill: parent
    preferredRendererType: Shape.CurveRenderer

    // a tail tapers: thick at the root, thinner to the tip (the path starts at the root, so two dashes of it,
    // the first 3 and 6 units, are drawn thicker under the full length)
    ShapePath {
        strokeColor: tl.cat.tint(tl.cat.lk.tail.c)
        strokeWidth: tl.cat.lk.tail.w * 1.15
        fillColor: "transparent"
        capStyle: ShapePath.RoundCap
        strokeStyle: ShapePath.DashLine
        dashPattern: [3 / strokeWidth, 1000]
        PathSvg { path: tl.d }
    }
    ShapePath {
        strokeColor: tl.cat.tint(tl.cat.lk.tail.c)
        strokeWidth: tl.cat.lk.tail.w * 0.98
        fillColor: "transparent"
        capStyle: ShapePath.RoundCap
        strokeStyle: ShapePath.DashLine
        dashPattern: [6 / strokeWidth, 1000]
        PathSvg { path: tl.d }
    }
    ShapePath {
        strokeColor: tl.cat.tint(tl.cat.lk.tail.c)
        strokeWidth: tl.cat.lk.tail.w * 0.8
        fillColor: "transparent"
        capStyle: ShapePath.RoundCap
        PathSvg { path: tl.d }
    }
    ShapePath {
        strokeColor: tl.cat.lk.tail.ring || "transparent"
        strokeWidth: tl.cat.lk.tail.w * 0.92
        fillColor: "transparent"
        capStyle: ShapePath.FlatCap
        strokeStyle: ShapePath.DashLine
        dashPattern: [0.45, 0.75]
        PathSvg { path: tl.d }
    }
    ShapePath {
        strokeColor: tl.tipD && tl.cat.lk.tail.tip ? tl.cat.lk.tail.tip : "transparent"
        strokeWidth: tl.cat.lk.tail.w * 0.82
        fillColor: "transparent"
        capStyle: ShapePath.RoundCap
        PathSvg { path: tl.tipD || "M0 0" }
    }
}
