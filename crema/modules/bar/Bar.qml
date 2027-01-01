import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import Quickshell.Hyprland
import Quickshell.Services.SystemTray
import Quickshell.Services.UPower
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import "Days.js" as D

// Two glass islands in the top corners; the middle is click-through and unblurred.
// The very top-left pixel is a hot corner: rest the pointer there to open the café floor.
// One bar per screen (shell.qml); the cat and its things live on the laptop's (the first screen's, without one).
Scope {
    id: bar

    required property var modelData
    readonly property bool home: modelData === (Quickshell.screens.find(s => s.name === "eDP-1") ?? Quickshell.screens[0])

    PanelWindow {
        id: win

        readonly property int edge: 10 // matches Hyprland gaps_out

        screen: bar.modelData

        WlrLayershell.namespace: "crema-bar"
        WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
        anchors {
            top: true
            left: true
            right: true
        }
        implicitHeight: Theme.barTop + Theme.barHeight
        exclusionMode: ExclusionMode.Normal
        exclusiveZone: implicitHeight
        color: "transparent"

        // islands are positioned by x/y/width below; bind the regions to them so clicks follow the animation
        mask: Region {
            Region {
                x: left.x
                y: left.y
                width: left.width
                height: left.height
            }
            Region {
                width: 3
                height: 3
            }
            Region {
                x: rightGlass.x
                y: rightGlass.y
                width: rightGlass.width
                height: rightGlass.height
            }
            // the cat on the rim, to be stroked and booped (drawn bigger by its Scale)
            Region {
                x: cat.from
                y: cat.y + 11 * (1 - cat.k)
                width: Svc.State.catPlace || !bar.home ? 0 : cat.width * cat.k // gone into its place
                height: cat.height * cat.k
            }
            Region {
                x: visitor.x
                y: visitor.y
                width: visitor.visible ? visitor.width : 0
                height: visitor.height
            }
        }

        MouseArea {
            width: 3
            height: 3
            hoverEnabled: true
            onContainsMouseChanged: containsMouse && Live.mode !== "game" ? corner.restart() : corner.stop()
            Timer {
                id: corner
                interval: 120 // a pass-through on the way to the cup does not count
                onTriggered: if (Svc.State.open !== "tables") Svc.State.toggle("tables")
            }
        }

        Glass {
            id: left

            x: win.edge
            y: Theme.barTop
            width: leftRow.implicitWidth + 12
            height: Theme.barHeight
            Behavior on width { Anim { duration: Theme.anim.fast } }

            WeatherGlass { seed: 3 }

            WheelHandler {
                property real acc: 0
                // scroll down (negative delta) goes to the next workspace
                onWheel: ev => {
                    acc += ev.angleDelta.y;
                    if (Math.abs(acc) >= 120) {
                        spaces.go(spaces.focusedId + (acc < 0 ? 1 : -1));
                        acc = 0;
                    }
                }
            }

            Row {
                id: leftRow
                anchors.verticalCenter: parent.verticalCenter
                x: 6
                spacing: 4

                // The cup: click for the launcher, right-click for the brew timer.
                // It drains while a brew runs; beans hop out of it while music plays.
                Slot {
                    id: cup
                    acceptedButtons: Qt.LeftButton | Qt.RightButton
                    onClicked: mouse => {
                        if (mouse.button === Qt.RightButton)
                            brew.picking = !brew.picking;
                        else
                            Svc.State.toggle("launcher");
                    }
                    Item {
                        width: 22
                        height: 22
                        // seen from above, with the day's latte art poured in
                        // the day's art (the season's, in February, October and December), and a fresh one poured each time the café opens again after a lock
                        // a theme world's emblem in place of the cup; it pops where the latte art would pour
                        PropFill {
                            id: emblem
                            slot: "emblem"
                            size: 22
                            visible: active && !Brew.running
                            transform: Scale { id: emblemPop; origin.x: 11; origin.y: 11 }
                            SequentialAnimation {
                                id: emblemBounce
                                Anim { target: emblemPop; properties: "xScale,yScale"; to: 1.25; duration: Theme.anim.fast }
                                Anim { target: emblemPop; properties: "xScale,yScale"; to: 1; duration: Theme.anim.normal }
                            }
                        }
                        LatteCup {
                            id: latte
                            visible: !Brew.running && !emblem.active && !Theme.world.sign
                            size: 22
                            art: seasonal || ["heart", "tulip", "rosetta"][Math.round((new Date(Time.now).setHours(0, 0, 0, 0) - new Date(Time.now.getFullYear(), 0, 0)) / 86400000) % 3]
                            NumberAnimation on poured { id: pour; running: false; from: 0; to: 1; duration: Theme.anim.slow; easing.type: Easing.OutBack }
                            // a full loyalty card pours its swan at once
                            Connections {
                                target: Live
                                function onStamped(): void {
                                    if (Live.stamps === 10) {
                                        latte.art = "swan";
                                        pour.restart();
                                        emblemBounce.restart();
                                    }
                                }
                            }
                            Connections {
                                target: Svc.State
                                function onLockedChanged(): void {
                                    if (Svc.State.locked)
                                        return;
                                    const others = [...new Set(["heart", "tulip", "rosetta", latte.seasonal, Live.swan ? "swan" : ""])].filter(a => a && a !== latte.art);
                                    latte.art = others[Math.floor(Math.random() * others.length)];
                                    pour.restart();
                                    emblemBounce.restart();
                                }
                            }
                        }
                        ShapePip { // a café look's own sign
                            visible: !Brew.running && !!Theme.world.sign
                            anchors.centerIn: parent
                            kind: Theme.world.sign
                            focused: true
                        }
                        Mug {
                            visible: Brew.running
                            slot: "emblem" // in a world the timer drains its emblem, not a battery
                            size: 22
                            level: Brew.level
                        }
                        BeanPop {
                            x: 4
                            y: -3
                            width: 14
                            height: 10
                            running: !Brew.running && (Players.active?.isPlaying ?? false) && !Live.unseen
                        }
                    }
                }
                Row {
                    id: brew

                    property bool picking: false

                    anchors.verticalCenter: parent.verticalCenter
                    visible: picking || Brew.running
                    spacing: 2
                    onPickingChanged: if (picking) pickTimeout.restart()

                    Timer { id: pickTimeout; interval: 5000; onTriggered: brew.picking = false }

                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        visible: Brew.running
                        leftPadding: 2
                        rightPadding: 4
                        display: true
                        text: (Brew.resting ? "Break · " : "") + (Brew.left >= 60 ? Math.ceil(Brew.left / 60) + " min" : Brew.left + " s")
                        font.pixelSize: Theme.size.label
                        font.weight: Font.Medium
                    }
                    Repeater {
                        model: brew.picking ? (Brew.running ? ["Stop"] : [5, 25, 50, "Pomodoro"]) : []

                        Slot {
                            required property var modelData
                            onClicked: {
                                if (modelData === "Stop")
                                    Brew.stop();
                                else if (modelData === "Pomodoro") {
                                    Brew.pomodoro = true;
                                    Brew.start(25);
                                }
                                else
                                    Brew.start(modelData);
                                brew.picking = false;
                            }
                            NumberAnimation on opacity { from: 0; to: 1; duration: Theme.anim.fast }
                            Txt {
                                text: typeof modelData === "number" ? modelData + " min" : modelData
                                font.pixelSize: Theme.size.body
                                font.weight: Font.Medium
                            }
                        }
                    }
                }
                // Live cup: the island grows for the one thing going on now. Sharing the screen outranks a
                // rebuild, which outranks a barista mode. Click a mode to end it.
                Slot {
                    id: live
                    readonly property var now: Live.sharing ? { dot: Theme.c.cherry, text: "Sharing screen" }
                        : Whisper.listening ? { dot: Theme.c.cherry, text: "Listening · click to type it", off: true, stop: () => Whisper.dictate() }
                        : Whisper.writing ? { dot: Theme.c.accent, text: "Writing it down" }
                        : Live.rebuilding ? { dot: Theme.c.accent, text: "Rebuilding" }
                        : Live.mode === "work" ? { dot: Theme.c.ink, text: "Work mode", off: true }
                        : Live.mode === "game" ? { dot: Theme.c.ink, text: Live.autoGame ? "Game mode · fullscreen" : "Game mode", off: true }
                        : null
                    visible: now !== null
                    enabled: !!now?.off
                    opacity: 1
                    onClicked: now.stop ? now.stop() : Live.setMode("")
                    Rectangle {
                        id: dot
                        anchors.verticalCenter: parent.verticalCenter
                        width: 8
                        height: 8
                        radius: Theme.r(4)
                        color: live.now?.dot ?? "transparent"
                        SequentialAnimation on opacity {
                            running: Live.rebuilding && !Live.sharing && !Prefs.still
                            loops: Animation.Infinite
                            onRunningChanged: if (!running) dot.opacity = 1
                            NumberAnimation { to: 0.35; duration: 700; easing.type: Easing.InOutSine } // named exception: a slow breath, like the mic dot
                            NumberAnimation { to: 1; duration: 700; easing.type: Easing.InOutSine }
                        }
                    }
                    Txt {
                        text: live.now?.text ?? ""
                        font.pixelSize: Theme.size.label
                        font.weight: Font.Medium
                    }
                }
                Workspaces {
                    id: spaces
                    screen: win.screen
                }
                Txt {
                    id: title
                    anchors.verticalCenter: parent.verticalCenter
                    leftPadding: 6
                    rightPadding: 6
                    visible: text !== ""
                    // activeToplevel stays null until the first focus event after startup; the workspace knows its last window
                    text: Hyprland.activeToplevel?.title ?? Hyprland.focusedWorkspace?.lastIpcObject?.lastwindowtitle ?? ""
                    font.pixelSize: Theme.size.label
                    width: Math.min(implicitWidth, win.width * 0.4)
                }
            }
        }

        Glass {
            id: rightGlass

            anchors.right: parent.right
            anchors.rightMargin: win.edge
            y: Theme.barTop
            width: rightRow.implicitWidth + 12
            height: Theme.barHeight
            Behavior on width { Anim { duration: Theme.anim.fast } }

            WeatherGlass { seed: 11; fromRight: true }

            Row {
                id: rightRow
                anchors.verticalCenter: parent.verticalCenter
                x: 6
                spacing: 2

                Tray { visible: SystemTray.items.values.length > 0 }

                // The saucer: windows put aside with Super+H wait here. Click one to bring it back to this table.
                Slot {
                    id: saucer
                    readonly property var cups: Hyprland.toplevels.values.filter(t => t.workspace?.name === "special:saucer")
                    visible: cups.length > 0
                    tint: false
                    Repeater {
                        model: saucer.cups
                        Tap {
                            required property var modelData
                            implicitWidth: 22
                            implicitHeight: 22
                            radius: Theme.radiusSmall
                            onClicked: {
                                Hyprland.dispatch(`hl.dsp.window.move({ workspace = ${spaces.focusedId}, window = "address:0x${modelData.address}" })`);
                                Hyprland.dispatch(`hl.dsp.focus({ window = "address:0x${modelData.address}" })`);
                            }
                            Image {
                                anchors.centerIn: parent
                                width: 16
                                height: 16
                                source: spaces.iconOf(parent.modelData)
                                sourceSize: Qt.size(32, 32)
                            }
                        }
                    }
                }

                // Stale beans: the running system's nixpkgs is over two weeks old. Click to update it and rebuild in a terminal.
                // Read from the running system, not flake.lock: an updated lock changes nothing until the rebuild.
                Slot {
                    id: stale
                    property int days: 0
                    visible: days > 14 && !Prefs.hidden.includes("stale")
                    onClicked: Shift.freshBeans()
                    FileView {
                        id: sysVersion
                        path: "/run/current-system/nixos-version" // "26.05.20261108.ac588ef": the nixpkgs commit date
                        onLoaded: {
                            const d = text().split(".")[2] ?? "";
                            stale.days = d.length === 8 ? Math.round((new Date().setHours(0, 0, 0, 0) - new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8))) / 86400000) : 0;
                        }
                    }
                    Timer { // a switch swaps the symlink, which no file watch sees
                        interval: 600000
                        running: true
                        repeat: true
                        onTriggered: sysVersion.reload()
                    }
                    CoffeeIcon {
                        anchors.verticalCenter: parent.verticalCenter
                        name: "bean"
                        size: 14
                        color: Theme.c.inkSoft
                        rotation: 24
                    }
                    Txt {
                        text: "Update · " + stale.days + " days old"
                        font.pixelSize: Theme.size.small
                        color: Theme.c.inkSoft
                    }
                }

                // An app is listening to the microphone: a red cherry bean, like a phone's recording dot.
                // Click to see the sound page and which app it is.
                Slot {
                    id: listening
                    visible: Audio.recorders.length > 0
                    onClicked: Svc.State.show("control", "sound")
                    CoffeeIcon {
                        name: "bean"
                        size: 14
                        filled: true
                        color: Theme.c.cherry
                        cutColor: Theme.c.surface
                        rotation: -24
                        scale: listening.visible ? 1 : 0.3
                        Behavior on scale { Anim { easing.bezierCurve: Theme.anim.overshoot } }
                    }
                }

                // Double shot is on: the idle lock is paused. Click to switch it off.
                Slot {
                    visible: Svc.State.caffeine
                    onClicked: Svc.State.caffeine = false
                    MIcon {
                        icon: Theme.world.props ? Theme.word("awakeIcon", "bolt") : "coffee" // a theme world drops the café's cup
                        fill: 1
                        color: Theme.c.accent
                    }
                }

                // Folded into a tablet: show or hide the on-screen keyboard.
                Slot {
                    visible: Svc.Tablet.on
                    onClicked: Svc.Tablet.toggleKeyboard()
                    MIcon {
                        icon: "keyboard"
                        fill: Svc.Tablet.keyboard ? 1 : 0
                    }
                }
                // and lay the order pad out to write on
                Slot {
                    visible: Svc.Tablet.on
                    onClicked: Svc.State.toggle("pad")
                    MIcon {
                        icon: "draw"
                        fill: Svc.State.open === "pad" ? 1 : 0
                    }
                }

                // Now serving: tickets not yet seen on the spike, on split-flap cards like a deli counter.
                // Click to open the spike; the count clears once it has been seen.
                Slot {
                    id: serving
                    readonly property string n: String(Math.min(99, Notifs.unread))
                    visible: Notifs.unread > 0
                    onClicked: Svc.State.show("control", "main")
                    CoffeeIcon {
                        anchors.verticalCenter: parent.verticalCenter
                        name: "ticket"
                        size: 16
                        color: Theme.c.inkSoft
                    }
                    Row {
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 1
                        Repeater {
                            model: serving.n.length
                            FlapDigit {
                                required property int index
                                pixelSize: 12
                                char: serving.n[index] ?? ""
                            }
                        }
                    }
                }

                // The phone at the counter (KDE Connect): its battery, filled while it charges.
                // Hovered, it names what a click does: send the clipboard to it. Drop files on it to send them.
                // Out of KDE Connect's reach, the text goes through the sync, if that is on (Send.qml).
                Slot {
                    id: phone
                    visible: Phone.device !== "" || Send.on
                    onClicked: Phone.device !== "" ? Phone.sendClipboard() : Send.sendClipboard()
                    DropArea {
                        id: drop
                        enabled: Phone.device !== ""
                        parent: phone
                        anchors.fill: parent
                        onDropped: d => Phone.send(d.urls.map(u => decodeURIComponent(String(u).replace(/^file:\/\//, ""))))
                    }
                    MIcon {
                        icon: "smartphone"
                        fill: Phone.charging ? 1 : 0
                    }
                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        visible: text !== ""
                        text: drop.containsDrag ? "Drop to send" : phone.containsMouse ? "Send clipboard" : Phone.charge >= 0 ? Phone.charge + "%" : ""
                        font.pixelSize: Theme.size.small
                    }
                }

                // To-go cups: connected Bluetooth headphones with their battery. Hover for the name;
                // click for the Bluetooth page.
                Repeater {
                    model: Bt.connected.filter(d => /^audio-head/.test(d.icon))
                    Slot {
                        id: togo
                        required property var modelData
                        onClicked: Svc.State.show("control", "bt")
                        CoffeeIcon {
                            anchors.verticalCenter: parent.verticalCenter
                            name: "togo"
                            size: 18
                        }
                        Txt {
                            anchors.verticalCenter: parent.verticalCenter
                            visible: text !== ""
                            text: togo.containsMouse ? togo.modelData.name : togo.modelData.batteryAvailable ? Math.round(togo.modelData.battery * 100) + "%" : ""
                            font.pixelSize: Theme.size.small
                        }
                    }
                }

                // A USB drive is mounted: an eject bean. Click to unmount it and power it off.
                Repeater {
                    model: Drives.mounted
                    Slot {
                        id: eject
                        required property var modelData
                        onClicked: Drives.eject(modelData.disk)
                        MIcon {
                            icon: "eject"
                        }
                        Txt {
                            anchors.verticalCenter: parent.verticalCenter
                            visible: eject.containsMouse
                            text: "Eject " + (eject.modelData.label || "drive")
                            font.pixelSize: Theme.size.small
                        }
                    }
                }

                // What's playing: hover to lower the specials board, click to play or pause.
                Slot {
                    id: music
                    visible: Players.active !== null && !Prefs.hidden.includes("music")
                    onClicked: Players.toggle()
                    // stir it: scroll down for the next track, up for the one before
                    WheelHandler {
                        property real acc: 0
                        onWheel: ev => {
                            acc += ev.angleDelta.y;
                            if (Math.abs(acc) >= 120) {
                                acc < 0 ? Players.next() : Players.previous();
                                acc = 0;
                            }
                        }
                    }
                    MIcon {
                        rotation: cat.poke === "music" ? cat.pokeR : 0
                        transformOrigin: Item.Bottom
                        icon: "music_note"
                        fill: (Players.active?.isPlaying ?? false) ? 1 : 0
                    }
                    // Steam: the music's loudness rising as six wisps beside the note (cava, only while playing)
                    Row {
                        id: steam
                        property var levels: [0, 0, 0, 0, 0, 0]
                        visible: steamProc.running
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 2
                        Repeater {
                            model: 6 // a count, not the levels: those change 30 times a second and would rebuild each wisp
                            // a wisp of steam: a thin S rising from the bottom, as tall as its band is loud
                            Shape {
                                id: wisp
                                required property int index
                                readonly property real h: 3 + (steam.levels[index] ?? 0) / 100 * 15
                                width: 4
                                height: 18
                                preferredRendererType: Shape.CurveRenderer
                                ShapePath {
                                    fillColor: "transparent"
                                    strokeColor: Theme.c.inkSoft
                                    strokeWidth: 1.5
                                    capStyle: ShapePath.RoundCap
                                    startX: 2; startY: 18
                                    PathCubic {
                                        x: 2; y: 18 - wisp.h
                                        control1X: 4; control1Y: 18 - wisp.h * 0.35
                                        control2X: 0; control2Y: 18 - wisp.h * 0.65
                                    }
                                }
                            }
                        }
                        Process {
                            id: steamProc
                            running: Players.active?.isPlaying ?? false
                            command: ["sh", "-c", 'f="$XDG_RUNTIME_DIR/crema-cava"; printf "[general]\\nbars=6\\nframerate=30\\n[output]\\nmethod=raw\\nraw_target=/dev/stdout\\ndata_format=ascii\\nascii_max_range=100\\n" > "$f"; exec cava -p "$f"']
                            stdout: SplitParser {
                                onRead: line => steam.levels = line.split(";").filter(v => v !== "").map(Number)
                            }
                        }
                    }
                }

                // The pressure gauge: CPU load. Hover for memory and heat; click for btop.
                Slot {
                    id: pressure
                    visible: !Prefs.hidden.includes("pressure")
                    onClicked: Quickshell.execDetached(["foot", "-T", "Back of the machine", "btop"])
                    Gauge {
                        rotation: cat.poke === "gauge" ? cat.pokeR : 0 // rocked by the café cat's purr
                        open: pressure.containsMouse
                    }
                }

                // hover for the pour rate: how fast the network flows in and out
                Slot {
                    id: net
                    visible: !Prefs.hidden.includes("net")
                    onClicked: Svc.State.show("control", "wifi")
                    PourRate {
                        running: net.containsMouse
                        visible: running
                    }
                    MIcon {
                        icon: Net.wired ? "lan"
                            : !Net.wifiOn ? "wifi_off"
                            : !Net.online ? "signal_wifi_off"
                            : Net.strength > 0.66 ? "wifi"
                            : Net.strength > 0.33 ? "wifi_2_bar" : "wifi_1_bar"
                    }
                    MIcon {
                        visible: Bt.on
                        icon: Bt.connected.length > 0 ? "bluetooth_connected" : "bluetooth"
                    }
                }

                Slot {
                    id: volSlot
                    onClicked: Audio.toggleMute()
                    WheelHandler {
                        onWheel: ev => Audio.adjust(ev.angleDelta.y / 120 * 0.05)
                    }
                    MIcon {
                        rotation: cat.poke === "vol" ? cat.pokeR : 0
                        icon: Audio.muted || Audio.volume < 0.01 ? "volume_off"
                            : Audio.volume < 0.34 ? "volume_mute"
                            : Audio.volume < 0.67 ? "volume_down" : "volume_up"
                    }
                }

                // The keyboard layout on a price tag; click for the next layout.
                Slot {
                    id: kbdSlot
                    visible: Keyboard.layout !== "" && !Prefs.hidden.includes("keyboard")
                    onClicked: Keyboard.next()
                    Item {
                        id: tag
                        implicitWidth: tagText.implicitWidth + 14
                        implicitHeight: 18
                        transform: Rotation { origin.x: 5.6; origin.y: 9; angle: cat.poke === "tag" ? cat.pokeR : 0 } // swung by the cat, from its hole
                        // a theme world's tag: a plate in its own shape, edge and bevel instead of a paper price tag
                        Rectangle {
                            visible: !!Theme.world.props
                            anchors.fill: parent
                            radius: Theme.r(4)
                            color: Theme.c.raised
                            border.width: Theme.border
                            border.color: Theme.c.brass
                            Bevel { visible: Theme.world.bevel }
                        }
                        Shape {
                            visible: !Theme.world.props
                            anchors.fill: parent
                            preferredRendererType: Shape.CurveRenderer
                            ShapePath {
                                strokeColor: Theme.c.inkSoft
                                strokeWidth: 1.4
                                fillColor: "transparent"
                                joinStyle: ShapePath.RoundJoin
                                PathSvg { path: `M5.5 1.5H${tag.width - 3.5}a2 2 0 0 1 2 2V14.5a2 2 0 0 1-2 2H5.5L1 9Z` }
                            }
                            ShapePath {
                                strokeColor: Theme.c.inkSoft
                                strokeWidth: 1.2
                                fillColor: "transparent"
                                PathAngleArc { centerX: 5.6; centerY: 9; radiusX: 1.1; radiusY: 1.1; startAngle: 0; sweepAngle: 360 }
                            }
                        }
                        Txt {
                            id: tagText
                            x: 9
                            anchors.verticalCenter: parent.verticalCenter
                            text: Keyboard.layout.toUpperCase()
                            font.pixelSize: Theme.size.small
                            font.weight: Font.DemiBold
                            font.letterSpacing: 0.6
                        }
                    }
                }

                Slot {
                    id: battSlot
                    visible: UPower.displayDevice.isPresent
                    onClicked: Svc.State.show("control", "battery") // the coffee level over the day
                    // stir the mug: scroll for screen brightness
                    WheelHandler {
                        enabled: Brightness.available
                        onWheel: ev => Brightness.adjust(ev.angleDelta.y / 120 * 0.05)
                    }
                    Battery {
                        id: battery
                        hovered: battSlot.containsMouse
                        tilt: cat.poke === "batt" ? cat.pokeR : 0 // pushed by the cat
                    }
                }

                Slot {
                    id: clock
                    // scroll to page the date through the week; it returns to today a few seconds later
                    property int days: 0
                    onClicked: Svc.State.toggle("control")
                    WheelHandler {
                        property real acc: 0
                        onWheel: ev => {
                            acc += ev.angleDelta.y;
                            if (Math.abs(acc) >= 120) {
                                clock.days += acc < 0 ? 1 : -1;
                                acc = 0;
                                today.restart();
                            }
                        }
                    }
                    Timer {
                        id: today
                        interval: 4000
                        onTriggered: clock.days = 0
                    }
                    Column {
                        spacing: 0
                        topPadding: Theme.world.outline === "notched" ? 0 : 4 // the date's fixed line leaves room under its glyphs: centre what shows
                        // (a notched look's date, Linden Hill at its larger size, would reach the foot's edge: board and date 2 px up, centred in the slot)
                        // the time on split-flap cards, like a café order board
                        Row {
                            anchors.horizontalCenter: parent.horizontalCenter
                            spacing: 1
                            Repeater {
                                model: 5
                                Item {
                                    required property int index
                                    implicitWidth: index === 2 ? colon.implicitWidth + 2 : card.implicitWidth
                                    implicitHeight: card.implicitHeight
                                    FlapDigit {
                                        id: card
                                        pixelSize: 12 // a size under body, so cards and date fit the island
                                        visible: parent.index !== 2
                                        char: Time.format("hh:mm")[parent.index]
                                    }
                                    Txt {
                                        id: colon
                                        visible: parent.index === 2
                                        anchors.centerIn: parent
                                        display: true
                                        text: ":"
                                        font.pixelSize: card.pixelSize
                                        font.weight: Font.Medium
                                    }
                                }
                            }
                        }
                        // hovered, the date gives way to its week and day of the year (W50 · 341); both keep one
                        // width, so the clock and the cat on it stay put
                        Item {
                            readonly property date shown: clock.days === 0 ? Time.now : new Date(Time.now.getTime() + clock.days * 86400000)
                            anchors.horizontalCenter: parent.horizontalCenter
                            implicitWidth: Math.max(date.implicitWidth, week.implicitWidth)
                            implicitHeight: date.implicitHeight
                            // an inked piece's thick outline would run under the date's baseline: lifted clear of it
                            transform: Translate { y: Theme.world.outline === "inked" ? -1 : 0 }
                            // a pricked piece's needle line runs behind the date, not through it (Outline.qml)
                            Rectangle {
                                visible: Theme.world.outline === "pricked"
                                anchors.fill: parent
                                anchors.leftMargin: -2
                                anchors.rightMargin: -2
                                color: Theme.c.glass
                            }
                            Txt {
                                id: date
                                anchors.horizontalCenter: parent.horizontalCenter
                                text: Qt.formatDate(parent.shown, "ddd d MMM")
                                opacity: clock.containsMouse ? 0 : 1
                                color: clock.days === 0 ? Theme.c.ink : Theme.c.accent
                                font.pixelSize: Theme.size.small
                                lineHeightMode: Text.FixedHeight
                                lineHeight: 12 // the glyphs without Literata's tall line gap
                                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                            }
                            Txt {
                                id: week
                                anchors.horizontalCenter: parent.horizontalCenter
                                text: `W${D.weekOf(parent.shown)} · ${D.dayOfYear(parent.shown)}`
                                opacity: clock.containsMouse ? 1 : 0
                                color: clock.days === 0 ? Theme.c.ink : Theme.c.accent
                                font.pixelSize: Theme.size.small
                                lineHeightMode: Text.FixedHeight
                                lineHeight: 12
                                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                            }
                        }
                    }
                }
            }
        }

        HoverHandler {
            id: barHover
        }
        // on the rim just left of the clock, the one chip tall enough to reach the island's top; drawn k times its
        // own 30 × 16 round its right end on the rim (its y 11), so its own numbers (watch, room, spots) are
        // turned back by k
        CafeCat {
            id: cat
            readonly property real k: 1.75
            readonly property real from: x + width * (1 - k) // where it is drawn from, for what stands left of it
            readonly property real foot: y + 11 + 5 * k // the line its feet stand on
            // while the cat's place is open the cat is in there: it hops up off the rim and fades, and drops back after
            property real gone: Svc.State.catPlace ? 1 : 0
            Behavior on gone {
                Anim {
                    easing.bezierCurve: Svc.State.catPlace ? Theme.anim.exit : Theme.anim.curve
                }
            }
            transform: [
                Scale { origin.x: cat.width; origin.y: 11; xScale: cat.k; yScale: cat.k },
                Translate { y: -10 * cat.gone }
            ]
            visible: bar.home
            club: bar.home
            fx: bar.home
            rimmed: true
            watch: barHover.hovered ? at(barHover.point.position.x - x) : NaN
            alive: bar.home && !walk.out && !Svc.State.catPlace
            awake: !Live.unseen // the bar hides under a fullscreen window
            opacity: (walk.out ? 0 : 1) * (1 - gone) // out on the windows: the walk's own cat is the one seen
            x: rightGlass.x + rightRow.x + clock.x - width - 2
            y: Theme.barTop - 11
            room: (from - rightGlass.x - 10) / k
            spots: ({ tag: spot(kbdSlot), batt: spot(battSlot), vol: spot(volSlot), gauge: spot(pressure), music: spot(music), mug: battSlot.visible ? at(battSlot.x + battery.parent.x + 10.5 * battery.cup.k - clock.x + width + 2) : null })
            function spot(el: Item): var {
                return el.visible ? at(el.x + el.width / 2 - clock.x + width + 2) : null;
            }
            function at(dx: real): real { // a distance right of its x, in its own numbers
                return (dx - width) / k + width;
            }
            onWardrobe: Svc.State.show("control", "wardrobe")
        }
        // from cat level 10, a second cat naps just left of the first, in the skin the collection picked
        CafeCat {
            id: second
            skinId: Svc.Club.second
            visible: bar.home && skinId !== "" && Svc.Club.catLevel >= 10
            alive: false
            rimmed: true
            fx: false
            readonly property real from: x + width * (1 - cat.k)
            transform: Scale { origin.x: second.width; origin.y: 11; xScale: cat.k; yScale: cat.k }
            x: cat.from - width + 2
            y: cat.y
        }
        // the bar props out from the back room, in a row left of the cats, the first one out nearest
        Item {
            id: props
            readonly property real edge: (second.visible ? second.from : cat.from) - 3
            readonly property var at: { // each piece's centre
                let x = edge;
                return Svc.Club.props.map(f => {
                    x -= f.w * f.s;
                    const c = x;
                    x -= f.w * f.s + 3;
                    return c;
                });
            }
            readonly property real rim: edge + 3 - Svc.Club.props.reduce((n, f) => n + 2 * f.w * f.s + 3, 0) // the row's left end
            visible: bar.home
            Repeater {
                model: Svc.Club.props
                PropShape {
                    required property var modelData
                    required property int index
                    kind: modelData.id
                    scale: modelData.s
                    x: props.at[index] ?? 0
                    y: cat.foot - 1 - modelData.b * modelData.s
                }
            }
        }
        // the cat's gift, left of the cat and its things, until it is taken or the day is out
        Gift {
            id: gift
            x: props.rim - width - 3
            y: cat.foot - height - 1
            visible: bar.home && scale > 0.01
            onPicked: Svc.Club.takeGift()
        }
        // now and then a bird, a mouse or a butterfly on the island's rim, between its left end and the cat
        Visitor {
            id: visitor
            enabled: bar.home
            from: rightGlass.x + 6
            to: (gift.visible ? gift.x : props.rim) - width - 4
            y: Theme.barTop - height
            onArrived: if (cat.greet()) tip(Svc.Club.tip(rare || kind === "owl"))
        }
        // the battery's mug again, over the cat, while it is in it head first: its wall hides the head, so only
        // the back half shows, kicking (the real mug underneath stays where it is)
        Item {
            readonly property point at: visible ? battery.cup.mapToItem(parent, 0, 0) : Qt.point(0, 0)
            visible: cat.poke === "dunk"
            x: at.x
            y: at.y
            Rectangle {
                x: 5 * battery.cup.k
                y: battery.cup.rim
                width: 11 * battery.cup.k
                height: 13 * battery.cup.k
                radius: 2 * battery.cup.k
                color: Theme.c.surface
            }
            Mug {
                level: battery.level
                alert: battery.level < 0.15
            }
        }
    }

    MediaBoard {
        screen: win.screen
        cx: rightGlass.x + rightRow.x + music.x + music.width / 2
        hangY: Theme.barTop + Theme.barHeight
        slotHovered: music.containsMouse
    }
    ForecastBoard {
        screen: win.screen
        cx: rightGlass.x + rightRow.x + clock.x + clock.width / 2
        hangY: Theme.barTop + Theme.barHeight
        clockHovered: clock.containsMouse
    }
    WindowWalk {
        id: walk
        screen: win.screen
        barCat: cat
    }
}
