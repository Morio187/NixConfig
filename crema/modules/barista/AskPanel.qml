import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc

// Ask the barista: a chat sheet down the right edge, under the bar. Enter asks, Shift+Enter breaks the line,
// Escape closes. The conversation stays while the shell runs, until New chat.
PanelWindow {
    id: win

    readonly property bool shown: Svc.State.open === "barista"
    property real t: shown ? 1 : 0 // 0..1 open progress
    Behavior on t {
        Anim {
            duration: win.shown ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.shown ? Theme.anim.curve : Theme.anim.exit
        }
    }
    onShownChanged: if (shown) input.forceActiveFocus()

    visible: shown || t > 0
    color: "transparent"
    anchors { top: true; bottom: true; left: true; right: true }
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-barista"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: shown ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
    mask: Region { item: win.shown ? catcher : null }

    // Markdown links in the answers, in the accent: TextEdit draws them pure blue and has no link colour of its own,
    // but it keeps inline HTML. Code is left as it is.
    function inked(md: string): string {
        const a = String(Theme.c.accent);
        return md.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((p, i) => i % 2 ? p : p
            .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, `<a href="$2"><span style="color:${a}">$1</span></a>`)
            .replace(/(^|[\s(])(https?:\/\/[^\s)<]*[^\s)<.,;:!?])/g, `$1<a href="$2"><span style="color:${a}">$2</span></a>`)).join("");
    }

    Item {
        id: catcher
        anchors.fill: parent

        MouseArea {
            anchors.fill: parent
            onPressed: Svc.State.close()
        }

        Glass {
            id: panel
            strong: true
            width: 420
            x: parent.width - width - 10 + (1 - win.t) * 24
            y: 10 + Theme.barHeight + 6
            height: parent.height - y - 10
            opacity: win.t

            MouseArea { anchors.fill: parent }

            ColumnLayout {
                anchors.fill: parent
                anchors.margins: Theme.pad + 4
                spacing: 14

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    Column {
                        Layout.fillWidth: true
                        spacing: 2

                        Txt {
                            width: parent.width
                            display: true
                            text: "Ask the barista"
                            font.pixelSize: Theme.size.title
                        }
                        Txt {
                            width: parent.width
                            text: "Claude, through Claude Code. It only talks; nothing runs."
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                        }
                    }
                    Tap {
                        visible: Svc.Barista.log.length > 0
                        implicitWidth: newChat.implicitWidth + 20
                        implicitHeight: 30
                        onClicked: {
                            Svc.Barista.clear();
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
                    model: Svc.Barista.log
                    onCountChanged: Qt.callLater(positionViewAtEnd)

                    delegate: Item {
                        id: msg
                        required property var modelData
                        readonly property bool you: modelData.you
                        width: list.width
                        height: bubble.height

                        Txt {
                            id: measure
                            visible: false
                            text: msg.modelData.text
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
                                text: msg.you ? msg.modelData.text : win.inked(msg.modelData.text)
                                color: Theme.c.ink
                                selectionColor: Theme.c.accent
                                selectedTextColor: Theme.c.accentInk
                                font.family: Theme.ui
                                font.pixelSize: Theme.size.body
                                onLinkActivated: link => Qt.openUrlExternally(link)
                            }
                        }
                    }

                    footer: Txt {
                        visible: Svc.Barista.busy
                        topPadding: 14
                        text: "Brewing an answer…"
                        color: Theme.c.inkSoft
                        font.italic: true
                    }

                    Txt {
                        anchors.centerIn: parent
                        width: parent.width - 40
                        visible: list.count === 0 && !Svc.Barista.busy
                        horizontalAlignment: Text.AlignHCenter
                        wrapMode: Text.Wrap
                        text: "Ask anything. To have an error explained, select it anywhere and press Super+Shift+A."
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
                                if (!Svc.Barista.busy && text.trim()) {
                                    Svc.Barista.ask(text);
                                    text = "";
                                }
                            }
                        }
                    }
                    Txt {
                        x: scroll.x
                        y: scroll.y
                        visible: input.text === ""
                        text: Svc.Barista.busy ? "Wait for the answer…" : "Ask the barista…"
                        color: Theme.c.inkFaint
                        font.italic: true
                    }
                }
            }
        }
    }
}
