import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// The kettle of hot water (the milk is in the fridge's cartons and the pitcher). Pick it up and carry it (Prop's
// carry); with its spout over the glass it tips and pours, the longer the fuller.
Prop {
    id: root

    carry: true
    tip: Qt.point(12, 30)
    stream: "#cfe3ea"
    label: "Hot water"
    artWidth: 96
    artHeight: 130

    Item {
        width: root.artWidth
        height: root.artHeight
        // tips around the spout, so the stream leaves from where it was aimed
        transform: Rotation {
            origin.x: root.tip.x
            origin.y: root.tip.y
            angle: root.over ? -40 : 0
            Behavior on angle { Anim { duration: Theme.anim.fast } }
        }

        // the kettle: a round steel body, a gooseneck spout, a black handle and a wooden knob
        Item {
            anchors.fill: parent
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath { // the gooseneck
                    fillColor: "transparent"
                    strokeColor: "#8f877d"
                    strokeWidth: 6
                    capStyle: ShapePath.RoundCap
                    startX: 34; startY: 100
                    PathQuad { x: 12; y: 30; controlX: 4; controlY: 96 }
                }
                ShapePath { // light along it
                    fillColor: "transparent"
                    strokeColor: "#d8d2ca"
                    strokeWidth: 2
                    capStyle: ShapePath.RoundCap
                    startX: 32; startY: 97
                    PathQuad { x: 12; y: 33; controlX: 4; controlY: 92 }
                }
            }
            Rectangle {
                x: 26
                y: 46
                width: 68
                height: 84
                radius: 22
                border.width: 1
                border.color: "#7d746a"
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: "#a59c92" }
                    GradientStop { position: 0.3; color: "#f1ede7" }
                    GradientStop { position: 0.55; color: "#c9c2b9" }
                    GradientStop { position: 1; color: "#857c72" }
                }
                Rectangle { // the window: the water's level behind it
                    x: 12
                    y: 18
                    width: 8
                    height: 50
                    radius: 4
                    color: "#3a3532"
                    Rectangle {
                        anchors.bottom: parent.bottom
                        anchors.margins: 1
                        x: 1
                        width: 6
                        height: 30
                        radius: 3
                        color: "#8fb9c6"
                    }
                }
                Rectangle { // the base band
                    anchors.bottom: parent.bottom
                    width: parent.width
                    height: 10
                    radius: 5
                    color: "#2a2523"
                }
            }
            Rectangle { // the handle
                x: 80
                y: 54
                width: 18
                height: 56
                radius: 9
                color: "transparent"
                border.width: 5
                border.color: "#2a2523"
            }
            Rectangle { // the lid and knob
                x: 40
                y: 40
                width: 40
                height: 10
                radius: 5
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: "#9a9188" }
                    GradientStop { position: 0.4; color: "#e2ddd6" }
                    GradientStop { position: 1; color: "#8f877d" }
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: -8
                    width: 14
                    height: 10
                    radius: 5
                    gradient: Gradient {
                        GradientStop { position: 0; color: "#c08a52" }
                        GradientStop { position: 1; color: "#7a4a24" }
                    }
                }
            }
        }
    }
}
