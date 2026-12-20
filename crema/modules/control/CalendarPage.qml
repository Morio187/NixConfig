import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import qs.theme
import qs.components
import qs.services

// Calendar page, kept like a café stamp card: each day gone by carries a bean stamp, today is the
// fresh stamp, and the days to come are dashed rings still waiting for theirs. Weeks start on Monday.
// Turned over, the card's back carries the badges (Live.badges).
ColumnLayout {
    id: root

    signal back

    // the month on the card; follows the clock until the arrows move it
    property int year: Time.now.getFullYear()
    property int month: Time.now.getMonth()
    property bool turned: false

    readonly property int todayKey: key(Time.now.getFullYear(), Time.now.getMonth(), Time.now.getDate())
    readonly property bool thisMonth: year === Time.now.getFullYear() && month === Time.now.getMonth()
    readonly property int lead: (new Date(year, month, 1).getDay() + 6) % 7 // empty cells before the 1st
    readonly property int days: new Date(year, month + 1, 0).getDate()
    readonly property int stamped: thisMonth ? Time.now.getDate() : key(year, month, 1) < todayKey ? days : 0

    function key(y: int, m: int, d: int): int {
        return y * 10000 + m * 100 + d;
    }
    function shift(n: int): void {
        const d = new Date(year, month + n, 1);
        year = d.getFullYear();
        month = d.getMonth();
    }
    function toToday(): void {
        year = Time.now.getFullYear();
        month = Time.now.getMonth();
    }

    spacing: Theme.gap

    PageHeader {
        title: root.turned ? "Badges" : Qt.formatDate(new Date(root.year, root.month, 1), "MMMM yyyy")
        onBack: root.back()

        // the icons' built-in padding left the last arrow 13 px in from the card's edge: move all three, taps too
        Tap {
            width: 32
            height: 32
            transform: Translate { x: 12 }
            onClicked: flip.restart()

            MIcon {
                anchors.centerIn: parent
                icon: root.turned ? "calendar_month" : "workspace_premium"
                size: 20
                color: Theme.c.accent
            }
        }
        Repeater {
            model: [-1, 1]

            Tap {
                required property int modelData
                visible: !root.turned
                width: 32
                height: 32
                transform: Translate { x: 12 }
                onClicked: root.shift(modelData)

                MIcon {
                    anchors.centerIn: parent
                    icon: parent.modelData < 0 ? "chevron_left" : "chevron_right"
                    size: 22
                    color: Theme.c.accent
                }
            }
        }
    }

    Item {
        Layout.fillWidth: true
        Layout.topMargin: 2
        implicitHeight: card.implicitHeight + 28

        // turned over like a card in the hand: edge-on halfway, then the other side comes round
        transform: Rotation {
            id: turn
            origin.x: width / 2
            axis { x: 0; y: 1; z: 0 }
        }
        SequentialAnimation {
            id: flip
            NumberAnimation { target: turn; property: "angle"; from: 0; to: 90; duration: Theme.anim.slow / 2; easing.type: Easing.InCubic }
            ScriptAction { script: root.turned = !root.turned }
            NumberAnimation { target: turn; property: "angle"; from: -90; to: 0; duration: Theme.anim.slow / 2; easing.type: Easing.OutCubic }
        }

        Paper {
            anchors.fill: parent
        }

        ColumnLayout {
            x: 14
            y: 14
            width: parent.width - 28
            visible: root.turned
            spacing: 10

            Repeater {
                model: Live.badges

                RowLayout {
                    id: badge
                    required property var modelData
                    required property int index
                    spacing: 12

                    // earned: a stamped seal like today's; still to earn: a dashed ring with the badge faint inside
                    Item {
                        implicitWidth: 40
                        implicitHeight: 40
                        rotation: badge.modelData.got ? [-8, 5, -3][badge.index % 3] : 0

                        Rectangle {
                            anchors.centerIn: parent
                            visible: badge.modelData.got
                            width: 32
                            height: 32
                            radius: Theme.r(16)
                            color: Theme.c.accent
                        }
                        Shape {
                            anchors.fill: parent
                            preferredRendererType: Shape.CurveRenderer
                            ShapePath {
                                fillColor: "transparent"
                                strokeColor: badge.modelData.got ? Theme.c.accent : Theme.c.brass
                                strokeWidth: 1.3
                                capStyle: ShapePath.RoundCap
                                strokeStyle: badge.modelData.got ? ShapePath.SolidLine : ShapePath.DashLine
                                dashPattern: [2.5, 2.5]
                                PathAngleArc { centerX: 20; centerY: 20; radiusX: 19; radiusY: 19; startAngle: -40; sweepAngle: badge.modelData.got ? 290 : 360 }
                            }
                        }
                        MIcon {
                            anchors.centerIn: parent
                            icon: badge.modelData.icon
                            size: 18
                            fill: badge.modelData.got ? 1 : 0
                            color: badge.modelData.got ? Theme.c.accentInk : Qt.alpha(Theme.c.inkSoft, 0.6)
                        }
                    }
                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 0
                        Txt {
                            display: true
                            text: badge.modelData.title
                            color: badge.modelData.got ? Theme.c.ink : Theme.c.inkSoft
                            font.weight: Font.DemiBold
                        }
                        Txt {
                            text: badge.modelData.sub
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                        }
                    }
                }
            }
        }

        ColumnLayout {
            id: card
            visible: !root.turned
            x: 14
            y: 14
            width: parent.width - 28
            spacing: 2

            Row {
                Repeater {
                    model: ["M", "T", "W", "T", "F", "S", "S"] // English like the rest of the shell, not the system locale

                    Txt {
                        required property string modelData
                        width: card.width / 7
                        horizontalAlignment: Text.AlignHCenter
                        text: modelData
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.weight: Font.Medium
                    }
                }
            }
            Grid {
                columns: 7

                Repeater {
                    model: Math.ceil((root.lead + root.days) / 7) * 7
                    delegate: dayCell
                }
            }
        }
    }

    RowLayout {
        Layout.fillWidth: true
        Layout.preferredHeight: 30

        Txt {
            Layout.fillWidth: true
            leftPadding: 4
            text: root.stamped + " of " + root.days + " stamped · " + Theme.blends[root.month].name + " blend"
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
        Tap {
            visible: !root.thisMonth
            implicitWidth: todayText.implicitWidth + 24
            implicitHeight: 30
            onClicked: root.toToday()

            Txt {
                id: todayText
                anchors.centerIn: parent
                text: "Today"
                color: Theme.c.accent
                font.weight: Font.Medium
            }
        }
    }

    // the time card and the roast date: how long the machine has been on, and how fresh the system is
    RowLayout {
        Layout.fillWidth: true
        Layout.leftMargin: 4
        Layout.rightMargin: 4
        spacing: 6

        MIcon {
            icon: "schedule"
            size: 16
            color: Theme.c.inkSoft
        }
        Txt {
            Layout.fillWidth: true
            text: Shift.shiftText
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
        CoffeeIcon {
            visible: Shift.roastText !== ""
            name: "bean"
            size: 14
            filled: true
            color: Shift.stale ? Theme.c.cherry : Theme.c.accentSoft
            cutColor: Theme.c.surface
            rotation: -24
        }
        Txt {
            text: Shift.roastText
            color: Shift.stale ? Theme.c.cherry : Theme.c.inkSoft
            font.pixelSize: Theme.size.small
            font.weight: Shift.stale ? Font.Medium : Font.Normal
        }
    }

    Component.onCompleted: Shift.refresh()

    Component {
        id: dayCell

        Item {
            id: cell

            required property int index
            readonly property int day: index - root.lead + 1
            readonly property bool real: day >= 1 && day <= root.days
            readonly property int k: root.key(root.year, root.month, day)
            readonly property bool today: real && k === root.todayKey
            readonly property bool past: real && k < root.todayKey

            width: card.width / 7
            height: 40

            // a day to come: an empty ring waiting for its stamp
            Shape {
                anchors.centerIn: parent
                width: 30
                height: 30
                visible: cell.real && !cell.past && !cell.today
                preferredRendererType: Shape.CurveRenderer

                ShapePath {
                    fillColor: "transparent"
                    strokeColor: Theme.c.brass
                    strokeWidth: 1.2
                    strokeStyle: ShapePath.DashLine
                    dashPattern: [2.5, 2.5]
                    PathAngleArc { centerX: 15; centerY: 15; radiusX: 14; radiusY: 14; startAngle: 0; sweepAngle: 360 }
                }
            }

            // a day gone by: a bean stamped on its side over the date, a little crooked each time
            CoffeeIcon {
                anchors.centerIn: parent
                visible: cell.past
                name: "bean"
                size: 32
                filled: true
                color: Theme.c.accentSoft
                cutColor: Theme.c.surface
                rotation: 90 + (cell.day * 47) % 40 - 20
            }

            // today: the fresh stamp, a full disc inside a broken ring, thumped down as the card opens
            Item {
                anchors.centerIn: parent
                width: 36
                height: 36
                visible: cell.today
                rotation: -6

                Anim on scale { from: 1.3; to: 1; duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.curve }

                Rectangle {
                    anchors.centerIn: parent
                    width: 28
                    height: 28
                    radius: Theme.r(14)
                    color: Theme.c.accent
                }
                Shape {
                    anchors.fill: parent
                    preferredRendererType: Shape.CurveRenderer

                    ShapePath {
                        fillColor: "transparent"
                        strokeColor: Theme.c.accent
                        strokeWidth: 1.4
                        capStyle: ShapePath.RoundCap
                        PathAngleArc { centerX: 18; centerY: 18; radiusX: 17; radiusY: 17; startAngle: -40; sweepAngle: 290 }
                    }
                }
            }

            Txt {
                anchors.centerIn: parent
                visible: cell.real
                display: true
                rotation: cell.today ? -6 : 0
                text: cell.day
                color: cell.today ? Theme.c.accentInk : Theme.c.ink
                font.weight: cell.today ? Font.DemiBold : Font.Normal
            }
        }
    }
}
