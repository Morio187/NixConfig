import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Services.SystemTray
import qs.theme
import qs.components

// Status notifier tray as a sugar caddy: the icons are packets standing in it, and the caddy folds
// shut to save room, its front showing how many are inside. Click the caddy to open or shut it.
// In the open caddy, left click activates an icon, right click presses the app's own Quit entry
// (the menu opens instead when it has none), and middle click opens its menu.
Row {
    id: root

    property bool open: false

    spacing: 2

    Tap {
        id: caddy

        width: 28
        height: Theme.barHeight - 8
        onClicked: root.open = !root.open

        // a theme world's own holder (Themes.js props.tray: a chest, a cauldron, a trash cube…), the count on a tag
        PropFill {
            id: holder
            anchors.centerIn: parent
            slot: "tray"
            size: 20
            color: root.open ? Theme.c.accent : Theme.c.ink
            empty: color
        }
        Shape {
            visible: !holder.active
            anchors.centerIn: parent
            width: 24
            height: 24
            preferredRendererType: Shape.CurveRenderer

            // packets standing up out of the caddy, gone when the lid is down
            ShapePath {
                strokeColor: root.open ? Theme.c.ink : "transparent"
                strokeWidth: 1.2
                fillColor: root.open ? Theme.c.foam : "transparent"
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: "M6.8 12.5L6.2 6.8L9.4 6.4L10 12.5ZM10.6 12.5V5.2H13.6V12.5ZM14.3 12.5L15 7.4L17.9 7.8L17.3 12.5Z" }
            }
            // the caddy
            ShapePath {
                strokeColor: Theme.c.ink
                strokeWidth: 1.5
                fillColor: Theme.c.sunken
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: "M5 12.5h14v6.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" }
            }
            // the lid, folded down over the packets
            ShapePath {
                strokeColor: root.open ? "transparent" : Theme.c.ink
                strokeWidth: 1.5
                fillColor: root.open ? "transparent" : Theme.c.raised
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: "M4 9.5h16v3H4ZM10.5 9.5V8h3v1.5" }
            }
        }
        Txt {
            visible: !holder.active
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.verticalCenter: parent.verticalCenter
            anchors.verticalCenterOffset: 4.5
            display: true
            text: SystemTray.items.values.length
            font.pixelSize: 8
            font.weight: Font.DemiBold
        }
        Rectangle { // in a world the count sits on a tag at the holder's foot, not over the drawing
            visible: holder.active
            x: parent.width - width + 1
            y: parent.height - height - 1
            width: Math.max(12, count.implicitWidth + 5)
            height: 12
            radius: Theme.r(6)
            color: Theme.c.accent
            Txt {
                id: count
                anchors.centerIn: parent
                text: SystemTray.items.values.length
                color: Theme.c.accentInk
                font.pixelSize: 8
                font.weight: Font.DemiBold
            }
        }
    }

    Item {
        width: root.open ? icons.implicitWidth : 0
        height: icons.implicitHeight
        clip: true
        Behavior on width { Anim {} }

        Row {
            id: icons
            spacing: 2

            Repeater {
                model: SystemTray.items

                Tap {
                    id: tap

                    required property SystemTrayItem modelData
                    // themed icon names the theme lacks would render as a magenta checker
                    readonly property string iconName: modelData.icon.startsWith("image://icon/") ? modelData.icon.slice(13) : ""
                    readonly property string themed: /^[\w.-]+$/.test(iconName) ? Quickshell.iconPath(iconName, true) : ""
                    readonly property bool missing: /^[\w.-]+$/.test(iconName) && themed === ""

                    width: 28
                    height: Theme.barHeight - 8
                    acceptedButtons: Qt.LeftButton | Qt.RightButton | Qt.MiddleButton
                    onClicked: ev => {
                        const quit = ev.button === Qt.RightButton
                            ? opener.children.values.find(e => !e.isSeparator && e.enabled && /\b(quit|exit)\b/i.test(e.text))
                            : undefined;
                        if (quit) {
                            quit.triggered();
                        } else if (ev.button === Qt.LeftButton && !modelData.onlyMenu) {
                            modelData.activate();
                        } else if (modelData.hasMenu) {
                            const p = mapToItem(null, 0, height + 6);
                            modelData.display(QsWindow.window, p.x, p.y);
                        }
                    }

                    // keeps the menu's entries loaded so right click can find Quit
                    QsMenuOpener {
                        id: opener
                        menu: tap.modelData.menu
                    }

                    AppIcon {
                        anchors.centerIn: parent
                        width: 18
                        height: 18
                        name: tap.iconName || tap.modelData.id
                        // the resolved file, not image://icon: that provider runs Qt's icon theme on the image thread,
                        // racing this lookup on the GUI thread, and crashed the shell whenever nm-applet's signal icon changed
                        source: tap.missing ? "" : tap.themed || tap.modelData.icon
                        sourceSize: Qt.size(36, 36)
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
    }
}
