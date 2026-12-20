import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.bar
import qs.modules.control
import "../../services/Club.js" as C

// The regulars' post: the courier (one visitor in twenty) brings the next letter with its tin. Envelopes on
// the left, newest first and sealed until read; the picked one on paper on the right. Paper and ink are
// fixed colours, like the cat, so a letter looks like a letter in every theme. A postcard of the writer's
// town (Postcard.qml) sits at the top.
ColumnLayout {
    id: root

    readonly property var list: Svc.Club.letters
    property int shown: -1 // the picked letter; at first the oldest unread, else the newest
    readonly property var letter: shown >= 0 ? C.letters[list[shown].i] : null
    readonly property var writer: letter ? C.writers[letter.from] : null
    readonly property color ink: "#3a2a1e"

    spacing: Theme.gap
    onShownChanged: if (shown >= 0) Qt.callLater(Svc.Club.readLetter, shown) // not inside the list change that picked it
    // pick once, when the post first shows up (the state file may load after the tab does)
    onListChanged: pick()
    Component.onCompleted: pick()

    function pick(): void {
        const u = list.findIndex(l => !l.read);
        if (shown < 0 && list.length) shown = u >= 0 ? u : list.length - 1;
    }

    function dayOf(d: string): string {
        return Qt.formatDate(new Date(d + "T12:00"), "d MMM");
    }

    PageHeader {
        title: "Letters"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: Svc.Club.unread ? `${Svc.Club.unread} unread` : `${root.list.length} of ${C.letters.length}`
            color: Theme.c.inkSoft
            font.features: { "tnum": 1 }
        }
    }
    Txt {
        Layout.fillWidth: true
        text: "The regulars can't reach the letterbox, so the courier carries their post: one visitor in twenty, the bird with an envelope. Each time it comes it brings the next letter with its tin."
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        wrapMode: Text.Wrap
    }

    // nothing yet
    Rectangle {
        Layout.fillWidth: true
        Layout.topMargin: 4
        visible: root.list.length === 0
        implicitHeight: 120
        radius: Theme.radius
        color: Theme.c.raised
        PropShape {
            x: 60
            y: 60
            kind: "envelope"
            scale: 12
        }
        ColumnLayout {
            x: 120
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - x - 20
            spacing: 4
            Txt {
                text: "No post yet"
                font.weight: Font.Medium
            }
            Txt {
                Layout.fillWidth: true
                text: "Say hello to the bird with the envelope when it comes along the bar."
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                wrapMode: Text.Wrap
            }
        }
    }

    RowLayout {
        Layout.fillWidth: true
        Layout.topMargin: 4
        visible: root.list.length > 0
        spacing: Theme.gap

        // the envelopes, newest first
        ColumnLayout {
            Layout.preferredWidth: 188
            Layout.fillWidth: false // its rows fill it, which would otherwise make it fill the row
            Layout.alignment: Qt.AlignTop
            spacing: 2
            Repeater {
                model: root.list.map((l, k) => k).reverse()
                Tap {
                    id: env
                    required property int modelData
                    readonly property var l: root.list[modelData]
                    readonly property bool on: modelData === root.shown
                    Layout.fillWidth: true
                    implicitHeight: 44
                    tint: !on
                    onClicked: root.shown = modelData

                    Rectangle {
                        anchors.fill: parent
                        radius: Theme.radius
                        color: Theme.c.raised
                        visible: env.on
                    }
                    MIcon {
                        x: 10
                        anchors.verticalCenter: parent.verticalCenter
                        icon: env.l.read ? "drafts" : "mail"
                        fill: env.l.read ? 0 : 1
                        size: 18
                        color: env.l.read ? Theme.c.inkFaint : Theme.c.accent
                    }
                    Txt {
                        x: 38
                        width: parent.width - x - 50
                        anchors.verticalCenter: parent.verticalCenter
                        text: C.writers[C.letters[env.l.i].from].name
                        font.weight: env.l.read ? Font.Normal : Font.Medium
                    }
                    Txt {
                        anchors.right: parent.right
                        anchors.rightMargin: 10
                        anchors.verticalCenter: parent.verticalCenter
                        text: root.dayOf(env.l.day)
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                    }
                }
            }
        }

        // the letter
        Rectangle {
            Layout.fillWidth: true
            Layout.alignment: Qt.AlignTop
            implicitHeight: Math.max(300, page.implicitHeight + 56)
            radius: Theme.r(3)
            color: "#f6efe2"
            border.color: "#e2d3bc"
            border.width: 1

            ColumnLayout {
                id: page
                x: 32
                y: 28
                width: parent.width - 64
                spacing: 14
                // the writer's postcard on the left, the day on the right
                RowLayout {
                    Layout.fillWidth: true
                    Postcard {
                        who: root.letter?.from ?? ""
                    }
                    Item { Layout.fillWidth: true }
                    Txt {
                        Layout.alignment: Qt.AlignTop
                        text: root.shown >= 0 ? root.dayOf(root.list[root.shown].day) : ""
                        color: "#8a7460"
                        font.pixelSize: Theme.size.small
                    }
                }
                Txt {
                    display: true
                    text: "Dear barista,"
                    color: root.ink
                    font.pixelSize: Theme.size.title
                }
                Txt {
                    Layout.fillWidth: true
                    text: root.letter?.body ?? ""
                    color: root.ink
                    wrapMode: Text.Wrap
                    lineHeight: 1.35
                }
                Txt {
                    Layout.alignment: Qt.AlignRight
                    Layout.topMargin: 6
                    display: true
                    text: root.writer ? `— ${root.writer.name}` : ""
                    color: root.ink
                    font.italic: true
                }
            }
            // whoever wrote it, drawn in the corner
            Row {
                x: 40
                y: parent.height - 34
                spacing: 46
                Repeater {
                    model: !root.writer ? [] : root.writer.kind ? [root.writer.kind] : ["bird", "mouse", "butterfly"]
                    Item {
                        required property string modelData
                        width: 1
                        height: 1
                        PropShape {
                            kind: parent.modelData
                            scale: 5
                        }
                    }
                }
            }
        }
    }
}
