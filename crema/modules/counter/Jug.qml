import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// A jug on the counter by what it pours: the kettle (water), the steel milk jug (whole), the oat carton. Hold it
// and it tips and pours, the longer the fuller.
Prop {
    id: root

    property string liquid
    signal poured(string liquid, real dt)

    readonly property bool pouring: flow.running
    readonly property color stream: ({ water: "#cfe3ea", whole: "#fbf6ee", oat: "#e6d2ae" })[liquid] ?? "white"
    property real last: 0

    label: ({ water: "Hot water", whole: "Whole milk", oat: "Oat milk" })[liquid] ?? ""
    artWidth: 96
    artHeight: 130

    Timer {
        id: flow
        interval: 16
        repeat: true
        onTriggered: {
            const now = Date.now();
            root.poured(root.liquid, (now - root.last) / 1000);
            root.last = now;
        }
    }
    onPressed: {
        last = Date.now();
        flow.start();
    }
    onReleased: flow.stop()
    onCanceled: flow.stop()

    // the pour, from the tipped spout down to the counter
    Rectangle {
        x: -27
        y: 84
        width: 5
        height: root.pouring ? 46 : 0
        radius: 2.5
        color: root.stream
        border.width: 1
        border.color: "#30000000"
        Behavior on height { Anim { duration: Theme.anim.fast } }
    }

    Item {
        id: art
        width: root.artWidth
        height: root.artHeight
        transformOrigin: Item.BottomRight
        rotation: root.pouring ? -28 : 0
        Behavior on rotation { Anim { duration: Theme.anim.fast } }

        // the kettle: a round steel body, a gooseneck spout and a wooden knob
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
            }
            Rectangle {
                x: 26
                y: 46
                width: 68
                height: 84
                radius: 22
                gradient: Gradient {
                    GradientStop { position: 0; color: "#e2ddd6" }
                    GradientStop { position: 1; color: "#9a9188" }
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
                color: "#b9b2a8"
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: -8
                    width: 14
                    height: 10
                    radius: 5
                    color: "#9a6433"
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
                    strokeColor: "#8f877d"
                    strokeWidth: 1
                    fillGradient: LinearGradient {
                        x1: 0; y1: 0; x2: 100; y2: 0
                        GradientStop { position: 0; color: "#cfc9c1" }
                        GradientStop { position: 0.4; color: "#f2eee8" }
                        GradientStop { position: 1; color: "#9a9188" }
                    }
                    startX: 14; startY: 34
                    PathLine { x: 30; y: 40 }
                    PathLine { x: 76; y: 40 }
                    PathLine { x: 86; y: 130 }
                    PathLine { x: 20; y: 130 }
                    PathLine { x: 30; y: 50 }
                    PathLine { x: 14; y: 34 }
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
            Rectangle { // a cream band
                x: 26
                y: 84
                width: 56
                height: 14
                color: "#fbf6ee"
                opacity: 0.9
            }
        }

        // the oat carton: a tall box with a gable top and a cap
        Item {
            visible: root.liquid === "oat"
            anchors.fill: parent
            Rectangle {
                x: 26
                y: 30
                width: 56
                height: 100
                radius: 3
                color: "#e6d2ae"
                border.width: 1
                border.color: "#b59a6c"
                Rectangle { // the label band
                    y: 40
                    width: parent.width
                    height: 34
                    color: "#7a8a4a"
                    Txt {
                        anchors.centerIn: parent
                        text: "OAT"
                        display: true
                        font.weight: Font.Bold
                        font.letterSpacing: 2
                        color: "#f6efe4"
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
            }
            Rectangle { // the cap, at the corner it pours from
                x: 32
                y: 14
                width: 14
                height: 8
                radius: 2
                color: "#7a8a4a"
            }
        }
    }
}
