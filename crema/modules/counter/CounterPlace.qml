import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import "../../services/Counter.js" as K

// The counter: a workspace of its own left of 1 ("counter", Super+0 or the previous-workspace keys from 1) with the
// coffee game on it, under the bar: the café behind, the regulars queueing across the counter (Svc.Counter), the
// props on it as the controls. Click a regular, make its order (a cup; grind, weigh and lock in the handle, pull;
// pour, syrup, topping) and ring the bell. The glass and the rest are dragged: a glass out of its stack, under the
// spout or anywhere on the counter; a jug, a syrup bottle or a shaker over the glass, where it pours, drizzles or
// dusts.
// No window stays here: one that opens or is moved here goes to workspace 1, and the view with it.
Scope {
    id: root

    readonly property bool here: Hyprland.focusedWorkspace?.name === "counter"
    // slides in from the left with the workspace
    property real p: here ? 1 : 0
    Behavior on p {
        Anim {
            duration: Theme.anim.slow
            easing.bezierCurve: root.here ? Theme.anim.curve : Theme.anim.exit
        }
    }

    Connections {
        target: Hyprland
        // openwindow is "address,workspace,class,title", movewindowv2 "address,id,name"
        function onRawEvent(ev: HyprlandEvent): void {
            const f = ev.data.split(",");
            if ((ev.name === "openwindow" && f[1] === "counter") || (ev.name === "movewindowv2" && f[2] === "counter")) {
                Hyprland.dispatch(`hl.dsp.window.move({ workspace = 1, window = "address:0x${f[0]}" })`);
                Hyprland.dispatch(`hl.dsp.focus({ window = "address:0x${f[0]}" })`);
            }
        }
    }

    // the cup in hand: size "" is none yet; kept while away from the counter
    property string size: ""
    property var shots: [] // each shot's quality
    property string liquid: ""
    property real fill: 0
    property string syrup: ""
    property string topping: ""
    property real dust: 0 // how thick the topping is, 0..1
    property var cupAt: "tray" // under the machine's spout, or where on the counter (a point: left, foot)
    readonly property var cup: ({ size, shots, liquid, fill, syrup, topping })
    // the handle: grams ground into it on the scale, locked into the machine, its puck spent by a pull
    property real grams: 0
    property bool locked: false
    property bool spent: false
    property int pick: -1 // the customer whose order is up; gone or -1: the front of the line
    readonly property var up: Svc.Counter.line.find(c => c.id === pick) ?? Svc.Counter.line[0] ?? null
    property var result: null // the last cup handed over: { score, stars, beans }, shown a moment
    Timer {
        id: shown
        interval: 2400
    }

    function bin(): void {
        size = "";
        shots = [];
        liquid = "";
        fill = 0;
        syrup = "";
        topping = "";
        dust = 0;
    }
    function take(s: string): void {
        bin();
        size = s;
    }
    function grind(dt: real): void {
        if (!locked)
            grams = Math.min(K.BASKET, grams + K.GRIND * dt);
    }
    function lock(): void {
        if (K.dose(grams).shots)
            locked = true;
    }
    function knock(): void {
        grams = 0;
        locked = false;
        spent = false;
    }
    // one pull makes as many shots as the handle was dosed for, each as good as the weight and the timing
    function pull(g: real): void {
        if (!size || !locked || spent)
            return;
        const n = Math.min(K.dose(grams).shots, 3 - shots.length), q = K.pullQuality(g, grams);
        shots = shots.concat(Array(n).fill(q));
        fill = Math.min(1, fill + K.SHOT * n);
        spent = true;
    }
    function pour(l: string, dt: real): void {
        if (!size)
            return;
        liquid = !liquid || liquid === l ? l : "mixed";
        fill = Math.min(1, fill + K.POUR * dt);
    }
    // a syrup drizzled in is the syrup; another one drizzled after takes its place
    function drizzle(s: string): void {
        if (size)
            syrup = s;
    }
    function sprinkle(t: string, dt: real): void {
        if (!size)
            return;
        if (topping !== t)
            dust = 0;
        topping = t;
        dust = Math.min(1, dust + 1.5 * dt);
    }
    function serve(): void {
        if (!size || !up)
            return;
        result = Svc.Counter.serve(up.id, cup);
        shown.restart();
        if (result?.beans) {
            bin();
            pick = -1;
        }
    }

    LazyLoader {
        active: root.here || root.p > 0

        PanelWindow {
            id: win

            color: "transparent"
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Normal // under the bar, not behind it
            WlrLayershell.layer: WlrLayer.Bottom
            WlrLayershell.namespace: "crema-counter"
            WlrLayershell.keyboardFocus: root.here ? WlrKeyboardFocus.OnDemand : WlrKeyboardFocus.None

            Item {
                id: stage
                width: win.width
                height: win.height
                x: -(1 - root.p) * width
                focus: true
                Keys.onEscapePressed: Hyprland.dispatch(`hl.dsp.focus({ workspace = "previous" })`)

                readonly property real roomH: Math.round(height * 0.56)
                readonly property bool woodDay: !Theme.dark
                // the next customer's countdown, while there is room
                property real now: Date.now()
                Timer {
                    running: root.here
                    interval: 1000
                    repeat: true
                    triggeredOnStart: true
                    onTriggered: stage.now = Date.now()
                }

                // ---- the café behind, the order on its rail, the shop on the wall ----
                CafeBack {
                    width: parent.width
                    height: stage.roomH
                    fromX: ticket.x + ticket.width
                    toX: board.x
                }
                Ticket {
                    id: ticket
                    x: 20
                    width: 280
                    order: root.up?.order ?? null
                    cup: root.cup
                }
                Board {
                    id: board
                    x: parent.width - width - 16
                    y: 12
                    width: Math.min(440, parent.width * 0.27)
                    height: stage.roomH - 32
                }

                // ---- the line, across the counter; click one to make its order ----
                Row {
                    id: queue
                    readonly property real room: board.x - 20 - x
                    readonly property int n: Svc.Counter.line.length
                    x: ticket.x + ticket.width + 16
                    y: stage.roomH + 14 - 150
                    spacing: n > 1 ? Math.min(8, (room - n * 84) / (n - 1)) : 8
                    Repeater {
                        model: Svc.Counter.line
                        Customer {
                            up: root.up?.id === modelData.id
                            onClicked: root.pick = modelData.id
                        }
                    }
                }

                // ---- the counter: butcher block, a lip at the far side, a band at the near edge ----
                Rectangle {
                    y: stage.roomH
                    width: parent.width
                    height: parent.height - y
                    gradient: Gradient {
                        GradientStop { position: 0; color: stage.woodDay ? "#c9955e" : "#6e4626" }
                        GradientStop { position: 1; color: stage.woodDay ? "#b07a44" : "#573620" }
                    }
                    Row { // the blocks: strips of wood running back, each a little its own shade, with its grain
                        Repeater {
                            model: Math.ceil(stage.width / 64)
                            Item {
                                id: strip
                                required property int index
                                readonly property real h: (index * 53) % 17 / 17 // a steady random per strip
                                width: 64
                                height: stage.height - stage.roomH
                                Rectangle {
                                    anchors.fill: parent
                                    color: strip.h > 0.5 ? "#ffffff" : "#000000"
                                    opacity: Math.abs(strip.h - 0.5) * 0.12
                                }
                                Repeater {
                                    model: 5
                                    Rectangle {
                                        required property int index
                                        x: 4 + ((strip.index * 31 + index * 23) % 56)
                                        y: (strip.index * 7 + index * 41) % 30
                                        width: index % 2 ? 1 : 2
                                        height: strip.height - y
                                        radius: 1
                                        color: stage.woodDay ? "#5a3418" : "#24150a"
                                        opacity: 0.1 + (index % 3) * 0.05
                                    }
                                }
                                Rectangle { // a knot, now and then
                                    visible: strip.index % 5 === 2
                                    x: 14 + (strip.index * 13) % 30
                                    y: 40 + (strip.index * 29) % 120
                                    width: 9
                                    height: 16
                                    radius: 5
                                    color: "transparent"
                                    border.width: 2
                                    border.color: stage.woodDay ? "#5a3418" : "#24150a"
                                    opacity: 0.22
                                }
                                Rectangle { // the glue line between strips
                                    anchors.right: parent.right
                                    width: 1
                                    height: parent.height
                                    color: stage.woodDay ? "#30000000" : "#40000000"
                                }
                            }
                        }
                    }
                    Rectangle { // the oiled sheen, strongest toward the back
                        width: parent.width
                        height: parent.height * 0.5
                        gradient: Gradient {
                            GradientStop { position: 0; color: stage.woodDay ? "#30fff4e0" : "#18fff4e0" }
                            GradientStop { position: 1; color: "transparent" }
                        }
                    }
                    Rectangle { // the far lip
                        width: parent.width
                        height: 10
                        color: stage.woodDay ? "#7a4a24" : "#3e2715"
                    }
                }
                Rectangle {
                    id: band
                    anchors.bottom: parent.bottom
                    width: parent.width
                    height: 40
                    color: stage.woodDay ? "#7a4a24" : "#3e2715"
                    Rectangle { // the rounded front edge catching the light
                        width: parent.width
                        height: 3
                        color: stage.woodDay ? "#a06a3a" : "#5a3a22"
                    }
                    Txt {
                        anchors.centerIn: parent
                        color: "#f6efe4"
                        text: (Svc.Counter.line.length >= Svc.Counter.room ? `The line is full: ${Svc.Counter.room} waiting`
                            : `${Svc.Counter.line.length} of ${Svc.Counter.room} waiting · the next one in ${Math.max(0, Math.ceil((Svc.Counter.nextAt - stage.now) / 1000))} s`)
                            + `   ·   a level ${Svc.Counter.cafeLevel + 1} café   ·   ${Svc.Counter.served} served`
                    }
                }

                // ---- the props on the counter: glasses, grinder and scale, machine, knock box, jugs, syrups,
                // toppings, the bell; the glass in hand stands among them, on the tray or the counter ----
                Item {
                    id: desk
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: band.top
                    anchors.bottomMargin: 10
                    width: props.implicitWidth
                    height: props.implicitHeight
                    // all of it fits the width, and leaves the room above most of the height
                    transformOrigin: Item.Bottom
                    scale: Math.min(1, (stage.width - 24) / width, (stage.height - band.height - 10 - stage.roomH + 90) / height)

                    readonly property real floor: height - 30 // the counter top, above the props' tags
                    readonly property point tray: Qt.point(machine.x + (machine.width - machine.artWidth) / 2 + machine.trayX, machine.y + machine.trayY)
                    // the glass while dragged: where, and where in it it was taken
                    property bool held: false
                    property real dragX: 0
                    property real dragY: 0
                    property real grabX: 0
                    property real grabY: 0
                    property Item lifted: null // the jug, bottle or shaker in hand
                    readonly property Item pourer: lifted?.over ? lifted : null

                    function grab(from: Item, mx: real, my: real, gx: real, gy: real): void {
                        grabX = gx;
                        grabY = gy;
                        held = true;
                        follow(from, mx, my);
                    }
                    function follow(from: Item, mx: real, my: real): void {
                        const p = from.mapToItem(desk, mx, my);
                        dragX = p.x - grabX;
                        dragY = p.y - grabY;
                    }
                    // let go near the spout, it goes on the tray; anywhere else, it stands where it is let go, between
                    // the near edge and the far lip of the worktop
                    function drop(): void {
                        if (!held)
                            return;
                        const cx = dragX + glass.width / 2, by = dragY + glass.height;
                        const back = mapFromItem(stage, 0, stage.roomH + 14).y;
                        root.cupAt = Math.abs(cx - tray.x) < 70 && Math.abs(by - tray.y) < 120 ? "tray"
                            : Qt.point(Math.max(0, Math.min(width - glass.width, dragX)), Math.max(back, Math.min(floor, by)));
                        held = false;
                    }
                    function mouthHas(p: point): bool {
                        return glass.visible && !held && p.x > glass.x + glass.mouthL + 4 && p.x < glass.x + glass.mouthR - 4
                            && p.y < glass.y + glass.mouthY && p.y > glass.y + glass.mouthY - 260;
                    }

                    Row {
                        id: props
                        spacing: 12

                        Row {
                            anchors.bottom: parent.bottom
                            spacing: 6
                            Repeater {
                                model: K.sizes
                                CupStack {
                                    id: stack
                                    required property string modelData
                                    anchors.bottom: parent.bottom
                                    size: modelData
                                    picked: root.size === modelData
                                    onPressed: m => {
                                        root.take(modelData);
                                        desk.grab(stack, m.x, m.y, glass.width / 2, glass.height * 0.4);
                                    }
                                    onPositionChanged: m => {
                                        if (desk.held)
                                            desk.follow(stack, m.x, m.y);
                                    }
                                    onReleased: desk.drop()
                                    onCanceled: desk.drop()
                                }
                            }
                        }
                        GrindStation {
                            anchors.bottom: parent.bottom
                            grams: root.grams
                            locked: root.locked
                            onGround: dt => root.grind(dt)
                            onLock: root.lock()
                        }
                        Machine {
                            id: machine
                            anchors.bottom: parent.bottom
                            twin: Svc.Counter.owned("machine") > 0
                            locked: root.locked
                            ready: root.size !== "" && root.cupAt === "tray" && !desk.held && root.locked && !root.spent && root.shots.length < 3
                            streamTo: root.cupAt === "tray" && !desk.held ? glass.y + glass.surfaceY - y : trayY
                            hint: !root.size ? "Drag a glass out first" : root.cupAt !== "tray" || desk.held ? "Put the glass under the spout"
                                : !root.locked ? "Grind, weigh, lock the handle in"
                                : root.spent ? "Knock the old puck out" : root.shots.length >= 3 ? "Three shots is the most" : ""
                            onPulled: g => root.pull(g)

                            // how the last cup went, over the machine a moment
                            Rectangle {
                                anchors.horizontalCenter: parent.horizontalCenter
                                y: -64
                                width: verdict.implicitWidth + 28
                                height: 40
                                radius: 20
                                color: Theme.c.raised
                                border.width: 1
                                border.color: Theme.c.brass
                                opacity: shown.running ? 1 : 0
                                visible: opacity > 0
                                Behavior on opacity { Anim { duration: Theme.anim.normal } }
                                Row {
                                    id: verdict
                                    anchors.centerIn: parent
                                    spacing: 4
                                    Repeater {
                                        model: root.result?.beans ? 3 : 0
                                        MIcon {
                                            required property int index
                                            anchors.verticalCenter: parent.verticalCenter
                                            icon: "star"
                                            fill: index < (root.result?.stars ?? 0) ? 1 : 0
                                            size: 20
                                            color: Theme.c.accent
                                        }
                                    }
                                    Txt {
                                        anchors.verticalCenter: parent.verticalCenter
                                        leftPadding: root.result?.beans ? 6 : 0
                                        display: true
                                        font.pixelSize: Theme.size.title
                                        text: !root.result ? "" : root.result.beans ? `+${root.result.beans.toFixed(1)} beans`
                                            : `Not quite (${root.result.score}): they hand it back`
                                    }
                                }
                            }
                        }
                        KnockBox {
                            anchors.bottom: parent.bottom
                            label: root.spent || root.grams > 0 ? "Knock out" : "Knock box"
                            onClicked: root.knock()
                        }
                        Row {
                            id: jugs
                            anchors.bottom: parent.bottom
                            spacing: 10
                            z: desk.lifted?.parent === jugs ? 1 : 0 // a jug in hand passes over the props after it
                            Repeater {
                                model: K.liquids
                                Jug {
                                    id: jug
                                    required property string modelData
                                    anchors.bottom: parent.bottom
                                    z: pressed ? 1 : 0
                                    liquid: modelData
                                    space: desk
                                    over: pressed && desk.mouthHas(spout)
                                    onPressedChanged: desk.lifted = pressed ? jug : null
                                    onFlowing: dt => root.pour(modelData, dt)
                                }
                            }
                        }
                        Row {
                            id: bottles
                            anchors.bottom: parent.bottom
                            spacing: 8
                            z: desk.lifted?.parent === bottles ? 1 : 0
                            Repeater {
                                model: K.syrups
                                Bottle {
                                    id: bottle
                                    required property string modelData
                                    anchors.bottom: parent.bottom
                                    z: pressed ? 1 : 0
                                    syrup: modelData
                                    picked: root.syrup === modelData
                                    space: desk
                                    over: pressed && desk.mouthHas(spout)
                                    onPressedChanged: desk.lifted = pressed ? bottle : null
                                    onFlowing: root.drizzle(modelData)
                                }
                            }
                        }
                        Row {
                            id: shakers
                            anchors.bottom: parent.bottom
                            spacing: 8
                            z: desk.lifted?.parent === shakers ? 1 : 0
                            Repeater {
                                model: K.toppings
                                Shaker {
                                    id: shaker
                                    required property string modelData
                                    anchors.bottom: parent.bottom
                                    z: pressed ? 1 : 0
                                    topping: modelData
                                    picked: root.topping === modelData
                                    space: desk
                                    over: pressed && desk.mouthHas(spout)
                                    onPressedChanged: desk.lifted = pressed ? shaker : null
                                    onFlowing: dt => root.sprinkle(modelData, dt)
                                }
                            }
                        }
                        Bell {
                            anchors.bottom: parent.bottom
                            label: !root.up ? "Nobody to serve" : !root.size ? "No glass yet" : "Ring to serve"
                            onClicked: root.serve()
                        }
                    }

                    // the glass in hand: dragged by itself, out of a stack, under the spout, anywhere on the counter
                    CupView {
                        id: glass
                        z: 1
                        visible: root.size !== ""
                        size: root.size || "M"
                        shotFill: root.shots.length * K.SHOT
                        liquid: root.liquid
                        fill: root.fill
                        syrup: root.syrup
                        topping: root.topping
                        dust: root.dust
                        target: root.up?.order.liquid ? K.drinkById[root.up.order.drink].fill : -1
                        readonly property real restX: root.cupAt === "tray" ? desk.tray.x - width / 2 : root.cupAt.x
                        readonly property real restY: (root.cupAt === "tray" ? desk.tray.y : root.cupAt.y) - height
                        x: desk.held ? desk.dragX : restX
                        y: desk.held ? desk.dragY : restY
                        // it follows the pointer at once, and settles where it is let go
                        Behavior on x { Anim { duration: desk.held ? 0 : Theme.anim.normal } }
                        Behavior on y { Anim { duration: desk.held ? 0 : Theme.anim.normal } }

                        MouseArea {
                            id: hand
                            anchors.fill: parent
                            cursorShape: desk.held ? Qt.ClosedHandCursor : Qt.OpenHandCursor
                            onPressed: m => desk.grab(hand, m.x, m.y, m.x, m.y)
                            onPositionChanged: m => desk.follow(hand, m.x, m.y)
                            onReleased: desk.drop()
                            onCanceled: desk.drop()
                        }
                    }
                    // the pour, from the tipped spout down to the drink
                    Pour {
                        z: 2
                        from: desk.pourer
                        toY: glass.y + glass.surfaceY
                    }
                }
            }
        }
    }
}
