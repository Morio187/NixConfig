import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components
import qs.modules.control

// Who is using the camera and the microphone right now, whether anything can ask for the location, the
// portals that hand out screens and files, and the clipboard's memory. Looked at again every 4 seconds.
ColumnLayout {
    id: root

    property var camera: []  // process names holding /dev/video*
    property var mic: []     // app names recording
    property bool location: false
    property var portals: [] // active portal services
    property int clips: -1
    property bool armed: false

    spacing: Theme.gap

    Timer {
        interval: 4000
        running: true
        repeat: true
        triggeredOnStart: true
        onTriggered: {
            look.running = true;
            pw.running = true;
        }
    }
    Process {
        id: look
        command: ["sh", "-c", "find /proc/[0-9]*/fd -maxdepth 1 -lname '/dev/video*' 2>/dev/null | cut -d/ -f3 | sort -u | while read p; do cat /proc/$p/comm; done | sort -u | tr '\\n' ','; echo;"
            + " systemctl is-active geoclue; systemctl --user list-units --state=active --plain --no-legend 'xdg-desktop-portal*' | cut -d' ' -f1 | tr '\\n' ','; echo;"
            + " cliphist list | wc -l"]
        stdout: StdioCollector {
            onStreamFinished: {
                const [cam, geo, por, n] = text.split("\n");
                root.camera = cam.split(",").filter(s => s);
                root.location = geo.trim() === "active";
                root.portals = por.split(",").filter(s => s).map(s => s.replace(/\.service$/, "").replace(/^xdg-desktop-portal-?/, "") || "main");
                root.clips = parseInt(n);
            }
        }
    }
    Process {
        id: pw
        command: ["pw-dump"]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    root.mic = [...new Set(JSON.parse(text).filter(o => o.info?.props?.["media.class"] === "Stream/Input/Audio")
                        .map(o => o.info.props["application.name"] ?? o.info.props["node.name"] ?? "Something"))];
                } catch (e) {}
            }
        }
    }
    Timer {
        id: disarm
        interval: 3000
        onTriggered: root.armed = false
    }

    PageHeader {
        title: "Privacy"
        backable: false
    }

    Heading { text: "IN USE NOW" }
    Still {
        icon: "photo_camera"
        title: "Camera"
        current: root.camera.length > 0
        Txt { text: root.camera.length ? root.camera.join(", ") : "Not in use"; color: root.camera.length ? Theme.c.cherry : Theme.c.inkSoft }
    }
    Still {
        icon: "mic"
        title: "Microphone"
        current: root.mic.length > 0
        Txt { text: root.mic.length ? root.mic.join(", ") : "Not in use"; color: root.mic.length ? Theme.c.cherry : Theme.c.inkSoft }
    }

    Heading { text: "WHAT APPS CAN ASK FOR" }
    Still {
        icon: "location_on"
        title: "Location"
        sub: root.location ? "Apps can ask geoclue where you are" : "geoclue is not running"
        Txt { text: root.location ? "On" : "Off"; color: Theme.c.inkSoft }
    }
    Still {
        icon: "screen_share"
        title: "Screens and files"
        sub: "Portals that ask before sharing a screen or a file"
        Txt { text: root.portals.length ? root.portals.join(", ") : "None"; color: Theme.c.inkSoft }
    }

    Heading { text: "CLIPBOARD" }
    PageRow {
        icon: "content_paste_off"
        title: root.armed ? "Click again to clear" : "Clear history"
        sub: root.clips < 0 ? "" : root.clips === 1 ? "1 thing remembered" : root.clips + " things remembered"
        alert: root.armed
        enabled: root.clips > 0
        onClicked: {
            if (!root.armed) {
                root.armed = true;
                disarm.restart();
                return;
            }
            root.armed = false;
            Quickshell.execDetached(["cliphist", "wipe"]);
            root.clips = 0;
        }
    }
}
