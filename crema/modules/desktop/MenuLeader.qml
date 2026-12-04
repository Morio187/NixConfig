import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// the dotted leader from a dish to its price
Shape {
    id: leader
    height: 2
    preferredRendererType: Shape.CurveRenderer
    ShapePath {
        strokeColor: Theme.c.inkFaint
        strokeWidth: 1.2
        strokeStyle: ShapePath.DashLine
        dashPattern: [0.01, 3]
        capStyle: ShapePath.RoundCap
        startX: 0
        startY: 1
        PathLine { x: leader.width; y: 1 }
    }
}
