import QtQuick
import QtQuick.Layouts
import Quickshell
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import "Guide.js" as G

// The house guide: every feature of the shell, by area, with its keys. A window like the café club's, with
// the areas and a search field down the left. Super+G or `qs ipc call crema guide <section>`.
LazyLoader {
    id: root

    active: Svc.State.guide

    FloatingWindow {
        id: win

        title: "House guide"
        implicitWidth: 920
        implicitHeight: 700
        color: Theme.c.surface

        onVisibleChanged: if (!visible) Svc.State.guide = false
        onClosed: Svc.State.guide = false

        readonly property var section: G.sections.find(s => s.key === Svc.State.guideSection) ?? G.sections[0]
        readonly property var hits: G.search(find.text)
        readonly property bool searching: find.text.trim() !== ""

        Rectangle { // filled, not just the window colour, so a grab shows what the screen does
            anchors.fill: parent
            color: Theme.c.surface
            // Here, not on the search field, so Escape works from any Tab stop: it clears the search, then closes.
            Keys.onEscapePressed: find.text ? find.text = "" : Svc.State.guide = false

            Rectangle {
                id: side
                width: 232
                height: parent.height
                color: Theme.c.sunken

                ColumnLayout {
                    x: Theme.pad
                    y: Theme.pad
                    width: parent.width - 2 * Theme.pad
                    height: parent.height - 2 * Theme.pad
                    spacing: 2

                    Txt {
                        Layout.leftMargin: 8
                        Layout.topMargin: 4
                        Layout.bottomMargin: 10
                        display: true
                        text: "House guide"
                        font.pixelSize: Theme.size.title
                        font.weight: Font.Medium
                    }
                    Rectangle { // search, focused on open so typing finds at once
                        Layout.fillWidth: true
                        Layout.bottomMargin: 10
                        implicitHeight: 30
                        radius: Theme.radius
                        color: Theme.c.surface
                        border.width: Theme.border
                        border.color: find.activeFocus ? Theme.c.accent : Theme.c.brass
                        MIcon {
                            id: lens
                            x: 8
                            anchors.verticalCenter: parent.verticalCenter
                            icon: "search"
                            size: 16
                            color: Theme.c.inkFaint
                        }
                        MouseArea {
                            anchors.fill: parent
                            cursorShape: Qt.IBeamCursor
                            onClicked: find.forceActiveFocus()
                        }
                        TextInput {
                            activeFocusOnTab: true
                            id: find
                            anchors.fill: parent
                            anchors.leftMargin: lens.x + lens.width + 6
                            anchors.rightMargin: 10
                            verticalAlignment: TextInput.AlignVCenter
                            clip: true
                            focus: true
                            color: Theme.c.ink
                            selectionColor: Theme.c.accentSoft
                            selectedTextColor: Theme.c.ink
                            font.family: Theme.ui
                            font.pixelSize: Theme.size.label
                            onTextChanged: detail.contentY = 0
                            Txt {
                                anchors.verticalCenter: parent.verticalCenter
                                visible: !find.text
                                text: "Find a feature…"
                                color: Theme.c.inkFaint
                            }
                        }
                    }
                    Repeater {
                        model: G.sections
                        Tap {
                            id: entry
                            required property var modelData
                            readonly property bool on: !win.searching && win.section.key === modelData.key
                            Layout.fillWidth: true
                            implicitHeight: 32
                            tint: !on
                            onClicked: {
                                find.text = "";
                                Svc.State.guideSection = modelData.key;
                                detail.contentY = 0;
                            }

                            Rectangle {
                                anchors.fill: parent
                                radius: Theme.radius
                                color: Theme.c.accent
                                visible: entry.on
                            }
                            RowLayout {
                                anchors.fill: parent
                                anchors.leftMargin: 8
                                anchors.rightMargin: 8
                                spacing: 10
                                MIcon {
                                    icon: entry.modelData.icon
                                    size: 18
                                    fill: entry.on ? 1 : 0
                                    color: entry.on ? Theme.c.accentInk : Theme.c.inkSoft
                                }
                                Txt {
                                    Layout.fillWidth: true
                                    text: entry.modelData.title
                                    color: entry.on ? Theme.c.accentInk : Theme.c.ink
                                    font.weight: entry.on ? Font.Medium : Font.Normal
                                }
                                Txt {
                                    text: entry.modelData.items.length
                                    color: entry.on ? Theme.c.accentInk : Theme.c.inkFaint
                                    font.pixelSize: Theme.size.small
                                    font.features: { "tnum": 1 }
                                }
                            }
                        }
                    }
                    Item { Layout.fillHeight: true }
                }
            }

            Flickable {
                id: detail
                anchors.left: side.right
                anchors.right: parent.right
                height: parent.height
                contentHeight: page.height + 2 * 28
                boundsBehavior: Flickable.StopAtBounds
                clip: true

                ColumnLayout {
                    id: page
                    x: 32
                    y: 28
                    width: Math.min(560, detail.width - 64)
                    spacing: 0

                    Txt {
                        Layout.fillWidth: true
                        display: true
                        text: win.searching ? `${win.hits.length || "Nothing"} found for “${find.text.trim()}”` : win.section.title
                        font.pixelSize: Theme.size.title
                        font.weight: Font.Medium
                    }
                    Txt {
                        Layout.fillWidth: true
                        Layout.topMargin: 6
                        Layout.bottomMargin: 22
                        text: win.searching ? (win.hits.length ? "Names first, then mentions." : "Try a shorter word, or what it does: “screenshot”, “battery”, “cat”.") : win.section.intro
                        color: Theme.c.inkSoft
                        wrapMode: Text.Wrap
                        elide: Text.ElideNone
                    }
                    Repeater {
                        model: win.searching ? win.hits : win.section.items
                        GuideEntry {
                            Layout.fillWidth: true
                            Layout.bottomMargin: 20
                            where: win.searching ? modelData.s : ""
                        }
                    }
                }
            }
        }
    }
}
