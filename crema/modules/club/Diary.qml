import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components

// A row of bars for a diary: rows is [{ n, label }], oldest first; the last one (today, this month) is in the
// accent, the others brass, empty ones a 2 px raised stub. Counts above each bar unless counts is off.
// The tin diary (TinsTab) and the beans of the last 30 days (ProfileTab).
ColumnLayout {
    id: root

    property string title
    property var rows: []
    property bool counts: true
    readonly property int peak: Math.max(1, ...rows.map(m => m.n))

    spacing: 6

    Txt {
        visible: !!root.title
        text: root.title
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        font.weight: Font.DemiBold
        font.letterSpacing: 1
        font.features: { "tnum": 1 }
    }
    RowLayout {
        Layout.fillWidth: true
        spacing: root.rows.length > 15 ? 3 : 6
        Repeater {
            model: root.rows
            ColumnLayout {
                required property var modelData
                required property int index
                readonly property bool last: index === root.rows.length - 1
                Layout.fillWidth: true
                Layout.preferredWidth: 1
                spacing: 3
                Txt {
                    Layout.alignment: Qt.AlignHCenter
                    visible: root.counts
                    text: modelData.n || ""
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                    font.features: { "tnum": 1 }
                }
                Item {
                    Layout.fillWidth: true
                    implicitHeight: 56
                    Rectangle {
                        anchors.bottom: parent.bottom
                        width: parent.width
                        height: Math.max(2, parent.height * modelData.n / root.peak)
                        radius: Theme.r(3)
                        color: last ? Theme.c.accent : modelData.n ? Theme.c.brass : Theme.c.raised
                        Behavior on height { Anim { duration: Theme.anim.fast } }
                    }
                }
                Item { // a date wider than its bar runs over beside it: it must not widen the bar and push the row out
                    Layout.fillWidth: true
                    implicitHeight: date.implicitHeight
                    Txt {
                        id: date
                        x: last ? Math.min((parent.width - width) / 2, parent.width - width) : (parent.width - width) / 2
                        text: modelData.label
                        color: last ? Theme.c.ink : Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                    }
                }
            }
        }
    }
}
