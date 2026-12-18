import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../bar/Skins.js" as S

// Every kind of tin: the café's from the desk, the streak's from days in a row, and the eight holidays',
// which only come in their week (one a day, or bought). Opening one shows what came out; the Open menu opens 5 or 20.
ColumnLayout {
    id: root

    spacing: Theme.gap

    property int qty: 1 // tins each Buy buys, picked at the top
    readonly property var next: Svc.Club.streakSteps.find(m => m.day > Svc.Live.streak) ?? null
    function fmt(n: int): string {
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    function openMany(kind: string, count: int): var {
        const out = [];
        for (let i = 0; i < count; i++) {
            const r = Svc.Wardrobe.open(kind);
            if (!r)
                break;
            out.push(r);
        }
        return out;
    }
    function sub(id: string): string {
        if (id === "main")
            return `Every ${Svc.Wardrobe.every} min at the desk · next in ${Svc.Wardrobe.nextIn} min`;
        if (id === "streak")
            return next ? `Day ${Svc.Live.streak} of a streak · ${next.tins === 1 ? "one" : next.tins} more on day ${next.day}` : `Day ${Svc.Live.streak} · every milestone reached`;
        if (Svc.Club.holidays.includes(id))
            return "On now · one a day while it lasts";
        if (id === "birthday")
            return Svc.Club.birthday ? "Comes in the week of your birthday" : "Set your birthday in Profile";
        return "Only comes in its holiday week";
    }

    PageHeader {
        title: "Tins"
        backable: false
    }
    Txt {
        Layout.fillWidth: true
        text: `Every ${S.DRY} tins of a kind without a Legendary or better make one 1% likelier, until it comes · one in ${Math.round(S.SHINY / (1 + Svc.Club.boost.shiny / 100))} comes out shiny · ${Math.round(S.WEATHERED * 100) + Svc.Club.boost.weather}% of café tins draw from the weather outside`
            + (Svc.Club.boost.luck ? ` · the cat's gifts make Epic or better ${Svc.Club.boost.luck}% likelier` : "")
            + ` · happy hour ${Svc.Club.happyHour}:00, double XP` + (Svc.Club.happy ? " · on now" : "") + " · a free tin on a wet day"
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        wrapMode: Text.Wrap
    }
    Row { // how many each Buy buys
        spacing: 6
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            rightPadding: 4
            text: "Buy at a time"
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
        Repeater {
            model: [1, 5, 10, 25]
            Chip {
                required property int modelData
                text: `×${modelData}`
                on: root.qty === modelData
                onClicked: root.qty = modelData
            }
        }
    }

    Flow {
        Layout.fillWidth: true
        Layout.topMargin: 4
        spacing: Theme.gap

        Repeater {
            model: S.tins
            Rectangle {
                id: card
                required property var modelData
                readonly property string kind: modelData.id
                readonly property int n: Svc.Wardrobe.tinsOf(kind)
                readonly property bool season: kind === "main" || kind === "streak" || Svc.Club.holidays.includes(kind)
                readonly property int total: S.list.filter(s => s.pool === kind).length
                readonly property int mine: S.list.filter(s => s.pool === kind && Svc.Wardrobe.has(s.id)).length
                width: (root.width - Theme.gap) / 2
                height: 132
                radius: Theme.radius
                color: Theme.c.raised
                opacity: card.season || card.n > 0 ? 1 : 0.6

                TinIcon {
                    x: 14
                    y: 16
                    tint: card.modelData.c
                }
                ColumnLayout {
                    x: 74
                    y: 12
                    width: parent.width - x - 12
                    spacing: 2
                    RowLayout {
                        Layout.fillWidth: true
                        Txt {
                            Layout.fillWidth: true
                            text: card.modelData.name
                            font.weight: Font.Medium
                            elide: Text.ElideRight
                        }
                        Txt {
                            text: `×${card.n}`
                            display: true
                            font.pixelSize: Theme.size.title
                            color: card.n ? Theme.c.ink : Theme.c.inkFaint
                            font.features: { "tnum": 1 }
                        }
                    }
                    Txt {
                        Layout.fillWidth: true
                        text: root.sub(card.kind)
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        elide: Text.ElideRight
                    }
                    Txt {
                        text: `${card.mine} of ${card.total} skins`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                    }
                }
                Row {
                    anchors.left: parent.left
                    anchors.bottom: parent.bottom
                    anchors.leftMargin: 74
                    anchors.bottomMargin: 12
                    spacing: 6
                    OpenButton {
                        n: card.n
                        onOpened: count => count === 1 ? reveal.show(Svc.Wardrobe.open(card.kind)) : haul.show(root.openMany(card.kind, count))
                    }
                    ClubButton { // the café's tin for beans; a holiday's only in its week
                        visible: card.kind === "main" || Svc.Club.holidays.includes(card.kind)
                        readonly property int price: (card.kind === "main" ? S.TIN : Svc.Club.holidayPrice) * root.qty
                        text: `Buy${root.qty > 1 ? " " + root.qty : ""} · ${root.fmt(price)} beans`
                        enabled: Svc.Wardrobe.beans >= price
                        onClicked: card.kind === "main" ? Svc.Wardrobe.buy(root.qty) : Svc.Wardrobe.buyHoliday(card.kind, root.qty)
                    }
                }
            }
        }
    }

    // the tin diary: tins opened in each of the last twelve months (Wardrobe.months, from 2026-12-07 on)
    Diary {
        Layout.fillWidth: true
        Layout.topMargin: Theme.gap
        title: "TIN DIARY"
        rows: {
            const now = new Date(), out = [];
            for (let i = 11; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                out.push({ label: Qt.formatDate(d, "MMM"), n: Svc.Wardrobe.months[Qt.formatDate(d, "yyyy-MM")] ?? 0 });
            }
            return out;
        }
    }

    TinReveal {
        id: reveal
        parent: root.Window.contentItem
    }
    TinHaul {
        id: haul
        parent: root.Window.contentItem
    }
}
