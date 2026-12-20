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

    function stamp(ms: real): string {
        const d = new Date(ms);
        return d.toDateString() === new Date().toDateString() ? "Today, " + Qt.formatTime(d, "HH:mm") : Qt.formatDate(d, "ddd d MMM");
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
                            width: msg.you ? Math.min(list.width * 0.85, Math.max(measure.implicitWidth, shown.visible ? shown.paintedWidth : 0) + 25) : list.width
                            height: body.y + body.implicitHeight + 8
                            radius: Theme.radius
                            color: msg.you ? Theme.c.accentSoft : Theme.c.raised

                            // the area that went along with the question; gone after logout ($XDG_RUNTIME_DIR)
                            Image {
                                id: shown
                                x: 12
                                y: 10
                                visible: status === Image.Ready
                                width: list.width * 0.85 - 24
                                height: 140
                                source: msg.modelData.photo ? "file://" + msg.modelData.photo : ""
                                fillMode: Image.PreserveAspectFit
                                horizontalAlignment: Image.AlignLeft
                                verticalAlignment: Image.AlignTop
                                asynchronous: true
                            }

                            TextEdit {
                                id: body
                                x: 12
                                y: shown.visible ? shown.y + shown.paintedHeight + 8 : 8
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
                        visible: list.count === 0 && !Svc.Barista.busy && Svc.Barista.notes.length === 0
                        horizontalAlignment: Text.AlignHCenter
                        wrapMode: Text.Wrap
                        text: "Ask anything. To have an error explained, select it anywhere and press Super+Shift+A."
                        color: Theme.c.inkSoft
                    }

                    // Regulars' notes: past chats, on the empty sheet, to pick up again
                    ListView {
                        id: notes
                        anchors.fill: parent
                        visible: list.count === 0 && !Svc.Barista.busy && count > 0
                        clip: true
                        boundsBehavior: Flickable.StopAtBounds
                        model: Svc.Barista.notes

                        header: Txt {
                            bottomPadding: 6
                            text: "Regulars' notes"
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.label
                            font.weight: Font.Medium
                        }
                        delegate: Tap {
                            id: note
                            required property var modelData
                            width: notes.width
                            height: 50
                            onClicked: {
                                Svc.Barista.reopen(modelData);
                                input.forceActiveFocus();
                            }

                            Column {
                                x: 10
                                width: parent.width - 20
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: 2
                                Txt {
                                    width: parent.width
                                    text: note.modelData.title
                                    elide: Text.ElideRight
                                }
                                Txt {
                                    text: win.stamp(note.modelData.when) + " · " + Math.ceil(note.modelData.log.length / 2) + (note.modelData.log.length > 2 ? " questions" : " question")
                                    color: Theme.c.inkSoft
                                    font.pixelSize: Theme.size.small
                                }
                            }
                        }
                        footer: Txt {
                            width: notes.width
                            topPadding: 14
                            wrapMode: Text.Wrap
                            text: "Or ask something new. To have an error explained, select it anywhere and press Super+Shift+A."
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                        }
                    }
                }

                // Show the barista: the dragged area, pinned above the input until the next question takes it
                RowLayout {
                    Layout.fillWidth: true
                    visible: Svc.Barista.photo !== ""
                    spacing: 12

                    Rectangle {
                        implicitWidth: pinned.paintedWidth + 10
                        implicitHeight: pinned.paintedHeight + 10
                        radius: Theme.r(4)
                        color: Theme.c.raised
                        border.width: Theme.border
                        border.color: Theme.c.inkFaint

                        Image {
                            id: pinned
                            anchors.centerIn: parent
                            width: 160
                            height: 90
                            source: Svc.Barista.photo ? "file://" + Svc.Barista.photo : ""
                            fillMode: Image.PreserveAspectFit
                        }
                    }
                    Txt {
                        Layout.fillWidth: true
                        wrapMode: Text.Wrap
                        text: "Goes along with your next question, to Anthropic."
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                    }
                    Tap {
                        implicitWidth: 30
                        implicitHeight: 30
                        onClicked: Svc.Barista.photo = ""
                        MIcon {
                            anchors.centerIn: parent
                            icon: "close"
                            size: 18
                            color: Theme.c.inkSoft
                        }
                    }
                }

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8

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
                            text: Svc.Barista.busy ? "Wait for the answer…" : Svc.Barista.photo ? "Ask about this area…" : "Ask the barista…"
                            color: Theme.c.inkFaint
                            font.italic: true
                        }
                    }
                    Tap {
                        Layout.alignment: Qt.AlignBottom
                        implicitWidth: 40
                        implicitHeight: 40
                        enabled: !Svc.Barista.busy
                        onClicked: Svc.Barista.show()
                        MIcon {
                            anchors.centerIn: parent
                            icon: "screenshot_region"
                            size: 20
                            color: Theme.c.inkSoft
                        }
                    }
                }
            }
        }
    }
}
