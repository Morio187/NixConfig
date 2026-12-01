import QtQuick
import QtQuick.Layouts
import Quickshell.Services.Notifications
import qs.theme
import qs.components

// One notification in the history. The dismiss button folds the row away, then removes it.
Item {
    id: root

    required property var modelData   // a Notifs Order
    readonly property bool critical: modelData?.urgency === NotificationUrgency.Critical

    width: ListView.view?.width ?? 0
    implicitHeight: content.implicitHeight + 16
    height: implicitHeight
    clip: true

    SequentialAnimation {
        id: leave
        ParallelAnimation {
            Anim { target: root; property: "opacity"; to: 0; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
            Anim { target: root; property: "height"; to: 0; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
        }
        ScriptAction { script: root.modelData.dismiss() }
    }

    RowLayout {
        id: content
        y: 8
        width: parent.width
        spacing: 10

        CoffeeIcon {
            Layout.alignment: Qt.AlignTop
            name: "ticket"
            size: 18
            filled: root.critical
            color: root.critical ? Theme.c.cherry : Theme.c.inkSoft
            cutColor: Theme.c.glassStrong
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
                maximumLineCount: 2
                color: Theme.c.inkSoft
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

    Rectangle {
        anchors.bottom: parent.bottom
        width: parent.width
        height: 1
        color: Theme.c.brass
    }
}
