import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// The ice bin: a double-walled steel bucket heaped with cubes, a scoop standing in them. Tap it for a scoop of ice
// in the cup; picked once the cup has its ice.
Prop {
    id: root

    property bool iced: false

    label: iced ? "Iced" : "Ice"
    picked: iced
    artWidth: 90
    artHeight: 84

    // the heap, above the rim: cubes at all angles, each lit on one face
    Repeater {
        model: 11
        Rectangle {
            required property int index
            readonly property real s: 15 + (index * 7) % 6
            x: 12 + (index * 23) % 62
            y: 16 + (index % 3) * 6 - (index % 2) * 4 - (index > 3 && index < 8 ? 6 : 0)
            width: s
            height: s
            radius: s * 0.24
            rotation: (index * 37) % 60 - 30
            color: "#d8eef6"
            border.width: 1
            border.color: "#ffffff"
            Rectangle {
                x: 3
                y: 3
                width: parent.width * 0.45
                height: 2
                radius: 1
                color: "#ffffff"
            }
            Rectangle {
                anchors.right: parent.right
                anchors.bottom: parent.bottom
                anchors.margins: 2
                width: parent.width * 0.4
                height: parent.height * 0.4
                radius: 3
                color: "#30a8c8d8"
            }
        }
    }
    // the scoop, standing in the ice
    Rectangle {
        x: 56
        y: 0
        width: 7
        height: 36
        radius: 3.5
        rotation: 18
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#8f877d" }
            GradientStop { position: 0.4; color: "#efeae3" }
            GradientStop { position: 1; color: "#8f877d" }
        }
    }
    // the bucket: a tapered steel body with a rolled rim and two ring handles
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "#7d746a"
            strokeWidth: 1
            joinStyle: ShapePath.RoundJoin
            fillGradient: LinearGradient {
                x1: 6; y1: 0; x2: 84; y2: 0
                GradientStop { position: 0; color: "#9a9188" }
                GradientStop { position: 0.25; color: "#f4f1ec" }
                GradientStop { position: 0.5; color: "#cdc6bd" }
                GradientStop { position: 1; color: "#7f766c" }
            }
            startX: 6; startY: 34
            PathLine { x: 84; y: 34 }
            PathLine { x: 76; y: 84 }
            PathLine { x: 14; y: 84 }
            PathLine { x: 6; y: 34 }
        }
        ShapePath { // the frost on the steel, beading low on it
            strokeColor: "transparent"
            fillGradient: LinearGradient {
                x1: 0; y1: 40; x2: 0; y2: 84
                GradientStop { position: 0; color: "#00ffffff" }
                GradientStop { position: 1; color: "#40e8f4ff" }
            }
            startX: 8; startY: 40
            PathLine { x: 82; y: 40 }
            PathLine { x: 76; y: 84 }
            PathLine { x: 14; y: 84 }
        }
        ShapePath { // the bands pressed into it
            fillColor: "transparent"
            strokeColor: "#60000000"
            strokeWidth: 1
            startX: 9; startY: 48
            PathLine { x: 81; y: 48 }
            PathMove { x: 12; y: 72 }
            PathLine { x: 78; y: 72 }
        }
    }
    Rectangle { // the rim
        x: 3
        y: 31
        width: 84
        height: 6
        radius: 3
        gradient: Gradient {
            GradientStop { position: 0; color: "#f4f1ec" }
            GradientStop { position: 1; color: "#9a9188" }
        }
    }
    Repeater { // the handles
        model: 2
        Rectangle {
            required property int index
            x: index ? 80 : -2
            y: 44
            width: 12
            height: 14
            radius: 6
            color: "transparent"
            border.width: 2.5
            border.color: "#8f877d"
        }
    }
    Repeater { // beads of cold
        model: 9
        Rectangle {
            required property int index
            x: 16 + (index * 29) % 58
            y: 52 + (index * 13) % 26
            width: 2.5
            height: 3.2
            radius: 1.25
            color: "#70ffffff"
        }
    }
}
