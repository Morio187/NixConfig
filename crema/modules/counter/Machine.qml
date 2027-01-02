import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../../services/Counter.js" as K

// The espresso machine: with a weighed handle locked in (GrindStation), hold it and the pressure needle sweeps up
// and back; let go inside the green for a good shot (pulled gives where it stopped, 0..1). The glass goes on its
// drip tray, under the spout at trayX / trayY; the shot runs down to streamTo. A second machine bought on the board
// shows as a second group head and a small castle grown out of the top; the wider gauge as a yellow case round the dial,
// the frother as an arm with its fingers on the steam knob.
Prop {
    id: root

    property bool ready: true // a cup on the tray with room, a weighed handle locked in
    property bool locked: false // the handle is in the first group head
    property bool twin: false // the second group head
    property string hint: "" // why it will not pull, shown on the tag
    property real streamTo: trayY // where the shot lands: the drink's surface
    property var sweet: K.SWEET // the green on the gauge, wider with the upgrade
    property bool geiger: false // the dial's yellow case
    property bool arm: false // the helper arm
    property real headroom: 99 // the free height over the machine, for the castle
    property bool steaming: false // the knob open, the wand in the pitcher's milk
    signal pulled(real g)

    property real g: 0 // where the needle is, 0..1
    property real t0: 0
    readonly property bool pulling: sweep.running
    readonly property real headX: twin ? 120 : 170 // the group head the cup stands under
    readonly property real trayX: headX
    readonly property real trayY: 328

    label: pulling ? "Let go in the green" : hint || "Hold to pull a shot"
    artWidth: 340
    artHeight: 360
    scale: 1 // too big to dip; the handle turns instead
    lifts: false // the glass stands on it

    Timer {
        id: sweep
        interval: 16
        repeat: true
        // one sweep up and back each 1.6 s
        onTriggered: {
            const t = ((Date.now() - root.t0) / 800) % 2;
            root.g = t < 1 ? t : 2 - t;
        }
    }
    onPressed: {
        if (!ready)
            return;
        t0 = Date.now();
        g = 0;
        sweep.start();
    }
    onReleased: {
        if (!sweep.running)
            return;
        sweep.stop();
        pulled(g);
    }
    onCanceled: sweep.stop()

    Drawn {
        visible: root.twin
        name: "machine"
        x: 170
        y: -99
        transformOrigin: Item.Bottom
        scale: Math.min(1, root.headroom / 99)
    }

    // the body: brushed steel, with the cup warmer on top
    Rectangle {
        y: 12
        width: parent.width
        height: parent.height - 12
        radius: 10
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#a49b8f" }
            GradientStop { position: 0.22; color: "#efeae3" }
            GradientStop { position: 0.5; color: "#d3ccc2" }
            GradientStop { position: 0.8; color: "#c4bcb1" }
            GradientStop { position: 1; color: "#8f867b" }
        }
        border.width: 1
        border.color: "#7d746a"
        Column { // brushed: fine lines across the steel
            x: 4
            y: 6
            spacing: 5
            Repeater {
                model: 60
                Rectangle {
                    required property int index
                    width: 332
                    height: 1
                    color: index % 2 ? "#0cffffff" : "#08000000"
                }
            }
        }
        Rectangle { // the top edge catching the light
            x: 8
            y: 2
            width: parent.width - 16
            height: 2
            radius: 1
            color: "#a0ffffff"
        }
    }
    Rectangle { // side panels in the house colour
        x: 10
        y: 40
        width: 28
        height: 260
        radius: 6
        color: Theme.c.accent
        Rectangle { x: 4; y: 6; width: 4; height: parent.height - 12; radius: 2; color: "#38ffffff" }
    }
    Rectangle {
        x: parent.width - 38
        y: 40
        width: 28
        height: 260
        radius: 6
        color: Theme.c.accent
        Rectangle { x: 4; y: 6; width: 4; height: parent.height - 12; radius: 2; color: "#38ffffff" }
    }
    Rectangle { // the warmer rail, two cups on it
        x: 30
        width: parent.width - 60
        height: 14
        radius: 4
        color: "#6f675e"
    }
    Repeater {
        model: root.twin ? 1 : 2
        Rectangle {
            required property int index
            x: 70 + index * 150
            y: -20
            width: 34
            height: 22
            radius: 6
            color: "#f6f0e6"
            border.width: 1
            border.color: "#b9a78f"
        }
    }

    // the recess the cup stands in
    Rectangle {
        x: 46
        y: 132
        width: parent.width - 92
        height: 200
        radius: 6
        gradient: Gradient {
            GradientStop { position: 0; color: "#2e2926" }
            GradientStop { position: 1; color: "#4a433d" }
        }
        Rectangle { // the splash plate's sheen
            anchors.horizontalCenter: parent.horizontalCenter
            y: 34
            width: parent.width - 30
            height: 2
            color: "#20ffffff"
        }
    }

    // the steam wand on the right, its knob on top
    Rectangle { // turned open while it steams, the wand's pipe trembling a little
        x: 286
        y: 104
        width: 18
        height: 10
        radius: 3
        color: "#2a2523"
        rotation: root.steaming ? -70 : 0
        Behavior on rotation { Anim { duration: Theme.anim.fast } }
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 2
            width: 10
            height: 2
            radius: 1
            color: root.steaming ? Theme.c.accent : "#6f675e"
        }
    }
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: "transparent"
            strokeColor: "#9a9188"
            strokeWidth: 5
            capStyle: ShapePath.RoundCap
            startX: 295; startY: 160
            PathQuad { x: 318; y: 270; controlX: 296; controlY: 230 }
        }
        ShapePath {
            fillColor: "transparent"
            strokeColor: "#e6e1da"
            strokeWidth: 1.5
            capStyle: ShapePath.RoundCap
            startX: 294; startY: 164
            PathQuad { x: 315; y: 266; controlX: 294; controlY: 230 }
        }
    }
    Rectangle { // where it joins the body
        x: 287
        y: 150
        width: 16
        height: 14
        radius: 4
        color: "#6f675e"
    }

    // the pressure gauge
    Drawn {
        visible: root.geiger
        name: "gauge"
        x: dial.x - 16
        y: dial.y - 10
    }
    Item {
        id: dial
        x: (root.artWidth - width) / 2
        y: 30
        width: 84
        height: 84
        Rectangle {
            anchors.fill: parent
            radius: width / 2
            color: "#f6f0e6"
            border.width: 4
            border.color: "#8a7a5e"
        }
        Rectangle { // the glass over it, a glint
            x: 16
            y: 12
            width: 22
            height: 8
            radius: 4
            color: "#90ffffff"
            rotation: -35
        }
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // the dial's span, then the green where a shot comes out right
                fillColor: "transparent"
                strokeColor: "#cdbfa8"
                strokeWidth: 6
                capStyle: ShapePath.RoundCap
                PathAngleArc { centerX: 42; centerY: 42; radiusX: 30; radiusY: 30; startAngle: -210; sweepAngle: 240 }
            }
            ShapePath {
                fillColor: "transparent"
                strokeColor: Theme.c.sage
                strokeWidth: 6
                capStyle: ShapePath.FlatCap
                PathAngleArc {
                    centerX: 42; centerY: 42; radiusX: 30; radiusY: 30
                    startAngle: -210 + 240 * root.sweet[0]
                    sweepAngle: 240 * (root.sweet[1] - root.sweet[0])
                }
            }
        }
        Rectangle { // the needle, resting at zero when nobody pulls
            x: 42 - 1.5
            y: 42 - 30
            width: 3
            height: 32
            radius: 1.5
            color: "#3a271a"
            transformOrigin: Item.Bottom
            rotation: -120 + 240 * (root.pulling ? root.g : 0)
        }
        Rectangle {
            anchors.centerIn: parent
            width: 10
            height: 10
            radius: 5
            color: "#3a271a"
        }
        Drawn { visible: root.geiger; name: "glass" }
    }

    // the group heads and the portafilter in the first
    Repeater {
        model: root.twin ? [120, 220] : [170]
        Rectangle {
            required property real modelData
            x: modelData - 34
            y: 132
            width: 68
            height: 26
            radius: 6
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0; color: "#6f675e" }
                GradientStop { position: 0.3; color: "#e6e1da" }
                GradientStop { position: 0.6; color: "#a49b8f" }
                GradientStop { position: 1; color: "#5b534b" }
            }
            border.width: 1
            border.color: "#4b4540"
            Rectangle { // the spout
                anchors.horizontalCenter: parent.horizontalCenter
                anchors.top: parent.bottom
                width: 22
                height: 10
                radius: 3
                color: "#2a2523"
            }
        }
    }
    Rectangle { // the handle, once locked in, turning a little while it pulls
        visible: root.locked
        x: root.headX - 112
        y: 140
        width: 84
        height: 14
        radius: 7
        gradient: Gradient {
            GradientStop { position: 0; color: "#5b534b" }
            GradientStop { position: 0.4; color: "#2a2523" }
            GradientStop { position: 1; color: "#161312" }
        }
        transformOrigin: Item.Right
        rotation: root.pulling ? -10 : 0
        Behavior on rotation { Anim { duration: Theme.anim.fast } }
    }
    Rectangle { // the shot running into the cup
        x: root.headX - 2
        y: 168
        width: 4
        height: root.pulling ? Math.max(0, root.streamTo - y) : 0
        color: Theme.c.liquid
        Behavior on height { Anim { duration: Theme.anim.fast } }
    }

    // the drip tray
    Rectangle {
        x: 46
        y: root.trayY
        width: parent.width - 92
        height: 14
        radius: 3
        color: "#5b534b"
        Row {
            anchors.centerIn: parent
            spacing: 6
            Repeater {
                model: 22
                Rectangle {
                    width: 4
                    height: 6
                    radius: 1
                    color: "#3a3532"
                }
            }
        }
    }

    Drawn {
        visible: root.arm
        name: "frother"
        x: 277
        y: 17
    }
}
