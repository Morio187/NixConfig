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
// props on it as the controls. Click a regular, make its order (a cup; grind (house or decaf), weigh, tamp and lock
// in the handle, pull; milk from the fridge, steamed in the pitcher on the wand; water, ice, a tea bag, syrup,
// topping) and ring the bell. The cup and the rest are dragged: a glass out of its stack (or a cup, a demitasse, a
// mug or a paper cup off the back of the counter), under the spout or anywhere on the counter; the kettle, a carton,
// the pitcher, a syrup bottle or a shaker over the cup, where it pours, drizzles or dusts (a carton also into the
// pitcher). A group's drinks wait on the tray until the last is made; each one served gets a face from whoever
// ordered it. The hoppers and cartons run out and are refilled for a few beans.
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
    property string ware: "glass"
    property string size: ""
    property var shots: [] // each shot's quality
    property string liquid: ""
    property real fill: 0
    property string syrup: ""
    property string topping: ""
    property real dust: 0 // how thick the topping is, 0..1
    property bool decaf: false // its shots pulled from decaf grounds
    property bool ice: false
    property string tea: "" // the bag in it
    property string pastry: "" // plated beside it, out of the bakery case
    property real temp: 0 // the milk in it, °C, and its foam (0..1), weighed by how much of each went in
    property real foam: 0
    property real milkIn: 0
    property var cupAt: "tray" // under the machine's spout, or where on the counter (a point: left, foot)
    readonly property var cup: ({ ware, size, shots, liquid, fill, syrup, topping, dust, decaf, ice, tea, temp, foam, pastry })
    // the handle: grams ground into it on the scale (from which hopper), tamped (how level, -1 not yet), locked into
    // the machine, its puck spent by a pull
    property real grams: 0
    property string grounds: "" // "beans", "decaf" or "mixed"
    property bool useDecaf: false // the grinder's switch
    property real tamp: -1
    property bool locked: false
    property bool spent: false
    // the pitcher: what milk is in it, how much (of a cup), how hot, how much foam
    property string milk: ""
    property real milkAmount: 0
    property real milkTemp: 5
    property real milkFoam: 0
    property int pick: -1 // the customer whose order is up; gone or -1: the front of the line
    readonly property var up: Svc.Counter.line.find(c => c.id === pick) ?? Svc.Counter.line[0] ?? null
    readonly property var wants: up ? K.wants(up) : [] // its drinks still to make
    property int part: 0 // the one of them on the ticket
    readonly property var order: wants[Math.min(part, wants.length - 1)] ?? null
    onUpChanged: part = Math.min(part, Math.max(0, wants.length - 1))
    property var result: null // the last cup handed over (Svc.Counter.serve), shown a moment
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
        decaf = false;
        ice = false;
        tea = "";
        pastry = "";
        temp = 0;
        foam = 0;
        milkIn = 0;
    }
    // a pastry out of the case beside the cup; the same one again goes back (a twelfth of the case each)
    function plate(k: string): void {
        if (!size)
            return;
        if (pastry === k)
            return pastry = "";
        if (!pastry)
            Svc.Counter.use("pastry", 1 / 12);
        pastry = k;
    }
    function take(w: string, s: string): void {
        // a group's finished drink goes on the tray, not in the bin (an empty cup can score a pass, so it needs content)
        if (size && up && wants.length > 1 && (shots.length || fill > 0) && K.match(up, cup).score >= K.PASS)
            serve();
        bin();
        ware = w;
        size = s;
    }
    // grounds from the hopper the switch picks, as far as cap (the dosing grinder's next dose); fresh grounds on a
    // tamped puck want tamping again
    function grind(dt: real, cap: real): void {
        const k = useDecaf ? "decaf" : "beans";
        if (locked || Svc.Counter.left(k) <= 0)
            return;
        const g = Math.min(cap, grams + K.GRIND * dt);
        if (g <= grams)
            return;
        Svc.Counter.use(k, (g - grams) / K.HOPPER);
        grounds = grams <= 0 || !grounds || grounds === k ? k : "mixed";
        grams = g;
        tamp = -1;
    }
    function lock(): void {
        if (K.dose(grams).shots && tamp >= 0)
            locked = true;
    }
    function knock(): void {
        grams = 0;
        grounds = "";
        tamp = -1;
        locked = false;
        spent = false;
    }
    // one pull makes as many shots as the handle was dosed for, each as good as the weight and the timing
    function pull(g: real): void {
        if (!size || !locked || spent)
            return;
        const n = Math.min(K.dose(grams).shots, 3 - shots.length), q = K.pullQuality(g, grams, tamp, K.sweet(Svc.Counter.st));
        decaf = (!shots.length || decaf) && grounds === "decaf";
        shots = shots.concat(Array(n).fill(q));
        fill = Math.min(1, fill + K.shotOf(ware) * n);
        spent = true;
        if (K.perk(Svc.Counter.st, "knock"))
            knockOut.restart();
    }
    Timer { // the auto knock-out perk: the puck goes by itself a moment after the pull
        id: knockOut
        interval: 700
        onTriggered: if (root.spent)
            root.knock()
    }
    // water or milk into the cup; milk at its heat t and foam f, over ice it goes cold
    function pour(l: string, dt: real, t: real, f: real): void {
        if (!size)
            return;
        const add = Math.min(1 - fill, K.POUR * dt);
        liquid = !liquid || liquid === l ? l : "mixed";
        if (l !== "water" && add > 0) {
            temp = Math.min(ice ? 6 : 100, (temp * milkIn + t * add) / (milkIn + add));
            foam = (foam * milkIn + f * add) / (milkIn + add);
            milkIn += add;
        }
        fill = Math.min(1, fill + K.POUR * dt);
    }
    // a carton straight into the cup, cold and flat
    function pourCarton(m: string, dt: real): void {
        if (!size || fill >= 1)
            return;
        pour(m, dt, 5, 0);
        Svc.Counter.use(m, K.POUR * dt / K.CARTON);
    }
    // a carton into the pitcher: cold milk, stirred into what is there
    function fillPitcher(m: string, dt: real): void {
        const add = Math.min(1.2 - milkAmount, K.POUR * dt); // Pitcher's cap
        if (add <= 0)
            return;
        milk = milkAmount <= 0.005 || milk === m ? m : "mixed";
        milkTemp = (milkTemp * milkAmount + 5 * add) / (milkAmount + add);
        milkFoam = milkFoam * milkAmount / (milkAmount + add);
        milkAmount += add;
        Svc.Counter.use(m, add / K.CARTON);
    }
    // the pitcher into the cup; emptied, it is clean again
    function pourPitcher(dt: real): void {
        if (!size || fill >= 1)
            return;
        pour(milk, dt, milkTemp, milkFoam);
        milkAmount = Math.max(0, milkAmount - K.POUR * dt);
        if (milkAmount <= 0.005)
            emptyPitcher();
    }
    function emptyPitcher(): void {
        milk = "";
        milkAmount = 0;
        milkTemp = 5;
        milkFoam = 0;
    }
    function steam(depth: real, dt: real): void {
        const m = K.steam({ amount: milkAmount, temp: milkTemp, foam: milkFoam }, depth, dt,
            Svc.Counter.level("frother") > 0 && order ? K.aim(order).temp : 0);
        milkTemp = m.temp;
        milkFoam = m.foam;
    }
    // a scoop of ice: it takes up room, and what milk is in goes cold
    function addIce(): void {
        if (!size || ice)
            return;
        ice = true;
        fill = Math.min(1, fill + 0.2);
        if (milkIn > 0)
            temp = Math.min(temp, 6);
    }
    function dunk(kind: string): void {
        if (size)
            tea = kind;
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
        if (result?.tray) {
            bin();
            emptyPitcher();
            part = 0;
        } else if (result?.beans) {
            bin();
            emptyPitcher();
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

                // ring the bell: whoever's order is up answers with a face, and walks out if it was their last
                function serve(): void {
                    const c = root.up;
                    if (!root.size || !c)
                        return;
                    const who = queue.children.find(x => x.modelData?.id === c.id);
                    const at = who ? who.mapToItem(stage, who.width / 2, who.height - 14) : Qt.point(queue.x + 42, queue.y + 136);
                    root.serve();
                    if (root.result)
                        reaction.show(at, root.result, c.kind);
                }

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
                    id: cafeBack
                    width: parent.width
                    height: stage.roomH
                    fromX: ticket.x + ticket.width
                    toX: board.x
                }
                Ticket {
                    id: ticket
                    x: 20
                    width: 280
                    order: root.order
                    cup: root.cup
                    group: root.wants
                    part: root.part
                    made: root.up?.made ?? []
                    vip: root.up?.vip === "catering" && Svc.Time.now.getTime() > root.up.due ? "late" : root.up?.vip ?? ""
                    due: root.up?.due ?? 0
                    onChoose: i => root.part = i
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
                    // one row per guest by id, so a guest coming or going adds or drops one delegate, not all of them
                    property var byId: ({})
                    function sync(): void {
                        const line = Svc.Counter.line, ids = line.map(c => c.id), m = {};
                        for (let i = rows.count - 1; i >= 0; i--)
                            if (!ids.includes(rows.get(i).cid))
                                rows.remove(i);
                        for (const c of line)
                            m[c.id] = c;
                        byId = m; // after the gone ones are out, before new ones come in: every row finds its guest
                        for (let i = 0; i < ids.length; i++) {
                            if (i < rows.count && rows.get(i).cid === ids[i])
                                continue;
                            let j = -1;
                            for (let k = i + 1; k < rows.count && j < 0; k++)
                                if (rows.get(k).cid === ids[i])
                                    j = k;
                            if (j >= 0)
                                rows.move(j, i, 1);
                            else
                                rows.insert(i, { cid: ids[i] });
                        }
                    }
                    Component.onCompleted: sync()
                    Connections {
                        target: Svc.Counter
                        function onLineChanged(): void { queue.sync(); }
                    }
                    ListModel { id: rows }
                    Repeater {
                        model: rows
                        Customer {
                            required property int index
                            required property int cid
                            modelData: queue.byId[cid]
                            z: containsMouse || up ? 1 : -index / 100 // a long line overlaps: the front stays on top
                            up: root.up?.id === modelData.id
                            onClicked: {
                                root.pick = modelData.id;
                                root.part = 0;
                            }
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
                            + (Svc.Counter.fest ? "   ·   coffee festival: double pay" : "")
                    }
                }

                // ---- the props on the counter: glasses, grinder and scale, machine, knock box, jugs, syrups,
                // toppings, the bell; the glass in hand stands among them, on the tray or the counter ----
                Item {
                    id: desk
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: band.top
                    anchors.bottomMargin: 10
                    width: Math.max(props.implicitWidth, backRight.x + backRight.width * backRight.scale + 8) // the back row can run past the props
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
                        if (overBin(dragX, dragY)) { // in the bin: start again
                            held = false;
                            root.cupAt = "tray";
                            root.bin();
                            binCan.tip();
                            return;
                        }
                        root.cupAt = Math.abs(cx - tray.x) < 70 && Math.abs(by - tray.y) < 120 ? "tray"
                            : Qt.point(Math.max(0, Math.min(width - glass.width, dragX)), Math.max(back, Math.min(floor, by)));
                        held = false;
                    }
                    function overBin(x: real, y: real): bool {
                        const b = binCan.mapToItem(desk, 0, 0), cx = x + glass.width / 2, by = y + glass.height;
                        return cx > b.x && cx < b.x + binCan.width && by > b.y - 60 && by < b.y + binCan.artHeight + 20;
                    }
                    function mouthHas(p: point): bool {
                        return glass.visible && !held && p.x > glass.x + glass.mouthL + 4 && p.x < glass.x + glass.mouthR - 4
                            && p.y < glass.y + glass.mouthY && p.y > glass.y + glass.mouthY - 260;
                    }

                    // how to steam, taped to the back of the counter above the cups
                    SteamNote {
                        x: 14
                        y: desk.backY - 108 - height
                    }

                    // ---- the back of the counter, behind the props: the cups that are not glasses, and the tray ----
                    readonly property real backY: floor - 180 // where the back row stands, a little smaller for being further
                    Row {
                        x: 8
                        y: desk.backY - height
                        spacing: 4
                        scale: 0.85
                        transformOrigin: Item.BottomLeft
                        Repeater {
                            model: [["demitasse", "S"], ["cup", "M"]]
                            CupStack {
                                id: rack
                                required property var modelData
                                anchors.bottom: parent.bottom
                                ware: modelData[0]
                                size: modelData[1]
                                picked: root.ware === modelData[0]
                                onPressed: m => {
                                    root.take(modelData[0], modelData[1]);
                                    desk.grab(rack, m.x, m.y, glass.width / 2, glass.height * 0.4);
                                }
                                onPositionChanged: m => {
                                    if (desk.held)
                                        desk.follow(rack, m.x, m.y);
                                }
                                onReleased: desk.drop()
                                onCanceled: desk.drop()
                            }
                        }
                    }
                    Row {
                        id: backRight
                        x: machine.x + machine.width + 14
                        y: desk.backY - height
                        z: desk.lifted?.objectName === "carton" ? 2 : 0 // a carton in hand passes over the glass
                        spacing: 4
                        scale: 0.85
                        transformOrigin: Item.BottomLeft
                        Repeater {
                            model: [["mug", "L"], ["paper", "S"], ["paper", "M"], ["paper", "L"]]
                            CupStack {
                                id: rack2
                                required property var modelData
                                anchors.bottom: parent.bottom
                                ware: modelData[0]
                                size: modelData[1]
                                picked: root.ware === modelData[0] && root.size === modelData[1]
                                onPressed: m => {
                                    root.take(modelData[0], modelData[1]);
                                    desk.grab(rack2, m.x, m.y, glass.width / 2, glass.height * 0.4);
                                }
                                onPositionChanged: m => {
                                    if (desk.held)
                                        desk.follow(rack2, m.x, m.y);
                                }
                                onReleased: desk.drop()
                                onCanceled: desk.drop()
                            }
                        }
                        Tray {
                            anchors.bottom: parent.bottom
                            made: root.up?.made ?? []
                            total: (root.up?.made?.length ?? 0) + root.wants.length
                        }
                        Fridge {
                            anchors.bottom: parent.bottom
                            z: desk.lifted?.objectName === "carton" ? 1 : 0
                            Repeater {
                                model: Svc.Counter.milks
                                Carton {
                                    id: carton
                                    required property string modelData
                                    z: pressed ? 1 : 0
                                    milk: modelData
                                    stock: Svc.Counter.left(modelData)
                                    refill: K.RESTOCK[modelData]
                                    space: desk
                                    into: !pressed ? "" : desk.mouthHas(spout) ? "cup" : pitcher.mouthHas(spout) ? "pitcher" : ""
                                    over: pressed && !out && into !== ""
                                    onPressedChanged: desk.lifted = pressed ? carton : null
                                    onClicked: if (out)
                                        Svc.Counter.restock(modelData)
                                    onFlowing: dt => into === "cup" ? root.pourCarton(modelData, dt) : root.fillPitcher(modelData, dt)
                                }
                            }
                        }
                        IceBucket {
                            anchors.bottom: parent.bottom
                            iced: root.ice
                            onClicked: root.addIce()
                        }
                        TeaBox {
                            anchors.bottom: parent.bottom
                            picked: root.tea
                            onDunk: k => root.dunk(k)
                        }
                        PastryCase {
                            visible: K.perk(Svc.Counter.st, "bakery")
                            anchors.bottom: parent.bottom
                            plated: root.pastry
                            stock: Svc.Counter.left("pastry")
                            refill: K.RESTOCK.pastry
                            onPlate: k => root.plate(k)
                            onRestock: Svc.Counter.restock("pastry")
                        }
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
                                    picked: root.ware === "glass" && root.size === modelData
                                    onPressed: m => {
                                        root.take("glass", modelData);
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
                            doser: Svc.Counter.level("doser") > 0
                            useDecaf: root.useDecaf
                            tamp: root.tamp
                            beansLeft: Svc.Counter.left("beans")
                            decafLeft: Svc.Counter.left("decaf")
                            onGround: (dt, cap) => root.grind(dt, cap)
                            onTamped: l => root.tamp = l
                            onRefill: k => Svc.Counter.restock(k)
                            onFlip: root.useDecaf = !root.useDecaf
                            onLock: root.lock()
                        }
                        Machine {
                            id: machine
                            anchors.bottom: parent.bottom
                            twin: Svc.Counter.owned("machine") > 0
                            geiger: Svc.Counter.level("gauge") > 0
                            arm: Svc.Counter.level("frother") > 0
                            headroom: (stage.height - band.height - 10 - stage.roomH - 14) / desk.scale - height
                            sweet: K.sweet(Svc.Counter.st)
                            steaming: pitcher.steaming
                            locked: root.locked
                            ready: root.size !== "" && root.cupAt === "tray" && !desk.held && root.locked && !root.spent && root.shots.length < 3
                            streamTo: root.cupAt === "tray" && !desk.held ? glass.y + glass.surfaceY - y : trayY
                            hint: !root.size ? "Drag a glass out first" : root.cupAt !== "tray" || desk.held ? "Put the glass under the spout"
                                : !root.locked ? (root.grams > 0 && root.tamp < 0 ? "Tamp the grounds first" : "Grind, weigh, tamp, lock the handle in")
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
                                        model: root.result?.beans || root.result?.tray ? 3 : 0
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
                                        readonly property var r: root.result
                                        leftPadding: r?.beans || r?.tray ? 6 : 0
                                        display: true
                                        font.pixelSize: Theme.size.title
                                        text: !r ? "" : r.tray ? (r.beans ? `+${r.beans.toFixed(1)} beans, ${r.left} more to make` : `On the tray, ${r.left} more to make`)
                                            : !r.beans ? `Not quite (${r.score}): they hand it back`
                                            : r.rave ? `A rave! +${r.beans.toFixed(1)} beans and a café star`
                                            : r.vip === "star" ? `+${r.beans.toFixed(1)} beans and a signed photo`
                                            : r.drinks > 1 ? `+${r.beans.toFixed(1)} beans for ${r.drinks} drinks`
                                            : `+${r.beans.toFixed(1)} beans`
                                    }
                                }
                            }
                        }
                        Pitcher {
                            id: pitcher
                            anchors.bottom: parent.bottom
                            z: pressed ? 1 : 0
                            space: desk
                            milk: root.milk
                            amount: root.milkAmount
                            temp: root.milkTemp
                            foam: root.milkFoam
                            aimTemp: root.order ? K.aim(root.order).temp : K.HOT
                            aimFoam: root.order && K.drinkById[root.order.drink]?.liquid === "milk" && !K.drinkById[root.order.drink].iced ? K.aim(root.order).foam : -1
                            wand: Qt.point(machine.x + (machine.width - machine.artWidth) / 2 + 318, machine.y + 270)
                            over: pressed && amount > 0.005 && desk.mouthHas(spout)
                            onPressedChanged: desk.lifted = pressed ? pitcher : null
                            onSteam: (depth, dt) => root.steam(depth, dt)
                            onFlowing: dt => root.pourPitcher(dt)
                        }
                        KnockBox {
                            anchors.bottom: parent.bottom
                            label: root.spent || root.grams > 0 ? "Knock out" : "Knock box"
                            onClicked: root.knock()
                        }
                        Jug {
                            id: kettle
                            anchors.bottom: parent.bottom
                            z: pressed ? 1 : 0 // in hand it passes over the props after it
                            space: desk
                            over: pressed && desk.mouthHas(spout)
                            onPressedChanged: desk.lifted = pressed ? kettle : null
                            onFlowing: dt => root.pour("water", dt, 0, 0)
                        }
                        Row {
                            id: bottles
                            anchors.bottom: parent.bottom
                            spacing: 8
                            z: desk.lifted?.parent === bottles ? 1 : 0
                            Repeater {
                                model: K.syrups.concat(Svc.Counter.seasonal.map(d => d.syrup)) // the season's bottle too, in its week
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
                            onClicked: stage.serve()
                        }
                        Bin {
                            id: binCan
                            anchors.bottom: parent.bottom
                            label: root.size ? "Tip it out" : "Bin"
                            open: desk.held && desk.overBin(desk.dragX, desk.dragY)
                            onClicked: if (root.size) {
                                root.bin();
                                root.cupAt = "tray";
                                binCan.tip();
                            }
                        }
                    }

                    // the café's cat, up on the worktop now and then; it bats a glass standing on the counter along
                    CounterCat {
                        id: counterCat
                        z: 1
                        width: desk.width
                        height: desk.height
                        active: root.here
                        line: desk.mapFromItem(stage, 0, stage.roomH + 14).y + 40
                        glassThere: glass.visible && root.cupAt !== "tray" && !desk.held
                        glassL: glass.x
                        glassR: glass.x + glass.width
                        glassFoot: glass.y + glass.height
                        onNudged: dir => {
                            Svc.Club.count("cBats", 1);
                            if (root.cupAt !== "tray" && !desk.held)
                                root.cupAt = Qt.point(Math.max(0, Math.min(desk.width - glass.width, root.cupAt.x + dir * 26)), root.cupAt.y);
                        }
                    }

                    // the glass in hand: dragged by itself, out of a stack, under the spout, anywhere on the counter
                    CupView {
                        id: glass
                        z: 1
                        visible: root.size !== ""
                        ware: root.ware
                        size: root.size || "M"
                        shotFill: root.shots.length * K.shotOf(root.ware)
                        liquid: root.liquid
                        fill: root.fill
                        syrup: root.syrup
                        topping: root.topping
                        dust: root.dust
                        ice: root.ice
                        tea: root.tea
                        temp: root.temp
                        foam: root.foam
                        target: root.order?.liquid ? K.aim(root.order).fill : -1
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
                        toY: desk.pourer?.into === "pitcher" ? pitcher.surfaceIn() : glass.y + glass.surfaceY
                    }
                }

                // the face a customer makes at a cup, over its head
                Reaction {
                    id: reaction
                    z: 3
                }
            }
        }
    }
}
