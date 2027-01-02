import QtQuick
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import "../../services/Counter.js" as K

// The chalkboard on the café's wall: the shop. Staff & kit (bought again and again, each dearer, twice as good
// at each milestone; the next kind shows once the one before is bought), upgrades (levels up to a top), the
// café itself (its level, the menu it opens, renown and a new café), and its decor (wallpaper, floor, lamps,
// shelf: bought once, then put up for free), and the renown perks (PerkTree). Tap a line to buy it.
Rectangle {
    id: root

    property int tab: 0
    readonly property color chalk: Theme.espresso.ink
    readonly property color chalkSoft: Theme.espresso.inkFaint
    readonly property color crema: Theme.espresso.accent
    readonly property real beans: Svc.Wardrobe.beans
    // the staff and kit shown: all owned, and the next one after
    readonly property int shown: {
        let n = 1;
        K.gens.forEach((g, i) => {
            if (Svc.Counter.owned(g.id))
                n = i + 2;
        });
        return Math.min(K.gens.length, Math.max(2, n));
    }

    radius: 6
    color: "#2e2c2b"
    border.width: 8
    border.color: "#7a4a24" // the wooden frame

    Column {
        anchors.fill: parent
        anchors.margins: 22
        spacing: 12

        // beans and what comes in a minute without anyone
        Row {
            width: parent.width
            spacing: 8
            CoffeeIcon {
                anchors.verticalCenter: parent.verticalCenter
                name: "bean"
                size: 22
                filled: true
                color: root.crema
                cutColor: root.color
            }
            Txt {
                id: total
                display: true
                text: root.beans.toLocaleString(Qt.locale(), "f", 0)
                font.pixelSize: Theme.size.large
                color: root.chalk
            }
            Txt {
                anchors.baseline: total.baseline
                text: Svc.Counter.perMinute > 0 ? `+${Svc.Counter.perMinute.toFixed(1)} a minute` : "nothing yet without you"
                color: root.chalkSoft
            }
        }

        // the tabs, chalked, the open one underlined
        Row {
            spacing: 14
            transformOrigin: Item.Left
            scale: Math.min(1, parent.width / implicitWidth) // a narrow board
            Repeater {
                model: ["Staff & kit", "Upgrades", "The café", "Decor", "Renown"]
                Tap {
                    required property int index
                    required property string modelData
                    tint: false
                    width: t.implicitWidth
                    height: 28
                    onClicked: root.tab = index
                    Txt {
                        id: t
                        text: parent.modelData
                        font.pixelSize: Theme.size.label
                        font.weight: root.tab === parent.index ? Font.DemiBold : Font.Normal
                        color: root.tab === parent.index || parent.containsMouse ? root.chalk : root.chalkSoft
                    }
                    Rectangle {
                        anchors.bottom: parent.bottom
                        width: parent.width
                        height: 2
                        radius: 1
                        color: root.crema
                        opacity: root.tab === parent.index ? 1 : 0
                        Behavior on opacity { Anim { duration: Theme.anim.fast } }
                    }
                }
            }
        }
        Rectangle {
            width: parent.width
            height: 1
            color: root.chalkSoft
            opacity: 0.4
        }

        // the open tab, scrolling when it is longer than the board
        Flickable {
            id: page
            width: parent.width
            height: root.height - 44 - y
            clip: true
            contentHeight: [staff, ups, cafe, decor, perkTree][root.tab].implicitHeight
            boundsBehavior: Flickable.StopAtBounds
            Connections {
                target: root
                function onTabChanged(): void {
                    page.contentY = 0;
                }
            }

        // ---- staff and kit ----
        Column {
            id: staff
            visible: root.tab === 0
            width: parent.width
            spacing: 4
            Repeater {
                model: K.gens.slice(0, root.shown)
                BoardLine {
                    required property var modelData
                    readonly property int n: Svc.Counter.owned(modelData.id)
                    readonly property int mile: K.nextMile(n)
                    width: parent.width
                    chalk: root.chalk
                    chalkSoft: root.chalkSoft
                    crema: root.crema
                    title: modelData.name + (n ? `  ×${n}` : "")
                    note: modelData.rate ? `${modelData.line} · ${(modelData.rate * K.boost(n)).toFixed(1)} beans a minute each`
                        : `${modelData.line} · ${(60000 / K.APPR * K.boost(n) * (1 + 0.15 * Svc.Counter.level("training")) * K.fxMul(Svc.Counter.st, "appr")).toFixed(2)} drinks a minute each`
                    progress: mile ? n / mile : 1
                    progressNote: mile ? `twice as good at ${mile}` : "every milestone reached"
                    cost: Svc.Counter.cost(modelData.id)
                    afford: root.beans >= cost
                    onClicked: Svc.Counter.buy(modelData.id)
                }
            }
            Txt {
                visible: root.shown < K.gens.length
                topPadding: 6
                text: "Buy the last one to see what comes next"
                font.italic: true
                color: root.chalkSoft
            }
            Tap { // the manager perk's switch
                visible: K.perk(Svc.Counter.st, "manager")
                tint: false
                width: parent.width
                height: 40
                onClicked: Svc.Counter.setManager(!Svc.Counter.manager)
                Txt {
                    anchors.left: parent.left
                    anchors.right: sw.left
                    anchors.rightMargin: 10
                    anchors.verticalCenter: parent.verticalCenter
                    wrapMode: Text.WordWrap
                    text: Svc.Counter.manager ? "The manager buys what costs a tenth of your beans or less" : "The manager is off: you buy everything yourself"
                    color: root.chalkSoft
                }
                Rectangle {
                    id: sw
                    anchors.right: parent.right
                    anchors.verticalCenter: parent.verticalCenter
                    width: 40
                    height: 22
                    radius: 11
                    color: Svc.Counter.manager ? root.crema : "transparent"
                    border.width: Svc.Counter.manager ? 0 : 1
                    border.color: root.chalkSoft
                    Behavior on color { CAnim { duration: Theme.anim.fast } }
                    Rectangle {
                        x: Svc.Counter.manager ? parent.width - width - 3 : 3
                        anchors.verticalCenter: parent.verticalCenter
                        width: 16
                        height: 16
                        radius: 8
                        color: Svc.Counter.manager ? Theme.espresso.accentInk : root.chalkSoft
                        Behavior on x { Anim { duration: Theme.anim.fast } }
                    }
                }
            }
        }

        // ---- upgrades ----
        Column {
            id: ups
            visible: root.tab === 1
            width: parent.width
            spacing: 4
            Repeater {
                model: K.upgrades
                BoardLine {
                    required property var modelData
                    readonly property int lv: Svc.Counter.level(modelData.id)
                    width: parent.width
                    chalk: root.chalk
                    chalkSoft: root.chalkSoft
                    crema: root.crema
                    title: modelData.name
                    note: `${modelData.line} · now ${K.bonus(modelData.id, lv)}`
                    progress: lv / modelData.max
                    progressNote: `${lv} of ${modelData.max}`
                    cost: Svc.Counter.cost(modelData.id)
                    afford: root.beans >= cost
                    onClicked: Svc.Counter.buy(modelData.id)
                }
            }
        }

        // ---- the café: its level, the menu, renown ----
        Column {
            id: cafe
            visible: root.tab === 2
            width: parent.width
            spacing: 10
            readonly property int lvl: Svc.Counter.cafeLevel
            readonly property int nextAt: K.LEVELS[lvl + 1] ?? 0

            Txt {
                display: true
                text: `A level ${parent.lvl + 1} café`
                font.pixelSize: Theme.size.title
                color: root.chalk
            }
            Txt {
                text: parent.nextAt ? `${Svc.Counter.served} drinks served · the next level at ${parent.nextAt}` : `${Svc.Counter.served} drinks served · the top level`
                color: root.chalkSoft
            }
            Row { // the wall of fame: the critic's stars, the famous guests' photos
                spacing: 6
                MIcon {
                    anchors.verticalCenter: parent.verticalCenter
                    icon: "star"
                    fill: Svc.Counter.stars ? 1 : 0
                    size: 16
                    color: Svc.Counter.stars ? "#e8c160" : root.chalkSoft
                }
                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    text: (Svc.Counter.stars ? `${Svc.Counter.stars} ${Svc.Counter.stars === 1 ? "star" : "stars"} from the critic` : "No star from the critic yet")
                        + " · " + (Svc.Counter.photos.length ? `${Svc.Counter.photos.length} signed ${Svc.Counter.photos.length === 1 ? "photo" : "photos"}` : "no signed photo yet")
                    color: root.chalkSoft
                }
            }
            Txt { // the season's drinks and the festival, while they are on
                visible: text !== ""
                width: parent.width
                wrapMode: Text.WordWrap
                text: [Svc.Counter.seasonal.length ? `On for the season: ${Svc.Counter.seasonal.map(d => d.name).join(", ")}` : "",
                    Svc.Counter.fest ? "Coffee festival this weekend: everything pays double, and the festival latte is on" : "",
                    Svc.Counter.rush ? "Morning rush: guests come twice as fast and pay double" : "",
                    Svc.Counter.night ? "Open at night: the night drinks are on, and everything pays half again" : ""].filter(t => t).join(" · ")
                color: root.crema
            }
            Flow {
                width: parent.width
                spacing: 8
                Repeater {
                    model: K.drinks.filter(d => !d.season && !d.fest && !d.night || Svc.Counter.seasonal.includes(d) || d.fest && Svc.Counter.fest || d.night && Svc.Counter.night)
                    Rectangle {
                        required property var modelData
                        readonly property bool open: modelData.lvl <= Svc.Counter.cafeLevel
                        width: dn.implicitWidth + 20
                        height: 26
                        radius: 13
                        color: "transparent"
                        border.width: 1
                        border.color: open ? root.chalk : root.chalkSoft
                        opacity: open ? 1 : 0.55
                        Txt {
                            id: dn
                            anchors.centerIn: parent
                            text: parent.open ? parent.modelData.name + (parent.modelData.pay ? ` +${parent.modelData.pay}` : "")
                                : `${parent.modelData.name} · level ${parent.modelData.lvl + 1}`
                            font.pixelSize: Theme.size.small
                            color: parent.open ? root.chalk : root.chalkSoft
                        }
                    }
                }
            }
            Rectangle {
                width: parent.width
                height: 1
                color: root.chalkSoft
                opacity: 0.4
            }
            Txt {
                display: true
                text: Svc.Counter.renown ? `Renown ${Svc.Counter.renown}: everything pays ${Math.round((K.renownMult(Svc.Counter.st) - 1) * 100)}% more` : "No renown yet"
                font.pixelSize: Theme.size.label
                color: root.chalk
            }
            Txt {
                width: parent.width
                wrapMode: Text.WordWrap
                text: "A new café starts over without staff, kit or upgrades, and keeps the beans, the menu, the renown, the perks and the wall of fame. Each point of renown pays more on everything, for good, and buys a perk on the Renown tab."
                color: root.chalkSoft
            }
            Tap {
                id: fresh
                property bool sure: false
                enabled: Svc.Counter.renownNext > 0
                tint: false
                width: parent.width
                height: 40
                radius: Theme.radius
                onClicked: {
                    if (!sure) {
                        sure = true;
                        unsure.restart();
                        return;
                    }
                    sure = false;
                    Svc.Counter.newCafe();
                }
                Timer {
                    id: unsure
                    interval: 3000
                    onTriggered: fresh.sure = false
                }
                Rectangle {
                    anchors.fill: parent
                    radius: Theme.radius
                    color: fresh.sure ? root.crema : "transparent"
                    border.width: 2
                    border.color: root.crema
                    Behavior on color { CAnim { duration: Theme.anim.fast } }
                }
                Txt {
                    anchors.centerIn: parent
                    text: !fresh.enabled ? "Earn more to open a new café"
                        : fresh.sure ? "Tap again to start over" : `Open a new café: +${Svc.Counter.renownNext} renown`
                    font.weight: Font.DemiBold
                    color: fresh.sure ? Theme.espresso.accentInk : root.chalk
                }
            }
        }

        // ---- decor: each slot's pieces, the first free, the rest bought once ----
        Column {
            id: decor
            visible: root.tab === 3
            width: parent.width
            spacing: 4
            Repeater {
                model: K.decorSlots
                Column {
                    id: slot
                    required property string modelData
                    width: parent.width
                    spacing: 4
                    Txt {
                        topPadding: 8
                        display: true
                        text: ({ wall: "The walls", floor: "The floor", lamp: "The lamps", shelf: "The shelf" })[slot.modelData]
                        font.pixelSize: Theme.size.label
                        color: root.chalk
                    }
                    Repeater {
                        model: K.decor.filter(d => d.slot === slot.modelData)
                        BoardLine {
                            required property var modelData
                            readonly property bool using: Svc.Counter.decorOf(modelData.slot) === modelData.id
                            readonly property bool has: Svc.Counter.hasDecor(modelData.id)
                            width: parent.width
                            chalk: root.chalk
                            chalkSoft: root.chalkSoft
                            crema: root.crema
                            title: modelData.name
                            note: modelData.line
                            bar: false
                            cost: has ? 0 : modelData.cost
                            free: has && !using
                            doneText: "Up now"
                            afford: root.beans >= modelData.cost
                            onClicked: Svc.Counter.useDecor(modelData.id)
                        }
                    }
                }
            }
        }

        // ---- renown perks ----
        PerkTree {
            id: perkTree
            visible: root.tab === 4
            width: parent.width
            chalk: root.chalk
            chalkSoft: root.chalkSoft
            crema: root.crema
        }
        }
    }
}
