import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.services as Svc

// The drain: a closed window is a cup emptied. For a moment it is full of coffee, then the coffee
// runs out through the middle of the bottom in a little whirlpool and the cup is gone. 1.6 s, a
// named slow exception (DESIGN.md, Motion), like the pour. Click-through overlay.
Scope {
    id: root

    // Where every window was when last seen. Hyprland's closewindow arrives after Quickshell has
    // already dropped the window, so this keeps its place for the drain.
    property var seen: ({})
    property var draining: ({})        // address -> where its cup is
    property list<string> drains: []   // addresses of windows draining
    // Drained by the close keybind before the window was closed (keybinds.lua), so its closewindow
    // is not drained again. A time, so a window that refused to close drains normally later.
    property var early: ({})
    // Windows crema closed after their early drain -> when, to show one again that is still open a
    // second later (a "save changes?" prompt). crema closes them, not the keybind's timer, so the
    // other tiles only move once the cup is really gone.
    property var closed: ({})

    function remember(t: HyprlandToplevel): void {
        const ipc = t.lastIpcObject;
        if (ipc?.at !== undefined && t.monitor)
            seen[t.address] = { ipc: ipc, screen: t.monitor.name, x: ipc.at[0] - t.monitor.x, y: ipc.at[1] - t.monitor.y };
    }

    function drain(address: string): bool {
        const s = seen[address];
        delete seen[address];
        if (!s)
            return false;
        // Only a window you could see: on the workspace showing, not fullscreen or behind one, not a small dialog.
        const ipc = s.ipc;
        const mon = Hyprland.monitors.values.find(m => m.name === s.screen);
        const ws = Hyprland.workspaces.values.find(w => w.id === ipc.workspace?.id);
        if (mon?.activeWorkspace?.id !== ipc.workspace?.id || ws?.hasFullscreen || ipc.fullscreen > 0
                || ipc.hidden || ipc.size[0] < 240 || ipc.size[1] < 160)
            return false;
        draining[address] = { screen: s.screen, x: s.x, y: s.y, w: ipc.size[0], h: ipc.size[1] };
        drains = [...drains, address];
        return true;
    }

    function done(address: string): void {
        drains = drains.filter(a => a !== address);
        delete draining[address];
        if (early[address])
            close(address);
    }

    function close(address: string): void {
        Hyprland.dispatch(`hl.dsp.window.close({ window = "address:0x${address}" })`);
        closed = Object.assign({}, closed, { [address]: Date.now() });
    }
    Timer {
        interval: 1000
        repeat: true
        running: Object.keys(root.closed).length > 0
        onTriggered: {
            const keep = {};
            for (const [a, t] of Object.entries(root.closed)) {
                if (Date.now() - t < 900)
                    keep[a] = t;
                else if (Hyprland.toplevels.values.some(w => w.address === a))
                    Hyprland.dispatch(`hl.dsp.window.tag({ tag = "-crema-drain", window = "address:0x${a}" })`);
            }
            root.closed = keep;
        }
    }

    Variants {
        model: Hyprland.toplevels.values

        QtObject {
            required property HyprlandToplevel modelData
            readonly property var ipc: modelData?.lastIpcObject ?? null // modelData goes null while the entry is torn down
            onIpcChanged: if (ipc) root.remember(modelData)
            Component.onCompleted: if (ipc) root.remember(modelData)
        }
    }

    // Geometry only reaches lastIpcObject on a refresh, so refresh whenever windows may have moved.
    // shortcut: a floating window dragged and closed without a focus change drains where it last was;
    // Hyprland has no event for a drag, upgrade by polling only if that shows up in practice.
    Timer {
        id: refresh
        interval: 100
        onTriggered: Hyprland.refreshToplevels()
    }
    // Closing up (Session.qml): every window you can see drains at once and stays hidden; the
    // power-off closes the apps as it always did, and Session shows them again if it never comes.
    Connections {
        target: Svc.State
        function onClosingUp(): void {
            for (const t of Hyprland.toplevels.values) {
                if (Svc.Prefs.drain && !Svc.Prefs.still && root.drain(t.address))
                    Hyprland.dispatch(`hl.dsp.window.tag({ tag = "+crema-drain", window = "address:0x${t.address}" })`);
            }
        }
    }
    Connections {
        target: Hyprland
        function onRawEvent(event: HyprlandEvent): void {
            if (event.name === "custom" && event.data.startsWith("crema-drain ")) {
                const a = event.data.slice(12).replace(/^0x/, "");
                root.early[a] = Date.now();
                if (!Svc.Prefs.drain || Svc.Prefs.still || !root.drain(a)) // switched off, or nothing to drain where it is: close it now
                    root.close(a);
            }
            if (event.name === "closewindow") {
                if (Date.now() - (root.early[event.data] ?? 0) < 3000)
                    delete root.seen[event.data];
                else if (Svc.Prefs.drain && !Svc.Prefs.still)
                    root.drain(event.data);
                delete root.early[event.data];
            }
            if (["openwindow", "closewindow", "movewindowv2", "changefloatingmode", "fullscreen", "activewindowv2"].includes(event.name))
                refresh.restart();
        }
    }

    Variants {
        model: root.drains

        PanelWindow {
            id: w

            required property string modelData
            readonly property var g: root.draining[modelData]

            // ---- timeline: t runs 0..140 over 1.4 s (10 ms a unit) ----
            property real t: 0
            NumberAnimation on t {
                from: 0
                to: 140
                duration: 1400
                onFinished: Qt.callLater(root.done, w.modelData)
            }
            function seg(a: real, b: real): real {
                return Math.max(0, Math.min(1, (t - a) / (b - a)));
            }
            readonly property real appear: seg(0, 8)
            readonly property real level: {
                const p = seg(10, 130); // easeInOutCubic: slow to start, gone with a rush
                return 1 - (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
            }
            readonly property real end: seg(112, 140) // overlaps the last drops, so no empty cup lingers

            screen: Quickshell.screens.find(s => s.name === g.screen) ?? null
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-drain"
            WlrLayershell.layer: WlrLayer.Overlay

            function rnd(i: int, k: int): real {
                const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
                return v - Math.floor(v);
            }

            // The cup where the window was, masked to its rounded corners. Above the coffee it is
            // empty: whatever was behind the window shows through. Same cel-shaded tones as the pour.
            Item {
                id: cup
                x: w.g.x
                y: w.g.y
                width: w.g.w
                height: w.g.h
                opacity: w.appear * (1 - w.end)
                layer.enabled: true
                layer.effect: MultiEffect {
                    maskEnabled: true
                    maskSource: corners
                }

                readonly property real surface: height * (1 - w.level)
                readonly property real depth: height - surface
                readonly property real cx: width / 2
                // The whirlpool: the middle of the surface is pulled down, deeper and narrower as it
                // drains, until it reaches the hole in the bottom.
                readonly property real funnel: depth * Math.min(1, w.seg(10, 110) * 1.15)
                readonly property real spread: width * (0.2 - 0.08 * w.seg(10, 130))
                readonly property color mid: Qt.darker(Theme.c.liquid, 1.35)
                readonly property color dark: Qt.darker(Theme.c.liquid, 1.7)
                readonly property color deep: Qt.darker(Theme.c.liquid, 2.15)

                function dip(x: real): real {
                    const d = (x - cx) / spread;
                    return funnel * Math.exp(-d * d);
                }
                function wave(x: real, k: real): real {
                    return (2.5 * Math.sin(x / 38 + w.t / 6 + k) + 1.2 * Math.sin(x / 17 - w.t / 4 + 2 * k)) * Math.min(1, w.level * 4);
                }
                function edge(y: real, k: real, s: real): string {
                    let p = "";
                    for (let x = 0; x < width + 8; x += 8)
                        p += ` L${x} ${y + wave(x / s, k) * s + dip(x)}`;
                    return p;
                }
                function fill(y: real, k: real, s: real): string {
                    return `M0 ${height}${edge(y, k, s)} L${width + 8} ${height}Z`;
                }
                // Strokes on the surface, drawn in toward the middle as the whirlpool takes them.
                function swirls(): string {
                    let p = "";
                    for (let i = 0; i < Math.max(3, Math.floor(width / 140)); i++) {
                        const x = cx + (w.rnd(i, 1) * width - cx) * Math.exp(-w.t / 70);
                        const len = (24 + w.rnd(i, 2) * 40) * Math.min(1, Math.abs(x - cx) / spread);
                        if (len < 4)
                            continue;
                        const x2 = x + (x < cx ? len : -len);
                        const y1 = surface + 6 + wave(x, 0) * 0.6 + dip(x), y2 = surface + 6 + wave(x2, 0) * 0.6 + dip(x2);
                        p += `M${x} ${y1}Q${(x + x2) / 2} ${(y1 + y2) / 2 - 3} ${x2} ${y2}`;
                    }
                    return p;
                }

                Shape {
                    anchors.fill: parent
                    visible: w.level > 0
                    preferredRendererType: Shape.CurveRenderer

                    ShapePath { // the lit surface band
                        strokeWidth: -1
                        fillColor: Theme.c.liquid
                        PathSvg { path: cup.fill(cup.surface, 0, 1) }
                    }
                    ShapePath {
                        strokeWidth: -1
                        fillColor: cup.mid
                        PathSvg { path: cup.fill(cup.surface + 13, 1.7, 1) }
                    }
                    ShapePath {
                        strokeWidth: -1
                        fillColor: cup.dark
                        PathSvg { path: cup.fill(cup.surface + 13 + Math.max(8, cup.depth * 0.2), 3.1, 2.5) }
                    }
                    ShapePath {
                        strokeWidth: -1
                        fillColor: cup.deep
                        PathSvg { path: cup.fill(cup.surface + 13 + cup.depth * 0.62, 4.4, 4) }
                    }
                    ShapePath {
                        strokeColor: cup.mid
                        strokeWidth: 2
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: w.level > 0.08 ? cup.swirls() : "" }
                    }
                    ShapePath { // the crema on the rim breaks up as it goes down
                        strokeColor: Qt.rgba(Theme.c.foam.r, Theme.c.foam.g, Theme.c.foam.b, 0.85 * w.level)
                        strokeWidth: 2.5
                        fillColor: "transparent"
                        PathSvg { path: `M0 ${cup.surface + 1}${cup.edge(cup.surface + 1, 0, 1)}` }
                    }
                }

                // The hole in the bottom, once the whirlpool reaches it.
                Rectangle {
                    x: cup.cx - width / 2
                    y: cup.height - height / 2 - 2
                    width: 34
                    height: 10
                    radius: 5
                    color: cup.deep
                    opacity: w.seg(95, 115)
                }
            }
            Rectangle {
                id: corners
                width: cup.width
                height: cup.height
                radius: Theme.radius
                visible: false
                layer.enabled: true
            }
        }
    }
}
