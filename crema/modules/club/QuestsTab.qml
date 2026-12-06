import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../bar/Skins.js" as S

// This week's barista quests: three, picked each Monday, each counted from then. Each pays once; all three
// add a café tin.
ColumnLayout {
    id: root

    readonly property int daysLeft: 7 - (Svc.Club.today.getDay() + 6) % 7 // until next Monday
    readonly property int paid: 3 - Svc.Club.questsLeft

    spacing: Theme.gap

    PageHeader {
        title: "Barista quests"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: root.daysLeft === 1 ? "New ones tomorrow" : `New ones in ${root.daysLeft} days`
            color: Theme.c.inkSoft
        }
    }
    Txt {
        Layout.fillWidth: true
        text: "Three a week, counted from Monday. Each pays once; finish all three for a café tin."
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        wrapMode: Text.Wrap
    }

    Repeater {
        model: Svc.Club.quests
        Rectangle {
            id: card
            required property var modelData
            required property int index
            readonly property var q: modelData
            readonly property bool hours: q.key === "deskMin"
            Layout.fillWidth: true
            Layout.topMargin: index === 0 ? 4 : 0
            implicitHeight: 78
            radius: Theme.radius
            color: q.paid ? Theme.c.accentSoft : Theme.c.raised

            MIcon {
                x: 12
                y: 12
                icon: card.q.paid ? "task_alt" : "radio_button_unchecked"
                fill: card.q.paid ? 1 : 0
                size: 20
                color: card.q.paid ? Theme.c.accent : Theme.c.inkFaint
            }
            ColumnLayout {
                x: 42
                y: 10
                width: parent.width - x - 12
                spacing: 2
                RowLayout {
                    Layout.fillWidth: true
                    Txt {
                        Layout.fillWidth: true
                        text: card.q.name
                        font.weight: Font.Medium
                        elide: Text.ElideRight
                    }
                    Txt {
                        text: `${card.q.xp} XP · ${card.q.beans} beans`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                    }
                }
                Txt {
                    Layout.fillWidth: true
                    text: card.q.desc
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                    elide: Text.ElideRight
                }
                RowLayout {
                    Layout.fillWidth: true
                    Layout.topMargin: 3
                    visible: !card.q.paid
                    spacing: 8
                    Meter {
                        Layout.fillWidth: true
                        color: Theme.c.sunken // the default track matches the card
                        frac: card.q.at / card.q.n
                    }
                    Txt {
                        text: card.hours ? `${Math.floor(card.q.at / 60)}/${card.q.n / 60} h` : `${card.q.at}/${card.q.n}`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                    }
                }
            }
        }
    }

    // the week's bonus
    RowLayout {
        Layout.fillWidth: true
        Layout.topMargin: 8
        spacing: 14
        TinIcon {
            Layout.leftMargin: 6
            tint: S.tins[0].c
            opacity: root.paid === 3 ? 1 : 0.6
        }
        ColumnLayout {
            Layout.fillWidth: true
            spacing: 4
            Txt {
                text: root.paid === 3 ? "A café tin, on the house" : "All three: a café tin"
                font.weight: Font.Medium
            }
            Txt {
                text: root.paid === 3 ? "It's in Tins. New quests come Monday." : `${root.paid} of 3 done`
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                font.features: { "tnum": 1 }
            }
        }
    }
}
