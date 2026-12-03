import QtQuick
import QtQuick.Shapes
import qs.theme

// A cup seen from above with latte art poured into the crema, on the 24px grid of CoffeeIcon.
// art: "heart", "tulip", "rosetta", "swan" (the swan comes with a full loyalty card), or a season's: "pumpkin", "fir".
Item {
    id: root

    property string art: "heart"
    property int size: 22
    property real poured: 1 // 0..1: the art spreading out from the middle of the cup as it is poured
    readonly property string seasonal: ({ 1: "heart", 9: "pumpkin", 11: "fir" })[Theme.month] ?? "" // February, October, December

    readonly property var arts: ({
        heart: {
            foam: "M11 15.8C8.4 14.2 7 12.9 7 11.3A2 2 0 0 1 11 11.3A2 2 0 0 1 15 11.3C15 12.9 13.6 14.2 11 15.8Z",
            cut: ""
        },
        tulip: {
            foam: "M7.4 13.2A3.6 2.4 0 0 0 14.6 13.2A3.6 1.1 0 0 1 7.4 13.2ZM8.2 10.9A2.8 2 0 0 0 13.8 10.9A2.8 0.9 0 0 1 8.2 10.9ZM9.4 8.6A1.6 1.6 0 1 0 12.6 8.6A1.6 1.6 0 1 0 9.4 8.6Z",
            cut: "M11 7.2V16.6"
        },
        swan: {
            // a half-moon body with layered wings, the neck curving up into a small head
            foam: "M5.8 12.2C6.2 16.6 12.8 17.8 15.8 13.4C13.6 12.4 9.6 12.8 5.8 12.2ZM10.7 7.6A1.6 1.6 0 1 0 13.9 7.6A1.6 1.6 0 1 0 10.7 7.6ZM10.9 7.2 9.2 8.1 11 8.5Z",
            cut: "M7.8 13.3 9 15.4M9.9 13.4 10.8 15.8M12 13.3 12.6 15.5",
            neck: "M14.8 13.4C16.9 11.4 16.3 8.2 13.4 7.6"
        },
        pumpkin: {
            // a squat round body cut into ribs, with a curled stem
            foam: "M6.6 12.7A4.4 3.5 0 1 0 15.4 12.7A4.4 3.5 0 1 0 6.6 12.7Z",
            cut: "M11 9.5V15.9M8.8 9.9C7.8 11.6 7.8 13.9 8.8 15.5M13.2 9.9C14.2 11.6 14.2 13.9 13.2 15.5",
            neck: "M11 9.4C10.9 8.4 11.5 7.5 12.6 7.3"
        },
        fir: {
            // two tiers and a trunk
            foam: "M11 6.4 14 10.6H12.6L15.2 14.7H6.8L9.4 10.6H8ZM10.2 14.6H11.8V17H10.2Z",
            cut: ""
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
        Shape {
            width: 24
            height: 24
            opacity: Math.min(1, root.poured * 2)
            preferredRendererType: Shape.CurveRenderer
            transform: Scale { origin.x: 11; origin.y: 12; xScale: root.poured; yScale: root.poured }

            ShapePath {
                strokeColor: "transparent"
                fillColor: Theme.c.foam
                PathSvg { path: root.a.foam }
            }
            ShapePath {
                strokeColor: Theme.c.foam
                strokeWidth: 1.5
                capStyle: ShapePath.RoundCap
                fillColor: "transparent"
                PathSvg { path: root.a.neck ?? "" }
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
}
