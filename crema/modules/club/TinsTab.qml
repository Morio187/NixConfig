import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../bar/Skins.js" as S

// Every kind of tin: the café's from the desk, the streak's from days in a row, and the eight holidays',
// which only come in their week (one a day, or bought). Open and Buy do one; their chevrons take any amount, and many opened at once show one summary (TinHaul).
ColumnLayout {
    id: root

    spacing: Theme.gap

    readonly property var next: Svc.Club.streakSteps.find(m => m.day > Svc.Live.streak) ?? null
    function fmt(n: int): string {
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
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
                    AmountButton { // over S.CHUNK tins they are drawn a chunk a frame (Wardrobe.openLots), the label counting up
                        readonly property bool busy: Svc.Wardrobe.lots?.kind === card.kind
                        verb: "Open"
                        text: busy ? `Opening · ${Math.floor(Svc.Wardrobe.opening * 100)} %` : verb
                        max: Svc.Wardrobe.lots ? 0 : card.n
                        onChose: count => count === 1 ? reveal.show(Svc.Wardrobe.open(card.kind)) : count > S.CHUNK ? Svc.Wardrobe.openLots(card.kind, count) : haul.show(Svc.Wardrobe.openMany(card.kind, count))
                    }
                    AmountButton { // the café's tin for beans; a holiday's only in its week
                        visible: card.kind === "main" || Svc.Club.holidays.includes(card.kind)
                        readonly property int each: card.kind === "main" ? S.TIN : Svc.Club.holidayPrice
                        verb: "Buy"
                        text: `Buy · ${root.fmt(each)}`
                        price: each
                        max: Math.floor(Svc.Wardrobe.beans / each)
                        onChose: count => card.kind === "main" ? Svc.Wardrobe.buy(count) : Svc.Wardrobe.buyHoliday(card.kind, count)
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
    Connections {
        target: Svc.Wardrobe
        function onOpenedLots(t) { haul.showTally(t); }
    }
    TinHaul {
        id: haul
        parent: root.Window.contentItem
    }
}
