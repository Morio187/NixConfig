import QtQuick
import QtQuick.Layouts
import Quickshell
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// The café club: a window like Settings, with the tabs down the left and the account's card under them.
// Opened with Super+B, from the wardrobe, a club notification or `qs ipc call crema club <tab>`.
LazyLoader {
    id: root

    active: Svc.State.club

    readonly property var tabs: [
        { key: "tins", icon: "redeem", title: "Tins" },
        { key: "quests", icon: "checklist", title: "Quests" },
        { key: "collection", icon: "pets", title: "Collection" },
        { key: "sets", icon: "category", title: "Sets" },
        { key: "trade", icon: "swap_horiz", title: "Trade-in" },
        { key: "accessories", icon: "checkroom", title: "Accessories" },
        { key: "letters", icon: "mail", title: "Letters" },
        { key: "backroom", icon: "door_back", title: "Back room" },
        { key: "achievements", icon: "emoji_events", title: "Achievements" },
        { key: "themes", icon: "palette", title: "Café themes" },
        { key: "profile", icon: "badge", title: "Profile" }
    ]

    FloatingWindow {
        id: win

        title: "Café club"
        implicitWidth: 920
        implicitHeight: 700
        color: Theme.c.surface

        onVisibleChanged: if (!visible) Svc.State.club = false
        onClosed: Svc.State.club = false

        Item {
            anchors.fill: parent
            focus: true
            Keys.onEscapePressed: Svc.State.club = false

            Rectangle {
                id: side
                width: 232
                height: parent.height
                color: Theme.c.sunken

                ColumnLayout {
                    x: Theme.pad
                    y: Theme.pad
                    width: parent.width - 2 * Theme.pad
                    height: parent.height - 2 * Theme.pad
                    spacing: 2

                    Txt {
                        Layout.leftMargin: 8
                        Layout.topMargin: 4
                        Layout.bottomMargin: 10
                        display: true
                        text: "Café club"
                        font.pixelSize: Theme.size.title
                        font.weight: Font.Medium
                    }
                    Repeater {
                        model: root.tabs
                        Tap {
                            id: entry
                            required property var modelData
                            readonly property bool on: Svc.State.clubTab === modelData.key
                            Layout.fillWidth: true
                            implicitHeight: 32
                            tint: !on
                            onClicked: Svc.State.clubTab = modelData.key

                            Rectangle {
                                anchors.fill: parent
                                radius: Theme.radius
                                color: Theme.c.accent
                                visible: entry.on
                            }
                            RowLayout {
                                anchors.fill: parent
                                anchors.leftMargin: 8
                                anchors.rightMargin: 8
                                spacing: 10
                                MIcon {
                                    icon: entry.modelData.icon
                                    size: 18
                                    fill: entry.on ? 1 : 0
                                    color: entry.on ? Theme.c.accentInk : Theme.c.inkSoft
                                }
                                Txt {
                                    Layout.fillWidth: true
                                    text: entry.modelData.title
                                    color: entry.on ? Theme.c.accentInk : Theme.c.ink
                                    font.weight: entry.on ? Font.Medium : Font.Normal
                                }
                                Txt { // tins waiting, letters unread
                                    readonly property int n: ({ tins: Svc.Wardrobe.allTins, letters: Svc.Club.unread })[entry.modelData.key] ?? 0
                                    visible: n > 0
                                    text: n
                                    color: entry.on ? Theme.c.accentInk : Theme.c.accent
                                    font.pixelSize: Theme.size.small
                                    font.weight: Font.DemiBold
                                    font.features: { "tnum": 1 }
                                }
                            }
                        }
                    }
                    Item { Layout.fillHeight: true }

                    // the account, always in view
                    ColumnLayout {
                        Layout.fillWidth: true
                        Layout.leftMargin: 8
                        Layout.rightMargin: 8
                        spacing: 4
                        Txt {
                            text: Svc.Club.title
                            font.weight: Font.Medium
                        }
                        Txt {
                            text: `Level ${Svc.Club.level} · ${Svc.Club.toNext.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")} XP to go`
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                            font.features: { "tnum": 1 }
                        }
                        Meter { Layout.fillWidth: true; frac: Svc.Club.levelFrac }
                        Row {
                            Layout.topMargin: 6
                            spacing: 6
                            CoffeeIcon {
                                anchors.verticalCenter: parent.verticalCenter
                                name: "bean"
                                size: 15
                                color: Theme.c.inkSoft
                                cutColor: Theme.c.sunken
                            }
                            Txt {
                                anchors.verticalCenter: parent.verticalCenter
                                text: `${Svc.Wardrobe.beans.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")} beans`
                                font.features: { "tnum": 1 }
                            }
                        }
                    }
                }
            }

            Flickable {
                id: detail
                anchors.left: side.right
                anchors.right: parent.right
                height: parent.height
                contentHeight: pane.height + 2 * 28
                boundsBehavior: Flickable.StopAtBounds
                clip: true

                Loader {
                    id: pane
                    x: 32
                    y: 28
                    width: detail.width - 64
                    sourceComponent: ({ tins: tins, quests: quests, collection: collection, sets: sets, trade: trade, accessories: accessories, letters: letters, backroom: backroom, achievements: achievements, themes: themes, profile: profile })[Svc.State.clubTab] ?? tins
                    onSourceComponentChanged: detail.contentY = 0
                }
            }

            Component { id: tins; TinsTab {} }
            Component { id: quests; QuestsTab {} }
            Component { id: collection; CollectionTab { room: detail.height - 56 } }
            Component { id: sets; SetsTab {} }
            Component { id: trade; TradeTab {} }
            Component { id: accessories; AccessoriesTab {} }
            Component { id: letters; LettersTab {} }
            Component { id: backroom; BackRoomTab {} }
            Component { id: achievements; AchievementsTab {} }
            Component { id: themes; ThemesTab {} }
            Component { id: profile; ProfileTab {} }
        }
    }
}
