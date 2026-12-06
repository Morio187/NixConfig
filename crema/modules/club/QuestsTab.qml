import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../bar/Skins.js" as S

// Today's order (one desktop deed a day) over this week's barista quests: three, picked each Monday, each
// counted from then. Each pays once; all three quests add a café tin.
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
        text: "One order a day, for something done at the desk, and three quests a week, counted from Monday. Each pays once; finish all three quests for a café tin."
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        wrapMode: Text.Wrap
    }

    // today's order, one desktop deed a day
    QuestCard {
        Layout.fillWidth: true
        Layout.topMargin: 4
        visible: Svc.Club.order !== null
        q: Svc.Club.order ?? { name: "", desc: "", xp: 0, beans: 0, key: "", n: 1, at: 0, paid: false }
        title: `Today's order · ${q.name}`
        icon: "receipt_long"
    }
    Repeater {
        model: Svc.Club.quests
        QuestCard {
            required property var modelData
            required property int index
            Layout.fillWidth: true
            Layout.topMargin: index === 0 ? 8 : 0
            q: modelData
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
