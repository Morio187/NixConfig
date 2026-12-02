import QtQuick
import QtQuick.Shapes
import qs.theme

// A cup seen from above with latte art poured into the crema, on the 24px grid of CoffeeIcon.
// art: "heart", "tulip" or "rosetta".
Item {
    id: root

    property string art: "heart"
    property int size: 22

    readonly property var arts: ({
        heart: {
            foam: "M11 15.8C8.4 14.2 7 12.9 7 11.3A2 2 0 0 1 11 11.3A2 2 0 0 1 15 11.3C15 12.9 13.6 14.2 11 15.8Z",
            cut: ""
        },
        tulip: {
            foam: "M7.4 13.2A3.6 2.4 0 0 0 14.6 13.2A3.6 1.1 0 0 1 7.4 13.2ZM8.2 10.9A2.8 2 0 0 0 13.8 10.9A2.8 0.9 0 0 1 8.2 10.9ZM9.4 8.6A1.6 1.6 0 1 0 12.6 8.6A1.6 1.6 0 1 0 9.4 8.6Z",
            cut: "M11 7.2V16.6"
        },
        rosetta: {
            foam: "M11 6.5C14.2 9 14.2 14 11 17C7.8 14 7.8 9 11 6.5Z",
            cut: "M9.2 9.6 11 10.9 12.8 9.6M8.8 12.1 11 13.6 13.2 12.1M9.4 14.5 11 15.7 12.6 14.5M11 7.5V17.5"
        }
    })
    readonly property var a: arts[art] ?? arts.heart

    implicitWidth: size
    implicitHeight: size

    Shape {
        width: 24
        height: 24
        scale: root.size / 24
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        // the handle, then the rim holding the coffee
        ShapePath {
            strokeColor: Theme.c.ink
            strokeWidth: 2.4
            capStyle: ShapePath.RoundCap
            fillColor: "transparent"
            PathSvg { path: "M19.5 12H22.5" }
        }
        ShapePath {
            strokeColor: Theme.c.ink
            strokeWidth: 1.8
            fillColor: Theme.c.liquid
            PathAngleArc { centerX: 11; centerY: 12; radiusX: 8.2; radiusY: 8.2; startAngle: 0; sweepAngle: 360 }
        }
        ShapePath {
            strokeColor: "transparent"
            fillColor: Theme.c.foam
            PathSvg { path: root.a.foam }
        }
        ShapePath {
            strokeColor: Theme.c.liquid
            strokeWidth: 0.9
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            fillColor: "transparent"
            PathSvg { path: root.a.cut }
        }
    }
}
