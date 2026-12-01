import QtQuick
import QtQuick.Shapes

// One coffee bean in the password field. Unlit = outline, lit = filled with a crease.
Item {
    id: bean

    property bool lit: false
    property bool failed: false
    property color litColor
    property color failColor
    property color unlitColor
    property color cutColor
    readonly property color tone: failed ? failColor : litColor

    width: 20
    height: 20

    function pop(): void {
        popAnim.restart();
    }

    NumberAnimation {
        id: popAnim
        target: bean
        property: "scale"
        from: 0.6
        to: 1
        duration: 160
        easing.type: Easing.Bezier
        easing.bezierCurve: [0.34, 1.56, 0.64, 1, 1, 1]
    }
    onLitChanged: if (lit) pop()

    Shape {
        width: 24
        height: 24
        scale: bean.width / 24
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            strokeColor: bean.lit ? bean.tone : bean.unlitColor
            strokeWidth: 2
            fillColor: bean.lit ? bean.tone : Qt.rgba(bean.tone.r, bean.tone.g, bean.tone.b, 0)
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            Behavior on strokeColor { ColorAnimation { duration: 120 } }
            Behavior on fillColor { ColorAnimation { duration: 120 } }
            PathSvg { path: "M12 2.5C7.9 2.5 5 6.7 5 12s2.9 9.5 7 9.5 7-4.2 7-9.5-2.9-9.5-7-9.5Z" }
        }
        ShapePath {
            strokeColor: bean.lit ? bean.cutColor : bean.unlitColor
            strokeWidth: 1.6
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            Behavior on strokeColor { ColorAnimation { duration: 120 } }
            PathSvg { path: "M12.6 3.2C10.6 6 10.6 9 12 12s1.4 6-.6 8.8" }
        }
    }
}
