import QtQuick
import qs.theme
import qs.components

// One perk on the chalkboard's tree, a row of its branch's chain: on the left a round medallion with its icon
// (filled crema when owned, a dot when it can be taken now), joined to the ones above and below by a chalked line
// (solid crema where the perk above it is owned); on the right its name, the price in pips, what it does, and a
// pill that takes it (or says why not). Taking it rings out once.
Item {
    id: root

    property var perk
    property bool first: false
    property bool last: false
    property string state_: "locked" // K.perkState: own, open, short, locked
    property bool above: false // the one above it is owned: the line down to it is drawn in
    property int points: 0 // renown left to spend, for "n more"
    property string icon
    property color chalk
    property color chalkSoft
    property color crema
    readonly property bool own: state_ === "own"
    readonly property real disc: 40
    signal take()

    implicitHeight: Math.max(disc + 16, text.implicitHeight + 16)
    onOwnChanged: if (own) ring.restart()

    // the chain: a line in from the one above, a line on to the one below
    Repeater {
        model: [{ on: !root.first, y0: 0, y1: 8, lit: root.above }, { on: !root.last, y0: 8 + root.disc, y1: root.height, lit: root.own }]
        Item {
            required property var modelData
            visible: modelData.on
            x: root.disc / 2 - 1
            y: modelData.y0
            width: 2
            height: modelData.y1 - modelData.y0
            Rectangle {
                anchors.fill: parent
                radius: 1
                color: root.crema
                opacity: parent.modelData.lit ? 1 : 0
                Behavior on opacity { Anim { duration: Theme.anim.slow } }
            }
            Column {
                y: 2
                spacing: 4
                opacity: parent.modelData.lit ? 0 : 0.5
                Repeater {
                    model: Math.max(0, Math.floor(parent.parent.height / 7))
                    Rectangle {
                        width: 2
                        height: 3
                        radius: 1
                        color: root.chalkSoft
                    }
                }
            }
        }
    }

    Rectangle { // a soft glow under an owned one
        x: -6
        y: 2
        width: root.disc + 12
        height: width
        radius: width / 2
        color: root.crema
        opacity: root.own ? 0.16 : 0
        Behavior on opacity { Anim { duration: Theme.anim.slow } }
    }
    Rectangle { // the medallion
        id: face
        y: 8
        width: root.disc
        height: width
        radius: width / 2
        color: root.own ? root.crema : "transparent"
        border.width: root.own ? 0 : 2
        border.color: root.state_ === "open" ? root.chalk : root.chalkSoft
        opacity: root.state_ === "locked" ? 0.4 : root.state_ === "short" ? 0.7 : 1
        Behavior on color { CAnim { duration: Theme.anim.normal } }
        Behavior on opacity { Anim { duration: Theme.anim.normal } }
        MIcon {
            anchors.centerIn: parent
            icon: root.icon
            fill: root.own ? 1 : 0
            size: 19
            color: root.own ? Theme.espresso.accentInk : root.state_ === "open" ? root.chalk : root.chalkSoft
        }
    }
    Rectangle { // can be taken now
        visible: root.state_ === "open"
        x: face.width - width + 1
        y: face.y - 1
        width: 11
        height: 11
        radius: 5.5
        color: root.crema
        border.width: 2
        border.color: "#2e2c2b" // the board, so the dot sits on the rim
    }
    Rectangle { // taken: a ring that spreads and fades
        id: burst
        y: face.y
        width: root.disc
        height: width
        radius: width / 2
        color: "transparent"
        border.width: 2
        border.color: root.crema
        opacity: 0
    }
    ParallelAnimation {
        id: ring
        Anim { target: burst; property: "scale"; from: 1; to: 1.6; duration: Theme.anim.slow; easing.type: Easing.OutCubic }
        Anim { target: burst; property: "opacity"; from: 0.9; to: 0; duration: Theme.anim.slow }
    }

    Column {
        id: text
        x: root.disc + 14
        y: 8
        width: root.width - x - pill.width - 10
        spacing: 3
        Row {
            spacing: 8
            Txt {
                text: root.perk.name
                font.pixelSize: Theme.size.label
                font.weight: Font.DemiBold
                color: root.own || root.state_ === "open" ? root.chalk : root.chalkSoft
            }
            Row { // the price: a pip a point of renown
                anchors.verticalCenter: parent.verticalCenter
                spacing: 3
                Repeater {
                    model: root.perk.cost
                    Rectangle {
                        width: 5
                        height: 5
                        radius: 2.5
                        color: root.own || root.state_ === "open" ? root.crema : root.chalkSoft
                        opacity: root.state_ === "locked" ? 0.4 : 1
                    }
                }
            }
        }
        Txt {
            width: parent.width
            wrapMode: Text.WordWrap
            text: root.perk.line
            font.pixelSize: Theme.size.small
            color: root.chalkSoft
            opacity: root.state_ === "locked" ? 0.6 : 1
        }
    }

    Tap { // takes it, or says why it cannot be taken yet
        id: pill
        anchors.right: parent.right
        y: face.y + (root.disc - height) / 2
        enabled: root.state_ === "open"
        opacity: 1
        tint: false
        width: 84
        height: 30
        radius: height / 2
        onClicked: root.take()
        Rectangle {
            anchors.fill: parent
            radius: height / 2
            color: pill.enabled ? root.crema : "transparent"
            opacity: pill.enabled && pill.containsMouse ? 0.88 : 1
            border.width: pill.enabled || root.own ? 0 : 1
            border.color: Qt.alpha(root.chalk, 0.3)
            Behavior on color { CAnim { duration: Theme.anim.fast } }
        }
        Row {
            anchors.centerIn: parent
            spacing: 4
            MIcon {
                visible: root.state_ !== "open"
                anchors.verticalCenter: parent.verticalCenter
                icon: ({ own: "check", short: "hourglass_empty", locked: "lock" })[root.state_] ?? "check"
                size: 14
                color: root.own ? root.crema : root.chalkSoft
            }
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                text: ({ own: "Yours", open: `Take · ${root.perk.cost}`, short: `${root.perk.cost - root.points} more`, locked: "Locked" })[root.state_]
                font.pixelSize: Theme.size.small
                font.weight: Font.DemiBold
                color: pill.enabled ? Theme.espresso.accentInk : root.own ? root.crema : root.chalkSoft
            }
        }
    }
}
