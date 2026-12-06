import QtQuick
import QtQuick.Shapes
import "CatMoves.js" as M

// One of the cat's props (CatMoves.js), centred on this item's origin, for things drawn outside the cat.
Shape {
    id: root
    property string kind
    readonly property var l: M.propLayers(kind)
    width: 1
    height: 1
    preferredRendererType: Shape.CurveRenderer
    ShapePath {
        fillColor: root.l[0].f
        strokeColor: root.l[0].s
        strokeWidth: root.l[0].w || -1
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: root.l[0].d }
    }
    ShapePath {
        fillColor: root.l[1].f
        strokeColor: root.l[1].s
        strokeWidth: root.l[1].w || -1
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: root.l[1].d }
    }
    ShapePath {
        fillColor: root.l[2].f
        strokeColor: root.l[2].s
        strokeWidth: root.l[2].w || -1
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: root.l[2].d }
    }
}
