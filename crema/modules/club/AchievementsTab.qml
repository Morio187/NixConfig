import QtQuick
import QtQuick.Window
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../../components/TinArt.js" as A
import "../../services/Club.js" as C

// Every achievement, each a counter and a target: how far along, and the XP and beans it pays once.
ColumnLayout {
    id: root

    readonly property var list: C.ach.filter(x => which.matches(Svc.Club.told.includes(x.id)))
        .sort((a, b) => which.value === "not" ? C.progress(b, Svc.Club.stats) / b.n - C.progress(a, Svc.Club.stats) / a.n : 0) // the closest first

    spacing: Theme.gap

    PageHeader {
        title: "Achievements"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: `${Svc.Club.told.length} / ${C.ach.length}`
            color: Theme.c.inkSoft
            font.features: { "tnum": 1 }
        }
    }
    OwnedFilter {
        id: which
        tab: "achievements"
        labels: ["All", "Done", "Not done"]
        start: "not" // the closest to done first
    }

    Flow {
        Layout.fillWidth: true
        Layout.topMargin: 4
        spacing: Theme.gap

        Repeater {
            id: cards
            model: root.list
            onItemAdded: (i, item) => { // the two cards of a row share the taller one's height
                if (i % 2 === 0) return;
                item.mate = cards.itemAt(i - 1);
                item.mate.mate = item;
            }
            Rectangle {
                id: card
                required property var modelData
                readonly property bool got: Svc.Club.told.includes(modelData.id)
                readonly property int at: C.progress(modelData, Svc.Club.stats)
                property Item mate: null
                readonly property real need: Math.max(78, inside.implicitHeight + 20)
                width: (root.width - Theme.gap) / 2
                height: Math.max(need, mate?.need ?? 0)
                radius: Theme.radius
                color: card.got ? Theme.c.accentSoft : Theme.c.raised

                Image { // its medal, one of five grades by what it pays; the blank until it is earned
                    x: 8
                    y: 10
                    width: 36
                    height: 48
                    source: A.url(A.medal(A.gradeOf(card.modelData.xp), card.got))
                    sourceSize: Qt.size(width * Screen.devicePixelRatio, height * Screen.devicePixelRatio)
                }
                ColumnLayout {
                    id: inside
                    x: 52
                    y: 10
                    width: parent.width - x - 12
                    spacing: 2
                    GridLayout { // the pay moves under a name that leaves it no room
                        Layout.fillWidth: true
                        columns: Math.ceil(title.implicitWidth) + Math.ceil(pay.implicitWidth) + 5 > inside.width ? 1 : 2
                        rowSpacing: 2
                        columnSpacing: 5
                        Txt {
                            id: title
                            Layout.fillWidth: true
                            text: card.modelData.name
                            font.weight: Font.Medium
                        }
                        Txt {
                            id: pay
                            text: `${card.modelData.xp} XP · ${card.modelData.beans} ${Theme.moneyMany}`
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                            font.features: { "tnum": 1 }
                        }
                    }
                    Txt {
                        Layout.fillWidth: true
                        text: card.modelData.desc
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        wrapMode: Text.WordWrap
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        Layout.topMargin: 3
                        visible: !card.got && card.modelData.n > 1
                        spacing: 8
                        Meter {
                            Layout.fillWidth: true
                            frac: card.at / card.modelData.n
                        }
                        Txt {
                            text: `${card.at.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}/${card.modelData.n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                            font.features: { "tnum": 1 }
                        }
                    }
                }
            }
        }
    }
}
