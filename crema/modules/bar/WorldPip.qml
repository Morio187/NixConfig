import QtQuick
import qs.theme
import qs.components

// A world's workspace marker (Theme.world.pip), for worlds whose bar does not show beans or falling pieces.
// coin: a slotted coin, gold when the table has windows. cube: a grass-topped cube. hp: a health bar, full on the
// focused table, half on an occupied one. pellet: a dot, the focused table the big pellet. ring: a gold ring.
// trail: a light trail, yours long in front, the others' short behind. tube: an upright neon tube, lit when
// focused. portal: an upright oval, orange for yours, blue for busy ones. lamp: a dashboard lamp, green, amber or off.
// sprout: a scrap cube that grows a sprout on the focused table.
// The focused one moves once as it takes focus (the coin hops, the ring spins, the bar fills), never on its own after.
Item {
    id: root

    property string kind: ""
    property bool focused: false
    property bool occupied: false
    readonly property color gold: Theme.world.pieces[0] ?? Theme.c.accent // coin, ring; the cube's grass
    readonly property color dirt: Theme.world.pieces[1] ?? Theme.c.accent
    readonly property color empty: Theme.c.inkSoft

    implicitWidth: kind === "hp" || kind === "trail" ? 18 : 14
    implicitHeight: 14

    onFocusedChanged: if (focused) (kind === "ring" ? spin : hop).restart()
    SequentialAnimation {
        id: hop
        Anim { target: shift; property: "y"; from: 0; to: root.kind === "coin" ? -5 : 0; duration: Theme.anim.fast / 2 }
        Anim { target: shift; property: "y"; to: 0; duration: Theme.anim.fast / 2 }
    }
    Anim { id: spin; target: turn; property: "xScale"; from: 0.15; to: 1; duration: Theme.anim.normal }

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
}
