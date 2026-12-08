import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// A jug on the counter by what it pours: the kettle (water), the steel milk jug (whole), the oat carton. Pick it up
// and carry it (Prop's carry); with its spout over the glass it tips and pours, the longer the fuller.
Prop {
    id: root

    property string liquid

    carry: true
    tip: ({ water: Qt.point(12, 30), whole: Qt.point(14, 34), oat: Qt.point(39, 14) })[liquid] ?? Qt.point(0, 0)
    stream: ({ water: "#cfe3ea", whole: "#fbf6ee", oat: "#e6d2ae" })[liquid] ?? "white"
    label: ({ water: "Hot water", whole: "Whole milk", oat: "Oat milk" })[liquid] ?? ""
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
            visible: root.liquid === "water"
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

        // the milk jug: a steel pitcher, wider at the foot, its spout to the left
        Item {
            visible: root.liquid === "whole"
            anchors.fill: parent
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeColor: "#7d746a"
                    strokeWidth: 1
                    joinStyle: ShapePath.RoundJoin
                    fillGradient: LinearGradient {
                        x1: 18; y1: 0; x2: 88; y2: 0
                        GradientStop { position: 0; color: "#a59c92" }
                        GradientStop { position: 0.28; color: "#f6f3ee" }
                        GradientStop { position: 0.45; color: "#cdc6bd" }
                        GradientStop { position: 0.8; color: "#b3aba1" }
                        GradientStop { position: 1; color: "#7f766c" }
                    }
                    startX: 14; startY: 34
                    PathLine { x: 30; y: 40 }
                    PathLine { x: 76; y: 40 }
                    PathLine { x: 86; y: 130 }
                    PathLine { x: 20; y: 130 }
                    PathLine { x: 30; y: 50 }
                    PathLine { x: 14; y: 34 }
                }
                ShapePath { // the rolled rim
                    fillColor: "transparent"
                    strokeColor: "#e8e3dc"
                    strokeWidth: 2
                    capStyle: ShapePath.RoundCap
                    startX: 15; startY: 34
                    PathLine { x: 30; y: 39 }
                    PathLine { x: 76; y: 39 }
                }
                ShapePath { // a long highlight down the front
                    fillColor: "transparent"
                    strokeColor: "#c0ffffff"
                    strokeWidth: 3
                    capStyle: ShapePath.RoundCap
                    startX: 40; startY: 50
                    PathLine { x: 36; y: 122 }
                }
                ShapePath { // the measuring lines inside, etched
                    fillColor: "transparent"
                    strokeColor: "#5a8f877d"
                    strokeWidth: 1
                    startX: 66; startY: 70
                    PathLine { x: 74; y: 70 }
                    PathMove { x: 67; y: 86 }
                    PathLine { x: 76; y: 86 }
                    PathMove { x: 68; y: 102 }
                    PathLine { x: 78; y: 102 }
                }
            }
            Rectangle { // the handle
                x: 78
                y: 52
                width: 18
                height: 46
                radius: 9
                color: "transparent"
                border.width: 5
                border.color: "#8f877d"
            }
        }

        // the oat carton: a tall box with a gable top, a cap, a printed oat and a fold line
        Item {
            visible: root.liquid === "oat"
            anchors.fill: parent
            Rectangle {
                x: 26
                y: 30
                width: 56
                height: 100
                radius: 3
                border.width: 1
                border.color: "#b59a6c"
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: "#f2e2c4" }
                    GradientStop { position: 0.7; color: "#e6d2ae" }
                    GradientStop { position: 0.72; color: "#d3bd94" } // the corner fold
                    GradientStop { position: 1; color: "#c9b086" }
                }
                Rectangle { // the label band
                    y: 40
                    width: parent.width
                    height: 34
                    color: "#7a8a4a"
                    Txt {
                        anchors.centerIn: parent
                        anchors.verticalCenterOffset: -3
                        text: "OAT"
                        display: true
                        font.weight: Font.Bold
                        font.letterSpacing: 2
                        color: "#f6efe4"
                    }
                    Rectangle { // a wavy cream line under it
                        anchors.horizontalCenter: parent.horizontalCenter
                        anchors.bottom: parent.bottom
                        anchors.bottomMargin: 5
                        width: 30
                        height: 2
                        radius: 1
                        color: "#e6d2ae"
                    }
                }
                Shape { // an oat grain, printed
                    x: 22
                    y: 14
                    width: 14
                    height: 22
                    preferredRendererType: Shape.CurveRenderer
                    ShapePath {
                        fillColor: "#c9a35c"
                        strokeColor: "#8a6a32"
                        strokeWidth: 1
                        startX: 7; startY: 1
                        PathQuad { x: 7; y: 21; controlX: 15; controlY: 11 }
                        PathQuad { x: 7; y: 1; controlX: -1; controlY: 11 }
                    }
                }
            }
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath { // the gable
                    fillColor: "#d8c29a"
                    strokeColor: "#b59a6c"
                    strokeWidth: 1
                    startX: 26; startY: 30
                    PathLine { x: 40; y: 12 }
                    PathLine { x: 68; y: 12 }
                    PathLine { x: 82; y: 30 }
                    PathLine { x: 26; y: 30 }
                }
                ShapePath { // the sealed seam on top
                    fillColor: "#cbb489"
                    strokeColor: "#b59a6c"
                    strokeWidth: 1
                    startX: 40; startY: 12
                    PathLine { x: 40; y: 8 }
                    PathLine { x: 68; y: 8 }
                    PathLine { x: 68; y: 12 }
                }
            }
            Rectangle { // the cap, at the corner it pours from
                x: 32
                y: 14
                width: 14
                height: 8
                radius: 2
                color: "#7a8a4a"
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: 1
                    width: 10
                    height: 1
                    color: "#a0b06a"
                }
            }
        }
    }
}
