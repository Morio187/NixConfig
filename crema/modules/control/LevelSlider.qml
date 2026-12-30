import QtQuick
import QtQuick.Layouts
import Quickshell.Widgets
import qs.theme
import qs.components

// Icon, a CremaFill track and a percentage. Click or drag anywhere on the track to set it;
// scroll adjusts by 5% per notch. While dragging the fill follows the pointer 1:1.
RowLayout {
    id: root

    property string icon
    property string image           // an app's icon file, shown instead of `icon` when set
    property real value: 0          // from the service
    property bool iconActive: false // icon is a button
    property bool dimmed: false     // e.g. muted
    property bool second: false // a look with two inks (Theme.world.second) fills it with the other one
    signal moved(real v)
    signal iconClicked

    property bool dragging: false
    property real local: 0
    readonly property real shown: dragging ? local : value

    Layout.fillWidth: true
    spacing: 8

    Tap {
        Layout.preferredWidth: 36
        Layout.preferredHeight: 36
        enabled: root.iconActive
        cursorShape: enabled ? Qt.PointingHandCursor : Qt.ArrowCursor
        tint: root.iconActive
        opacity: 1
        onClicked: root.iconClicked()

        MIcon {
            anchors.centerIn: parent
            visible: root.image === ""
            icon: root.icon
            size: 22
            fill: root.dimmed ? 0 : 1
        }
        IconImage {
            anchors.centerIn: parent
            visible: root.image !== ""
            source: root.image
            implicitSize: 22
            opacity: root.dimmed ? 0.45 : 1
        }
    }

    CremaFill {
        id: track
        Layout.fillWidth: true
        Layout.preferredHeight: 28
        value: root.shown
        live: root.dragging
        liquid: root.dimmed ? Theme.c.inkFaint : root.second && Theme.world.second ? Theme.world.second[Theme.dark ? 1 : 0] : Theme.c.liquid

        MouseArea {
            anchors.fill: parent
            cursorShape: Qt.PointingHandCursor

            function setFrom(x: real): void {
                root.local = Math.max(0, Math.min(1, x / width));
                root.moved(root.local);
            }
            onPressed: m => {
                root.dragging = true;
                setFrom(m.x);
            }
            onPositionChanged: m => {
                if (pressed)
                    setFrom(m.x);
            }
            onReleased: root.dragging = false
            onCanceled: root.dragging = false
            onWheel: w => root.moved(Math.max(0, Math.min(1, root.value + w.angleDelta.y / 120 * 0.05)))
        }
    }

    Txt {
        Layout.preferredWidth: 44
        horizontalAlignment: Text.AlignRight
        display: Theme.world.figures !== "ui" // a look whose display figures are faint shows them in its ui face
        text: Math.round(root.shown * 100) + "%"
        font.pixelSize: Theme.size.label
    }
}
