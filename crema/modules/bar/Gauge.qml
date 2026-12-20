import QtQuick
import QtQuick.Shapes
import Quickshell.Io
import qs.theme
import qs.components

// The pressure gauge: CPU load on an espresso machine's manometer. The needle sweeps a brass dial and
// swings into a cherry arc past 90%. `open` (the bar's hover) adds memory and heat beside it.
Row {
    id: root

    property bool open: false
    property real load: 0 // 0..1
    property real shown: 0 // the needle's load: it only moves for a change the eye can see (3% is about a pixel at its tip)
    onLoadChanged: if (Math.abs(load - shown) >= 0.03) shown = load
    property var last: null // [busy, total] at the previous reading
    property real memGb: 0
    property int temp: 0 // °C, 0 until the sensor is found
    property string tempPath: ""

    spacing: 6

    // the dial sweeps 270°, from bottom left round over the top to bottom right
    function angle(v: real): real {
        return 135 + 270 * v;
    }

    Timer {
        running: true
        interval: 2000
        repeat: true
        triggeredOnStart: true
        onTriggered: {
            stat.reload();
            if (root.open) {
                mem.reload();
                if (root.tempPath !== "")
                    heat.reload();
            }
        }
    }
    onOpenChanged: if (open) {
        mem.reload();
        if (tempPath !== "")
            heat.reload();
    }
    FileView {
        id: stat
        path: "/proc/stat"
        onLoaded: {
            // cpu user nice system idle iowait irq softirq steal
            const f = text().split("\n")[0].trim().split(/\s+/).slice(1, 9).map(Number);
            const total = f.reduce((a, b) => a + b, 0);
            const busy = total - f[3] - f[4];
            if (root.last && total > root.last[1])
                root.load = (busy - root.last[0]) / (total - root.last[1]);
            root.last = [busy, total];
        }
    }
    FileView {
        id: mem
        path: "/proc/meminfo"
        onLoaded: {
            const kb = k => Number((text().match(new RegExp("^" + k + ":\\s+(\\d+)", "m")) ?? [0, 0])[1]);
            root.memGb = (kb("MemTotal") - kb("MemAvailable")) / 1048576;
        }
    }
    FileView {
        id: heat
        path: root.tempPath
        onLoaded: root.temp = Math.round(Number(text()) / 1000)
    }
    // hwmon numbers move between boots; find the AMD CPU sensor (k10temp) by name once
    Process {
        running: true
        command: ["sh", "-c", 'for d in /sys/class/hwmon/hwmon*; do [ "$(cat "$d/name")" = k10temp ] && echo "$d/temp1_input" && break; done']
        stdout: StdioCollector {
            onStreamFinished: root.tempPath = text.trim()
        }
    }

    Item {
        id: dial
        anchors.verticalCenter: parent.verticalCenter
        width: 20
        height: 20

        readonly property real r: 9

        // a theme world shows its own CPU object filling with the load instead of the espresso machine's dial
        PropFill {
            id: own
            anchors.centerIn: parent
            slot: "cpu"
            size: 20
            level: root.shown
            alert: root.load >= 0.9
        }
        Shape {
            visible: !own.active
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            // the face
            ShapePath {
                strokeColor: Theme.c.brass
                strokeWidth: 1.4
                fillColor: Theme.c.sunken
                PathAngleArc { centerX: 10; centerY: 10; radiusX: dial.r; radiusY: dial.r; startAngle: 0; sweepAngle: 360 }
            }
            // the scale, and its red line from 90%
            ShapePath {
                strokeColor: Theme.c.inkFaint
                strokeWidth: 1.2
                fillColor: "transparent"
                capStyle: ShapePath.FlatCap
                PathAngleArc { centerX: 10; centerY: 10; radiusX: 6.2; radiusY: 6.2; startAngle: root.angle(0); sweepAngle: 270 * 0.9 }
            }
            ShapePath {
                strokeColor: Theme.c.cherry
                strokeWidth: 2.2
                fillColor: "transparent"
                capStyle: ShapePath.FlatCap
                PathAngleArc { centerX: 10; centerY: 10; radiusX: 6.2; radiusY: 6.2; startAngle: root.angle(0.9); sweepAngle: 270 * 0.1 }
            }
        }
        // the needle, pointing up at rotation 0
        Rectangle {
            visible: !own.active
            x: 10 - width / 2
            y: 10 - height + 1
            width: 1.6
            height: 7.5
            radius: 0.8
            antialiasing: true
            color: root.load >= 0.9 ? Theme.c.cherry : Theme.c.ink
            transformOrigin: Item.Bottom
            rotation: root.angle(Math.min(1, root.shown)) + 90
            Behavior on rotation { Anim { duration: Theme.anim.normal } }
        }
        Rectangle {
            visible: !own.active
            x: 8.5
            y: 8.5
            width: 3
            height: 3
            radius: 1.5
            color: Theme.c.brass
        }
    }
    Txt {
        anchors.verticalCenter: parent.verticalCenter
        visible: root.open
        text: `CPU ${Math.round(root.load * 100)}% · ${root.memGb.toFixed(1)} GB` + (root.temp > 0 ? ` · ${root.temp}°` : "")
        font.pixelSize: Theme.size.small
    }
}
