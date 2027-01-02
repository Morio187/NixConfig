import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// Workspaces as coffee beans on a roast scale: empty outline, occupied medium roast, focused dark roast.
// A world with a pip shows its own marker instead: "piece" a four-cell falling piece (empty ones as ghosts),
// anything else PropPip.qml (the world's own prop); a shaped look's drawn kind ShapePip.qml, its fin gliding to the
// focused one (only on a change, at once with Less motion).
// Sugar cubes: the apps on a table sit beside its bean as small icons. Hover a bean to peek at that table live.
// Each screen's bar shows the ten its monitor is on (1–10 on the laptop, 11–20 on the second; hyprland.lua).
Row {
    id: root

    required property var screen
    readonly property var mon: Hyprland.monitorFor(screen)
    readonly property int focusedId: mon?.activeWorkspace?.id ?? 1
    // the ten the active one is in, as Super+1–9 counts them; a named one (the counter) keeps the monitor's own
    readonly property int base: focusedId > 0 ? Math.floor((focusedId - 1) / 10) * 10 : mon?.name === "eDP-1" ? 0 : 10
    readonly property var spaces: Hyprland.workspaces.values.filter(w => w.id > base && w.id <= base + 10)
    readonly property int count: Math.max(5, ...spaces.map(w => w.id - base))
    property Item peeking: null // the bean the pointer rests on
    readonly property bool shaped: ["route", "fin", "label", "keys", "window", "leaf", "seeds", "cap", "rooms", "heart", "splash", "blossom", "cube", "print", "porthole", "dish", "lump", "berry", "tower", "cobble", "button", "pod", "wagon", "crate", "sundown", "cannon", "moth", "riddle", "maple", "galleon", "pinion", "facetgem", "haunch", "prybar", "raincoat", "knot", "handset", "pickaxe", "cravat", "lash", "heattower", "glowfruit", "ashsword", "skystone", "planttray", "longhall", "lanebowl", "hallbike", "longloaf", "dumpling", "ironbars", "spacebook", "casefile", "tubestop", "fencebrush", "fries", "onyx", "polydice", "hightower", "stormlantern", "grilledhelm", "leatherball", "knightpiece", "hextree", "ventblock", "flatcap", "standsword", "cardsuits", "twinswords", "loungechair", "bandedponcho", "stormrod", "teabrush", "bergamot", "berryflower", "sprig", "coffeetwig", "brimhat", "vaultwheel", "campervan", "badge", "windsock"].includes(Theme.world.pip)
    property real finX: 0 // where the fin last swam: the newly focused workspace's fin glides in from there
    onPeekingChanged: Svc.State.peeking = peeking !== null

    function iconOf(t: var): string {
        const e = DesktopEntries.heuristicLookup(t.wayland?.appId ?? t.lastIpcObject?.class ?? "");
        return Quickshell.iconPath(e?.icon ?? "", true);
    }

    // Hyprland uses a Lua config: the legacy "workspace N" dispatch is a syntax error there.
    function go(n: int): void {
        if (n > base && n <= base + count && n !== focusedId)
            Hyprland.dispatch(`hl.dsp.focus({ workspace = ${n} })`);
    }

    // the counter (modules/counter), left of 1: a cup, and how many wait in its line
    Tap {
        id: counter
        readonly property bool focused: Hyprland.focusedWorkspace?.name === "counter"
        readonly property int waiting: Svc.Counter.line.length
        width: 26
        height: Theme.barHeight - 8
        onClicked: if (!focused) Hyprland.dispatch(`hl.dsp.focus({ workspace = "name:counter" })`)
        Rectangle {
            anchors.fill: parent
            anchors.margins: 1
            radius: Theme.radiusSmall
            color: Theme.c.accentSoft
            opacity: counter.focused ? 1 : 0
            z: -1
            Behavior on opacity { Anim { duration: Theme.anim.fast } }
        }
        // the counter game's own button: its cup in the house, a world's own prop elsewhere (Themes.js props.counter);
        // the game itself stays a café
        PropFill {
            x: 3
            anchors.verticalCenter: parent.verticalCenter
            slot: "counter"
            size: 18
            color: counter.focused ? (Theme.dark ? Theme.c.accent : Theme.c.ink) : Theme.c.inkSoft
            empty: color
        }
        CoffeeIcon {
            visible: !Theme.world.props
            x: 4
            anchors.verticalCenter: parent.verticalCenter
            name: "cup"
            own: false
            size: 18
            filled: counter.focused
            color: counter.focused ? (Theme.dark ? Theme.c.accent : Theme.c.ink) : Theme.c.inkSoft
            cutColor: Theme.c.accentInk
        }
        Rectangle {
            visible: counter.waiting > 0
            x: parent.width - width + 2
            y: 2
            width: Math.max(14, n.implicitWidth + 6)
            height: 14
            radius: Theme.r(7)
            color: counter.waiting >= Svc.Counter.room ? Theme.c.cherry : Theme.c.accent
            Txt {
                id: n
                anchors.centerIn: parent
                text: counter.waiting
                font.pixelSize: 9
                color: Theme.c.accentInk
            }
        }
    }

    Repeater {
        model: root.count

        Tap {
            id: tap

            required property int index
            readonly property int wsId: root.base + index + 1
            readonly property var ws: root.spaces.find(w => w.id === wsId) ?? null
            readonly property bool focused: wsId === root.focusedId
            readonly property bool occupied: (ws?.toplevels.values.length ?? 0) > 0
            // three cubes at most, one per app, in the order the windows opened
            readonly property var cubes: [...new Set((ws?.toplevels.values ?? []).map(t => root.iconOf(t)).filter(i => i))].slice(0, 3)

            width: 26 + cubes.length * 14
            height: Theme.barHeight - 8
            onClicked: root.go(wsId)
            onFocusedChanged: if (focused && Theme.world.pip === "fin") {
                glide.from = root.finX - tap.x;
                glide.restart();
                root.finX = tap.x;
            }
            onContainsMouseChanged: {
                if (containsMouse && occupied && !focused) {
                    leave.stop();
                    if (root.peeking !== tap) {
                        Hyprland.refreshToplevels(); // window geometry lives in lastIpcObject
                        dwell.restart();
                    }
                } else {
                    dwell.stop();
                    leave.restart();
                }
            }
            Timer { id: dwell; interval: 350; onTriggered: root.peeking = tap }
            // mapping the peek makes Hyprland send the bar a leave and a fresh enter: wait that out
            Timer { id: leave; interval: 150; onTriggered: if (root.peeking === tap && !tap.containsMouse) root.peeking = null }
            Behavior on width { Anim { duration: Theme.anim.fast } }

            Row {
                x: 24
                anchors.verticalCenter: parent.verticalCenter
                spacing: 2
                Repeater {
                    model: tap.cubes
                    AppIcon {
                        required property string modelData
                        width: 12
                        height: 12
                        name: modelData // the icon's path names the app
                        source: modelData
                        sourceSize: Qt.size(24, 24)
                        opacity: tap.focused ? 1 : 0.75
                    }
                }
            }

            // coaster behind the focused bean
            Rectangle {
                anchors.fill: parent
                anchors.margins: 1
                radius: Theme.radiusSmall
                color: Theme.c.accentSoft
                opacity: tap.focused ? 1 : 0
                z: -1
                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                Behavior on color { CAnim {} }
            }

            // a falling-blocks world stacks pieces instead: the focused one drops in a row at a time
            BlockPiece {
                visible: Theme.world.pip === "piece"
                x: 4
                y: Math.round((parent.height - height) / 2)
                kind: tap.index
                ghost: !tap.focused && !tap.occupied
                opacity: tap.focused || tap.occupied ? 1 : 0.8
                transform: Translate {
                    id: fall
                }
                Connections {
                    target: tap
                    function onFocusedChanged(): void {
                        if (tap.focused && Theme.world.pip === "piece")
                            land.restart();
                    }
                }
                Anim { id: land; target: fall; property: "y"; from: -8; to: 0; duration: Theme.anim.normal }
            }

            PropPip {
                visible: active && Theme.world.pip !== "piece"
                x: 3
                anchors.verticalCenter: parent.verticalCenter
                focused: tap.focused
                occupied: tap.occupied
                index: tap.index
            }

            ShapePip {
                visible: root.shaped
                x: 3
                anchors.verticalCenter: parent.verticalCenter
                focused: tap.focused
                occupied: tap.occupied
                span: tap.width
            }

            // the fin over the focused one's wave, gliding in from the last one (Less motion: at once)
            Shape {
                visible: tap.focused && Theme.world.pip === "fin"
                x: 3
                anchors.verticalCenter: parent.verticalCenter
                width: 20
                height: 20
                preferredRendererType: Shape.CurveRenderer
                transform: Translate { id: swim }
                Anim { id: glide; target: swim; property: "x"; to: 0; duration: Theme.anim.normal }
                ShapePath {
                    fillColor: Theme.dark ? Theme.c.accent : Theme.c.ink
                    strokeColor: "transparent"
                    PathSvg { path: "M4 14Q9 10 11 2Q14 9 17 14Z" }
                }
            }

            CoffeeIcon {
                visible: !Theme.world.props && !root.shaped // the house's beans; every world draws its own prop
                x: 4
                anchors.verticalCenter: parent.verticalCenter
                name: "bean"
                size: 18
                filled: tap.focused || tap.occupied
                color: tap.focused ? (Theme.dark ? Theme.c.accent : Theme.c.ink)
                    : tap.occupied ? (Theme.dark ? Theme.c.inkSoft : Theme.c.accent)
                    : Theme.c.inkSoft
                cutColor: Theme.c.accentInk
                // the newly focused bean pops past its size and settles; the old one eases back
                scale: tap.focused ? 1.25 : 1
                Behavior on scale {
                    Anim {
                        duration: Theme.anim.normal
                        easing.bezierCurve: tap.focused ? Theme.anim.overshoot : Theme.anim.curve
                    }
                }
                Behavior on color { CAnim { duration: Theme.anim.fast } }
            }
        }
    }

    // Peek: the table under the pointer, its windows live and where they sit, on a card under the bar.
    // a layer window of its own under the bar (an xdg popup off the bar is not shown by Hyprland)
    PanelWindow {
        id: peek

        readonly property var mon: root.mon
        readonly property real monW: (mon?.width ?? 1920) / (mon?.scale ?? 1)
        readonly property real monH: (mon?.height ?? 1200) / (mon?.scale ?? 1)
        readonly property real s: 280 / monW
        readonly property string name: Svc.State.names[root.peeking?.wsId ?? -1] ?? "" // named on the café floor
        readonly property int head: name ? 24 : 0

        screen: root.screen
        visible: root.peeking !== null
        anchors { top: true; left: true }
        margins.left: Math.max(10, Math.round((root.peeking?.mapToItem(null, 0, 0).x ?? 0) + 13 - implicitWidth / 2))
        margins.top: Theme.barTop + Theme.barHeight + 8 // ignores the exclusive zone, so clear the bar by hand: covering the bean would end the hover
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.namespace: "crema-peek"
        WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
        implicitWidth: 280 + 16
        implicitHeight: Math.round(monH * s) + 16 + head
        color: "transparent"
        mask: Region {}

        // it drops in 6 px and fades in over 120 ms each time it shows (Less motion: at once)
        onVisibleChanged: if (visible) peekIn.restart()
        ParallelAnimation {
            id: peekIn
            Anim { target: card; property: "opacity"; from: 0; to: 1; duration: Theme.anim.fast }
            Anim { target: drop; property: "y"; from: -6; to: 0; duration: Theme.anim.fast }
        }

        Glass {
            id: card
            anchors.fill: parent
            transform: Translate { id: drop }
            Txt {
                visible: peek.name !== ""
                x: 10
                y: 7
                width: parent.width - 20
                display: true
                text: peek.name
                font.weight: Font.DemiBold
            }
            Repeater {
                model: Hyprland.toplevels.values.filter(t => t.workspace?.id === (root.peeking?.wsId ?? -1) && t.lastIpcObject?.at !== undefined)
                ScreencopyView {
                    required property var modelData
                    readonly property var ipc: modelData.lastIpcObject
                    x: 8 + ((ipc.at?.[0] ?? 0) - (modelData.monitor?.x ?? 0)) * peek.s
                    y: 8 + peek.head + ((ipc.at?.[1] ?? 0) - (modelData.monitor?.y ?? 0)) * peek.s
                    width: Math.max(8, (ipc.size?.[0] ?? 0) * peek.s)
                    height: Math.max(8, (ipc.size?.[1] ?? 0) * peek.s)
                    captureSource: modelData.wayland
                    live: peek.visible
                }
            }
        }
    }
}
