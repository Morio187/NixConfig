import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../../services/Counter.js" as K

// The grinder and the scale under its spout, with the handle (the portafilter) standing on the scale. Hold the
// grinder and grounds fall into the handle, K.GRIND grams a second, from the house hopper or the slim decaf one
// beside it (the switch on its front picks; flip()); the scale reads them, with a mark at each shot's dose (K.DOSE).
// With the dosing grinder it stops by itself at the next dose. Each hopper empties as it grinds; empty, the grinder
// offers a refill (refill(kind)). Hold the handle to tamp: a level's bubble swings across the tamper, let go when
// it is in the middle (tamped(level), 0..1). Then tap the handle to lock it into the machine; while it is in, the
// scale stands empty.
Row {
    id: root

    property real grams: 0 // in the handle
    property bool locked: false // the handle is in the machine
    property bool doser: false // stops at each shot's dose
    property bool useDecaf: false
    property real tamp: -1 // how level the puck was tamped, -1 not yet
    property real beansLeft: 1
    property real decafLeft: 1
    signal ground(real dt, real cap)
    signal tamped(real level)
    signal refill(string kind)
    signal flip()
    signal lock()

    readonly property var d: K.dose(grams)
    readonly property bool full: grams >= K.BASKET
    readonly property bool grinding: flow.running
    readonly property string kind: useDecaf ? "decaf" : "beans"
    readonly property bool out: (useDecaf ? decafLeft : beansLeft) <= 0.001

    spacing: 0

    // ---- the grinder: a glass hopper of beans on a squat body ----
    Prop {
        id: grinder
        label: root.out ? `${root.useDecaf ? "Decaf" : "Beans"} out · ${K.RESTOCK[root.kind]} to refill`
            : root.locked ? "Grinder" : root.full ? "Handle full" : root.grinding ? "Grinding" : root.useDecaf ? "Hold to grind decaf" : "Hold to grind"
        picked: root.out
        artWidth: 150
        artHeight: 250

        property real last: 0
        property real cap: K.BASKET // where this press stops
        Timer {
            id: flow
            interval: 16
            repeat: true
            onTriggered: {
                const now = Date.now();
                if (root.locked || root.out || root.grams >= grinder.cap - 1e-6)
                    return stop();
                root.ground((now - grinder.last) / 1000, grinder.cap);
                grinder.last = now;
            }
        }
        onPressed: {
            if (root.out)
                return root.refill(root.kind);
            if (root.locked || root.full)
                return;
            cap = root.doser ? Math.min(K.BASKET, (Math.floor(root.grams / K.DOSE + 1e-6) + 1) * K.DOSE) : K.BASKET;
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
                x: 40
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
            Repeater { // the beans in it, heaped in the hopper's narrowing, each turned its own way with its crease;
                // fewer as it empties, from the top down
                id: beans
                model: Math.round(46 * Math.max(0, root.beansLeft))
                Rectangle {
                    required property int index
                    readonly property int k: index + 46 - beans.count
                    readonly property int row: Math.floor(k / 7)
                    readonly property real across: 74 - row * 7 // the hopper narrows toward the foot
                    x: 90 - across / 2 + ((k % 7) + (row % 2) * 0.5) * across / 7.5
                    y: 22 + row * 9 + (k * 3) % 4
                    width: 9
                    height: 6.5
                    radius: 3.25
                    rotation: (k * 47) % 70 - 35
                    gradient: Gradient {
                        GradientStop { position: 0; color: k % 3 ? "#7a4a2c" : "#8a5634" }
                        GradientStop { position: 1; color: k % 3 ? "#3e2214" : "#4a2a18" }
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
                x: 52
                y: 8
                width: 4
                height: 66
                radius: 2
                color: "#80ffffff"
                rotation: -17
            }
            // the decaf hopper: slimmer, beside the house one, an orange collar for decaf, a chute into the body
            Shape {
                x: 2
                y: 34
                width: 46
                height: 104
                preferredRendererType: Shape.CurveRenderer
                ShapePath { // the chute down into the body's side
                    fillColor: "#2a2523"
                    strokeColor: "transparent"
                    startX: 16; startY: 64
                    PathLine { x: 30; y: 64 }
                    PathLine { x: 48; y: 92 }
                    PathLine { x: 48; y: 104 }
                    PathLine { x: 16; y: 72 }
                }
                ShapePath {
                    fillColor: "#55e8e2d8"
                    strokeColor: "#9a9188"
                    strokeWidth: 2
                    joinStyle: ShapePath.RoundJoin
                    startX: 0; startY: 0
                    PathLine { x: 46; y: 0 }
                    PathLine { x: 30; y: 66 }
                    PathLine { x: 16; y: 66 }
                    PathLine { x: 0; y: 0 }
                }
            }
            Repeater { // its beans, a little paler
                id: decafBeans
                model: Math.round(16 * Math.max(0, root.decafLeft))
                Rectangle {
                    required property int index
                    readonly property int k: index + 16 - decafBeans.count
                    readonly property int row: Math.floor(k / 4)
                    readonly property real across: 36 - row * 6
                    x: 25 - across / 2 + ((k % 4) + (row % 2) * 0.4) * across / 4.4
                    y: 34 + 14 + row * 9 + (k * 3) % 3
                    width: 8
                    height: 6
                    radius: 3
                    rotation: (k * 53) % 70 - 35
                    gradient: Gradient {
                        GradientStop { position: 0; color: "#94613e" }
                        GradientStop { position: 1; color: "#55311c" }
                    }
                    Rectangle {
                        anchors.centerIn: parent
                        width: 5
                        height: 1
                        color: "#2a160c"
                    }
                }
            }
            Rectangle { // its glint
                x: 9
                y: 40
                width: 3
                height: 40
                radius: 1.5
                color: "#80ffffff"
                rotation: -14
            }
            Rectangle { // its lid, its collar in decaf orange
                x: -1
                y: 28
                width: 50
                height: 8
                radius: 4
                color: "#2a2523"
            }
            Rectangle {
                x: 4
                y: 36
                width: 40
                height: 7
                color: "#e07a2a"
                opacity: 0.9
                Txt {
                    anchors.centerIn: parent
                    text: "DECAF"
                    font.pixelSize: 6
                    font.weight: Font.Bold
                    font.letterSpacing: 1.2
                    color: "#fff4e6"
                }
            }
            Rectangle { // the hopper grinding lights up at its foot
                x: root.useDecaf ? 18 : 82
                y: root.useDecaf ? 98 : 92
                width: root.useDecaf ? 12 : 16
                height: 3
                radius: 1.5
                color: root.grinding ? "#ffd27a" : root.out ? Theme.c.cherry : "#a0f6f0e6"
                Behavior on x { Anim { duration: Theme.anim.normal } }
            }

            Drawn { // the doser, run on scraps
                visible: root.doser
                name: "doser"
                x: 53
                y: -65
            }
            Rectangle { // the lid
                x: 36
                y: -6
                width: 108
                height: 10
                radius: 5
                color: "#2a2523"
            }
            Rectangle { // the body
                x: 50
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
                Rectangle { // the switch: house beans or decaf, a rocker in its slot
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: 80
                    width: 56
                    height: 22
                    radius: 11
                    color: "#141110"
                    border.width: 1
                    border.color: "#4b4540"
                    Rectangle {
                        x: root.useDecaf ? parent.width - width - 2 : 2
                        y: 2
                        width: 26
                        height: 18
                        radius: 9
                        color: root.useDecaf ? "#e07a2a" : Theme.c.accent
                        Behavior on x { Anim { duration: Theme.anim.fast } }
                        Behavior on color { CAnim { duration: Theme.anim.fast } }
                        Rectangle { x: 5; y: 3; width: parent.width - 10; height: 2; radius: 1; color: "#50ffffff" }
                    }
                    Row {
                        anchors.fill: parent
                        Repeater {
                            model: ["REG", "DEC"]
                            Txt {
                                required property string modelData
                                required property int index
                                width: 28
                                height: 22
                                horizontalAlignment: Text.AlignHCenter
                                verticalAlignment: Text.AlignVCenter
                                text: modelData
                                font.pixelSize: 7
                                font.weight: Font.Bold
                                color: (index === 1) === root.useDecaf ? "#fff4e6" : "#8f877d"
                            }
                        }
                    }
                    MouseArea {
                        anchors.fill: parent
                        anchors.margins: -6
                        cursorShape: Qt.PointingHandCursor
                        onClicked: root.flip()
                    }
                }
            }
            Rectangle { // the spout, reaching over the scale
                x: 122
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
        id: weigh
        label: root.locked || root.grams <= 0 ? "Scale" : tamping ? "Let go when it is level"
            : root.tamp < 0 ? "Hold to tamp" : root.d.shots ? "Tap to lock in" : "Too little to pull"
        picked: !root.locked && root.tamp >= 0 && root.d.shots > 0 && root.d.q >= 0.5
        scale: 1 // it is the tamping that presses down, not the scale
        artWidth: 160
        artHeight: 250

        // hold: the tamper comes down on the grounds, a level's bubble swinging on it; let go to tamp
        property bool tamping: false
        property bool tampedNow: false // this press tamped, so its click does not lock too
        property real held: 0 // s since the tamp began
        readonly property real bubble: Math.sin(held * 3.1) * 0.7 + Math.sin(held * 7.3) * 0.3 // -1..1, 0 level
        property real t0: 0
        Timer {
            running: weigh.tamping
            interval: 16
            repeat: true
            onTriggered: weigh.held = (Date.now() - weigh.t0) / 1000
        }
        onPressed: {
            tampedNow = false;
            if (root.locked || root.grams <= 0 || root.tamp >= 0)
                return;
            t0 = Date.now();
            held = 0.25; // starts off level, so a tap is not a perfect tamp
            tamping = true;
        }
        onReleased: {
            if (!tamping)
                return;
            tamping = false;
            tampedNow = true;
            root.tamped(Math.max(0, 1 - Math.abs(bubble)));
        }
        onCanceled: tamping = false
        onClicked: if (!tampedNow && !root.locked && root.tamp >= 0 && root.d.shots)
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
            Rectangle { // the grounds, heaping up; tamped, a flat puck, tilted as unevenly as it was pressed
                x: 16
                width: 54
                height: root.tamp >= 0 ? 6 : Math.min(14, 14 * root.grams / K.BASKET)
                y: root.tamp >= 0 ? 2 : 6 - height + 4
                radius: root.tamp >= 0 ? 2 : height / 2
                rotation: root.tamp >= 0 ? (1 - root.tamp) * 8 : 0
                color: "#4a2a18"
                visible: root.grams > 0
                Rectangle { // a tamped puck's polished top
                    visible: root.tamp >= 0
                    x: 3
                    width: parent.width - 6
                    height: 2
                    radius: 1
                    color: "#6a4028"
                }
            }
        }

        // the tamper: a steel base on a walnut grip, a spirit level set in its top
        Item {
            id: tamper
            visible: weigh.tamping
            x: 43 - width / 2
            y: 176 + 4 - height + (weigh.tamping ? Math.min(1, weigh.held * 4) * 10 : 0) - 10
            width: 58
            height: 62
            rotation: weigh.bubble * 6
            transformOrigin: Item.Bottom
            Rectangle { // the grip
                anchors.horizontalCenter: parent.horizontalCenter
                width: 30
                height: 36
                radius: 14
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: "#5a3418" }
                    GradientStop { position: 0.35; color: "#9a6438" }
                    GradientStop { position: 1; color: "#4a2a14" }
                }
            }
            Rectangle { // the neck
                anchors.horizontalCenter: parent.horizontalCenter
                y: 34
                width: 14
                height: 14
                color: "#b9b2a8"
            }
            Rectangle { // the base
                y: 46
                width: parent.width
                height: 16
                radius: 3
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: "#8f877d" }
                    GradientStop { position: 0.3; color: "#f4f1ec" }
                    GradientStop { position: 1; color: "#7f766c" }
                }
            }
            Rectangle { // the level's vial across the grip, its bubble, the middle marked
                anchors.horizontalCenter: parent.horizontalCenter
                y: 8
                width: 26
                height: 9
                radius: 4.5
                color: "#d8e8a0"
                border.width: 1
                border.color: "#5a3418"
                Rectangle {
                    x: parent.width / 2 - 4
                    width: 1
                    height: parent.height
                    color: "#5a3418"
                }
                Rectangle {
                    x: parent.width / 2 + 3
                    width: 1
                    height: parent.height
                    color: "#5a3418"
                }
                Rectangle {
                    x: (parent.width - width) / 2 + weigh.bubble * (parent.width - width) / 2
                    y: 1.5
                    width: 7
                    height: 6
                    radius: 3
                    color: Math.abs(weigh.bubble) < 0.15 ? "#ffffff" : "#f6f6e0"
                    border.width: 1
                    border.color: Math.abs(weigh.bubble) < 0.15 ? Theme.c.sage : "#a0a080"
                }
            }
        }
    }
}
