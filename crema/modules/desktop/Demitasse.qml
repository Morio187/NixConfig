import QtQuick
import QtQuick.Effects
import Quickshell
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.theme
import qs.components

// Demitasse: Super+Shift+H shrinks a window to a small live cup in the bottom-right corner, above
// everything. The window itself waits on the named workspace "demitasse" (Hyprland will not copy a window
// off a hidden special workspace, so the saucer's trick cannot be used); click its cup to bring it back.
Scope {
    id: root

    readonly property var cups: Hyprland.toplevels.values.filter(t => t.workspace?.name === "demitasse")

    PanelWindow {
        visible: root.cups.length > 0
        anchors { bottom: true; right: true }
        margins { bottom: 20; right: 20 }
        exclusionMode: ExclusionMode.Ignore
        implicitWidth: 236
        implicitHeight: Math.max(1, shelf.height + 6)
        color: "transparent"
        WlrLayershell.namespace: "crema-demitasse"
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

        Column {
            id: shelf
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 6
            spacing: 14

            Repeater {
                model: root.cups

                MouseArea {
                    id: cup

                    required property var modelData
                    readonly property real ratio: view.sourceSize.width > 0 ? view.sourceSize.height / view.sourceSize.width : 0.625

                    width: 236
                    height: 14 + 190 * ratio
                    hoverEnabled: true
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        const ws = Hyprland.focusedWorkspace?.id ?? 1;
                        Hyprland.dispatch(`hl.dsp.window.move({ workspace = ${ws}, window = "address:0x${modelData.address}" })`);
                        Hyprland.dispatch(`hl.dsp.focus({ window = "address:0x${modelData.address}" })`);
                    }

                    // A capture asked for while the window is still moving fails for good: start a moment
                    // after it lands, and ask again if no frame comes.
                    Timer {
                        id: kick
                        interval: 500
                        running: true
                        onTriggered: view.on = true
                    }
                    Timer {
                        interval: 1500
                        repeat: true
                        running: view.on && !view.hasContent
                        onTriggered: {
                            view.on = false;
                            kick.restart();
                        }
                    }

                    // the saucer under it, porcelain like the cup, so it stays white day and night
                    Rectangle {
                        anchors.horizontalCenter: body.horizontalCenter
                        y: parent.height - 10
                        width: body.width + 32
                        height: 10
                        radius: 5
                        color: "#e9dfd0"
                        border.width: 1
                        border.color: "#d6c8b4"
                    }

                    Item {
                        id: body
                        x: 4
                        width: 200
                        height: parent.height - 8
                        y: cup.containsMouse ? -3 : 0 // lifted off the saucer
                        Behavior on y { Anim { duration: Theme.anim.fast } }

                        // the handle, on the right
                        Rectangle {
                            x: parent.width - 8
                            anchors.verticalCenter: parent.verticalCenter
                            width: 24
                            height: Math.min(40, parent.height * 0.45)
                            radius: height / 2
                            color: "transparent"
                            border.width: 6
                            border.color: "#f4ede3"
                        }
                        Rectangle {
                            id: porcelain
                            anchors.fill: parent
                            radius: 10
                            color: "#f4ede3"
                            border.width: 1
                            border.color: "#d6c8b4"
                            layer.enabled: true
                            layer.effect: MultiEffect {
                                shadowEnabled: true
                                shadowColor: Qt.rgba(0.17, 0.1, 0.05, 0.45)
                                shadowBlur: Theme.blur(0.6)
                                shadowVerticalOffset: 3
                            }
                        }
                        Rectangle { // the coffee in it, so a see-through window still reads as a full cup
                            anchors.fill: view
                            radius: 6
                            color: "#2a1c13"
                        }
                        ScreencopyView {
                            id: view
                            anchors.fill: parent
                            anchors.margins: 5
                            captureSource: on ? cup.modelData.wayland : null
                            live: true
                            property bool on: false
                            opacity: 0.99 // makes Qt blend it over the coffee; at 1 a see-through window punches a hole in the cup
                        }
                    }
                }
            }
        }
    }
}
