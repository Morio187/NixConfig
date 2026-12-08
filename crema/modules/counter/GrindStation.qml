import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../../services/Counter.js" as K

// The grinder and the scale under its spout, with the handle (the portafilter) standing on the scale. Hold the
// grinder and grounds fall into the handle, K.GRIND grams a second; the scale reads them, with a mark at each
// shot's dose (K.DOSE). Tap the handle to lock it into the machine. While it is in, the scale stands empty.
Row {
    id: root

    property real grams: 0 // in the handle
    property bool locked: false // the handle is in the machine
    signal ground(real dt)
    signal lock()

    readonly property var d: K.dose(grams)
    readonly property bool full: grams >= K.BASKET
    readonly property bool grinding: flow.running

    spacing: 0

    // ---- the grinder: a glass hopper of beans on a squat body ----
    Prop {
        id: grinder
        label: root.locked ? "Grinder" : root.full ? "Handle full" : root.grinding ? "Grinding" : "Hold to grind"
        artWidth: 120
        artHeight: 250

        property real last: 0
        Timer {
            id: flow
            interval: 16
            repeat: true
            onTriggered: {
                const now = Date.now();
                if (root.locked || root.full)
                    return stop();
                root.ground((now - grinder.last) / 1000);
                grinder.last = now;
            }
        }
        onPressed: {
            if (root.locked || root.full)
                return;
            last = Date.now();
            flow.start();
        }
        onReleased: flow.stop()
        onCanceled: flow.stop()

        Item { // hums while it grinds
            width: grinder.artWidth
            height: grinder.artHeight
            x: root.grinding ? (tick.n % 2 ? 0.8 : -0.8) : 0
            QtObject {
                id: tick
                property int n: 0
            }
            Timer {
                running: root.grinding
                interval: 30
                repeat: true
                onTriggered: tick.n++
            }

            Shape { // the hopper
                x: 10
                width: 100
                height: 96
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    fillColor: "#55e8e2d8"
                    strokeColor: "#9a9188"
                    strokeWidth: 2
                    joinStyle: ShapePath.RoundJoin
                    startX: 0; startY: 0
                    PathLine { x: 100; y: 0 }
                    PathLine { x: 68; y: 96 }
                    PathLine { x: 32; y: 96 }
                    PathLine { x: 0; y: 0 }
                }
            }
            Repeater { // the beans in it, heaped in the hopper's narrowing, each turned its own way with its crease
                model: 46
                Rectangle {
                    required property int index
                    readonly property int row: Math.floor(index / 7)
                    readonly property real across: 74 - row * 7 // the hopper narrows toward the foot
                    x: 60 - across / 2 + ((index % 7) + (row % 2) * 0.5) * across / 7.5
                    y: 22 + row * 9 + (index * 3) % 4
                    width: 9
                    height: 6.5
                    radius: 3.25
                    rotation: (index * 47) % 70 - 35
                    gradient: Gradient {
                        GradientStop { position: 0; color: index % 3 ? "#7a4a2c" : "#8a5634" }
                        GradientStop { position: 1; color: index % 3 ? "#3e2214" : "#4a2a18" }
                    }
                    Rectangle {
                        anchors.centerIn: parent
                        width: 6
                        height: 1
                        color: "#2a160c"
                    }
                }
            }
            Rectangle { // the hopper's glass, a long glint
                x: 22
                y: 8
                width: 4
                height: 66
                radius: 2
                color: "#80ffffff"
                rotation: -17
            }
            Rectangle { // the lid
                x: 6
                y: -6
                width: 108
                height: 10
                radius: 5
                color: "#2a2523"
            }
            Rectangle { // the body
                x: 20
                y: 96
                width: 80
                height: 154
                radius: 10
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: "#1e1a18" }
                    GradientStop { position: 0.25; color: "#4b4540" }
                    GradientStop { position: 1; color: "#1e1a18" }
                }
                Rectangle { // the front plate in the house colour, the grind dial on it
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: 18
                    width: 48
                    height: 48
                    radius: 24
                    color: Theme.c.accent
                    Rectangle {
                        anchors.centerIn: parent
                        width: 30
                        height: 30
                        radius: 15
                        color: "#2a2523"
                        Rectangle {
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: 3
                            width: 3
                            height: 10
                            radius: 1.5
                            color: "#f6f0e6"
                        }
                        rotation: root.grinding ? tick.n * 24 : 0
                    }
                }
            }
            Rectangle { // the spout, reaching over the scale
                x: 92
                y: 150
                width: 60
                height: 14
                radius: 4
                color: "#2a2523"
            }
        }
    }

    // ---- the scale, the handle on it ----
    Prop {
        id: scale
        label: root.locked ? "Scale" : root.d.shots ? "Tap to lock in" : "Scale"
        picked: !root.locked && root.d.shots > 0 && root.d.q >= 0.5
        artWidth: 160
        artHeight: 250
        onClicked: if (!root.locked && root.d.shots)
            root.lock()

        // the grounds falling from the spout into the basket
        Rectangle {
            x: 34
            y: 164
            width: 6
            height: root.grinding ? 46 : 0
            radius: 3
            color: "#4a2a18"
            Behavior on height { Anim { duration: Theme.anim.tap } }
        }

        // the scale: a steel plate on a dark base with a readout
        Rectangle {
            x: 4
            y: 212
            width: 152
            height: 38
            radius: 6
            color: "#2a2523"
            Rectangle { // the readout
                x: 76
                y: 7
                width: 68
                height: 24
                radius: 4
                color: "#1b2418"
                Txt {
                    anchors.centerIn: parent
                    display: true
                    text: (root.locked ? 0 : root.grams).toFixed(1) + " g"
                    color: root.locked || !root.d.shots ? "#9fb38a" : root.d.q >= 0.5 ? "#c9f29a" : "#f2b48a"
                    font.pixelSize: Theme.size.label
                }
            }
            Repeater { // a mark for each shot's dose, the needle where the weight is
                model: 3
                Rectangle {
                    required property int index
                    x: 8 + (index + 1) * K.DOSE * 60 / K.BASKET
                    y: 9
                    width: 2
                    height: 10
                    color: "#9fb38a"
                }
            }
            Rectangle {
                x: 8
                y: 22
                width: 60
                height: 3
                radius: 1.5
                color: "#4b4540"
                Rectangle {
                    width: parent.width * (root.locked ? 0 : Math.min(1, root.grams / K.BASKET))
                    height: parent.height
                    radius: 1.5
                    color: "#c9f29a"
                }
            }
        }
        Rectangle { // the plate
            x: 14
            y: 204
            width: 100
            height: 9
            radius: 3
            color: "#b9b2a8"
        }

        // the handle on the plate: basket, grounds heaped in it, the grip off to the right
        Item {
            visible: !root.locked
            x: 0
            y: 176
            width: 160
            height: 28
            Rectangle { // the grip
                x: 70
                y: 8
                width: 84
                height: 12
                radius: 6
                color: "#2a2523"
            }
            Rectangle { // the basket
                x: 12
                y: 4
                width: 62
                height: 24
                radius: 5
                color: "#8f877d"
                border.width: 1
                border.color: "#6f675e"
            }
            Rectangle { // the grounds, heaping up
                x: 16
                width: 54
                height: Math.min(14, 14 * root.grams / K.BASKET)
                y: 6 - height + 4
                radius: height / 2
                color: "#4a2a18"
                visible: root.grams > 0
            }
        }
    }
}
