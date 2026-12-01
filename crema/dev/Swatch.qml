import QtQuick
import QtQuick.Layouts
import Quickshell
import qs.theme
import qs.services
import qs.components

// Dev-only window: palette, type, icons and the crema fill in the current theme.
// Run: CREMA_DEV=1 CREMA_ONLY=swatch qs -p crema. Click the window to flip latte/espresso.
FloatingWindow {
    title: "crema swatch"
    implicitWidth: 760
    implicitHeight: 520
    color: "#120c09"

    AnimatedImage {
        anchors.fill: parent
        source: "file://" + Quickshell.env("HOME") + "/.local/share/Steam/steamapps/workshop/content/431960/2325500626/preview.gif"
        fillMode: Image.PreserveAspectCrop
        playing: false
    }

    MouseArea {
        anchors.fill: parent
        onClicked: Theme.toggle()
    }

    Glass {
        anchors.fill: parent
        anchors.margins: 24

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: 20
            spacing: 14

            Txt {
                display: true
                text: Time.format("hh:mm")
                font.pixelSize: Theme.size.huge
            }
            Txt {
                text: (Theme.dark ? "Espresso" : "Latte") + " — Literata body text on glass, " + Time.format("dddd d MMMM")
                font.pixelSize: Theme.size.label
            }
            Txt {
                text: "Secondary ink for supporting text"
                color: Theme.c.inkSoft
            }

            RowLayout {
                spacing: 6
                Repeater {
                    model: ["surface", "raised", "sunken", "ink", "inkSoft", "inkFaint", "accent", "accentSoft", "liquid", "foam", "cherry", "sage"]
                    Rectangle {
                        required property string modelData
                        width: 46
                        height: 46
                        radius: Theme.radiusSmall
                        color: Theme.c[modelData]
                        border.width: 1
                        border.color: Theme.c.brass
                    }
                }
            }

            RowLayout {
                spacing: 16
                Repeater {
                    model: ["bean", "cup", "cupHot", "bell", "ticket"]
                    CoffeeIcon {
                        required property string modelData
                        name: modelData
                        size: 28
                    }
                }
                CoffeeIcon {
                    name: "bean"
                    size: 28
                    filled: true
                    color: Theme.c.accent
                    rotation: 30
                }
                MIcon { icon: "wifi"; size: 28 }
                MIcon { icon: "volume_up"; size: 28; fill: 1 }
                MIcon { icon: "bluetooth"; size: 28 }
                MIcon { icon: "power_settings_new"; size: 28 }
            }

            CremaFill {
                id: fill
                Layout.fillWidth: true
                Layout.preferredHeight: 14
                value: Audio.volume
            }
            CremaFill {
                Layout.preferredWidth: 22
                Layout.preferredHeight: 60
                vertical: true
                value: Brightness.value
            }
            Tap {
                Layout.preferredWidth: 140
                Layout.preferredHeight: 36
                onClicked: Audio.adjust(0.05)
                Txt {
                    anchors.centerIn: parent
                    text: "Volume +5"
                    color: Theme.c.accent
                }
            }
        }
    }
}
