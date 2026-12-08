import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Services.Pipewire
import qs.theme
import qs.components
import qs.services

// Sound page: where sound goes and comes from, then a volume for each app that is playing.
ColumnLayout {
    id: root

    signal back
    property bool embedded: false // shown in Settings: no way back, and room for a longer list

    spacing: Theme.gap

    // names, icons and app volumes are only filled in for nodes something is watching
    PwObjectTracker {
        objects: [...Audio.sinks, ...Audio.sources, ...Audio.apps]
    }

    PageHeader {
        title: "Sound"
        onBack: root.back()
        backable: !root.embedded
    }

    Flickable {
        id: scroll
        Layout.fillWidth: true
        Layout.preferredHeight: Math.min(contentHeight, root.embedded ? 440 : 420)
        contentHeight: lists.implicitHeight
        clip: true
        interactive: contentHeight > height
        boundsBehavior: Flickable.StopAtBounds

        ColumnLayout {
            id: lists
            width: scroll.width
            spacing: 0

            Txt {
                display: true
                text: "Output"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                bottomPadding: 2
            }
            Repeater {
                model: ScriptModel { values: Audio.sinks }
                delegate: deviceRow
            }

            Txt {
                visible: Audio.sources.length > 0
                display: true
                text: "Input"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                topPadding: 10
                bottomPadding: 2
            }
            Repeater {
                model: ScriptModel { values: Audio.sources }
                delegate: deviceRow
            }
            // who has the microphone open, matching the red bean in the bar
            Txt {
                Layout.fillWidth: true
                visible: Audio.recorders.length > 0
                leftPadding: 36
                text: "Listening: " + Audio.recorders.map(n => Audio.label(n)).join(", ")
                color: Theme.c.cherry
                font.pixelSize: Theme.size.small
            }

            Txt {
                display: true
                text: "Apps"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                topPadding: 10
                bottomPadding: 2
            }
            Txt {
                visible: Audio.apps.length === 0
                leftPadding: 36
                text: "No app is playing sound."
                color: Theme.c.inkSoft
            }
            Repeater {
                model: ScriptModel { values: Audio.apps }

                ColumnLayout {
                    id: app

                    required property PwNode modelData
                    readonly property PwNodeAudio a: modelData.audio

                    Layout.fillWidth: true
                    spacing: 0

                    Txt {
                        Layout.fillWidth: true
                        leftPadding: 44 // over the track, past the icon
                        text: Audio.label(app.modelData)
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                    }
                    LevelSlider {
                        Layout.rightMargin: 8 // the percentage ends with the rows' ticks
                        icon: "graphic_eq"
                        image: Quickshell.iconPath(app.modelData.properties["application.icon-name"] ?? "", true)
                        value: app.a?.volume ?? 0
                        dimmed: app.a?.muted ?? false
                        iconActive: true
                        onMoved: v => {
                            app.a.muted = false;
                            app.a.volume = v;
                        }
                        onIconClicked: app.a.muted = !app.a.muted
                    }
                }
            }
        }
    }

    Component {
        id: deviceRow

        PageRow {
            id: dev

            required property PwNode modelData

            icon: Audio.glyph(modelData)
            title: Audio.label(modelData)
            current: modelData === (modelData.isSink ? Audio.sink : Audio.source)
            onClicked: {
                if (modelData.isSink)
                    Pipewire.preferredDefaultAudioSink = modelData;
                else
                    Pipewire.preferredDefaultAudioSource = modelData;
            }

            MIcon {
                anchors.verticalCenter: parent.verticalCenter
                visible: dev.current
                icon: "check"
                size: 18
                color: Theme.c.accent
                rightPadding: -4 // ink, not the glyph box, on the row edge
            }
        }
    }
}
