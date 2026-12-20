import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control

// The cat's gifts, all 1,000: one chip per boost, then its four things, each a shelf of 25 parcels in
// their colours with how many were taken under each, the ones not found yet as shadows. The one picked sits on the counter at the top with
// how often it was taken and where its boost stands.
ColumnLayout {
    id: root

    property string boostKey: Svc.Club.giftOrder[0]
    readonly property var e: Svc.Club.giftEffects[boostKey]
    property string sel: ""
    readonly property var g: Svc.Club.giftOf[sel] ?? null
    readonly property int taken: g ? Svc.Club.gifts[g.id] ?? 0 : 0
    readonly property color shadowInk: Qt.tint(Theme.c.raised, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.22))

    function fmt(n: real): string {
        return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    function ofThing(t: string): var {
        return Svc.Club.giftList.filter(x => x.thing === t);
    }
    // a boost picked: its first gift found stands on the counter, else its first
    function pickBoost(k: string): void {
        boostKey = k;
        const l = Svc.Club.giftList.filter(x => x.effect === k);
        sel = (l.find(x => Svc.Club.gifts[x.id]) ?? l[0]).id;
    }

    spacing: Theme.gap
    Component.onCompleted: pickBoost(boostKey)

    PageHeader {
        title: "Gifts"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: `${root.fmt(Svc.Club.giftKinds)} / ${root.fmt(Svc.Club.giftAll)} · ${root.fmt(Object.values(Svc.Club.gifts).reduce((a, n) => a + n, 0))} taken`
            color: Theme.c.inkSoft
            font.features: { "tnum": 1 }
        }
    }

    // ---- the counter ----
    Rectangle {
        Layout.fillWidth: true
        implicitHeight: 120
        radius: Theme.radius
        color: Theme.c.raised

        Parcel {
            x: 24
            anchors.verticalCenter: parent.verticalCenter
            k: 8
            c: root.g?.c ?? "transparent"
            shadow: root.taken ? "transparent" : root.shadowInk
        }
        ColumnLayout {
            x: 130
            y: 14
            width: parent.width - x - 14
            spacing: 2
            Txt {
                display: true
                text: root.taken ? root.g.name : "Not found yet"
                font.pixelSize: Theme.size.title
                font.weight: Font.Medium
            }
            Row {
                spacing: 6
                MIcon {
                    anchors.verticalCenter: parent.verticalCenter
                    icon: root.e.icon
                    size: 15
                    color: Theme.c.accent
                }
                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    text: `${root.e.name} · +${root.e.per}${root.e.unit} a gift · now ${Svc.Club.boost[root.boostKey]} of ${root.e.cap}${root.e.unit}`
                    font.pixelSize: Theme.size.small
                    font.features: { "tnum": 1 }
                }
            }
            Txt {
                Layout.fillWidth: true
                text: root.e.sub
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
            Txt {
                Layout.fillWidth: true
                text: root.taken ? `Taken ${root.taken}×` : "The cat brings the ones not found yet twice as often."
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                font.features: { "tnum": 1 }
            }
        }
    }

    // ---- the boosts ----
    Flow {
        Layout.fillWidth: true
        spacing: 4
        Repeater {
            model: Svc.Club.giftOrder
            Chip {
                required property string modelData
                text: Svc.Club.giftEffects[modelData].name
                dot: ""
                on: root.boostKey === modelData
                count: `${Svc.Club.giftList.filter(x => x.effect === modelData && Svc.Club.gifts[x.id]).length}/${Svc.Club.giftThings[modelData].length * 25}`
                onClicked: root.pickBoost(modelData)
            }
        }
    }

    // ---- its four things, a shelf each ----
    Repeater {
        model: Svc.Club.giftThings[root.boostKey]
        Rectangle {
            id: shelf
            required property string modelData
            readonly property var row: root.ofThing(modelData)
            Layout.fillWidth: true
            implicitHeight: col.implicitHeight + 24
            radius: Theme.radius
            color: Theme.c.raised

            ColumnLayout {
                id: col
                x: 12
                y: 12
                width: parent.width - 24
                spacing: 8
                Txt {
                    text: `${shelf.modelData[0].toUpperCase()}${shelf.modelData.slice(1)} · ${shelf.row.filter(x => Svc.Club.gifts[x.id]).length} of ${shelf.row.length}`
                    font.weight: Font.Medium
                    font.features: { "tnum": 1 }
                }
                Flow {
                    Layout.fillWidth: true
                    spacing: 1
                    Repeater {
                        model: shelf.row
                        Tap {
                            id: cell
                            required property var modelData
                            readonly property bool on: root.sel === modelData.id
                            readonly property int n: Svc.Club.gifts[modelData.id] ?? 0
                            width: 23
                            height: 36
                            radius: Theme.r(4)
                            onClicked: root.sel = modelData.id

                            Rectangle { // the one on the counter
                                anchors.fill: parent
                                radius: Theme.r(4)
                                color: "transparent"
                                border.width: 1.5
                                border.color: Theme.c.accent
                                visible: cell.on
                            }
                            Parcel {
                                anchors.horizontalCenter: parent.horizontalCenter
                                y: 3
                                k: 1.7
                                c: cell.modelData.c
                                shadow: cell.n ? "transparent" : root.shadowInk
                            }
                            Txt { // how many taken
                                anchors.horizontalCenter: parent.horizontalCenter
                                y: 21
                                visible: cell.n > 0
                                text: cell.n
                                color: cell.on ? Theme.c.accent : Theme.c.inkSoft
                                font.pixelSize: Theme.size.small
                                font.features: { "tnum": 1 }
                            }
                        }
                    }
                }
            }
        }
    }
}
