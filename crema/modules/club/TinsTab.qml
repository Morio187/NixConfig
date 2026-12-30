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
    // tins that can be opened or bought now come first, as cards; the rest wait in the "Coming later" row
    function ready(t: var): bool {
        return t.id === "main" || t.id === "streak" || Svc.Club.holidays.includes(t.id) || Svc.Wardrobe.tinsOf(t.id) > 0;
    }
    readonly property var now: S.tins.filter(t => ready(t))
    readonly property var later: S.tins.filter(t => !ready(t)).sort((a, b) => (S.holidayNext(a.id, Svc.Club.today, Svc.Club.birthday) ?? 9e15) - (S.holidayNext(b.id, Svc.Club.today, Svc.Club.birthday) ?? 9e15)) // soonest first
    function when(id: string): string {
        const d = S.holidayNext(id, Svc.Club.today, Svc.Club.birthday);
        return d ? "from " + Qt.formatDate(d, "d MMM") : "set your birthday in Profile";
    }
    function fmt(n: real): string {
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
    // the house rules, one fact a chip (was one 30-word line)
    Flow {
        Layout.fillWidth: true
        spacing: 6
        Repeater {
            model: [
                `Dry spell: Legendary +1% every ${S.DRY} tins without`,
                `Shiny: 1 in ${Math.round(S.SHINY / (1 + Svc.Club.boost.shiny / 100))}`,
                `Weather: ${Math.round(S.WEATHERED * 100) + Svc.Club.boost.weather}% of café tins`,
                ...(Svc.Club.boost.luck ? [`Gifts: Epic or better +${Svc.Club.boost.luck}%`] : []),
                `Happy hour ${Svc.Club.happyHour}:00 · double XP` + (Svc.Club.happy ? " · on now" : ""),
                "A free tin on a wet day"
            ]
            Rectangle {
                required property string modelData
                width: rule.implicitWidth + 16
                height: 24
                radius: Theme.r(12)
                color: Theme.c.sunken
                Txt {
                    id: rule
                    anchors.centerIn: parent
                    text: parent.modelData
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                }
            }
        }
    }
    Flow {
        Layout.fillWidth: true
        Layout.topMargin: 4
        spacing: Theme.gap

        Repeater {
            id: cards
            // a wide face's second line under a name makes every card that much taller, so the rows stay even
            readonly property real extra: { let x = 0; for (let i = 0; i < count; i++) x = Math.max(x, itemAt(i)?.extra ?? 0); return x; }
            model: root.now
            Rectangle {
                id: card
                required property var modelData
                readonly property string kind: modelData.id
                readonly property real n: Svc.Wardrobe.tinsOf(kind) // real: past 2,147,483,647
                readonly property bool busy: Svc.Wardrobe.lots?.kind === kind && !Svc.Wardrobe.lots.written
                readonly property int total: S.list.filter(s => s.pool === kind).length
                readonly property int mine: S.list.filter(s => s.pool === kind && Svc.Wardrobe.has(s.id)).length
                width: (root.width - Theme.gap) / 2
                readonly property real extra: subText.lineCount > 1 ? subText.implicitHeight / 2 : 0
                height: 132 + cards.extra
                radius: Theme.radius
                color: Theme.c.raised

                TinIcon {
                    x: 14
                    y: 16
                    kind: card.kind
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
                            text: `×${root.fmt(card.n)}`
                            display: true
                            font.pixelSize: Theme.size.title
                            color: card.n ? Theme.c.ink : Theme.c.inkFaint
                            font.features: { "tnum": 1 }
                        }
                    }
                    Txt {
                        id: subText
                        Layout.fillWidth: true
                        text: root.sub(card.kind)
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        wrapMode: Text.WordWrap
                        maximumLineCount: 2
                        elide: Text.ElideRight
                    }
                    Txt { // a big Open: how many of its tins are drawn so far
                        text: card.busy ? `${root.fmt(Svc.Wardrobe.lots.done)} of ${root.fmt(Svc.Wardrobe.lots.n)} tins` : `${card.mine} of ${card.total} skins`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                    }
                }
                Rectangle { // the big Open's bar, along the card's foot
                    visible: card.busy
                    x: 74
                    anchors.bottom: parent.bottom
                    anchors.bottomMargin: 5
                    width: parent.width - x - 12
                    height: 3
                    radius: 1.5
                    color: Theme.c.sunken
                    Rectangle {
                        width: parent.width * Svc.Wardrobe.opening
                        height: parent.height
                        radius: parent.radius
                        color: Theme.c.accent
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
                        text: busy ? `${Math.floor(Svc.Wardrobe.opening * 100)} %` : verb // short: a wider label pushed Buy off the card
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

    // out of season and none in hand: a row of small chips with the day each comes back, full-strength text
    Txt {
        visible: root.later.length > 0
        Layout.topMargin: Theme.gap
        text: "COMING LATER"
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        font.weight: Font.DemiBold
        font.letterSpacing: 1
    }
    Flow {
        visible: root.later.length > 0
        Layout.fillWidth: true
        spacing: Theme.gap
        Repeater {
            model: root.later
            Rectangle {
                id: chip
                required property var modelData
                readonly property int total: S.list.filter(s => s.pool === modelData.id).length
                readonly property int mine: S.list.filter(s => s.pool === modelData.id && Svc.Wardrobe.has(s.id)).length
                width: (root.width - Theme.gap) / 2
                height: 56
                radius: Theme.radius
                color: Theme.c.raised
                TinIcon {
                    x: 12
                    y: 9
                    width: 32
                    kind: chip.modelData.id
                }
                Column {
                    x: 56
                    anchors.verticalCenter: parent.verticalCenter
                    width: parent.width - x - 12
                    spacing: 1
                    Txt {
                        width: parent.width
                        text: chip.modelData.name
                        font.weight: Font.Medium
                        elide: Text.ElideRight
                    }
                    Txt {
                        width: parent.width
                        text: `${root.when(chip.modelData.id)} · ${chip.mine} of ${chip.total} skins`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                        wrapMode: Text.WordWrap
                        maximumLineCount: 2
                        elide: Text.ElideRight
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
