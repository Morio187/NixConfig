import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// The steel milk pitcher, by the machine's steam wand. Milk is poured into it from a carton (mouthHas); carried so
// the wand's tip (wand, in space's coordinates) dips into the milk, it steams: steam(depth, dt) each frame with how
// far under the surface the tip is. Carried over the glass it tips and pours. A clip-on thermometer reads the
// milk's heat, green around aimTemp and red past scalding; the tag gives the milk and its heat.
Prop {
    id: root

    property string milk: "" // "" empty
    property real amount: 0 // of a cup's fill, up to CAP
    property real temp: 5
    property real foam: 0
    property real aimTemp: 62
    property real aimFoam: -1 // the foam the order wants, 0..1; < 0 none asked for
    property point wand
    signal steam(real depth, real dt)

    readonly property real cap: 1.2
    readonly property real level: Math.min(1, amount * (1 + foam * 0.45) / cap) // foam stands taller than milk
    readonly property real surfaceY: 126 - 82 * level // the milk's top, in the art
    property bool steaming: false
    readonly property color tone: ({ whole: "#fbf6ee", oat: "#f0e2c6", almond: "#f4eadb", soy: "#f6efe0" })[milk] ?? "#f4ece0"

    carry: true
    tip: Qt.point(14, 34)
    stream: Qt.lighter(tone, 1 + foam * 0.04)
    label: amount <= 0.005 ? "Milk pitcher" : `${({ whole: "Whole", oat: "Oat", almond: "Almond", soy: "Soy" })[milk] ?? "Milk"} · ${Math.round(temp)}°`
    picked: steaming
    artWidth: 100
    artHeight: 130

    // a point in space as the art has it, where it is carried
    function toArt(p: point): point {
        const q = mapFromItem(space, p.x, p.y);
        return Qt.point(q.x - (width - artWidth) / 2 - dx, q.y - dy);
    }
    // a pour from above landing in its mouth
    function mouthHas(p: point): bool {
        const a = toArt(p);
        return a.x > 32 && a.x < 74 && a.y < 44 && a.y > -220;
    }
    function surfaceIn(): real {
        return mapToItem(space, 0, dy + surfaceY).y;
    }

    property real lastS: 0
    Timer {
        running: root.pressed && !root.over
        interval: 16
        repeat: true
        onRunningChanged: {
            root.lastS = Date.now();
            if (!running)
                root.steaming = false;
        }
        onTriggered: {
            const now = Date.now(), a = root.toArt(root.wand);
            root.steaming = root.amount > 0 && a.x > 34 && a.x < 72 && a.y > 42 && a.y < 128;
            if (root.steaming)
                root.steam(a.y - root.surfaceY, (now - root.lastS) / 1000);
            root.lastS = now;
        }
    }

    // the foam gauge beside it: how much the milk has stretched, bubbles on top, the order's foam marked in green
    Item {
        x: 2
        y: 66
        width: 9
        height: 58
        opacity: root.amount > 0.005 ? 1 : 0.35
        Behavior on opacity { Anim { duration: Theme.anim.fast } }
        Rectangle { // the track
            anchors.fill: parent
            radius: width / 2
            color: "#40000000"
            border.width: 1
            border.color: "#8f877d"
        }
        Rectangle { // the foam so far
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 1
            x: 1
            width: parent.width - 2
            height: Math.max(0, (parent.height - 2) * root.foam)
            radius: width / 2
            color: "#fbf8f2"
            Behavior on height { Anim { duration: Theme.anim.fast } }
        }
        Rectangle { // the order's foam, a tenth either way
            visible: root.aimFoam >= 0
            x: -2
            y: parent.height * (1 - Math.min(1, root.aimFoam + 0.1))
            width: parent.width + 4
            height: parent.height * (Math.min(1, root.aimFoam + 0.1) - Math.max(0, root.aimFoam - 0.1))
            radius: 2
            color: Qt.alpha(Theme.c.sage, 0.25)
            border.width: 1.5
            border.color: Theme.c.sage
        }
        Repeater { // bubbles: it is the foam one
            model: [[0, 4, 4], [4, 0, 5], [5, 5, 3]]
            Rectangle {
                required property var modelData
                x: modelData[0]
                y: -9 + modelData[1]
                width: modelData[2]
                height: width
                radius: width / 2
                color: "transparent"
                border.width: 1
                border.color: "#cfc7bd"
            }
        }
    }

    Item {
        width: root.artWidth
        height: root.artHeight
        transform: Rotation {
            origin.x: root.tip.x
            origin.y: root.tip.y
            angle: root.over ? -42 : 0
            Behavior on angle { Anim { duration: Theme.anim.fast } }
        }

        // the inside seen over the rim: dark steel, the milk (or its foam) when it comes near the top
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: "#5b534b"
                strokeColor: "transparent"
                startX: 30; startY: 40
                PathArc { x: 76; y: 40; radiusX: 23; radiusY: 6; direction: PathArc.Counterclockwise }
                PathArc { x: 30; y: 40; radiusX: 23; radiusY: 6; direction: PathArc.Counterclockwise }
            }
        }
        Rectangle { // the milk's surface, nearer the rim the fuller
            id: top
            visible: root.level > 0.45
            readonly property real near: (root.level - 0.45) / 0.55
            x: 53 - width / 2
            y: 40 - height / 2 + (1 - near) * 3
            width: 30 + 14 * near
            height: 6 + 4 * near
            radius: height / 2
            color: Qt.darker(root.tone, 1 + (1 - root.foam) * 0.04)
            Rectangle { // foam, a paler, finer heap in the middle
                anchors.centerIn: parent
                width: parent.width * (0.5 + 0.4 * root.foam)
                height: parent.height * 0.7
                radius: height / 2
                color: "#ffffff"
                opacity: root.foam * 0.8
            }
            Repeater { // the whirl the wand turns in it
                model: root.steaming ? 3 : 0
                Rectangle {
                    required property int index
                    anchors.centerIn: parent
                    width: top.width * (0.3 + index * 0.22)
                    height: top.height * (0.3 + index * 0.22)
                    radius: height / 2
                    color: "transparent"
                    border.width: 1
                    border.color: "#30000000"
                    RotationAnimation on rotation {
                        running: root.steaming
                        loops: Animation.Infinite
                        from: index * 40
                        to: index * 40 + 360
                        duration: 600 + index * 200
                    }
                    Rectangle {
                        x: parent.width / 2
                        width: 4
                        height: 1
                        color: "#50000000"
                    }
                }
            }
        }

        // the pitcher: a steel body, wider at the foot, its spout to the left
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
                PathArc { x: 76; y: 40; radiusX: 23; radiusY: 6; direction: PathArc.Counterclockwise } // the near rim
                PathLine { x: 86; y: 130 }
                PathLine { x: 20; y: 130 }
                PathLine { x: 30; y: 52 }
                PathLine { x: 14; y: 34 }
            }
            ShapePath { // the rolled rim, its near half
                fillColor: "transparent"
                strokeColor: "#ece7e0"
                strokeWidth: 2
                capStyle: ShapePath.RoundCap
                startX: 15; startY: 34
                PathLine { x: 30; y: 41 }
                PathArc { x: 76; y: 40; radiusX: 23; radiusY: 6; direction: PathArc.Counterclockwise }
            }
            ShapePath { // and its far half, thinner
                fillColor: "transparent"
                strokeColor: "#b3aba1"
                strokeWidth: 1.2
                startX: 30; startY: 40
                PathArc { x: 76; y: 40; radiusX: 23; radiusY: 6; direction: PathArc.Clockwise }
            }
            ShapePath { // a long highlight down the front
                fillColor: "transparent"
                strokeColor: "#c0ffffff"
                strokeWidth: 3
                capStyle: ShapePath.RoundCap
                startX: 40; startY: 52
                PathLine { x: 36; y: 122 }
            }
            ShapePath { // the measuring lines, etched
                fillColor: "transparent"
                strokeColor: "#5a8f877d"
                strokeWidth: 1
                startX: 64; startY: 72
                PathLine { x: 72; y: 72 }
                PathMove { x: 65; y: 88 }
                PathLine { x: 74; y: 88 }
                PathMove { x: 66; y: 104 }
                PathLine { x: 76; y: 104 }
            }
        }
        Rectangle { // the frost line: the milk's level, where the cold steel fogs (cold milk) or sweats a sheen (hot)
            visible: root.amount > 0.005
            x: 30 - (root.surfaceY - 42) * 10 / 88 + 3
            y: root.surfaceY
            width: 46 + (root.surfaceY - 42) * 10 / 88 * 2 - 6
            height: 126 - root.surfaceY
            color: root.temp < 20 ? "#26ffffff" : "#14ffe8c8"
            Behavior on color { CAnim { duration: Theme.anim.slow } }
        }
        Rectangle { // the handle
            x: 78
            y: 54
            width: 18
            height: 46
            radius: 9
            color: "transparent"
            border.width: 5
            border.color: "#8f877d"
        }

        // the thermometer clipped to the rim: a stem down into the milk, a dial on top
        Rectangle {
            x: 67
            y: 30
            width: 2
            height: 40
            color: "#9a9188"
        }
        Item {
            id: dial
            x: 56
            y: 6
            width: 26
            height: 26
            readonly property real arc: 270 // degrees from 0 °C to 100 °C
            function at(c: real): real { // the angle of a heat on the dial, 0 at the top
                return -135 + arc * Math.max(0, Math.min(100, c)) / 100;
            }
            Rectangle {
                anchors.fill: parent
                radius: width / 2
                color: "#f6f0e6"
                border.width: 2
                border.color: "#8f877d"
            }
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath { // green around the heat the order wants
                    fillColor: "transparent"
                    strokeColor: Theme.c.sage
                    strokeWidth: 3
                    PathAngleArc { centerX: 13; centerY: 13; radiusX: 9; radiusY: 9; startAngle: dial.at(root.aimTemp - 4) - 90; sweepAngle: dial.arc * 8 / 100 }
                }
                ShapePath { // red past scalding
                    fillColor: "transparent"
                    strokeColor: Theme.c.cherry
                    strokeWidth: 3
                    PathAngleArc { centerX: 13; centerY: 13; radiusX: 9; radiusY: 9; startAngle: dial.at(76) - 90; sweepAngle: dial.arc * 24 / 100 }
                }
            }
            Rectangle { // the needle
                x: 12
                y: 4
                width: 2
                height: 10
                radius: 1
                color: "#3a271a"
                transformOrigin: Item.Bottom
                rotation: dial.at(root.temp)
                Behavior on rotation { Anim { duration: Theme.anim.fast } }
            }
            Rectangle {
                anchors.centerIn: parent
                width: 4
                height: 4
                radius: 2
                color: "#3a271a"
            }
            Rectangle { // its glass, a glint
                x: 5
                y: 4
                width: 7
                height: 3
                radius: 1.5
                rotation: -35
                color: "#90ffffff"
            }
        }

        // the steam rolling out of the mouth while it steams: puffs that swell and fade
        Repeater {
            model: 4
            Rectangle {
                id: puff
                required property int index
                property real t: 0
                visible: root.steaming
                x: 34 + index * 9 + Math.sin(t * 6 + index) * 4 - width / 2 + 10
                y: 30 - t * 40
                width: 10 + t * 18
                height: width
                radius: width / 2
                color: "#ffffff"
                opacity: (1 - t) * 0.5
                NumberAnimation on t {
                    running: root.steaming
                    loops: Animation.Infinite
                    from: 0
                    to: 1
                    duration: 700 + puff.index * 130
                }
            }
        }
    }
}
