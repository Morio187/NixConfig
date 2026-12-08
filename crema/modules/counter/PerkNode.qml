import QtQuick
import qs.theme
import qs.components

// One perk on the chalkboard's tree: a chalked line down from the one above (solid crema once that one is
// owned), a round medallion with its icon (filled crema when owned, a dot when it can be taken now), the price
// in pips and its name. A ring marks the one the card below shows; taking it rings out once.
Tap {
    id: root

    property var perk
    property bool first: false
    property string state_: "locked" // K.perkState: own, open, short, locked
    property bool above: false // the one above it is owned: the line down is drawn in
    property bool picked: false
    property string icon
    property color chalk
    property color chalkSoft
    property color crema
    readonly property bool own: state_ === "own"
    readonly property real disc: 40

    tint: false
    implicitHeight: col.implicitHeight
    onOwnChanged: if (own) ring.restart()

    Column {
        id: col
        width: parent.width
        spacing: 0

        // the line down from the one above: chalk dashes, or one crema stroke once that one is owned
        Item {
            visible: !root.first
            anchors.horizontalCenter: parent.horizontalCenter
            width: 2
            height: 14
            Rectangle {
                anchors.fill: parent
                radius: 1
                color: root.crema
                opacity: root.above ? 1 : 0
                Behavior on opacity { Anim { duration: Theme.anim.slow } }
            }
            Column {
                y: 2
                spacing: 4
                opacity: root.above ? 0 : 0.5
                Repeater {
                    model: 2
                    Rectangle {
                        width: 2
                        height: 3
                        radius: 1
                        color: root.chalkSoft
                    }
                }
            }
        }

        Item {
            anchors.horizontalCenter: parent.horizontalCenter
            width: root.disc + 14
            height: root.disc + 14

            Rectangle { // a soft glow under an owned one
                anchors.centerIn: parent
                width: root.disc + 12
                height: width
                radius: width / 2
                color: root.crema
                opacity: root.own ? 0.16 : 0
                Behavior on opacity { Anim { duration: Theme.anim.slow } }
            }
            Rectangle { // the one the card shows
                anchors.centerIn: parent
                width: root.disc + 10
                height: width
                radius: width / 2
                color: "transparent"
                border.width: 1.5
                border.color: root.own ? root.chalk : root.crema
                opacity: root.picked ? 1 : 0
                Behavior on opacity { Anim { duration: Theme.anim.fast } }
            }
            Rectangle { // the medallion
                id: face
                anchors.centerIn: parent
                width: root.disc
                height: width
                radius: width / 2
                color: root.own ? root.crema : root.containsMouse && root.state_ !== "locked" ? Qt.alpha(root.chalk, 0.08) : "transparent"
                border.width: root.own ? 0 : 2
                border.color: root.state_ === "open" ? root.chalk : root.chalkSoft
                opacity: root.state_ === "locked" ? 0.4 : root.state_ === "short" ? 0.7 : 1
                scale: root.containsMouse && root.state_ !== "locked" ? 1.06 : 1
                Behavior on color { CAnim { duration: Theme.anim.normal } }
                Behavior on scale { Anim { duration: Theme.anim.tap } }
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
                x: face.x + face.width - width + 1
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
                anchors.centerIn: parent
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
        }

        Row { // the price: a pip a point of renown
            anchors.horizontalCenter: parent.horizontalCenter
            spacing: 4
            topPadding: 1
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
        Txt {
            width: parent.width
            topPadding: 4
            horizontalAlignment: Text.AlignHCenter
            wrapMode: Text.WordWrap
            text: root.perk.name
            font.pixelSize: Theme.size.small
            font.weight: root.picked ? Font.DemiBold : Font.Normal
            color: root.own || root.state_ === "open" || root.picked ? root.chalk : root.chalkSoft
        }
    }
}
