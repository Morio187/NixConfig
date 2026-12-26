import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../bar/Skins.js" as S

// Trade-in: five spare copies of one tier for a café-tin skin of the tier above, one not owned yet while any
// are left. The most-doubled go first; one plain copy of every skin always stays and shinies are never traded.
ColumnLayout {
    id: root

    spacing: Theme.gap

    // per tier below Mythic: its spare copies and the café-tin skins of the tier above still to find
    readonly property var rows: S.tiers.slice(0, -2).map(t => { // nothing trades up to Insanity
        const up = S.tiers[t.rank + 1], all = S.pools.main[up.id].skins;
        return {
            t, up,
            spare: S.spares(Svc.Wardrobe.owned, Svc.Wardrobe.shinies, t.id).reduce((a, x) => a + x.n, 0),
            left: all.filter(s => !Svc.Wardrobe.owned[s.id]).length,
            total: all.length
        };
    })

    readonly property var sale: S.sellAll(Svc.Wardrobe.owned, Svc.Wardrobe.shinies, [Svc.Wardrobe.equipped].concat(Svc.Wardrobe.wish))
    property bool sure: false // Sell all was pressed once; the second press sells
    readonly property var shinySale: S.sellShinies(Svc.Wardrobe.owned, Svc.Wardrobe.shinies, [Svc.Wardrobe.equipped].concat(Svc.Wardrobe.wish))
    property bool sureSh: false
    property string soldSh: ""
    onShinySaleChanged: sureSh = false
    property string sold: ""
    onSaleChanged: sure = false
    readonly property int trades: S.tradeCount(Svc.Wardrobe.owned, Svc.Wardrobe.shinies) // before rewards trade on

    PageHeader {
        title: "Trade-in"
        backable: false
    }
    Txt {
        Layout.fillWidth: true
        text: `${S.TRADE} spares of a tier buy a skin of the tier above, one you don't have first · the most-doubled go first, one of every skin and all shinies stay · Mythic spares can't be traded · spares also sell for their tier's duplicate ${Theme.moneyMany}; spare shinies sell for ten times that, one of each stays; the worn skin never sells`
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        wrapMode: Text.Wrap
    }

    Rectangle { // "Trade in all": every trade-in the spares allow, in one go, shown as one haul
        Layout.fillWidth: true
        Layout.topMargin: 4
        implicitHeight: 56
        radius: Theme.radius
        color: Theme.c.raised
        Txt {
            x: 14
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - x - all.width - 26
            text: root.trades ? `Spares for ${root.trades} ${root.trades === 1 ? "trade-in" : "trade-ins"} across the tiers` : `No tier has ${S.TRADE} spares yet`
            color: root.trades ? Theme.c.ink : Theme.c.inkSoft
            font.features: { "tnum": 1 }
            elide: Text.ElideRight
        }
        ClubButton {
            id: all
            anchors.right: parent.right
            anchors.rightMargin: 12
            anchors.verticalCenter: parent.verticalCenter
            text: "Trade in all"
            primary: true
            enabled: root.trades > 0
            onClicked: haul.show(Svc.Wardrobe.tradeAll())
        }
    }

    Rectangle { // "Sell all duplicates": spares for beans; the first press says what goes, the second sells
        Layout.fillWidth: true
        implicitHeight: 56
        radius: Theme.radius
        color: Theme.c.raised
        Timer {
            running: root.sure
            interval: 4000
            onTriggered: root.sure = false
        }
        Txt {
            x: 14
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - x - sell.width - 26
            text: root.sure ? `Sell ${root.sale.n} spare ${root.sale.n === 1 ? "copy" : "copies"} for ${root.sale.beans} ${Theme.moneyMany}? Press again.` : root.sale.n ? `${root.sale.n} spare ${root.sale.n === 1 ? "copy sells" : "copies sell"} for ${root.sale.beans} ${Theme.moneyMany} · trading in pays better` : root.sold || "No spare copies to sell"
            color: root.sale.n || root.sold ? Theme.c.ink : Theme.c.inkSoft
            font.features: { "tnum": 1 }
            elide: Text.ElideRight
        }
        ClubButton {
            id: sell
            anchors.right: parent.right
            anchors.rightMargin: 12
            anchors.verticalCenter: parent.verticalCenter
            text: root.sure ? `Sell ${root.sale.n}` : "Sell all duplicates"
            primary: root.sure
            enabled: root.sale.n > 0
            onClicked: {
                if (!root.sure) {
                    root.sure = true;
                    return;
                }
                const r = Svc.Wardrobe.sellAll();
                root.sold = `Sold ${r.n} for ${r.beans} ${Theme.moneyMany}`;
            }
        }
    }

    Rectangle { // "Sell duplicate shinies": every shiny past the first of a skin, 10x a plain duplicate; pressed twice as above
        Layout.fillWidth: true
        implicitHeight: 56
        radius: Theme.radius
        color: Theme.c.raised
        Timer {
            running: root.sureSh
            interval: 4000
            onTriggered: root.sureSh = false
        }
        Txt {
            x: 14
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - x - sellSh.width - 26
            text: root.sureSh ? `Sell ${S.fmt(root.shinySale.n)} spare ${root.shinySale.n === 1 ? "shiny" : "shinies"} for ${S.fmt(root.shinySale.beans)} ${Theme.moneyMany}? Press again.` : root.shinySale.n ? `${S.fmt(root.shinySale.n)} spare ${root.shinySale.n === 1 ? "shiny sells" : "shinies sell"} for ${S.fmt(root.shinySale.beans)} ${Theme.moneyMany} · one of each stays` : root.soldSh || "No spare shinies to sell"
            color: root.shinySale.n || root.soldSh ? Theme.c.ink : Theme.c.inkSoft
            font.features: { "tnum": 1 }
            elide: Text.ElideRight
        }
        ClubButton {
            id: sellSh
            anchors.right: parent.right
            anchors.rightMargin: 12
            anchors.verticalCenter: parent.verticalCenter
            text: root.sureSh ? `Sell ${S.fmt(root.shinySale.n)}` : "Sell duplicate shinies"
            primary: root.sureSh
            enabled: root.shinySale.n > 0
            onClicked: {
                if (!root.sureSh) {
                    root.sureSh = true;
                    return;
                }
                const r = Svc.Wardrobe.sellShinies("");
                root.soldSh = `Sold ${S.fmt(r.n)} for ${S.fmt(r.beans)} ${Theme.moneyMany}`;
            }
        }
    }

    Repeater {
        model: root.rows
        Rectangle {
            id: row
            required property var modelData
            readonly property var r: modelData
            Layout.fillWidth: true
            Layout.topMargin: index === 0 ? 4 : 0
            required property int index
            implicitHeight: 78
            radius: Theme.radius
            color: Theme.c.raised

            Rectangle { // the tier's colour
                x: 14
                y: 14
                width: 10
                height: 10
                radius: Theme.r(5)
                color: row.r.t.c
            }
            ColumnLayout {
                x: 36
                y: 10
                width: parent.width - x - trade.width - 26
                spacing: 2
                Txt {
                    text: `${row.r.t.name} → ${row.r.up.name}`
                    font.weight: Font.Medium
                }
                Txt {
                    Layout.fillWidth: true
                    text: `${row.r.spare} spare · ${row.r.left ? `${row.r.left} of ${row.r.total} still to find` : "every one found"}`
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                    font.features: { "tnum": 1 }
                    elide: Text.ElideRight
                }
                RowLayout {
                    Layout.fillWidth: true
                    Layout.topMargin: 3
                    spacing: 8
                    Meter {
                        Layout.fillWidth: true
                        color: Theme.c.sunken
                        frac: Math.min(row.r.spare, S.TRADE) / S.TRADE
                    }
                    Txt {
                        text: `${Math.min(row.r.spare, S.TRADE)}/${S.TRADE}`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                    }
                }
            }
            ClubButton {
                id: trade
                anchors.right: parent.right
                anchors.rightMargin: 12
                anchors.verticalCenter: parent.verticalCenter
                text: `Trade ${S.TRADE}`
                primary: true
                enabled: row.r.spare >= S.TRADE
                onClicked: reveal.show(Svc.Wardrobe.trade(row.r.t.id))
            }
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
