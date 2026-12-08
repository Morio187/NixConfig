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
// pour, syrup, topping) and ring the bell.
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
                    Row { // the blocks
                        Repeater {
                            model: Math.ceil(stage.width / 64)
                            Rectangle {
                                width: 64
                                height: stage.height - stage.roomH
                                color: "transparent"
                                border.width: 1
                                border.color: stage.woodDay ? "#20000000" : "#30000000"
                            }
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
                    Txt {
                        anchors.centerIn: parent
                        color: "#f6efe4"
                        text: (Svc.Counter.line.length >= Svc.Counter.room ? `The line is full: ${Svc.Counter.room} waiting`
                            : `${Svc.Counter.line.length} of ${Svc.Counter.room} waiting · the next one in ${Math.max(0, Math.ceil((Svc.Counter.nextAt - stage.now) / 1000))} s`)
                            + `   ·   a level ${Svc.Counter.cafeLevel + 1} café   ·   ${Svc.Counter.served} served`
                    }
                }

                // ---- the props on the counter: cups, grinder and scale, machine, knock box, jugs, syrups,
                // toppings, the bell ----
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: band.top
                    anchors.bottomMargin: 10
                    spacing: 12
                    // all of it fits the width, and leaves the room above most of the height
                    transformOrigin: Item.Bottom
                    scale: Math.min(1, (stage.width - 24) / implicitWidth, (stage.height - band.height - 10 - stage.roomH + 90) / implicitHeight)

                    Row {
                        anchors.bottom: parent.bottom
                        spacing: 6
                        Repeater {
                            model: K.sizes
                            CupStack {
                                required property string modelData
                                anchors.bottom: parent.bottom
                                size: modelData
                                picked: root.size === modelData
                                onClicked: root.take(modelData)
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
                        ready: root.size !== "" && root.locked && !root.spent && root.shots.length < 3
                        hint: !root.size ? "Take a cup first" : !root.locked ? "Grind, weigh, lock the handle in"
                            : root.spent ? "Knock the old puck out" : root.shots.length >= 3 ? "Three shots is the most" : ""
                        onPulled: g => root.pull(g)

                        CupView {
                            x: machine.trayX - width / 2
                            y: machine.trayY - height
                            transformOrigin: Item.Bottom
                            scale: 0.75
                            size: root.size
                            shots: root.shots.length
                            shotFill: root.shots.length * K.SHOT
                            liquid: root.liquid
                            fill: root.fill
                            syrup: root.syrup
                            topping: root.topping
                            target: root.up?.order.liquid ? K.drinkById[root.up.order.drink].fill : -1
                        }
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
                        anchors.bottom: parent.bottom
                        spacing: 10
                        Repeater {
                            model: K.liquids
                            Jug {
                                required property string modelData
                                anchors.bottom: parent.bottom
                                liquid: modelData
                                onPoured: (l, dt) => root.pour(l, dt)
                            }
                        }
                    }
                    Row {
                        anchors.bottom: parent.bottom
                        spacing: 8
                        Repeater {
                            model: K.syrups
                            Bottle {
                                required property string modelData
                                anchors.bottom: parent.bottom
                                syrup: modelData
                                picked: root.syrup === modelData
                                onClicked: if (root.size)
                                    root.syrup = root.syrup === modelData ? "" : modelData
                            }
                        }
                    }
                    Row {
                        anchors.bottom: parent.bottom
                        spacing: 8
                        Repeater {
                            model: K.toppings
                            Shaker {
                                required property string modelData
                                anchors.bottom: parent.bottom
                                topping: modelData
                                picked: root.topping === modelData
                                onClicked: if (root.size)
                                    root.topping = root.topping === modelData ? "" : modelData
                            }
                        }
                    }
                    Bell {
                        anchors.bottom: parent.bottom
                        label: !root.up ? "Nobody to serve" : !root.size ? "No cup yet" : "Ring to serve"
                        onClicked: root.serve()
                    }
                }
            }
        }
    }
}
