import QtQuick
import QtQuick.Shapes
import Quickshell.Io
import qs.theme
import qs.components
import qs.services

// Network speed as two streams, read once a second while `running`: coffee pours down for what
// comes in and steam rises for what goes out, each thicker the faster it flows.
Row {
    id: root

    property bool running: false
    property real down: -1 // bytes per second; -1 until there are two readings to compare
    property real up: -1
    property var last: null // [received, sent, ms] at the previous reading

    spacing: 5

    onRunningChanged: if (running) {
        last = null;
        down = -1;
        up = -1;
    }

    function human(b: real): string {
        if (b < 0)
            return "…";
        if (b < 1000)
            return Math.round(b) + " B/s";
        if (b < 1e6)
            return (b / 1e3).toFixed(b < 1e4 ? 1 : 0) + " kB/s";
        return (b / 1e6).toFixed(b < 1e7 ? 1 : 0) + " MB/s";
    }
    // 0..1 on a log scale: a few kB/s is a trickle, 100 MB/s a full pour
    function flow(b: real): real {
        return b <= 0 ? 0 : Math.min(1, Math.log10(b / 1000 + 1) / 5);
    }

    Timer {
        running: root.running
        interval: 1000
        repeat: true
        triggeredOnStart: true
        onTriggered: dev.reload()
    }
    FileView {
        id: dev
        path: "/proc/net/dev"
        onLoaded: {
            let rx = 0, tx = 0;
            for (const l of text().split("\n").slice(2)) {
                const [name, rest] = l.split(":");
                // loopback and virtual bridges would count the same bytes twice
                if (!rest || /^(lo|veth|docker|br-|virbr)/.test(name.trim()))
                    continue;
                const f = rest.trim().split(/\s+/).map(Number);
                rx += f[0];
                tx += f[8];
            }
            const now = Date.now();
            if (root.last) {
                const dt = (now - root.last[2]) / 1000;
                root.down = Math.max(0, rx - root.last[0]) / dt;
                root.up = Math.max(0, tx - root.last[1]) / dt;
            }
            root.last = [rx, tx, now];
        }
    }

    Shape {
        id: streams

        property real run: 0

        anchors.verticalCenter: parent.verticalCenter
        width: 12
        height: 24
        preferredRendererType: Shape.CurveRenderer

        NumberAnimation on run {
            running: root.running && !Prefs.still
            from: 0
            to: 9
            duration: 700
            loops: Animation.Infinite
        }

        ShapePath {
            strokeColor: Theme.c.liquid
            strokeWidth: 1.2 + 3.3 * root.flow(root.down)
            capStyle: ShapePath.RoundCap
            fillColor: "transparent"
            strokeStyle: ShapePath.DashLine
            dashPattern: [2, 1]
            dashOffset: -streams.run / strokeWidth // falls
            startX: 3.5
            startY: 3
            PathQuad { x: 3.5; y: 21; controlX: 2.5; controlY: 12 }
        }
        ShapePath {
            strokeColor: Theme.c.inkFaint
            strokeWidth: 1 + 2.5 * root.flow(root.up)
            capStyle: ShapePath.RoundCap
            fillColor: "transparent"
            strokeStyle: ShapePath.DashLine
            dashPattern: [1.5, 1.5]
            dashOffset: streams.run / strokeWidth // rises
            startX: 9
            startY: 21
            PathCubic { x: 9; y: 3; control1X: 11.5; control1Y: 15; control2X: 6.5; control2Y: 9 }
        }
    }

    Column {
        anchors.verticalCenter: parent.verticalCenter
        spacing: -2

        Repeater {
            model: [["↓", root.down], ["↑", root.up]]

            Txt {
                required property var modelData
                width: widest.advanceWidth // the island does not twitch as the numbers change
                horizontalAlignment: Text.AlignRight
                display: true
                text: modelData[0] + " " + root.human(modelData[1])
                font.pixelSize: Theme.size.small
            }
        }
        TextMetrics {
            id: widest
            font.family: Theme.display
            font.pixelSize: Theme.size.small
            text: "↓ 88.8 MB/s"
        }
    }
}
