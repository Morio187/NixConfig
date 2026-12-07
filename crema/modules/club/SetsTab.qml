import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../bar/Skins.js" as S

// Small sets of skins that belong together, by theme and tier. A complete set earns the cat a little
// extra, a trick or a prop, which can be turned on or off; the cat on the bar plays the ones turned on.
ColumnLayout {
    id: root

    property string pool: ""
    property bool doneOnly: false
    readonly property var shown: S.sets.filter(st => (!pool || st.pool === pool) && (!doneOnly || Svc.Club.done.includes(st.id)))

    spacing: Theme.gap

    function reward(r: var): string {
        if (r.m)
            return `The cat learns "${r.m}"`;
        return ({ rise: `A puff of ${r.p} rises from the cat`, rain: `${r.p[0].toUpperCase() + r.p.slice(1)} rains down around it`, toss: `It tosses a ${r.p} in the air`,
            orbit: `A ${r.p} circles the cat`, pop: `A ${r.p} pops out of nowhere` })[r.t] ?? r.p;
    }

    PageHeader {
        title: "Sets"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: `${Svc.Club.done.length} / ${S.sets.length} complete · ${Svc.Club.rewards.length} rewards on`
            color: Theme.c.inkSoft
            font.features: { "tnum": 1 }
        }
    }
    Flow {
        Layout.fillWidth: true
        spacing: 4
        Chip {
            text: "Every tin"
            dot: ""
            count: ""
            on: root.pool === ""
            onClicked: root.pool = ""
        }
        Repeater {
            model: S.tins.concat(S.weathers).filter(t => S.sets.some(st => st.pool === t.id))
            Chip {
                required property var modelData
                text: modelData.name.replace(/ tin$/, "")
                dot: modelData.c
                count: ""
                on: root.pool === modelData.id
                onClicked: root.pool = modelData.id
            }
        }
        Chip {
            text: "Complete"
            dot: ""
            count: ""
            on: root.doneOnly
            onClicked: root.doneOnly = !root.doneOnly
        }
    }

    Flow {
        Layout.fillWidth: true
        Layout.topMargin: 4
        spacing: Theme.gap

        Repeater {
            model: root.shown
            Rectangle {
                id: card
                required property var modelData
                readonly property int have: modelData.skins.filter(id => Svc.Wardrobe.has(id)).length
                readonly property bool complete: have === modelData.skins.length
                readonly property bool lit: !!Svc.Club.rewardsOn[modelData.id]
                width: (root.width - Theme.gap) / 2
                height: 96
                radius: Theme.radius
                color: Theme.c.raised
                border.width: card.complete ? 1.5 : 0
                border.color: Theme.c.accent

                ColumnLayout {
                    x: 12
                    y: 10
                    width: parent.width - 24 - (switchy.visible ? switchy.width + 8 : 0)
                    spacing: 3
                    Row {
                        spacing: 6
                        Rectangle {
                            anchors.verticalCenter: parent.verticalCenter
                            visible: card.modelData.tier !== ""
                            width: 7
                            height: 7
                            radius: 3.5
                            color: card.modelData.tier ? S.tierOf[card.modelData.tier].c : "transparent"
                        }
                        Txt {
                            text: card.modelData.name
                            font.weight: Font.Medium
                        }
                    }
                    Txt {
                        Layout.fillWidth: true
                        text: root.reward(card.modelData.reward)
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        elide: Text.ElideRight
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        Layout.topMargin: 4
                        spacing: 8
                        Meter {
                            Layout.fillWidth: true
                            frac: card.have / card.modelData.skins.length
                        }
                        Txt {
                            text: `${card.have}/${card.modelData.skins.length}`
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                            font.features: { "tnum": 1 }
                        }
                    }
                }
                BeanSwitch {
                    id: switchy
                    anchors.right: parent.right
                    anchors.rightMargin: 12
                    anchors.verticalCenter: parent.verticalCenter
                    visible: card.complete
                    on: card.lit
                    onClicked: Svc.Club.toggleReward(card.modelData.id)
                }
            }
        }
    }
}
