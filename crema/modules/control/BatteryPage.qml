import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import Quickshell.Io
import Quickshell.Services.UPower
import qs.theme
import qs.components

// Coffee level: the last 24 hours of the battery, drawn as coffee standing in a glass, and how much the
// battery still holds of what it held new. The history is UPower's own; nothing is recorded here.
ColumnLayout {
    id: root

    signal back
    signal room
    property bool embedded: false // shown in Settings: no way back, and room for a longer list

    readonly property var dev: UPower.displayDevice
    readonly property var bat: UPower.devices.values.find(d => d.isLaptopBattery) ?? null
    readonly property bool charging: dev.state === UPowerDeviceState.Charging
    readonly property real now: Date.now() / 1000
    property var points: [] // [{ t, v, s }] oldest first, v in percent, s the UPower state (1 charging)

    spacing: Theme.gap

    function span(sec: real): string {
        const m = Math.round(sec / 60);
        return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
    }

    Process {
        running: true
        command: ["sh", "-c", "p=$(upower -e | grep -m1 battery_) && busctl --json=short call org.freedesktop.UPower \"$p\" org.freedesktop.UPower.Device GetHistory suu charge 86400 300"]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    const rows = JSON.parse(text).data[0];
                    root.points = rows.filter(r => r[1] > 0).map(r => ({ t: r[0], v: r[1], s: r[2] })).sort((a, b) => a.t - b.t);
                } catch (e) {
                    root.points = [];
                }
            }
        }
    }

    PageHeader {
        title: "Coffee level"
        onBack: root.back()
        backable: !root.embedded
    }

    // the level, large, and how long it lasts
    Column {
        Layout.fillWidth: true
        leftPadding: 6

        Txt {
            display: true
            text: Math.round(root.dev.percentage * 100) + "%"
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
            font.features: { "tnum": 1 }
        }
        Txt {
            text: root.dev.state === UPowerDeviceState.FullyCharged ? "Full to the brim"
                : root.charging ? (root.dev.timeToFull > 0 ? `Charging · full in ${root.span(root.dev.timeToFull)}` : "Charging")
                : root.dev.timeToEmpty > 0 ? `About ${root.span(root.dev.timeToEmpty)} left` : "On battery"
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }

    // The glass: the line is the charge over the day, the coffee stands under it. Charging time is
    // marked along the foot of the glass.
    Item {
        id: chart

        Layout.fillWidth: true
        Layout.preferredHeight: 128

        readonly property real h: height - 18 // room for the hours under it
        function xAt(t: real): real {
            return Math.max(0, Math.min(width, (t - (root.now - 86400)) / 86400 * width));
        }
        function yAt(v: real): real {
            return h - v / 100 * (h - 6);
        }
        // the history in the window, carried on to the level now
        readonly property var pts: {
            const inside = root.points.filter(p => p.t >= root.now - 86400);
            const before = root.points.filter(p => p.t < root.now - 86400).pop();
            const out = before ? [{ t: root.now - 86400, v: before.v, s: before.s }, ...inside] : inside;
            if (out.length)
                out.push({ t: root.now, v: root.dev.percentage * 100, s: root.charging ? 1 : 2 });
            return out;
        }

        Rectangle {
            width: parent.width
            height: chart.h
            radius: Theme.radius
            color: Theme.c.sunken
        }
        Repeater { // half and full marks on the glass
            model: [50, 100]
            Rectangle {
                required property int modelData
                x: 6
                width: chart.width - 12
                y: chart.yAt(modelData)
                height: 1
                color: Theme.c.raised
            }
        }
        Shape {
            width: parent.width
            height: chart.h
            visible: chart.pts.length > 1
            preferredRendererType: Shape.CurveRenderer

            ShapePath { // the coffee
                strokeColor: "transparent"
                fillColor: Qt.rgba(Theme.c.liquid.r, Theme.c.liquid.g, Theme.c.liquid.b, 0.55)
                PathSvg {
                    path: {
                        const p = chart.pts;
                        if (p.length < 2)
                            return "";
                        let d = `M${chart.xAt(p[0].t)} ${chart.h}`;
                        for (const q of p)
                            d += `L${chart.xAt(q.t)} ${chart.yAt(q.v)}`;
                        return d + `L${chart.xAt(p[p.length - 1].t)} ${chart.h}Z`;
                    }
                }
            }
            ShapePath { // the crema on top
                strokeColor: Theme.c.liquid
                strokeWidth: 2
                fillColor: "transparent"
                joinStyle: ShapePath.RoundJoin
                capStyle: ShapePath.RoundCap
                PathSvg {
                    path: {
                        const p = chart.pts;
                        let d = "";
                        for (let i = 0; i < p.length; i++)
                            d += `${i ? "L" : "M"}${chart.xAt(p[i].t)} ${chart.yAt(p[i].v)}`;
                        return d;
                    }
                }
            }
        }
        Repeater { // on the charger (charging, full or waiting to charge), along the foot of the glass
            model: chart.pts.slice(0, -1).map((p, i) => ({ a: p, b: chart.pts[i + 1] })).filter(s => [1, 4, 5].includes(s.a.s))
            Rectangle {
                required property var modelData
                x: chart.xAt(modelData.a.t)
                width: Math.max(2, chart.xAt(modelData.b.t) - x)
                y: chart.h - 4
                height: 4
                color: Theme.c.accent
            }
        }
        Txt {
            anchors.centerIn: parent
            anchors.verticalCenterOffset: -9
            visible: chart.pts.length < 2
            text: "No history yet"
            color: Theme.c.inkFaint
            font.pixelSize: Theme.size.small
        }
        Repeater {
            model: [{ x: 0, t: "24 h ago" }, { x: 1, t: "now" }]
            Txt {
                required property var modelData
                x: Math.max(0, Math.min(chart.width - implicitWidth, modelData.x * chart.width - implicitWidth * modelData.x))
                y: chart.h + 3
                text: modelData.t
                color: Theme.c.inkFaint
                font.pixelSize: Theme.size.small
            }
        }
    }

    Row { // the key to the band under the glass
        Layout.alignment: Qt.AlignHCenter
        Layout.topMargin: -chart.height + chart.h - Theme.gap
        Layout.bottomMargin: 2
        spacing: 5
        visible: chart.pts.length > 1
        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            width: 10
            height: 4
            color: Theme.c.accent
        }
        Txt {
            text: "on the charger"
            color: Theme.c.inkFaint
            font.pixelSize: Theme.size.small
        }
    }

    PageRow {
        visible: !!root.bat?.healthSupported && root.bat.healthPercentage > 0
        tint: false
        cursorShape: Qt.ArrowCursor
        icon: "battery_full"
        title: "Health"
        sub: `Holds ${Math.round(root.bat?.healthPercentage ?? 0)}% of what it held new`
        alert: (root.bat?.healthPercentage ?? 100) < 70
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            display: true
            text: `${(root.bat?.energyCapacity ?? 0).toFixed(1)} Wh`
            font.weight: Font.Medium
        }
    }

    PageRow { // the laptop's own switches; Settings shows them under this page instead
        visible: !root.embedded
        icon: "laptop"
        title: "Machine room"
        sub: "Charge limit, fan, Fn lock, camera"
        onClicked: root.room()
        MIcon { anchors.verticalCenter: parent.verticalCenter; icon: "chevron_right"; size: 20; color: Theme.c.inkSoft }
    }
}
