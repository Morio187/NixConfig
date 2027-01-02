import QtQuick
import QtQuick.Layouts
import Quickshell.Services.Notifications
import qs.theme
import "../../components/Older.js" as Older
import qs.components

// One notification in the history: a paper slip punched onto the order spike, a brass rod that runs
// down the list. Dismissing pulls the slip up off the spike, then the gap closes.
Item {
    id: root

    required property var modelData   // a Notifs Order
    readonly property bool critical: modelData?.urgency === NotificationUrgency.Critical
    readonly property real rodX: 12
    readonly property color rod: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)
    // 0 on the spike, 1 pulled off. The list's lift pulls every slip at once (Clear all).
    readonly property real pull: Math.max(pulled, ListView.view?.lift ?? 0)
    property real pulled: 0

    width: ListView.view?.width ?? 0
    implicitHeight: slip.height + 6
    height: implicitHeight

    SequentialAnimation {
        id: leave
        Anim { target: root; property: "pulled"; to: 1; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
        Anim { target: root; property: "height"; to: 0; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
        ScriptAction { script: root.modelData.dismiss() }
    }

    // The rod between slips; under a slip it is hidden by the paper.
    Rectangle {
        x: root.rodX - 1
        width: 2
        height: parent.height
        color: root.rod
    }

    Item {
        id: slip
        width: parent.width - 4
        height: content.implicitHeight + 16 + cut.rise + (cut.kind === "outrigger" ? 6 : Older.row(cut.kind) * 2) // a gable's text under its roof, a hull's above its float, clear of a frame
        opacity: 1 - root.pull
        // Slips never land square: each hangs a little off true, turned around its hole.
        transform: [
            Rotation { origin.x: root.rodX; origin.y: 12; angle: ((root.modelData?.time.getTime() ?? 0) % 5 - 2) * 0.45 },
            Translate { y: -10 * root.pull }
        ]

        Rectangle { // shadow
            visible: !cut.drawn
            x: 1
            y: 1.5
            width: parent.width
            height: parent.height
            radius: Theme.r(2)
            topLeftRadius: paper.topLeftRadius
            topRightRadius: paper.topRightRadius
            color: Theme.c.shadow
        }
        Rectangle {
            id: paper
            visible: !cut.drawn
            anchors.fill: parent
            radius: Theme.r(2)
            // a café look's card outline (Theme.world.outline): arched along the top, or cut as a tag or a shield
            topLeftRadius: Theme.world.outline === "arch" ? Math.min(height / 2, 14) : radius
            topRightRadius: topLeftRadius
            color: Theme.dark ? Theme.c.raised : Theme.c.foam
            border.width: 1
            border.color: root.critical ? Theme.c.cherry : Theme.c.brass
        }
        Outline {
            id: cut
            anchors.fill: parent
            fill: paper.color
            line: paper.border.color
            radius: paper.radius
            eyelet: false // the punched hole is its eyelet
            // a slip is cut at its ends, never a foot below it; a gable's rise and a skew's lean are the panels' fixed
            // ones (a lean the buttons' at a slip's height), so they never grow with the text
            riseFor: content.implicitHeight + 28 // the text and the most a rise can add: the slip's own height already holds the rise
            tallFrom: kind === "gable" || kind === "skew" ? 0 : Infinity
            // a tag's cut end away from the hole; a skew leans as the buttons do (its hole at the foot, inside the lean), and
            // tape keeps the buttons' corners, clear of the hole
            transform: Scale { origin.x: cut.width / 2; xScale: cut.kind === "skew" || cut.kind === "taped" ? 1 : -1 }
        }
        // The punched hole, with the rod passing through it.
        Rectangle {
            x: root.rodX - 5
            y: cut.kind === "skew" ? slip.height - 17 : 7 + cut.rise + Older.row(cut.kind)
            width: 10
            height: 10
            radius: Theme.r(5)
            color: Theme.c.sunken
            border.width: 1
            border.color: Theme.c.shadow

            Rectangle {
                anchors.horizontalCenter: parent.horizontalCenter
                width: 2
                height: parent.height
                color: root.rod
            }
        }

        RowLayout {
            id: content
            x: root.rodX + 14
            y: 8 + cut.rise + Older.row(cut.kind)
            width: parent.width - x - 4 - cut.cut // the close button whole inside a cut end (shield, tag)
            spacing: 10

            CoffeeIcon {
                Layout.alignment: Qt.AlignTop
                name: "ticket"
                size: 18
                filled: root.critical
                color: root.critical ? Theme.c.cherry : Theme.c.inkSoft
                cutColor: Theme.dark ? Theme.c.raised : Theme.c.foam
            }
            ColumnLayout {
                Layout.fillWidth: true
                spacing: 1

                Txt {
                    Layout.fillWidth: true
                    text: root.modelData?.summary ?? ""
                    font.pixelSize: Theme.size.label
                    font.weight: Font.DemiBold
                }
                Txt {
                    Layout.fillWidth: true
                    visible: text !== ""
                    text: root.modelData?.body ?? ""
                    textFormat: Text.StyledText
                    wrapMode: Text.WordWrap
                    maximumLineCount: root.modelData?.lasting ? 12 : 2
                    color: Theme.c.inkSoft
                }
                Row {
                    visible: root.modelData?.lasting ?? false
                    spacing: 6
                    Repeater {
                        model: root.modelData?.lasting ? Array.from(root.modelData.actions) : []
                        Tap {
                            required property var modelData
                            width: label.implicitWidth + 16
                            height: 28
                            onClicked: modelData.invoke()
                            Txt { id: label; anchors.centerIn: parent; text: parent.modelData.text; color: Theme.c.accent; font.weight: Font.Medium }
                        }
                    }
                }
                Txt {
                    Layout.fillWidth: true
                    text: (root.modelData?.appName ?? "") + " · " + Qt.formatDateTime(root.modelData?.time, "hh:mm")
                    font.pixelSize: Theme.size.small
                    color: Theme.c.inkFaint
                }
            }
            Tap {
                Layout.alignment: Qt.AlignTop
                Layout.preferredWidth: 28
                Layout.preferredHeight: 28
                onClicked: leave.start()

                MIcon { anchors.centerIn: parent; icon: "close"; size: 18 }
            }
        }
    }
}
