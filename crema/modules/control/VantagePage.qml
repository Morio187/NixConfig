import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import Quickshell.Services.UPower
import qs.theme
import qs.components
import qs.services

// The machine room: the IdeaPad's own switches in /sys/bus/platform/devices/VPC2004:00 (the charge
// limit, the fan, Fn lock, the camera's power), which the boot service makes writable by `users`.
ColumnLayout {
    id: root

    signal back
    property bool embedded: false // in Settings under the coffee level: no way back

    readonly property string dir: "/sys/bus/platform/devices/VPC2004:00"
    property var v: ({}) // file name → its number, as last read
    readonly property var fans: [{ n: 0, t: "Quiet" }, { n: 1, t: "Normal" }, { n: 4, t: "Strong" }]
    readonly property int fanAt: fans.findIndex(f => f.n === v.fan_mode)
    readonly property string profile: Theme.world.props ? (PowerProfiles.profile === PowerProfile.Performance ? "Performance"
            : PowerProfiles.profile === PowerProfile.Balanced ? "Balanced" : "Power saver")
        : PowerProfiles.profile === PowerProfile.Performance ? "Dark roast · performance"
        : PowerProfiles.profile === PowerProfile.Balanced ? "Medium roast · balanced" : "Light roast · power saver"

    spacing: Theme.gap
    Component.onCompleted: Webcam.refresh()

    function put(file: string, n: int) {
        writer.command = ["sh", "-c", 'echo "$1" > "$2"', "sh", String(n), `${dir}/${file}`];
        writer.running = true;
    }

    Process {
        id: reader
        running: true
        command: ["sh", "-c", 'cd "$1" && grep -H . conservation_mode fan_mode fn_lock camera_power', "sh", root.dir]
        stdout: StdioCollector {
            onStreamFinished: {
                const out = {};
                for (const line of text.trim().split("\n")) {
                    const [k, n] = line.split(":");
                    if (n !== undefined)
                        out[k] = parseInt(n);
                }
                root.v = out;
            }
        }
    }
    Process {
        id: writer
        onExited: reader.running = true // read back what the firmware took
    }

    PageHeader {
        title: "Machine room"
        onBack: root.back()
        backable: !root.embedded
    }

    Column {
        visible: !root.embedded // the coffee level above already says it
        Layout.fillWidth: true
        leftPadding: 6

        Txt {
            display: true
            text: Math.round(UPower.displayDevice.percentage * 100) + "%"
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
            font.features: { "tnum": 1 }
        }
        Txt {
            text: root.profile
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }

    Heading { text: "THE MACHINE" }
    Toggle {
        icon: "battery_saver"
        title: "Stop charging at 80%"
        sub: root.v.conservation_mode ? "Easier on the battery while plugged in" : "Charges to full"
        enabled: root.v.conservation_mode !== undefined
        on: root.v.conservation_mode === 1
        onFlip: on => root.put("conservation_mode", on ? 1 : 0)
    }
    Still {
        icon: "mode_fan"
        title: "Fan"
        enabled: root.v.fan_mode !== undefined
        Stepper {
            text: root.fanAt >= 0 ? root.fans[root.fanAt].t : `Mode ${root.v.fan_mode ?? "?"}`
            canDown: root.fanAt > 0
            canUp: root.fanAt >= 0 && root.fanAt < root.fans.length - 1
            onDown: root.put("fan_mode", root.fans[root.fanAt - 1].n)
            onUp: root.put("fan_mode", root.fans[root.fanAt + 1].n)
        }
    }
    Toggle {
        icon: "keyboard"
        title: "Fn lock"
        sub: root.v.fn_lock ? "F1–F12 without Fn" : "Media keys without Fn"
        enabled: root.v.fn_lock !== undefined
        on: root.v.fn_lock === 1
        onFlip: on => root.put("fn_lock", on ? 1 : 0)
    }
    Toggle {
        icon: "videocam"
        title: "Camera"
        sub: root.v.camera_power ? "Powered" : "Off · face unlock waits for it"
        enabled: root.v.camera_power !== undefined
        on: root.v.camera_power === 1
        onFlip: on => root.put("camera_power", on ? 1 : 0)
    }
    Toggle {
        icon: "smartphone"
        title: "Phone as webcam"
        sub: Webcam.busy ? "Waiting for your approval" : Webcam.loaded ? "Ready · connect in the app" : "Loaded only when asked"
        enabled: !Webcam.busy
        on: Webcam.loaded
        onFlip: on => on ? Webcam.start() : Webcam.stop()
    }
}
