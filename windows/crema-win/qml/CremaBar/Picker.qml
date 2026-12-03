import QtQuick
import QtQuick.Effects
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components

// crema's colour picker (hyprpicker) on Windows, Win+Shift+C. The screens are frozen as they were
// (Capture.taste) and a window per screen shows the still under a crosshair, so menus and hovers stay put
// while you aim. A loupe follows the pointer: the TasteCard's cup rim round the pixels under it, magnified,
// and their hex beneath. A click picks (copied, and served as a TasteCard); Esc or a right-click puts it away.
Instantiator {
    model: Capture.picking ? Qt.application.screens : []

    delegate: Window {
        id: win

        required property var modelData
        required property int index
        property point at: Qt.point(0, 0)
        readonly property real dpr: modelData.devicePixelRatio
        readonly property string hex: area.containsMouse ? Capture.hexAt(index, at.x, at.y) : ""
        readonly property color under: hex || "transparent"

        title: "crema-picker"
        screen: modelData
        x: modelData.virtualX
        y: modelData.virtualY
        width: modelData.width
        height: modelData.height
        color: "black"
        flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
        visible: true

        Component.onCompleted: Qt.callLater(() => {
            Sys.activate(win);
            keys.forceActiveFocus();
        })

        Image {
            id: still
            anchors.fill: parent
            source: `image://freeze/${win.index}?${Capture.frame}`
        }

        Item {
            id: keys
            focus: true
            Keys.onEscapePressed: Capture.cancel()
        }

        MouseArea {
            id: area
            anchors.fill: parent
            hoverEnabled: true
            cursorShape: Qt.CrossCursor
            acceptedButtons: Qt.LeftButton | Qt.RightButton
            onPositionChanged: m => win.at = Qt.point(m.x, m.y)
            onClicked: m => m.button === Qt.LeftButton ? Capture.pick(win.index, m.x, m.y) : Capture.cancel()
        }

        Item {
            id: loupe

            readonly property int zoom: 10 // screen pixels to one magnified pixel, at 100 %
            readonly property real cell: zoom / win.dpr
            readonly property real gap: 28

            visible: win.hex !== ""
            width: 132
            height: 132 + 8 + label.height
            x: win.at.x + gap + width > win.width ? win.at.x - gap - width : win.at.x + gap
            y: win.at.y + gap + height > win.height ? win.at.y - gap - height : win.at.y + gap

            Rectangle { // the rim
                id: rim
                width: 132
                height: 132
                radius: width / 2
                color: Theme.latte.foam
                border.width: 1
                border.color: Theme.latte.inkFaint
                layer.enabled: true
                layer.effect: MultiEffect {
                    shadowEnabled: true
                    shadowColor: Theme.c.shadow
                    shadowBlur: 0.6
                    shadowVerticalOffset: 4
                }
            }

            Item {
                id: lens
                anchors.centerIn: rim
                width: rim.width - 14
                height: width
                clip: true
                visible: false
                layer.enabled: true

                Image {
                    source: still.source
                    smooth: false
                    width: still.width * loupe.zoom
                    height: still.height * loupe.zoom
                    x: lens.width / 2 - win.at.x * loupe.zoom
                    y: lens.height / 2 - win.at.y * loupe.zoom
                }
                Rectangle { // the pixel that will be picked
                    x: lens.width / 2 + (Math.floor(win.at.x * win.dpr) / win.dpr - win.at.x) * loupe.zoom
                    y: lens.height / 2 + (Math.floor(win.at.y * win.dpr) / win.dpr - win.at.y) * loupe.zoom
                    width: loupe.cell
                    height: loupe.cell
                    color: "transparent"
                    border.width: 1
                    border.color: win.under.hslLightness > 0.5 ? "#000000" : "#ffffff"
                }
            }
            Rectangle {
                id: lensMask
                anchors.fill: lens
                radius: width / 2
                visible: false
                layer.enabled: true
            }
            MultiEffect {
                anchors.fill: lens
                source: lens
                maskEnabled: true
                maskSource: lensMask
                maskThresholdMin: 0.5
                maskSpreadAtMin: 1
            }
            Rectangle {
                anchors.fill: lens
                radius: width / 2
                color: "transparent"
                border.width: 1
                border.color: Theme.latte.inkFaint
            }

            Glass {
                id: label
                anchors.horizontalCenter: rim.horizontalCenter
                anchors.top: rim.bottom
                anchors.topMargin: 8
                strong: true
                width: row.implicitWidth + 20
                height: 28

                Row {
                    id: row
                    anchors.centerIn: parent
                    spacing: 8

                    Rectangle {
                        anchors.verticalCenter: parent.verticalCenter
                        width: 12
                        height: 12
                        radius: 6
                        color: win.under
                        border.width: 1
                        border.color: Theme.c.brass
                    }
                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        text: win.hex
                        font.pixelSize: Theme.size.small
                    }
                }
            }
        }
    }
}
