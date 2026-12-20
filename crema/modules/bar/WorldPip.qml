import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// A world's workspace marker (Theme.world.pip), for worlds whose bar does not show beans or falling pieces.
// coin: a slotted coin, gold when the table has windows. cube: a grass-topped cube. hp: a health bar, full on the
// focused table, half on an occupied one. pellet: a dot, the focused table the big pellet. ring: a gold ring.
// trail: a light trail, yours long in front, the others' short behind. tube: an upright neon tube, lit when
// focused. portal: an upright oval, orange for yours, blue for busy ones. lamp: a dashboard lamp, green, amber or off.
// sprout: a scrap cube that grows a sprout on the focused table. star: a four-point star, big and gold when focused.
// blade: a hilt whose blade is lit full on the focused table, short on a busy one. pill: a console pill bar.
// towel: a folded towel, striped when busy. nest: squares inside squares, one more for each step in.
// bulb: a light bulb on the wire, lit in its own colour when busy, bright when focused. candle: a candle, a flame
// on the focused table. ghost: a little sheet ghost, solid when focused, faint when busy. drop: a drop of goo.
// cherry: a cherry on its stem, a pair on the focused table.
// banner: a small swallowtail banner in its table's house colour, hung lower when empty. flask: a flask filled to how
// busy the table is. door: a round door, painted when busy, its knob lit on the focused table. sun: one sun on a busy
// table, two on the focused one. heart: full, half or empty.
// lantern: a paper lantern, lit on the focused table. acorn: an acorn, capped. bell: a bell, swung when focused.
// crop: soil for an empty table, a sprout on a busy one, a grown plant with its fruit on the focused one.
// egg: an egg, cracked on the focused table.
// medallion: a coin with a square hole. fish: a little fish, facing the way you work. wave: a crest, higher the busier.
// flake: a snowflake, bigger and brighter on the focused table.
// donut: an iced donut, iced only on busy tables. mug: a mug filled to how busy the table is. paper: a stack of sheets,
// taller the busier. bow: a bow, tied on busy tables.
// paw: a paw print, filled on busy tables. planet: a planet with its ring. balloon: a balloon on a string in its table's
// own colour. toque: a chef's hat, tall on the focused table.
// The focused one moves once as it takes focus (the coin hops, the ring spins, the bar fills), never on its own after.
Item {
    id: root

    property string kind: ""
    property bool focused: false
    property bool occupied: false
    readonly property color gold: Theme.world.pieces[0] ?? Theme.c.accent // coin, ring; the cube's grass
    readonly property color dirt: Theme.world.pieces[1] ?? Theme.c.accent
    readonly property color empty: Theme.c.inkSoft

    implicitWidth: kind === "hp" || kind === "trail" || kind === "pill" ? 18 : 14
    implicitHeight: 14

    onFocusedChanged: if (focused) (kind === "ring" || kind === "star" || kind === "flake" ? spin : kind === "bell" ? ring : hop).restart()
    // which bulb colour a table gets, so a row of tables reads as a string of lights
    property int index: 0
    SequentialAnimation {
        id: hop
        Anim { target: shift; property: "y"; from: 0; to: root.kind === "coin" ? -5 : 0; duration: Theme.anim.fast / 2 }
        Anim { target: shift; property: "y"; to: 0; duration: Theme.anim.fast / 2 }
    }
    Anim { id: spin; target: turn; property: "xScale"; from: 0.15; to: 1; duration: Theme.anim.normal }
    SequentialAnimation { // the bell swings once as its table takes focus
        id: ring
        Anim { target: swing; property: "angle"; to: 18; duration: Theme.anim.fast / 2 }
        Anim { target: swing; property: "angle"; to: -12; duration: Theme.anim.fast / 2 }
        Anim { target: swing; property: "angle"; to: 0; duration: Theme.anim.fast / 2 }
    }

    transform: [
        Translate { id: shift },
        Scale { id: turn; origin.x: root.width / 2 }
    ]

    // coin: a disc with a darker rim and a slot
    Rectangle {
        visible: root.kind === "coin"
        anchors.centerIn: parent
        width: root.focused ? 13 : 11
        height: width
        radius: width / 2
        color: root.focused || root.occupied ? root.gold : "transparent"
        border.width: root.focused || root.occupied ? 1.5 : 1
        border.color: root.focused || root.occupied ? Qt.darker(root.gold, 1.8) : root.empty
        Rectangle {
            visible: parent.color.a > 0
            anchors.centerIn: parent
            width: 2
            height: parent.height - 6
            color: Qt.darker(root.gold, 1.6)
        }
    }

    // cube: grass top over dirt, on whole pixels
    Item {
        visible: root.kind === "cube"
        anchors.centerIn: parent
        width: root.focused ? 12 : 10
        height: width
        Rectangle {
            anchors.fill: parent
            color: root.focused || root.occupied ? root.dirt : "transparent"
            border.width: 1
            border.color: root.focused || root.occupied ? Qt.darker(root.dirt, 1.8) : root.empty
            antialiasing: false
        }
        Rectangle {
            visible: root.focused || root.occupied
            x: 1; y: 1
            width: parent.width - 2
            height: Math.round(parent.height / 3)
            color: root.gold
            antialiasing: false
        }
    }

    // hp: an outlined capsule, filled to how busy the table is
    Rectangle {
        visible: root.kind === "hp"
        anchors.centerIn: parent
        width: 18
        height: 7
        radius: 3.5
        color: "transparent"
        border.width: 1
        border.color: root.focused ? Theme.c.ink : root.empty
        Rectangle {
            x: 2; y: 2
            height: parent.height - 4
            radius: height / 2
            width: (parent.width - 4) * (root.focused ? 1 : root.occupied ? 0.5 : 0)
            color: root.focused ? Theme.c.sage : Theme.c.accent
            Behavior on width { Anim { duration: Theme.anim.normal } }
        }
    }

    // pellet: a small dot, the focused table the big pellet
    Rectangle {
        visible: root.kind === "pellet"
        anchors.centerIn: parent
        width: root.focused ? 11 : root.occupied ? 6 : 3
        height: width
        radius: width / 2
        color: root.focused || root.occupied ? Theme.c.accent : root.empty
        Behavior on width { Anim { duration: Theme.anim.fast } }
    }

    // ring: a hollow gold ring with a lit inner edge
    Rectangle {
        visible: root.kind === "ring"
        anchors.centerIn: parent
        width: root.focused ? 13 : 11
        height: width
        radius: width / 2
        color: "transparent"
        border.width: root.focused || root.occupied ? 2.5 : 1
        border.color: root.focused || root.occupied ? root.gold : root.empty
        Rectangle {
            visible: root.focused || root.occupied
            anchors.centerIn: parent
            width: parent.width - 5
            height: width
            radius: width / 2
            color: "transparent"
            border.width: 1
            border.color: Qt.darker(root.gold, 1.7)
        }
    }

    // trail: a bar of light, its length how much is going on
    Rectangle {
        visible: root.kind === "trail"
        anchors.verticalCenter: parent.verticalCenter
        width: root.focused ? 18 : root.occupied ? 10 : 4
        height: 3
        color: root.focused ? root.gold : root.occupied ? root.dirt : root.empty
        Behavior on width { Anim { duration: Theme.anim.fast } }
    }

    // tube: a capsule outline, filled when focused
    Rectangle {
        visible: root.kind === "tube"
        anchors.centerIn: parent
        width: 6
        height: 13
        radius: 3
        color: root.focused ? root.gold : "transparent"
        border.width: root.focused || root.occupied ? 1.5 : 1
        border.color: root.focused || root.occupied ? root.gold : root.empty
    }

    // portal: an oval ring
    Rectangle {
        visible: root.kind === "portal"
        anchors.centerIn: parent
        width: root.focused ? 9 : 7
        height: 13
        radius: width / 2
        color: "transparent"
        border.width: root.focused || root.occupied ? 2 : 1
        border.color: root.focused ? root.gold : root.occupied ? root.dirt : root.empty
    }

    // lamp: a round indicator lamp in a dark bezel
    Rectangle {
        visible: root.kind === "lamp"
        anchors.centerIn: parent
        width: 11
        height: 11
        radius: 5.5
        color: Theme.dark ? "#101114" : "#30353c"
        Rectangle {
            anchors.centerIn: parent
            width: 7
            height: 7
            radius: 3.5
            color: root.focused ? (Theme.world.pieces[2] ?? Theme.c.sage) : root.occupied ? (Theme.world.pieces[3] ?? Theme.c.accent) : "#4a4f56"
            Rectangle { x: 1.5; y: 1.5; width: 2; height: 2; radius: 1; color: "#ffffff"; opacity: root.focused || root.occupied ? 0.6 : 0.15 }
        }
    }

    // sprout: a cube of scrap; the focused one has a sprout on top
    Item {
        visible: root.kind === "sprout"
        anchors.fill: parent
        Rectangle {
            x: 3
            y: 6
            width: 8
            height: 8
            color: root.focused || root.occupied ? root.gold : "transparent"
            border.width: 1
            border.color: root.focused || root.occupied ? Qt.darker(root.gold, 1.8) : root.empty
            antialiasing: false
        }
        Rectangle { visible: root.focused; x: 6; y: 2; width: 2; height: 4; color: Theme.world.pieces[2] ?? Theme.c.sage; antialiasing: false }
        Rectangle { visible: root.focused; x: 3; y: 1; width: 3; height: 2; color: Theme.world.pieces[2] ?? Theme.c.sage; antialiasing: false }
        Rectangle { visible: root.focused; x: 8; y: 2; width: 3; height: 2; color: Theme.world.pieces[2] ?? Theme.c.sage; antialiasing: false }
    }

    // star: four points, drawn as two thin diamonds crossed
    Item {
        visible: root.kind === "star"
        anchors.centerIn: parent
        width: root.focused ? 14 : root.occupied ? 10 : 6
        height: width
        Repeater {
            model: root.kind === "star" ? 2 : 0
            Item { // a square turned to a diamond, then pressed thin: one tall, one wide
                id: arm
                required property int index
                anchors.fill: parent
                transform: Scale { origin.x: arm.width / 2; origin.y: arm.height / 2; xScale: arm.index ? 1 : 0.3; yScale: arm.index ? 0.3 : 1 }
                Rectangle {
                    anchors.centerIn: parent
                    width: parent.width * 0.7
                    height: width
                    rotation: 45
                    color: root.focused ? root.gold : root.occupied ? Theme.c.ink : root.empty
                }
            }
        }
    }

    // blade: a grey hilt, the blade above it lit to how busy the table is
    Item {
        visible: root.kind === "blade"
        anchors.fill: parent
        Rectangle { x: 5; y: 10; width: 4; height: 4; color: root.focused || root.occupied ? Theme.c.inkSoft : root.empty; antialiasing: false }
        Rectangle {
            x: 6
            width: 2
            height: root.focused ? 10 : root.occupied ? 5 : 0
            y: 10 - height
            radius: 1
            color: root.gold
            Behavior on height { Anim { duration: Theme.anim.fast } }
        }
    }

    // pill: a console pill bar, amber for yours, blue for busy ones
    Rectangle {
        visible: root.kind === "pill"
        anchors.verticalCenter: parent.verticalCenter
        width: root.focused ? 18 : root.occupied ? 11 : 6
        height: 6
        radius: 3
        color: root.focused ? root.gold : root.occupied ? root.dirt : root.empty
        Behavior on width { Anim { duration: Theme.anim.fast } }
    }

    // towel: a folded towel, a stripe across it on a busy or focused table
    Rectangle {
        visible: root.kind === "towel"
        anchors.centerIn: parent
        width: root.focused ? 12 : 10
        height: root.focused ? 10 : 8
        radius: 2
        color: root.focused ? root.gold : "transparent"
        border.width: 1
        border.color: root.focused || root.occupied ? Qt.darker(root.gold, 1.6) : root.empty
        Rectangle {
            visible: root.focused || root.occupied
            x: 1; y: parent.height - 4
            width: parent.width - 2
            height: 2
            color: root.dirt
        }
    }

    // nest: one square for an empty table, two for a busy one, three for yours
    Repeater {
        model: root.kind === "nest" ? (root.focused ? 3 : root.occupied ? 2 : 1) : 0
        Rectangle {
            x: 1 + index * 2.5
            y: 1 + index * 2.5
            width: 12 - index * 5
            height: width
            color: index === 2 ? Theme.c.accent : "transparent"
            border.width: 1
            border.color: root.focused ? Theme.c.accent : root.occupied ? Theme.c.ink : root.empty
        }
    }

    // bulb: a round bulb on a short cap
    Item {
        visible: root.kind === "bulb"
        anchors.fill: parent
        readonly property color lit: Theme.world.pieces[root.index % Math.max(1, Theme.world.pieces.length)] ?? Theme.c.accent
        Rectangle { x: 5; y: 1; width: 4; height: 3; color: Theme.c.inkSoft; antialiasing: false }
        Rectangle {
            x: 3; y: 3
            width: 8; height: 10
            radius: 4
            color: root.focused || root.occupied ? parent.lit : "transparent"
            opacity: root.focused ? 1 : 0.6
            border.width: root.focused || root.occupied ? 0 : 1
            border.color: root.empty
        }
    }

    // candle: a stub of candle, a flame on the focused table
    Item {
        visible: root.kind === "candle"
        anchors.fill: parent
        Rectangle { x: 5; y: 6; width: 4; height: 8; color: root.focused || root.occupied ? Theme.c.ink : "transparent"; border.width: 1; border.color: root.focused || root.occupied ? Theme.c.ink : root.empty; antialiasing: false }
        Rectangle { visible: root.focused; x: 5.5; y: 0; width: 3; height: 5; radius: 1.5; color: "#ffc24a" }
    }

    // ghost: a round head, a straight hem with two notches
    Item {
        visible: root.kind === "ghost"
        anchors.centerIn: parent
        width: root.focused ? 12 : 10
        height: root.focused ? 13 : 11
        opacity: root.focused ? 1 : root.occupied ? 0.6 : 0.3
        Rectangle { width: parent.width; height: parent.height - 2; radius: width / 2; color: root.focused || root.occupied ? Theme.c.accent : root.empty }
        Rectangle { y: parent.height / 2; width: parent.width; height: parent.height / 2 - 2; color: root.focused || root.occupied ? Theme.c.accent : root.empty }
        Repeater {
            model: root.kind === "ghost" ? 3 : 0
            Rectangle { x: index * (parent.width - 3) / 2; y: parent.height - 3; width: 3; height: 3; color: root.focused || root.occupied ? Theme.c.accent : root.empty }
        }
    }

    // drop: a drop of goo, its point up
    Item {
        visible: root.kind === "drop"
        anchors.centerIn: parent
        width: root.focused ? 11 : 9
        height: width + 2
        Rectangle { y: parent.height - parent.width; width: parent.width; height: width; radius: width / 2; color: root.focused || root.occupied ? Theme.c.accent : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { x: parent.width / 2 - 2; y: 0; width: 4; height: parent.height / 2; radius: 2; color: root.focused || root.occupied ? Theme.c.accent : root.empty }
    }

    // cherry: one cherry on a stem; a pair on the focused table
    Item {
        visible: root.kind === "cherry"
        anchors.fill: parent
        Rectangle { x: 2; y: 7; width: 7; height: 7; radius: 3.5; color: root.focused || root.occupied ? Theme.c.cherry : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { visible: root.focused; x: 7; y: 6; width: 7; height: 7; radius: 3.5; color: Theme.c.cherry }
        Rectangle { x: 6; y: 1; width: 1.5; height: 7; rotation: 20; color: root.focused || root.occupied ? Theme.c.sage : root.empty }
    }

    // banner: a pennant with a notch cut from its foot
    Item {
        visible: root.kind === "banner"
        anchors.fill: parent
        readonly property color house: Theme.world.pieces[root.index % 4] ?? Theme.c.accent
        Rectangle { x: 2; y: 1; width: 10; height: 1.5; color: Theme.c.inkSoft }
        Shape {
            id: pennant
            readonly property real h: root.focused ? 13 : 10
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: root.focused || root.occupied ? pennant.parent.house : "transparent"
                strokeColor: root.focused || root.occupied ? "transparent" : root.empty
                strokeWidth: 1
                startX: 3.5; startY: 2.5
                PathLine { x: 10.5; y: 2.5 }
                PathLine { x: 10.5; y: pennant.h }
                PathLine { x: 7; y: pennant.h - 3 }
                PathLine { x: 3.5; y: pennant.h }
                PathLine { x: 3.5; y: 2.5 }
            }
        }
    }

    // flask: a round body on a short neck, filled to how busy the table is
    Item {
        visible: root.kind === "flask"
        anchors.fill: parent
        Rectangle { x: 5.5; y: 1; width: 3; height: 4; color: "transparent"; border.width: 1; border.color: root.focused ? Theme.c.ink : root.empty }
        Rectangle {
            x: 2; y: 4
            width: 10; height: 10
            radius: 5
            color: "transparent"
            border.width: 1
            border.color: root.focused ? Theme.c.ink : root.empty
            clip: true
            Rectangle {
                y: parent.height - height
                width: parent.width
                height: parent.height * (root.focused ? 0.8 : root.occupied ? 0.45 : 0)
                radius: 5
                color: Theme.c.accent
                Behavior on height { Anim { duration: Theme.anim.normal } }
            }
        }
    }

    // door: a round door with its knob
    Rectangle {
        visible: root.kind === "door"
        anchors.centerIn: parent
        width: 12; height: 12
        radius: 6
        color: root.focused || root.occupied ? (Theme.world.pieces[0] ?? Theme.c.accent) : "transparent"
        border.width: 1
        border.color: root.focused || root.occupied ? (Theme.world.pieces[2] ?? Theme.c.brass) : root.empty
        Rectangle {
            x: 7.5; y: 5
            width: 2.5; height: 2.5
            radius: 1.25
            color: root.focused ? (Theme.world.pieces[1] ?? Theme.c.liquid) : root.occupied ? Qt.darker(Theme.world.pieces[1] ?? Theme.c.liquid, 1.6) : root.empty
        }
    }

    // sun: one sun, and a second smaller one on the focused table
    Item {
        visible: root.kind === "sun"
        anchors.fill: parent
        Rectangle { x: 1; y: 3; width: 8; height: 8; radius: 4; color: root.focused || root.occupied ? root.gold : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { visible: root.focused; x: 9; y: 6; width: 5; height: 5; radius: 2.5; color: root.dirt }
    }

    // heart: two lobes and a point; full, half or empty
    Item {
        visible: root.kind === "heart"
        anchors.centerIn: parent
        width: 12; height: 12
        readonly property color red: Theme.world.pieces[2] ?? Theme.c.cherry
        Item {
            anchors.fill: parent
            Rectangle { x: 0; y: 1; width: 7; height: 7; radius: 3.5; color: root.empty }
            Rectangle { x: 5; y: 1; width: 7; height: 7; radius: 3.5; color: root.empty }
            Rectangle { x: 6 - width / 2; y: 3; width: 7.4; height: 7.4; rotation: 45; color: root.empty }
            opacity: 0.45
        }
        Item { // the fill, clipped to its share: the whole heart when focused, its left half when busy
            width: root.focused ? 12 : root.occupied ? 6 : 0
            height: 12
            clip: true
            Rectangle { x: 0; y: 1; width: 7; height: 7; radius: 3.5; color: parent.parent.red }
            Rectangle { x: 5; y: 1; width: 7; height: 7; radius: 3.5; color: parent.parent.red }
            Rectangle { x: 6 - width / 2; y: 3; width: 7.4; height: 7.4; rotation: 45; color: parent.parent.red }
        }
    }

    // lantern: a paper body on a cap, lit and warm when focused
    Item {
        visible: root.kind === "lantern"
        anchors.fill: parent
        Rectangle { x: 5; y: 0; width: 4; height: 2; color: Theme.c.inkSoft }
        Rectangle {
            x: 2.5; y: 2
            width: 9; height: 10
            radius: 4
            color: root.focused ? (Theme.world.pieces[0] ?? Theme.c.accent) : root.occupied ? Qt.alpha(Theme.world.pieces[0] ?? Theme.c.accent, 0.5) : "transparent"
            border.width: 1
            border.color: root.focused || root.occupied ? Qt.darker(Theme.world.pieces[0] ?? Theme.c.accent, 1.5) : root.empty
            Rectangle { visible: root.focused; anchors.centerIn: parent; width: 3; height: 4; radius: 1.5; color: Theme.world.pieces[1] ?? "#f0c060" }
        }
        Rectangle { x: 5; y: 12; width: 4; height: 2; color: Theme.c.inkSoft }
    }

    // acorn: a nut under a cap
    Item {
        visible: root.kind === "acorn"
        anchors.centerIn: parent
        width: root.focused ? 11 : 9
        height: width + 3
        Rectangle { y: 4; x: 1; width: parent.width - 2; height: parent.height - 4; radius: width / 2; color: root.focused || root.occupied ? root.gold : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { y: 1; width: parent.width; height: 5; radius: 2.5; color: root.focused || root.occupied ? root.dirt : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { x: parent.width / 2 - 0.75; y: -1; width: 1.5; height: 3; color: root.focused || root.occupied ? root.dirt : root.empty }
    }

    // bell: a dome over a rim, a clapper below
    Item {
        visible: root.kind === "bell"
        anchors.fill: parent
        transform: Rotation { id: swing; origin.x: 7; origin.y: 1 }
        readonly property color metal: root.focused || root.occupied ? (Theme.world.pieces[1] ?? Theme.c.liquid) : root.empty
        Rectangle { x: 3; y: 1; width: 8; height: 9; radius: 4; color: root.focused || root.occupied ? parent.metal : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { x: 1.5; y: 8; width: 11; height: 3; radius: 1.5; color: root.focused || root.occupied ? parent.metal : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { visible: root.focused || root.occupied; x: 5.5; y: 11; width: 3; height: 3; radius: 1.5; color: Qt.darker(parent.metal, 1.5) }
    }

    // crop: a mound of soil; a sprout on a busy table; a grown plant with its fruit on the focused one
    Item {
        visible: root.kind === "crop"
        anchors.fill: parent
        Rectangle { x: 1; y: 11; width: 12; height: 3; radius: 1.5; color: Theme.world.pieces[2] ?? Theme.c.brass; opacity: root.focused || root.occupied ? 1 : 0.5 }
        Rectangle { visible: root.focused || root.occupied; x: 6; y: root.focused ? 3 : 7; width: 2; height: 11 - y; color: Theme.world.pieces[0] ?? Theme.c.sage }
        Rectangle { visible: root.focused || root.occupied; x: 2.5; y: root.focused ? 4 : 7; width: 4; height: 2.5; radius: 1.25; color: Theme.world.pieces[0] ?? Theme.c.sage }
        Rectangle { visible: root.focused; x: 7.5; y: 5; width: 4; height: 2.5; radius: 1.25; color: Theme.world.pieces[0] ?? Theme.c.sage }
        Rectangle { visible: root.focused; x: 4.5; y: 0; width: 5; height: 4; radius: 2; color: Theme.world.pieces[3] ?? Theme.c.accent }
    }

    // egg: an egg, a crack across it on the focused table
    Rectangle {
        visible: root.kind === "egg"
        anchors.centerIn: parent
        width: root.focused ? 10 : 8
        height: root.focused ? 13 : 11
        radius: width / 2
        color: root.focused || root.occupied ? (Theme.world.pieces[5] ?? Theme.c.foam) : "transparent"
        border.width: 1
        border.color: root.focused || root.occupied ? Qt.darker(Theme.world.pieces[5] ?? Theme.c.foam, 1.8) : root.empty
        Row {
            visible: root.focused
            y: parent.height * 0.42
            x: 1
            Repeater {
                model: root.kind === "egg" ? 4 : 0
                Rectangle { width: 2; height: 1; y: index % 2 ? 1.5 : 0; color: Qt.darker(Theme.world.pieces[5] ?? Theme.c.foam, 2.2) }
            }
        }
    }

    // medallion: a coin with a square hole through it
    Rectangle {
        visible: root.kind === "medallion"
        anchors.centerIn: parent
        width: root.focused ? 13 : 11
        height: width
        radius: width / 2
        color: root.focused || root.occupied ? root.gold : "transparent"
        border.width: 1
        border.color: root.focused || root.occupied ? Qt.darker(root.gold, 1.8) : root.empty
        Rectangle { anchors.centerIn: parent; width: 3.5; height: 3.5; color: Theme.c.surface; border.width: 1; border.color: root.focused || root.occupied ? Qt.darker(root.gold, 1.8) : root.empty }
    }

    // fish: an oval body, a tail
    Item {
        visible: root.kind === "fish"
        anchors.centerIn: parent
        width: 14; height: 10
        readonly property color skin: root.focused ? root.gold : root.occupied ? root.dirt : root.empty
        Rectangle { x: 4; y: 1; width: 10; height: 8; radius: 4; color: root.focused || root.occupied ? parent.skin : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { x: 0.5; y: 2.5; width: 5; height: 5; rotation: 45; color: root.focused || root.occupied ? Qt.darker(parent.skin, 1.2) : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
    }

    // wave: a crest, taller on a busy table, breaking on the focused one
    Shape {
        id: crest
        visible: root.kind === "wave"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        readonly property real peak: root.focused ? 2 : root.occupied ? 6 : 10
        ShapePath {
            fillColor: root.focused || root.occupied ? Theme.c.liquid : "transparent"
            strokeColor: root.focused || root.occupied ? Qt.darker(Theme.c.liquid, 1.4) : root.empty
            strokeWidth: 1
            startX: 0; startY: 14
            PathQuad { x: 9; y: crest.peak; controlX: 2; controlY: crest.peak }
            PathQuad { x: 7; y: crest.peak + 4; controlX: 12; controlY: crest.peak + 1 }
            PathQuad { x: 14; y: 14; controlX: 10; controlY: 13 }
            PathLine { x: 0; y: 14 }
        }
    }

    // flake: three crossed bars, six arms
    Item {
        visible: root.kind === "flake"
        anchors.centerIn: parent
        width: root.focused ? 14 : root.occupied ? 11 : 8
        height: width
        Repeater {
            model: root.kind === "flake" ? 3 : 0
            Rectangle {
                anchors.centerIn: parent
                width: parent.width
                height: 1.5
                rotation: index * 60
                color: root.focused ? Theme.c.accent : root.occupied ? Theme.c.ink : root.empty
            }
        }
    }

    // donut: a ring, iced in pink when the table is busy
    Rectangle {
        visible: root.kind === "donut"
        anchors.centerIn: parent
        width: root.focused ? 14 : 12
        height: width
        radius: width / 2
        color: root.focused || root.occupied ? root.gold : "transparent"
        border.width: root.focused || root.occupied ? 2 : 1
        border.color: root.focused || root.occupied ? "#d8a060" : root.empty
        Rectangle { anchors.centerIn: parent; width: 4; height: 4; radius: 2; color: Theme.c.surface; border.width: 1; border.color: root.focused || root.occupied ? "#d8a060" : root.empty }
    }

    // mug: a mug on its handle, filled to how busy its table is
    Item {
        visible: root.kind === "mug"
        anchors.fill: parent
        Rectangle { x: 8; y: 4; width: 5; height: 6; radius: 2.5; color: "transparent"; border.width: 1.5; border.color: root.focused || root.occupied ? Theme.c.ink : root.empty }
        Rectangle {
            x: 1; y: 2
            width: 9; height: 11
            radius: 2
            color: "transparent"
            border.width: 1
            border.color: root.focused || root.occupied ? Theme.c.ink : root.empty
            clip: true
            Rectangle {
                y: parent.height - height
                width: parent.width
                height: parent.height * (root.focused ? 0.85 : root.occupied ? 0.45 : 0)
                color: Theme.c.accent
                Behavior on height { Anim { duration: Theme.anim.normal } }
            }
        }
    }

    // paper: sheets stacked up, one for an empty table, three for a busy one, five for yours
    Repeater {
        model: root.kind === "paper" ? (root.focused ? 5 : root.occupied ? 3 : 1) : 0
        Rectangle {
            x: 2 + (index % 2) * 0.8
            y: 12 - index * 2.4
            width: 10
            height: 2
            color: index === (root.focused ? 4 : root.occupied ? 2 : 0) && root.focused ? Theme.c.accent : root.focused || root.occupied ? Theme.c.ink : root.empty
            antialiasing: false
        }
    }

    // bow: two loops and a knot
    Item {
        visible: root.kind === "bow"
        anchors.centerIn: parent
        width: 14; height: 10
        readonly property color ribbon: root.focused ? Theme.c.accent : root.occupied ? (Theme.world.pieces[2] ?? Theme.c.accentSoft) : root.empty
        Rectangle { x: 0; y: 1; width: 6; height: 8; radius: 3; rotation: -20; color: root.focused || root.occupied ? parent.ribbon : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { x: 8; y: 1; width: 6; height: 8; radius: 3; rotation: 20; color: root.focused || root.occupied ? parent.ribbon : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { x: 5; y: 2.5; width: 4; height: 5; radius: 1.5; color: root.focused || root.occupied ? Qt.darker(parent.ribbon, 1.3) : root.empty }
    }

    // paw: a pad and four toes
    Item {
        visible: root.kind === "paw"
        anchors.centerIn: parent
        width: 14; height: 13
        readonly property color pad: root.focused ? root.gold : root.occupied ? Theme.c.ink : "transparent"
        Rectangle { x: 3.5; y: 6; width: 7; height: 6; radius: 3; color: parent.pad; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Repeater {
            model: root.kind === "paw" ? 4 : 0
            Rectangle { x: [0.5, 3.8, 7.2, 10.5][index]; y: [4, 1, 1, 4][index]; width: 3; height: 3.4; radius: 1.5; color: parent.pad; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        }
    }

    // planet: a ball with a tilted ring round it
    Item {
        visible: root.kind === "planet"
        anchors.centerIn: parent
        width: 14; height: 14
        Rectangle { anchors.centerIn: parent; width: root.focused ? 10 : 8; height: width; radius: width / 2; color: root.focused ? root.dirt : root.occupied ? root.gold : "transparent"; border.width: root.focused || root.occupied ? 0 : 1; border.color: root.empty }
        Rectangle { anchors.centerIn: parent; width: 14; height: 1.5; rotation: -20; color: root.focused || root.occupied ? Theme.c.ink : root.empty }
    }

    // balloon: a balloon in its table's own colour, its string below
    Item {
        visible: root.kind === "balloon"
        anchors.fill: parent
        readonly property color skin: Theme.world.pieces[root.index % Math.max(1, Theme.world.pieces.length)] ?? Theme.c.accent
        Rectangle { x: 6.5; y: 10; width: 1; height: 4; color: Theme.c.inkSoft }
        Rectangle {
            x: 2.5; y: root.focused ? 0 : 1
            width: 9; height: 10
            radius: 4.5
            color: root.focused || root.occupied ? parent.skin : "transparent"
            border.width: root.focused || root.occupied ? 0 : 1
            border.color: root.empty
        }
    }

    // toque: a chef's hat; tall on the focused table
    Item {
        visible: root.kind === "toque"
        anchors.fill: parent
        readonly property color cloth: root.focused || root.occupied ? (Theme.dark ? "#f4eee6" : "#ffffff") : "transparent"
        Rectangle { x: 3; y: 10; width: 8; height: 3; color: parent.cloth; border.width: 1; border.color: root.focused || root.occupied ? Theme.c.ink : root.empty }
        Rectangle { x: 2; y: root.focused ? 1 : 4; width: 10; height: 10 - y; radius: 4; color: parent.cloth; border.width: 1; border.color: root.focused || root.occupied ? Theme.c.ink : root.empty }
    }
}
