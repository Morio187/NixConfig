import QtQuick
import qs.theme
import qs.components
import qs.services as Svc
import "../../services/Counter.js" as K

// The chalkboard's renown tab: the renown and what is left to spend, the five branches as chalked chips (how many
// of eight owned, a dot where one can be taken now), the open branch as a chain of eight perks from cheap to dear
// (PerkNode, each with its own Take), and the renown milestones: a skin at 25, a café theme at 50, a title at 100.
Column {
    id: root

    property color chalk
    property color chalkSoft
    property color crema
    property string branch: "" // the chip tapped; empty: the first branch with a perk to take, else one not done
    readonly property string open: branch || (K.branches.find(b => K.perks.some(p => p.branch === b.id && K.perkState(Svc.Counter.st, p.id) === "open"))
        ?? K.branches.find(b => K.perks.some(p => p.branch === b.id && !Svc.Counter.perks.includes(p.id))) ?? K.branches[0]).id
    readonly property var icons: ({
            regulars: "group", door: "door_front", rush: "wb_twilight", word: "campaign", terrace: "deck", late: "dark_mode",
            catering: "takeout_dining", crowd: "groups",
            hand: "pan_tool", knock: "delete_sweep", tips: "savings", milkmenu: "water_drop", signature: "local_cafe",
            bakery: "bakery_dining", baker: "cake", champion: "emoji_events",
            friends: "handshake", quick: "bolt", cashier: "point_of_sale", grads: "school", head: "badge", restock: "autorenew",
            manager: "manage_accounts", school: "menu_book",
            overtime: "schedule", merch: "shopping_bag", favourite: "celebration", wholesale: "inventory_2", haggler: "sell",
            headstart: "rocket_launch", investors: "trending_up", franchise: "storefront",
            hoppers: "kitchen", blend: "blender", green: "eco", kind: "favorite", darling: "rate_review", dualhead: "coffee_maker",
            photowall: "photo_library", roastmaster: "local_fire_department"
        })

    spacing: 12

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

    // the branches
    Flow {
        width: parent.width
        spacing: 6
        Repeater {
            model: K.branches
            Tap {
                id: chip
                required property var modelData
                readonly property var mine: K.perks.filter(p => p.branch === modelData.id)
                readonly property int owned: mine.filter(p => Svc.Counter.perks.includes(p.id)).length
                readonly property bool ready: mine.some(p => K.perkState(Svc.Counter.st, p.id) === "open")
                readonly property bool on: root.open === modelData.id
                tint: false
                width: chipText.implicitWidth + 24
                height: 28
                radius: height / 2
                onClicked: root.branch = modelData.id
                Rectangle {
                    anchors.fill: parent
                    radius: height / 2
                    color: chip.on ? Qt.alpha(root.chalk, 0.12) : chip.containsMouse ? Qt.alpha(root.chalk, 0.05) : "transparent"
                    border.width: 1
                    border.color: chip.on ? root.chalk : Qt.alpha(root.chalk, 0.25)
                    Behavior on color { CAnim { duration: Theme.anim.fast } }
                }
                Txt {
                    id: chipText
                    anchors.centerIn: parent
                    text: `${chip.modelData.name} · ${chip.owned}/8`
                    font.pixelSize: Theme.size.small
                    font.weight: chip.on ? Font.DemiBold : Font.Normal
                    color: chip.on ? root.chalk : root.chalkSoft
                }
                Rectangle { // a perk to take in here
                    visible: chip.ready
                    x: parent.width - width + 1
                    y: -1
                    width: 9
                    height: 9
                    radius: 4.5
                    color: root.crema
                    border.width: 2
                    border.color: "#2e2c2b"
                }
            }
        }
    }

    // the open branch, cheap to dear
    Column {
        id: chain
        readonly property var perks: K.perks.filter(p => p.branch === root.open)
        width: parent.width
        Repeater {
            model: chain.perks
            PerkNode {
                required property var modelData
                required property int index
                width: parent.width
                perk: modelData
                first: index === 0
                last: index === 7
                state_: K.perkState(Svc.Counter.st, modelData.id)
                above: index > 0 && Svc.Counter.perks.includes(chain.perks[index - 1]?.id)
                points: Svc.Counter.perkPoints
                icon: root.icons[modelData.id] ?? "star"
                chalk: root.chalk
                chalkSoft: root.chalkSoft
                crema: root.crema
                onTake: Svc.Counter.buyPerk(modelData.id)
            }
        }
    }

    Rectangle {
        width: parent.width
        height: 1
        color: root.chalkSoft
        opacity: 0.4
    }
    // the milestones: reached ones in crema with a check
    Column {
        width: parent.width
        spacing: 6
        Txt {
            display: true
            text: "Milestones"
            font.pixelSize: Theme.size.label
            color: root.chalk
        }
        Repeater {
            model: [[25, "A secret skin for the cat"], [50, "The Renowned café theme"], [100, "“Café legend” after your title"]]
            Row {
                required property var modelData
                readonly property bool got: Svc.Counter.renown >= modelData[0]
                spacing: 8
                MIcon {
                    anchors.verticalCenter: parent.verticalCenter
                    icon: parent.got ? "check_circle" : "radio_button_unchecked"
                    fill: parent.got ? 1 : 0
                    size: 16
                    color: parent.got ? root.crema : root.chalkSoft
                }
                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    text: `${parent.modelData[0]} · ${parent.modelData[1]}`
                    color: parent.got ? root.chalk : root.chalkSoft
                }
            }
        }
    }

    Txt {
        width: parent.width
        wrapMode: Text.WordWrap
        text: `A new café earns renown. Each point spent on a perk stays spent, and every point still pays ${Math.round((0.1 + K.fxAdd(Svc.Counter.st, "renownPt")) * 100)}% more on everything, for good.`
        font.pixelSize: Theme.size.small
        color: root.chalkSoft
    }
}
