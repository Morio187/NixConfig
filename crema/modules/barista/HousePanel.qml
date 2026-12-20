import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc

// The house blend: a chat sheet down the right edge, like the barista's, for the small model on this laptop.
// The Copilot key opens it. Enter asks, Shift+Enter breaks the line, Escape closes.
PanelWindow {
    id: win

    readonly property bool shown: Svc.State.open === "house"
    property real t: shown ? 1 : 0 // 0..1 open progress
    Behavior on t {
        Anim {
            duration: win.shown ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.shown ? Theme.anim.curve : Theme.anim.exit
        }
    }
    onShownChanged: if (shown) {
        Svc.HouseBlend.check();
        input.forceActiveFocus();
    }

    visible: shown || t > 0
    color: "transparent"
    anchors { top: true; bottom: true; left: true; right: true }
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-house"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: shown ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
    mask: Region { item: win.shown ? catcher : null }

    readonly property string stage: Svc.HouseBlend.stage

    Item {
        id: catcher
        anchors.fill: parent

        MouseArea {
            anchors.fill: parent
            onPressed: Svc.State.close()
        }

        Glass {
            strong: true
            width: 420
            x: parent.width - width - 10 + (1 - win.t) * 24
            y: Theme.barTop + Theme.barHeight + 6
            height: parent.height - y - 10
            opacity: win.t

            MouseArea { anchors.fill: parent }

            ColumnLayout {
                anchors.fill: parent
                anchors.margins: Theme.pad + 4
                spacing: 14

                RowLayout {
                    Layout.fillWidth: true
                    spacing: Theme.gap

                    Column {
                        Layout.fillWidth: true
                        spacing: 2

                        Txt {
                            width: parent.width
                            display: true
                            text: "The house blend"
                            font.pixelSize: Theme.size.title
                        }
                        Txt {
                            width: parent.width
                            text: "A small model on this laptop. Nothing leaves it."
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                        }
                    }
                    Tap {
                        visible: Svc.HouseBlend.log.length > 0
                        implicitWidth: newChat.implicitWidth + 20
                        implicitHeight: 30
                        onClicked: {
                            Svc.HouseBlend.clear();
                            input.forceActiveFocus();
                        }
                        Txt {
                            id: newChat
                            anchors.centerIn: parent
                            text: "New chat"
                            font.pixelSize: Theme.size.label
                        }
                    }
                }

                ListView {
                    id: list
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    clip: true
                    spacing: 10
                    boundsBehavior: Flickable.StopAtBounds
                    model: Svc.HouseBlend.log
                    onCountChanged: Qt.callLater(positionViewAtEnd)

                    delegate: Item {
                        id: msg
                        required property var modelData
                        readonly property bool you: modelData.role === "user"
                        width: list.width
                        height: bubble.height

                        Txt {
                            id: measure
                            visible: false
                            text: msg.modelData.content
                            font: body.font
                        }
                        Rectangle {
                            id: bubble
                            anchors.right: msg.you ? parent.right : undefined
                            width: msg.you ? Math.min(list.width * 0.85, measure.implicitWidth + 25) : list.width
                            height: body.implicitHeight + 16
                            radius: Theme.radius
                            color: msg.you ? Theme.c.accentSoft : Theme.c.raised

                            TextEdit {
                                id: body
                                x: 12
                                y: 8
                                width: parent.width - 24
                                readOnly: true
                                selectByMouse: true
                                wrapMode: TextEdit.Wrap
                                textFormat: msg.you ? TextEdit.PlainText : TextEdit.MarkdownText
                                text: msg.modelData.content
                                color: Theme.c.ink
                                selectionColor: Theme.c.accent
                                selectedTextColor: Theme.c.accentInk
                                font.family: Theme.ui
                                font.pixelSize: Theme.size.body
                            }
                        }
                    }

                    footer: Txt {
                        visible: Svc.HouseBlend.busy
                        topPadding: 14
                        text: "Brewing an answer…"
                        color: Theme.c.inkSoft
                        font.italic: true
                    }

                    // The calm empty state: what to ask, or what is still missing
                    Txt {
                        anchors.centerIn: parent
                        width: parent.width - 40
                        visible: list.count === 0 && !Svc.HouseBlend.busy
                        horizontalAlignment: Text.AlignHCenter
                        wrapMode: Text.Wrap
                        textFormat: Text.MarkdownText
                        text: win.stage === "missing" ? "The chat model isn't downloaded yet. It's about 2 GB; to fetch it, run `ollama pull " + Svc.HouseBlend.model + "` in a terminal, then come back."
                            : win.stage === "off" ? "The kitchen is closed: ollama isn't answering on this laptop."
                            : win.stage === "ready" ? "Ask anything. It's quick, private and works offline, but small: check what matters."
                            : ""
                        color: Theme.c.inkSoft
                    }
                }

                Rectangle {
                    Layout.fillWidth: true
                    implicitHeight: Math.min(input.implicitHeight, 120) + 20
                    radius: Theme.radius
                    color: Theme.c.surface
                    border.width: Theme.border
                    border.color: input.activeFocus ? Theme.c.accent : Theme.c.inkFaint
                    opacity: win.stage === "ready" ? 1 : 0.5

                    Flickable {
                        id: scroll
                        x: 12
                        y: 10
                        width: parent.width - 24
                        height: parent.height - 20
                        contentHeight: input.implicitHeight
                        clip: true
                        interactive: contentHeight > height
                        boundsBehavior: Flickable.StopAtBounds

                        TextEdit {
                            id: input
                            width: scroll.width
                            wrapMode: TextEdit.Wrap
                            selectByMouse: true
                            readOnly: win.stage !== "ready"
                            color: Theme.c.ink
                            selectionColor: Theme.c.accentSoft
                            selectedTextColor: Theme.c.ink
                            font.family: Theme.ui
                            font.pixelSize: Theme.size.body
                            onCursorRectangleChanged: scroll.contentY = Math.max(0, cursorRectangle.y + cursorRectangle.height - scroll.height)
                            Keys.onEscapePressed: Svc.State.close()
                            Keys.onPressed: event => {
                                if ((event.key !== Qt.Key_Return && event.key !== Qt.Key_Enter) || event.modifiers & Qt.ShiftModifier)
                                    return;
                                event.accepted = true;
                                if (!Svc.HouseBlend.busy && text.trim()) {
                                    Svc.HouseBlend.ask(text);
                                    text = "";
                                }
                            }
                        }
                    }
                    Txt {
                        x: scroll.x
                        y: scroll.y
                        visible: input.text === ""
                        text: Svc.HouseBlend.busy ? "Wait for the answer…" : "Ask the house blend…"
                        color: Theme.c.inkFaint
                        font.italic: true
                    }
                }
            }
        }
    }
}
