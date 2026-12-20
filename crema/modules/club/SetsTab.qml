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

    Rectangle { // "Enable all" / "Disable all": every earned reward at once, nothing spent so no second press
        id: bulk
        readonly property int earned: Svc.Club.done.length
        readonly property int lit: Svc.Club.rewards.length
        property string said: ""
        Layout.fillWidth: true
        implicitHeight: 56
        radius: Theme.radius
        color: Theme.c.raised
        Timer {
            id: forget
            interval: 4000
            onTriggered: bulk.said = ""
        }
        Txt {
            x: 14
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - x - offAll.width - onAll.width - 34
            text: bulk.said || (!bulk.earned ? "Complete a set to earn its reward" : bulk.lit === bulk.earned ? `All ${bulk.earned} earned rewards are on` : `${bulk.lit} of ${bulk.earned} earned rewards on`)
            color: bulk.earned ? Theme.c.ink : Theme.c.inkSoft
            font.features: { "tnum": 1 }
            elide: Text.ElideRight
        }
        ClubButton {
            id: offAll
            anchors.right: onAll.left
            anchors.rightMargin: 8
            anchors.verticalCenter: parent.verticalCenter
            text: "Disable all"
            enabled: bulk.lit > 0
            onClicked: {
                const n = Svc.Club.setAllRewards(false);
                bulk.said = `Turned off ${n} ${n === 1 ? "reward" : "rewards"}`;
                forget.restart();
            }
        }
        ClubButton {
            id: onAll
            anchors.right: parent.right
            anchors.rightMargin: 12
            anchors.verticalCenter: parent.verticalCenter
            text: "Enable all"
            primary: true
            enabled: bulk.lit < bulk.earned
            onClicked: {
                const n = Svc.Club.setAllRewards(true);
                bulk.said = `Turned on ${n} ${n === 1 ? "reward" : "rewards"}`;
                forget.restart();
            }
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
