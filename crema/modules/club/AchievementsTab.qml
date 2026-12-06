import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../../services/Club.js" as C

// Every achievement, each a counter and a target: how far along, and the XP and beans it pays once.
ColumnLayout {
    id: root

    property string show: "todo" // todo, done, all
    readonly property var list: C.ach.filter(x => show === "all" || (show === "done") === Svc.Club.told.includes(x.id))
        .sort((a, b) => show === "todo" ? C.progress(b, Svc.Club.stats) / b.n - C.progress(a, Svc.Club.stats) / a.n : 0) // the closest first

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
    Row {
        spacing: 4
        Repeater {
            model: [["todo", "To do"], ["done", "Earned"], ["all", "All"]]
            Chip {
                required property var modelData
                text: modelData[1]
                dot: ""
                count: ""
                on: root.show === modelData[0]
                onClicked: root.show = modelData[0]
            }
        }
    }

    Flow {
        Layout.fillWidth: true
        Layout.topMargin: 4
        spacing: Theme.gap

        Repeater {
            model: root.list
            Rectangle {
                id: card
                required property var modelData
                readonly property bool got: Svc.Club.told.includes(modelData.id)
                readonly property int at: C.progress(modelData, Svc.Club.stats)
                width: (root.width - Theme.gap) / 2
                height: 78
                radius: Theme.radius
                color: card.got ? Theme.c.accentSoft : Theme.c.raised

                MIcon {
                    x: 12
                    y: 12
                    icon: card.got ? "emoji_events" : "lock_open"
                    fill: card.got ? 1 : 0
                    size: 20
                    color: card.got ? Theme.c.accent : Theme.c.inkFaint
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
                            text: card.modelData.name
                            font.weight: Font.Medium
                            elide: Text.ElideRight
                        }
                        Txt {
                            text: `${card.modelData.xp} XP · ${card.modelData.beans} beans`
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
                        elide: Text.ElideRight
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
