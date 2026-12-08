import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// A syrup bottle with a pour spout. Pick it up and carry it (Prop's carry); over the glass it tips and drizzles its
// syrup in, and it sinks to the bottom.
Prop {
    id: root

    property string syrup
    readonly property color tone: ({ vanilla: "#e9cf7c", caramel: "#b86a24", hazelnut: "#a8743a", lavender: "#9a86c0", chocolate: "#4a2616" })[syrup] ?? "#999"

    carry: true
    tip: Qt.point(28, 2) // the spout's mouth
    pours: "drizzle"
    stream: tone
    label: syrup.charAt(0).toUpperCase() + syrup.slice(1)
    artWidth: 56
    artHeight: 150

    Item {
        width: root.artWidth
        height: root.artHeight
        transform: Rotation {
            origin.x: root.tip.x
            origin.y: root.tip.y
            angle: root.over ? -130 : 0
            Behavior on angle { Anim { duration: Theme.anim.fast } }
        }

        // the bottle: a tall glass body with shoulders up into the neck, the syrup in it
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // the syrup, up to the shoulder
                strokeColor: "transparent"
                fillGradient: LinearGradient {
                    x1: 2; y1: 0; x2: 54; y2: 0
                    GradientStop { position: 0; color: Qt.darker(root.tone, 1.35) }
                    GradientStop { position: 0.3; color: Qt.lighter(root.tone, 1.15) }
                    GradientStop { position: 0.7; color: root.tone }
                    GradientStop { position: 1; color: Qt.darker(root.tone, 1.5) }
                }
                startX: 4; startY: 70
                PathQuad { x: 18; y: 60; controlX: 4; controlY: 60 }
                PathLine { x: 38; y: 60 }
                PathQuad { x: 52; y: 70; controlX: 52; controlY: 60 }
                PathLine { x: 52; y: 142 }
                PathQuad { x: 46; y: 148; controlX: 52; controlY: 148 }
                PathLine { x: 10; y: 148 }
                PathQuad { x: 4; y: 142; controlX: 4; controlY: 148 }
                PathLine { x: 4; y: 70 }
            }
            ShapePath { // the glass
                fillColor: "#24ffffff"
                strokeColor: "#9aa8ac"
                strokeWidth: 1.5
                joinStyle: ShapePath.RoundJoin
                startX: 21; startY: 16
                PathLine { x: 21; y: 36 }
                PathQuad { x: 2; y: 62; controlX: 2; controlY: 42 }
                PathLine { x: 2; y: 144 }
                PathQuad { x: 8; y: 150; controlX: 2; controlY: 150 }
                PathLine { x: 48; y: 150 }
                PathQuad { x: 54; y: 144; controlX: 54; controlY: 150 }
                PathLine { x: 54; y: 62 }
                PathQuad { x: 35; y: 36; controlX: 54; controlY: 42 }
                PathLine { x: 35; y: 16 }
            }
            ShapePath { // light down the side
                fillColor: "transparent"
                strokeColor: "#b0ffffff"
                strokeWidth: 3
                capStyle: ShapePath.RoundCap
                startX: 9; startY: 66
                PathLine { x: 9; y: 138 }
            }
            ShapePath {
                fillColor: "transparent"
                strokeColor: "#70ffffff"
                strokeWidth: 2
                capStyle: ShapePath.RoundCap
                startX: 24; startY: 22
                PathLine { x: 24; y: 34 }
            }
        }
        Rectangle { // the collar and the steel pour spout
            x: 18
            y: 12
            width: 20
            height: 8
            radius: 2
            color: "#2a2523"
        }
        Shape {
            width: root.artWidth
            height: 14
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "#7d746a"
                strokeWidth: 1
                fillGradient: LinearGradient {
                    x1: 22; y1: 0; x2: 34; y2: 0
                    GradientStop { position: 0; color: "#9a9188" }
                    GradientStop { position: 0.4; color: "#f1ede7" }
                    GradientStop { position: 1; color: "#8f877d" }
                }
                startX: 23; startY: 13
                PathLine { x: 25; y: 1 }
                PathLine { x: 31; y: 1 }
                PathLine { x: 33; y: 13 }
            }
        }
        Rectangle { // the label, cream paper with the name and a rule
            x: 6
            y: 84
            width: 44
            height: 40
            radius: 3
            color: "#f6efe4"
            border.width: 1
            border.color: "#d9c9ad"
            Rectangle {
                anchors.horizontalCenter: parent.horizontalCenter
                y: 5
                width: parent.width - 12
                height: 1
                color: root.tone
            }
            Txt {
                anchors.centerIn: parent
                text: root.syrup.slice(0, 3).toUpperCase()
                display: true
                font.pixelSize: Theme.size.small
                font.weight: Font.Bold
                font.letterSpacing: 1
                color: "#3a271a"
            }
            Rectangle {
                anchors.horizontalCenter: parent.horizontalCenter
                anchors.bottom: parent.bottom
                anchors.bottomMargin: 5
                width: parent.width - 12
                height: 1
                color: root.tone
            }
        }
    }
}
