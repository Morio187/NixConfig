import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc

// The tin diary: how many tins were opened in each of the last twelve months, as a row of bars, this month
// in the accent. Counted from 2026-12-07 on (Wardrobe.months).
ColumnLayout {
    id: root

    readonly property var months: {
        const now = new Date(), out = [];
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            out.push({ key: Qt.formatDate(d, "yyyy-MM"), label: Qt.formatDate(d, "MMM"), n: Svc.Wardrobe.months[Qt.formatDate(d, "yyyy-MM")] ?? 0 });
        }
        return out;
    }
    readonly property int peak: Math.max(1, ...months.map(m => m.n))

    spacing: 6

    Txt {
        text: "TIN DIARY"
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        font.weight: Font.DemiBold
        font.letterSpacing: 1
    }
    RowLayout {
        Layout.fillWidth: true
        spacing: 6
        Repeater {
            model: root.months
            ColumnLayout {
                required property var modelData
                required property int index
                Layout.fillWidth: true
                Layout.preferredWidth: 1
                spacing: 3
                Txt {
                    Layout.alignment: Qt.AlignHCenter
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
                        radius: 3
                        color: index === 11 ? Theme.c.accent : modelData.n ? Theme.c.brass : Theme.c.raised
                        Behavior on height { Anim { duration: Theme.anim.fast } }
                    }
                }
                Txt {
                    Layout.alignment: Qt.AlignHCenter
                    text: modelData.label
                    color: index === 11 ? Theme.c.ink : Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                }
            }
        }
    }
}
