import QtQuick
import QtQuick.Shapes

// One mark of a cat skin (Skins.js), drawn in its parent's coordinates: { f: fill, s: stroke, w: stroke width, d: SVG path, o: opacity }
Shape {
    required property var modelData

    anchors.fill: parent
    preferredRendererType: Shape.CurveRenderer
    opacity: modelData.o ?? 1

    ShapePath {
        fillColor: modelData.f ?? "transparent"
        strokeColor: modelData.s ?? "transparent"
        strokeWidth: modelData.w || -1
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: modelData.d }
    }
}
