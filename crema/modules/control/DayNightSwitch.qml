import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// Latte / espresso switch: a cup whose fill flips between milky latte and dark espresso.
Tap {
    id: root

    readonly property int cup: 30

    implicitWidth: row.implicitWidth + 24
    implicitHeight: 40
    onClicked: Theme.toggle()

    Rectangle {
        anchors.fill: parent
        z: -2
        radius: Theme.radius
        color: Theme.c.raised
        border.width: Theme.border
        border.color: Theme.c.brass

        Behavior on color { CAnim {} }
    }

    Row {
        id: row
        anchors.centerIn: parent
        spacing: 8

        Item {
            width: root.cup
            height: root.cup
            anchors.verticalCenter: parent.verticalCenter

            Shape {
                width: 24
                height: 24
                scale: root.cup / 24
                transformOrigin: Item.TopLeft
                preferredRendererType: Shape.CurveRenderer

                // Body, then foam / crema band across the top, then rim, handle and saucer.
                ShapePath {
                    strokeColor: Theme.c.ink
                    strokeWidth: 2
                    capStyle: ShapePath.RoundCap
                    joinStyle: ShapePath.RoundJoin
                    fillColor: Theme.dark ? "#2a170c" : "#e0c49b"
                    Behavior on fillColor { CAnim { duration: Theme.anim.fast } }
                    Behavior on strokeColor { CAnim {} }
                    PathSvg { path: "M5 9h11v4.5A5.5 5.5 0 0 1 10.5 19A5.5 5.5 0 0 1 5 13.5Z" }
                }
                ShapePath {
                    strokeColor: "transparent"
                    fillColor: Theme.dark ? "#c08a52" : "#fbf4ea"
                    Behavior on fillColor { CAnim { duration: Theme.anim.fast } }
                    PathSvg { path: "M6 10h9v2H6Z" }
                }
                ShapePath {
                    strokeColor: Theme.c.ink
                    strokeWidth: 2
                    fillColor: "transparent"
                    capStyle: ShapePath.RoundCap
                    joinStyle: ShapePath.RoundJoin
                    Behavior on strokeColor { CAnim {} }
                    PathSvg { path: "M16 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16M3.5 21.5h15" }
                }
            }
        }

        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: Theme.dark ? "Espresso" : "Latte"
            font.pixelSize: Theme.size.label
            font.weight: Font.Medium
        }
    }
}
