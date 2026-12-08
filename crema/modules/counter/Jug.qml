import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// A jug on the counter by what it pours: the kettle (water), the steel milk jug (whole), the oat carton. Pick it up
// and carry it; with its spout over the glass it tips and pours, the longer the fuller. spout is where the spout
// is, in space's coordinates; whoever knows where the glass is says when it is over it.
Prop {
    id: root

    property string liquid
    property Item space
    property bool over: false
    property point spout
    signal poured(string liquid, real dt)

    readonly property point tip: ({ water: Qt.point(12, 30), whole: Qt.point(14, 34), oat: Qt.point(39, 14) })[liquid] ?? Qt.point(0, 0)
    readonly property color stream: ({ water: "#cfe3ea", whole: "#fbf6ee", oat: "#e6d2ae" })[liquid] ?? "white"
    property real last: 0
    // carried this far from where it stands, and where it was picked up
    property real dx: 0
    property real dy: 0
    property real px: 0
    property real py: 0
    Behavior on dx { enabled: !root.pressed; Anim { duration: Theme.anim.normal } }
    Behavior on dy { enabled: !root.pressed; Anim { duration: Theme.anim.normal } }

    label: ({ water: "Hot water", whole: "Whole milk", oat: "Oat milk" })[liquid] ?? ""
    artWidth: 96
    artHeight: 130
    scale: 1 // it moves instead
    lifts: !pressed
    cursorShape: pressed ? Qt.ClosedHandCursor : Qt.OpenHandCursor

    function aim(): void {
        if (space)
            spout = mapToItem(space, (width - artWidth) / 2 + dx + tip.x, dy + tip.y);
    }

    Timer {
        id: flow
        interval: 16
        repeat: true
        onTriggered: {
            const now = Date.now();
            if (root.over)
                root.poured(root.liquid, (now - root.last) / 1000);
            root.last = now;
        }
    }
    onPressed: m => {
        px = m.x;
        py = m.y;
        last = Date.now();
        aim();
        flow.start();
    }
    onPositionChanged: m => {
        if (!pressed)
            return;
        dx = m.x - px;
        dy = m.y - py;
        aim();
    }
    onReleased: {
        flow.stop();
        dx = 0;
        dy = 0;
    }
    onCanceled: {
        flow.stop();
        dx = 0;
        dy = 0;
    }

    Item {
        id: art
        x: root.dx
        y: root.dy
        width: root.artWidth
        height: root.artHeight
        // tips around the spout, so the stream leaves from where it was aimed
        transform: Rotation {
            origin.x: root.tip.x
            origin.y: root.tip.y
            angle: root.over ? -40 : 0
            Behavior on angle { Anim { duration: Theme.anim.fast } }
        }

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
