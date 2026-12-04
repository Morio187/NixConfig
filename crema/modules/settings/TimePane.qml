import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import qs.theme
import qs.components
import qs.services
import qs.modules.control

// The clock and where it comes from. Read only: the time zone is set in configuration.nix.
ColumnLayout {
    id: root

    property var td: ({})

    spacing: Theme.gap

    Process {
        running: true
        command: ["timedatectl", "show"]
        stdout: StdioCollector {
            onStreamFinished: {
                const o = {};
                for (const l of text.trim().split("\n")) {
                    const i = l.indexOf("=");
                    o[l.slice(0, i)] = l.slice(i + 1);
                }
                root.td = o;
            }
        }
    }

    PageHeader {
        title: "Date & time"
        backable: false
    }

    Column {
        Layout.fillWidth: true
        Layout.bottomMargin: 6
        leftPadding: 6

        Txt {
            display: true
            text: Time.format("hh:mm")
            font.pixelSize: Theme.size.huge
            font.weight: Font.Medium
            font.features: { "tnum": 1 }
        }
        Txt {
            text: Time.format("dddd, d MMMM yyyy")
            color: Theme.c.inkSoft
        }
    }

    Still {
        icon: "public"
        title: "Time zone"
        Txt { text: (root.td.Timezone ?? "…").replace("_", " "); color: Theme.c.inkSoft }
    }
    Still {
        icon: "sync"
        title: "Set automatically"
        sub: root.td.NTP !== "yes" ? "" : root.td.NTPSynchronized === "yes" ? "In step with the network" : "Not yet in step"
        Txt { text: root.td.NTP === "yes" ? "On" : "Off"; color: Theme.c.inkSoft }
    }
    Txt {
        Layout.fillWidth: true
        Layout.leftMargin: 6
        Layout.topMargin: 4
        wrapMode: Text.Wrap
        text: "The time zone is set in configuration.nix (time.timeZone); change it there and rebuild."
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
    }
}
