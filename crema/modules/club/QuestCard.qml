import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc

// One quest or the daily order: name, reward, what to do and a meter until done, then accentSoft with a check.
Rectangle {
    id: card
    required property var q // { name, desc, xp, beans, key, n, at, paid }
    property string title: q.name
    property string icon: "radio_button_unchecked" // while not done
    readonly property bool desk: q.key === "deskMin" // counted in minutes
    Layout.fillWidth: true
    implicitHeight: 78
    radius: Theme.radius
    color: q.paid ? Theme.c.accentSoft : Theme.c.raised

    MIcon {
        x: 12
        y: 12
        icon: card.q.paid ? "task_alt" : card.icon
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
                text: card.title
                font.weight: Font.Medium
                elide: Text.ElideRight
            }
            Txt {
                text: `${card.q.xp} XP · ${card.q.beans + Svc.Club.boost.quests} ${Theme.moneyMany}` // with the gifts' quest pay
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
                text: !card.desk ? `${card.q.at}/${card.q.n}` : card.q.n >= 120 ? `${Math.floor(card.q.at / 60)}/${card.q.n / 60} h` : `${card.q.at}/${card.q.n} min`
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                font.features: { "tnum": 1 }
            }
        }
    }
}
