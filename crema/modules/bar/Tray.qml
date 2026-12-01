import QtQuick
import Quickshell
import Quickshell.Widgets
import Quickshell.Services.SystemTray
import qs.theme
import qs.components

// Status notifier tray: left click activates, right click opens the item's menu.
Row {
    spacing: 2

    Repeater {
        model: SystemTray.items

        Tap {
            id: tap

            required property SystemTrayItem modelData
            // themed icon names the theme lacks would render as a magenta checker
            readonly property string iconName: modelData.icon.startsWith("image://icon/") ? modelData.icon.slice(13) : ""
            readonly property bool missing: /^[\w.-]+$/.test(iconName) && Quickshell.iconPath(iconName, true) === ""

            width: 28
            height: Theme.barHeight - 8
            acceptedButtons: Qt.LeftButton | Qt.RightButton
            onClicked: ev => {
                if (ev.button === Qt.LeftButton && !modelData.onlyMenu) {
                    modelData.activate();
                } else if (modelData.hasMenu) {
                    const p = mapToItem(null, 0, height + 6);
                    modelData.display(QsWindow.window, p.x, p.y);
                }
            }

            IconImage {
                anchors.centerIn: parent
                implicitSize: 18
                source: tap.missing ? "" : tap.modelData.icon
            }
            MIcon {
                anchors.centerIn: parent
                visible: tap.missing
                icon: "apps"
                size: 18
            }
        }
    }
}
