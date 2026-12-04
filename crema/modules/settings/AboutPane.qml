import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import qs.theme
import qs.components
import qs.services
import qs.modules.control

// This machine: the model, the system, what it is built from, and how long it has been on shift.
ColumnLayout {
    id: root

    property var info: ({})

    spacing: Theme.gap

    Process {
        running: true
        command: ["sh", "-c", ". /etc/os-release; echo \"os=$PRETTY_NAME\"; echo \"kernel=$(uname -r)\";"
            + " echo \"model=$(cat /sys/class/dmi/id/sys_vendor) $(cat /sys/class/dmi/id/product_version)\"; echo \"name=$(hostname)\";"
            + " echo \"cpu=$(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2- | sed 's/ w\\/ .*//')\"; echo \"cores=$(nproc)\";"
            + " echo \"mem=$(awk '/MemTotal/ { print $2 }' /proc/meminfo)\";"
            + " echo \"gpu=$(hyprctl systeminfo | grep -A1 'GPU information' | tail -1 | sed 's/.*\\[\\([^]]*\\)\\] \\[[0-9a-f]*:[0-9a-f]*\\].*/\\1/')\";"
            + " echo \"hypr=$(hyprctl version -j | grep -m1 '\"tag\"' | cut -d'\"' -f4)\""]
        stdout: StdioCollector {
            onStreamFinished: {
                const o = {};
                for (const l of text.trim().split("\n")) {
                    const i = l.indexOf("=");
                    o[l.slice(0, i)] = l.slice(i + 1).trim();
                }
                root.info = o;
            }
        }
    }

    PageHeader {
        title: "About"
        backable: false
    }

    Column {
        Layout.fillWidth: true
        Layout.bottomMargin: 6
        leftPadding: 6

        Txt {
            display: true
            text: root.info.model ?? ""
            font.pixelSize: Theme.size.title
            font.weight: Font.Medium
        }
        Txt {
            text: [root.info.name, Shift.shiftText, Shift.roastText].filter(s => s).join(" · ")
            color: Theme.c.inkSoft
        }
    }

    Heading { text: "SYSTEM" }
    Repeater {
        model: [
            { icon: "deployed_code", title: "System", v: root.info.os },
            { icon: "terminal", title: "Kernel", v: root.info.kernel },
            { icon: "web_asset", title: "Hyprland", v: root.info.hypr }
        ]
        Still {
            required property var modelData
            icon: modelData.icon
            title: modelData.title
            Txt { text: modelData.v ?? "…"; color: Theme.c.inkSoft }
        }
    }

    Heading { text: "HARDWARE" }
    Repeater {
        model: [
            { icon: "memory", title: "Processor", v: root.info.cpu ? `${root.info.cpu}, ${root.info.cores} threads` : undefined },
            { icon: "videogame_asset", title: "Graphics", v: root.info.gpu },
            { icon: "memory_alt", title: "Memory", v: root.info.mem ? Math.round(root.info.mem / 1048576) + " GB" : undefined }
        ]
        Still {
            required property var modelData
            icon: modelData.icon
            title: modelData.title
            Txt {
                width: Math.min(implicitWidth, 340)
                elide: Text.ElideRight
                text: modelData.v ?? "…"
                color: Theme.c.inkSoft
            }
        }
    }
}
