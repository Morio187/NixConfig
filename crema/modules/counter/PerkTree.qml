import QtQuick
import qs.theme
import qs.components
import qs.services as Svc
import "../../services/Counter.js" as K

// The chalkboard's renown tab: the perks as three chalked branches of medallions, each joined to the one above,
// the price in pips under it. Tap one to read it in the card below; the card's button takes it for good.
Column {
    id: root

    property color chalk
    property color chalkSoft
    property color crema
    property string pick: "" // the perk tapped; empty: the first one open, else the first not owned
    readonly property var shown: K.perkById[pick] ?? K.perks.find(p => K.perkState(Svc.Counter.st, p.id) === "open")
        ?? K.perks.find(p => !Svc.Counter.perks.includes(p.id)) ?? K.perks[K.perks.length - 1]
    readonly property string shownState: K.perkState(Svc.Counter.st, shown.id)
    readonly property var icons: ({ regulars: "group", door: "door_front", word: "campaign", hand: "pan_tool",
            tips: "savings", signature: "local_cafe", friends: "handshake", night: "dark_mode", favourite: "celebration" })

    spacing: 10

    Item { // the renown, and what is left of it to spend
        width: parent.width
        height: title.implicitHeight
        Txt {
            id: title
            display: true
            text: `Renown ${Svc.Counter.renown}`
            font.pixelSize: Theme.size.title
            color: root.chalk
        }
        Txt {
            anchors.right: parent.right
            anchors.baseline: title.baseline
            text: Svc.Counter.perkPoints ? `${Svc.Counter.perkPoints} to spend` : Svc.Counter.renown ? "all of it spent" : "none yet"
            font.weight: Svc.Counter.perkPoints ? Font.DemiBold : Font.Normal
            color: Svc.Counter.perkPoints ? root.crema : root.chalkSoft
        }
    }

    // the card: the perk tapped, what it does, and the button that takes it
    Rectangle {
        width: parent.width
        height: Math.max(card.implicitHeight, take.height) + 22
        radius: Theme.radius
        color: Qt.alpha(root.chalk, 0.04)
        border.width: 1
        border.color: Qt.alpha(root.chalk, 0.22)
        Column {
            id: card
            x: 14
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - 28 - take.width - 12
            spacing: 2
            Txt {
                display: true
                text: root.shown.name
                font.pixelSize: Theme.size.label
                color: root.chalk
            }
            Txt {
                width: parent.width
                wrapMode: Text.WordWrap
                text: root.shown.line
                font.pixelSize: Theme.size.small
                color: root.chalkSoft
            }
        }
        Tap {
            id: take
            anchors.right: parent.right
            anchors.rightMargin: 12
            anchors.verticalCenter: parent.verticalCenter
            enabled: root.shownState === "open"
            opacity: 1
            tint: false
            width: 118
            height: 36
            radius: height / 2
            onClicked: Svc.Counter.buyPerk(root.shown.id)
            Rectangle {
                anchors.fill: parent
                radius: height / 2
                color: take.enabled ? root.crema : "transparent"
                opacity: take.enabled && take.containsMouse ? 0.88 : 1
                border.width: take.enabled ? 0 : 1
                border.color: Qt.alpha(root.chalk, 0.3)
                Behavior on color { CAnim { duration: Theme.anim.fast } }
            }
            Row {
                anchors.centerIn: parent
                spacing: 5
                MIcon {
                    visible: root.shownState !== "open"
                    anchors.verticalCenter: parent.verticalCenter
                    icon: ({ own: "check", short: "hourglass_empty", locked: "lock" })[root.shownState] ?? "check"
                    size: 15
                    color: root.chalkSoft
                }
                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    text: ({
                            own: "Yours",
                            open: `Take for ${root.shown.cost}`,
                            short: `${root.shown.cost - Svc.Counter.perkPoints} more`,
                            locked: "Locked"
                        })[root.shownState]
                    font.weight: Font.DemiBold
                    color: take.enabled ? Theme.espresso.accentInk : root.chalkSoft
                }
            }
        }
    }

    // the three branches side by side
    Row {
        id: tree
        readonly property real colW: (width - 2 * spacing) / 3
        width: parent.width
        spacing: 8
        topPadding: 4
        Repeater {
            model: K.branches
            Column {
                id: branch
                required property var modelData
                width: tree.colW
                Txt {
                    width: parent.width
                    horizontalAlignment: Text.AlignHCenter
                    text: branch.modelData.name
                    font.pixelSize: Theme.size.small
                    font.weight: Font.DemiBold
                    color: root.chalkSoft
                    bottomPadding: 8
                }
                Repeater {
                    model: K.perks.filter(p => p.branch === branch.modelData.id)
                    PerkNode {
                        required property var modelData
                        required property int index
                        width: branch.width
                        perk: modelData
                        first: index === 0
                        state_: K.perkState(Svc.Counter.st, modelData.id)
                        above: index > 0 && Svc.Counter.perks.includes(K.perks[K.perks.findIndex(p => p.id === modelData.id) - 1].id)
                        picked: root.shown.id === modelData.id
                        icon: root.icons[modelData.id]
                        chalk: root.chalk
                        chalkSoft: root.chalkSoft
                        crema: root.crema
                        onClicked: root.pick = modelData.id
                    }
                }
            }
        }
    }

    Txt {
        width: parent.width
        topPadding: 4
        wrapMode: Text.WordWrap
        text: "A new café earns renown. Each point spent on a perk stays spent, and every point still pays 10% more on everything, for good."
        font.pixelSize: Theme.size.small
        color: root.chalkSoft
    }
}
