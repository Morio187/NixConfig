import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// A carton of milk out of the fridge: whole, oat, almond, soy or coconut (the milk menu perk), each its own print (a drop, an oat grain, an
// almond, a soy pod, a coconut) on a gable-topped box, with a bar under it for what is left. Carried like the jugs, it pours
// cold milk into the glass or the pitcher. Out of milk, it cannot be lifted; its tag offers a refill instead.
Prop {
    id: root

    property string milk: "whole"
    property real stock: 1 // what is left, of a full carton
    property int refill: 2 // beans for a new one
    property string into: "" // where it is pouring: "cup" or "pitcher"

    readonly property var look: ({
        whole: { band: "#2f5f9a", box: "#f6f3ee", name: "WHOLE", mark: "#2f5f9a", path: "M 7 1 C 12 8 14 12 14 15 A 7 7 0 0 1 0 15 C 0 12 2 8 7 1 Z" },
        oat: { band: "#7a8a4a", box: "#f2e2c4", name: "OAT", mark: "#c9a35c", path: "M 7 0 Q 15 10 7 21 Q -1 10 7 0 Z" },
        almond: { band: "#9a6a3e", box: "#f4eadb", name: "ALMOND", mark: "#b07a44", path: "M 7 0 Q 15 9 10 18 Q 7 22 4 18 Q -1 9 7 0 Z" },
        soy: { band: "#5e8a3a", box: "#f1ecd8", name: "SOY", mark: "#8aa84a", path: "M 2 3 Q 8 -1 12 4 Q 15 10 12 16 Q 8 22 2 18 Q 5 10 2 3 Z" },
        coconut: { band: "#6a4a32", box: "#f7f3ea", name: "COCONUT", mark: "#7a5a3e", path: "M 7 2 A 7 7 0 1 1 6.9 2 Z M 4 8 A 1.2 1.2 0 1 0 4.1 8 Z" }
    })[milk]
    readonly property bool out: stock <= 0.001

    objectName: "carton" // lifted from the back of the counter, over the props
    carry: !out
    tip: Qt.point(12, 8)
    stream: ({ whole: "#fbf6ee", oat: "#e6d2ae", almond: "#efe2cc", soy: "#f1e8d2", coconut: "#f7f2e8" })[milk] ?? "white"
    label: out ? `Out · ${refill} to refill` : look.name.charAt(0) + look.name.slice(1).toLowerCase()
    picked: out
    artWidth: 60
    artHeight: 108

    Item {
        width: root.artWidth
        height: root.artHeight
        opacity: root.out ? 0.45 : 1
        transform: Rotation {
            origin.x: root.tip.x
            origin.y: root.tip.y
            angle: root.over ? -55 : 0
            Behavior on angle { Anim { duration: Theme.anim.fast } }
        }

        Rectangle { // the box, its corner fold catching less light
            x: 6
            y: 26
            width: 48
            height: 78
            radius: 3
            border.width: 1
            border.color: Qt.darker(root.look.box, 1.3)
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0; color: Qt.lighter(root.look.box, 1.03) }
                GradientStop { position: 0.68; color: root.look.box }
                GradientStop { position: 0.7; color: Qt.darker(root.look.box, 1.08) }
                GradientStop { position: 1; color: Qt.darker(root.look.box, 1.16) }
            }
            Shape { // the print
                x: 17
                y: 8
                width: 15
                height: 22
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    fillColor: root.look.mark
                    strokeColor: Qt.darker(root.look.mark, 1.4)
                    strokeWidth: 1
                    PathSvg { path: root.look.path }
                }
            }
            Rectangle { // the band with its name
                y: 34
                width: parent.width
                height: 26
                color: root.look.band
                Txt {
                    anchors.centerIn: parent
                    anchors.verticalCenterOffset: -2
                    text: root.look.name
                    font.pixelSize: root.look.name.length > 4 ? 8 : 10
                    font.weight: Font.Bold
                    font.letterSpacing: 1.4
                    color: "#f6efe4"
                }
                Rectangle { // a cream line under it
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: parent.bottom
                    anchors.bottomMargin: 4
                    width: 22
                    height: 1.5
                    radius: 1
                    color: Qt.lighter(root.look.box, 1.05)
                }
            }
            Rectangle { // a cold bead or two on the box
                x: 8
                y: 66
                width: 2.5
                height: 3
                radius: 1.25
                color: "#60ffffff"
            }
        }
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // the gable
                fillColor: Qt.darker(root.look.box, 1.06)
                strokeColor: Qt.darker(root.look.box, 1.3)
                strokeWidth: 1
                joinStyle: ShapePath.RoundJoin
                startX: 6; startY: 26
                PathLine { x: 18; y: 10 }
                PathLine { x: 42; y: 10 }
                PathLine { x: 54; y: 26 }
                PathLine { x: 6; y: 26 }
            }
            ShapePath { // the sealed seam on top
                fillColor: Qt.darker(root.look.box, 1.12)
                strokeColor: Qt.darker(root.look.box, 1.3)
                strokeWidth: 1
                startX: 18; startY: 10
                PathLine { x: 18; y: 5 }
                PathLine { x: 42; y: 5 }
                PathLine { x: 42; y: 10 }
            }
        }
        Rectangle { // the cap, at the corner it pours from
            x: 8
            y: 9
            width: 12
            height: 7
            radius: 2
            color: root.look.band
            Rectangle {
                anchors.horizontalCenter: parent.horizontalCenter
                y: 1
                width: 8
                height: 1
                color: Qt.lighter(root.look.band, 1.5)
            }
        }
    }
    Rectangle { // what is left, a bar on the shelf's edge under it
        anchors.horizontalCenter: parent.horizontalCenter
        y: root.artHeight - 2
        width: 40
        height: 4
        radius: 2
        color: "#40000000"
        Rectangle {
            width: parent.width * Math.max(0, root.stock)
            height: parent.height
            radius: 2
            color: root.stock < 0.25 ? Theme.c.cherry : Theme.c.sage
        }
    }
}
