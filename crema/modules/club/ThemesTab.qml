import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../../theme/Themes.js" as Themes

// The whole shell in other colours, day and night, bought with beans; apps keep the coffee colours. Most themes are
// whole worlds (Themes.js worlds): their cards preview its shape, face, texture, emblem and money.
// Once bought a theme is yours to wear or take off; the house roast is always there.
ColumnLayout {
    id: root

    readonly property var house: ({ id: "", name: "House roast", price: 0, about: "Caramel, crema and roast brown, by the month.",
        latte: { surface: "#f2e8da", raised: "#e6d8c4", ink: "#3a271a", inkSoft: "#5e4632", accent: "#8a5a34", accentInk: "#f6efe4" },
        espresso: { surface: "#1c1410", raised: "#30231b", ink: "#ebdfcc", inkSoft: "#cdb9a0", accent: "#d9a66a", accentInk: "#2a1a0e" } })

    spacing: Theme.gap

    PageHeader {
        title: "Café themes"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: `${Svc.Club.themes.length} / ${Themes.list.length} owned`
            color: Theme.c.inkSoft
            font.features: { "tnum": 1 }
        }
    }
    OwnedFilter {
        id: which
        tab: "themes"
    }

    Repeater {
        model: [root.house].concat(Themes.list).filter(t => which.matches(t.id === "" || Svc.Club.themes.includes(t.id)))
        Rectangle {
            id: card
            required property var modelData
            readonly property bool owned: modelData.id === "" || Svc.Club.themes.includes(modelData.id)
            readonly property bool wearing: Svc.Prefs.cafeTheme === modelData.id || (modelData.id === "" && !Svc.Prefs.cafeTheme)
            Layout.fillWidth: true
            implicitHeight: Math.max(104, info.implicitHeight + 28)
            radius: Theme.radius
            color: Theme.c.raised
            border.width: card.wearing ? 1.5 : 0
            border.color: Theme.c.accent

            Row {
                x: 12
                y: 12
                spacing: 6
                Swatch { p: Object.assign({}, root.house.latte, card.modelData.latte); w: Themes.worldOf(card.modelData.id) }
                Swatch { p: Object.assign({}, root.house.espresso, card.modelData.espresso); w: Themes.worldOf(card.modelData.id); dark: true }
            }
            ColumnLayout {
                id: info
                x: 12 + 2 * 96 + 6 + 16
                y: 14
                width: parent.width - x - 12
                spacing: 3
                Txt {
                    text: card.modelData.name
                    display: true
                    font.pixelSize: Theme.size.title
                    font.weight: Font.Medium
                }
                Txt {
                    Layout.fillWidth: true
                    text: card.modelData.about
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                    wrapMode: Text.WordWrap
                }
                // what it changes besides the colours
                Txt {
                    Layout.fillWidth: true
                    readonly property var extras: (Themes.worldOf(card.modelData.id).props ? ["its own icons, cursor, money and motion"] : [card.modelData.icons ? "its own icons" : "", card.modelData.motion ? card.modelData.motion + " motion" : ""]).concat([card.modelData.idle ? "cat move “" + card.modelData.idle + "”" : ""]).filter(x => x)
                    visible: extras.length > 0
                    text: "With " + extras.join(" · ")
                    color: Theme.c.accent
                    font.pixelSize: Theme.size.small
                    wrapMode: Text.WordWrap
                }
                Row {
                    Layout.topMargin: 6
                    spacing: 8
                    ClubButton {
                        text: card.wearing ? "Wearing" : card.owned ? "Wear" : card.modelData.renown ? `At renown ${card.modelData.renown}` : `Buy · ${card.modelData.price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")} ${Theme.moneyMany}`
                        primary: !card.wearing
                        enabled: !card.wearing && (card.owned || !card.modelData.renown && Svc.Wardrobe.beans >= card.modelData.price)
                        onClicked: card.owned ? Svc.Club.wearTheme(card.modelData.id) : Svc.Club.buyTheme(card.modelData.id)
                    }
                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        visible: !card.owned && !card.modelData.renown && Svc.Wardrobe.beans < card.modelData.price
                        text: `${(card.modelData.price - Svc.Wardrobe.beans).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")} ${Theme.moneyMany} to go`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                    }
                }
            }
        }
    }
}
