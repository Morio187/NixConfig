import QtQuick
import QtQuick.Layouts
import Quickshell
import qs.theme
import qs.components
import qs.services
import "../../services/ScreenTime.js" as ST

// Screen time: today's focused time and the last seven days as cups, then the apps that had it longest.
// Counted by services/ScreenTime.qml into a file on this laptop; nothing leaves it.
ColumnLayout {
    id: root

    signal back

    readonly property var days: ScreenTime.days
    readonly property var week: { days; return ST.week(days, new Date()); }
    readonly property real most: Math.max(3600, ...week.map(d => d.secs))
    readonly property var today: days[ST.key(new Date())] ?? {}

    spacing: Theme.gap
    Component.onCompleted: ScreenTime.count() // the minutes since the last tick, too

    function name(app: string): string {
        DesktopEntries.applications.values; // read again once the entries are scanned
        return DesktopEntries.heuristicLookup(app)?.name ?? app;
    }

    PageHeader {
        title: "Screen time"
        onBack: root.back()
    }

    Column {
        Layout.fillWidth: true
        leftPadding: 6

        Txt {
            display: true
            text: ST.span(ST.total(root.today))
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
        }
        Txt {
            text: `Today · ${ST.span(root.week.reduce((a, d) => a + d.secs, 0))} in the last 7 days`
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }

    // seven cups, today on the right, filled to the day's share of the fullest one (at least an hour)
    Row {
        Layout.fillWidth: true
        Layout.preferredHeight: 104
        spacing: 8

        Repeater {
            model: root.week
            Item {
                required property var modelData
                required property int index
                readonly property bool isToday: index === 6
                width: (parent.width - 6 * 8) / 7
                height: parent.height

                Rectangle {
                    id: cup
                    width: parent.width
                    height: parent.height - 20
                    radius: Theme.radiusSmall
                    color: Theme.c.sunken

                    Rectangle {
                        anchors.bottom: parent.bottom
                        width: parent.width
                        height: parent.height * modelData.secs / root.most
                        radius: Theme.radiusSmall
                        color: isToday ? Theme.c.accent : Qt.rgba(Theme.c.liquid.r, Theme.c.liquid.g, Theme.c.liquid.b, 0.55)
                        Behavior on height { NumberAnimation { duration: Theme.anim.normal; easing.type: Easing.OutCubic } }
                    }
                }
                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: parent.bottom
                    text: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][modelData.d.getDay()]
                    color: isToday ? Theme.c.ink : Theme.c.inkFaint
                    font.pixelSize: Theme.size.small
                    font.weight: isToday ? Font.Medium : Font.Normal
                }
            }
        }
    }

    Heading { text: "TODAY" }
    Repeater {
        model: ST.top([root.today], 5)
        PageRow {
            required property var modelData
            tint: false
            cursorShape: Qt.ArrowCursor
            icon: ""
            title: root.name(modelData.app)
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                display: true
                text: ST.span(modelData.secs)
            }
        }
    }
    Txt {
        visible: ST.top([root.today], 1).length === 0
        Layout.leftMargin: 6
        text: Prefs.screenTime ? "Nothing counted yet today" : "Not counting"
        color: Theme.c.inkFaint
        font.pixelSize: Theme.size.small
    }

    Heading { text: "THE LAST 7 DAYS" }
    Repeater {
        model: ST.top(root.week.map(d => root.days[ST.key(d.d)]), 5)
        PageRow {
            required property var modelData
            tint: false
            cursorShape: Qt.ArrowCursor
            icon: ""
            title: root.name(modelData.app)
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                display: true
                text: ST.span(modelData.secs)
            }
        }
    }

    Toggle {
        icon: "hourglass_empty"
        title: "Count screen time"
        sub: "Kept on this laptop for 30 days, never sent"
        on: Prefs.screenTime
        onFlip: v => Prefs.set("screenTime", v)
    }
}
