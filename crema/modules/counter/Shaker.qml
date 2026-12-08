import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// A shaker of something to dust on top. Pick it up and carry it (Prop's carry); over the glass it turns over and
// shakes, and the powder falls from its holes, the longer the thicker.
Prop {
    id: root

    property string topping
    readonly property color tone: ({ cocoa: "#5a3422", cinnamon: "#a8642c", nutmeg: "#8a5a34", shavings: "#3a1e10" })[topping] ?? "#999"
    property real shake: 0 // -1..1 while it shakes
    property real turn: over ? 160 : 0 // turned over the glass on its holes
    Behavior on turn { Anim { duration: Theme.anim.fast } }

    carry: true
    tip: Qt.point(24, 2) // the middle of the cap's holes
    pours: "dust"
    stream: tone
    label: topping === "shavings" ? "Choc shavings" : topping.charAt(0).toUpperCase() + topping.slice(1)
    artWidth: 48
    artHeight: 92

    SequentialAnimation on shake {
        running: root.over
        loops: Animation.Infinite
        Anim { to: 1; duration: Theme.anim.fast }
        Anim { to: -1; duration: Theme.anim.fast }
        onStopped: root.shake = 0
    }

    Item {
        width: root.artWidth
        height: root.artHeight
        transform: Rotation {
            origin.x: root.tip.x
            origin.y: root.tip.y
            angle: root.turn + 10 * root.shake
        }

        Rectangle { // the glass jar
            y: 22
            width: root.artWidth
            height: root.artHeight - 22
            radius: 8
            color: "#40f2ede6"
            border.width: 1
            border.color: "#8f877d"
            Rectangle { // the powder in it, a soft heap
                anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 3 }
                height: parent.height * 0.62
                radius: 5
                gradient: Gradient {
                    GradientStop { position: 0; color: Qt.lighter(root.tone, 1.25) }
                    GradientStop { position: 0.12; color: root.tone }
                    GradientStop { position: 1; color: Qt.darker(root.tone, 1.3) }
                }
                Repeater { // grain in it
                    model: 14
                    Rectangle {
                        required property int index
                        x: 3 + (index * 29) % 34
                        y: 6 + (index * 17) % 34
                        width: 2
                        height: 2
                        radius: 1
                        color: index % 2 ? Qt.lighter(root.tone, 1.35) : Qt.darker(root.tone, 1.5)
                        opacity: 0.7
                    }
                }
            }
            Rectangle { // the glass's light
                x: 5
                y: 6
                width: 4
                height: parent.height - 14
                radius: 2
                color: "#90ffffff"
            }
            Rectangle {
                x: parent.width - 9
                y: 10
                width: 2
                height: 18
                radius: 1
                color: "#60ffffff"
            }
            Rectangle { // the label
                anchors.horizontalCenter: parent.horizontalCenter
                y: 14
                width: parent.width - 14
                height: 14
                radius: 2
                color: "#f6efe4"
                Txt {
                    anchors.centerIn: parent
                    text: root.topping.slice(0, 3).toUpperCase()
                    font.pixelSize: 9
                    font.weight: Font.Bold
                    font.letterSpacing: 1
                    color: "#3a271a"
                }
            }
        }
        Shape { // the steel cap, domed, its holes in the top
            width: root.artWidth
            height: 26
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "#7d746a"
                strokeWidth: 1
                fillGradient: LinearGradient {
                    x1: 2; y1: 0; x2: 46; y2: 0
                    GradientStop { position: 0; color: "#8f877d" }
                    GradientStop { position: 0.3; color: "#f1ede7" }
                    GradientStop { position: 0.6; color: "#c2bab0" }
                    GradientStop { position: 1; color: "#7f766c" }
                }
                startX: 2; startY: 26
                PathLine { x: 2; y: 14 }
                PathQuad { x: 46; y: 14; controlX: 24; controlY: -6 }
                PathLine { x: 46; y: 26 }
                PathLine { x: 2; y: 26 }
            }
            ShapePath { // the rolled edge
                fillColor: "transparent"
                strokeColor: "#6f675e"
                strokeWidth: 1
                startX: 2; startY: 19
                PathLine { x: 46; y: 19 }
            }
        }
        Repeater { // the holes
            model: [[17, 6], [24, 5], [31, 6], [20, 10], [28, 10], [13, 11], [35, 11]]
            Rectangle {
                required property var modelData
                x: modelData[0] - 1.25
                y: modelData[1] - 1.25
                width: 2.5
                height: 2.5
                radius: 1.25
                color: "#3a3532"
            }
        }
    }
}
