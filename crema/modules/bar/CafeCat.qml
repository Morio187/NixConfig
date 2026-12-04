import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import "CatMoves.js" as M

// The café cat: a caramel cat curled up asleep on top of the right island. Every 12–30 s it does one of
// 64 little things (CatMoves.js) or, more often, one of 63 bigger ones that take it along
// the island on four legs; it stretches when you come back from the lock screen, bats at
// each new ticket, purrs when stroked and boops when clicked. Drawn in code as a rig of parts that a small
// step player moves; its colours stay the same day and night, like the order board's.
Item {
    id: root

    readonly property color fur: "#c08550"
    readonly property color shade: "#94603a"
    readonly property color inner: "#e8b48c"
    readonly property color dark: "#3a271a"

    width: 30
    height: 16

    // ---- the rig; CatMoves.js names each part ----
    property real bx: 0
    property real by: 0
    property real rot: 0
    property real face: 1
    property real sx: 1
    property real sy: 1
    property real hx: 0
    property real hy: 0
    property real hr: 0
    property real earL: 0
    property real earR: 0
    property string eyes: "shut"
    property real look: 0
    property real lookY: 0
    property real mouth: 0
    property real tongue: 0
    // the tongue's tip curls and uncurls while it is out, so it laps instead of sitting there
    property real lap: 0
    SequentialAnimation on lap {
        running: root.tongue > 0.05
        loops: Animation.Infinite
        NumberAnimation { to: 1; duration: 130; easing.type: Easing.InOutSine }
        NumberAnimation { to: 0; duration: 130; easing.type: Easing.InOutSine }
    }
    property real paw: 70
    property real pawO: 0
    property real pawX: 0
    property real pawY: 0
    property real reach: 8
    property real fa: 0
    property real fb: 0
    property real feet: 0
    property real feetO: 1
    property real tailUp: 0
    property real tail: 0
    property real flick: 0
    property real stand: 0
    property real stride: 0
    property bool gallop: false
    property bool free: false // off the rim, hanging below it: the clipper lets it be seen there
    property string poke: ""
    property real pokeR: 0
    // where the bar's things are, in the cat's x (Bar.qml), for the moves that reach for them
    property var spots: ({})
    property string p1: ""
    property real p1x: 0
    property real p1y: 0
    property real p1r: 0
    property real p1s: 1
    property real p1o: 0
    property real p1f: 1
    property string p2: ""
    property real p2x: 0
    property real p2y: 0
    property real p2r: 0
    property real p2s: 1
    property real p2o: 0
    property real p2f: 1

    // how far left it may walk along the island, from Bar.qml
    property real room: 300
    readonly property bool away: Math.abs(bx) > 3

    // how the parts move to the next step's targets
    property int dur: 200
    property var curve: Theme.anim.curve
    property bool linear: false
    component Move: NumberAnimation {
        duration: root.dur
        easing.type: root.linear ? Easing.Linear : Easing.BezierSpline
        easing.bezierCurve: root.curve
    }
    Behavior on bx { Move {} }
    Behavior on by { Move {} }
    Behavior on rot { Move {} }
    Behavior on face { Move {} }
    Behavior on sx { Move {} }
    Behavior on sy { Move {} }
    Behavior on hx { Move {} }
    Behavior on hy { Move {} }
    Behavior on hr { Move {} }
    Behavior on earL { Move {} }
    Behavior on earR { Move {} }
    Behavior on look { Move {} }
    Behavior on lookY { Move {} }
    Behavior on mouth { Move {} }
    Behavior on tongue { Move {} }
    Behavior on paw { Move {} }
    Behavior on pawO { Move {} }
    Behavior on pawX { Move {} }
    Behavior on pawY { Move {} }
    Behavior on reach { Move {} }
    Behavior on fa { Move {} }
    Behavior on fb { Move {} }
    Behavior on feet { Move {} }
    Behavior on feetO { Move {} }
    Behavior on tailUp { Move {} }
    Behavior on tail { Move {} }
    Behavior on flick { Move {} }
    Behavior on stand { Move {} }
    Behavior on stride { Move {} }
    Behavior on p1x { Move {} }
    Behavior on p1y { Move {} }
    Behavior on p1r { Move {} }
    Behavior on p1s { Move {} }
    Behavior on p1o { Move {} }
    Behavior on p1f { Move {} }
    Behavior on pokeR { Move {} }
    Behavior on p2x { Move {} }
    Behavior on p2y { Move {} }
    Behavior on p2r { Move {} }
    Behavior on p2s { Move {} }
    Behavior on p2o { Move {} }
    Behavior on p2f { Move {} }

    // ---- the player ----
    property bool busy: false
    property var steps: []
    property int at: 0
    property var recent: []

    function play(move: var): void {
        stepper.stop();
        settler.stop();
        busy = true;
        steps = typeof move.s === "function" ? move.s(Math.max(60, room), spots) : move.s;
        at = 0;
        next();
    }
    function next(): void {
        if (at >= steps.length) {
            settle();
            return;
        }
        const s = steps[at++];
        dur = Math.min(s.d ?? Theme.anim.normal, Theme.anim.slow);
        linear = s.e === "lin";
        curve = s.e === "in" ? Theme.anim.exit : s.e === "over" ? Theme.anim.overshoot : Theme.anim.curve;
        for (const k in s)
            if (k !== "d" && k !== "h" && k !== "e")
                root[k] = s[k];
        stepper.interval = dur + (s.h ?? 0);
        stepper.restart();
    }
    function settle(): void {
        // out along the island: walk home first
        if (away) {
            steps = [{ d: 200, eyes: "open", p1o: 0, p2o: 0 }].concat(M.go(bx, 0, "trot"));
            at = 0;
            next();
            return;
        }
        dur = Theme.anim.slow;
        linear = false;
        curve = Theme.anim.curve;
        for (const k in M.rest)
            if (k !== "p1" && k !== "p2")
                root[k] = M.rest[k];
        settler.restart();
    }
    Timer {
        id: stepper
        onTriggered: root.next()
    }
    Timer {
        id: settler
        interval: Theme.anim.slow + 20
        onTriggered: {
            root.p1 = "";
            root.p2 = "";
            root.busy = false;
        }
    }

    function stretch(): void {
        if (!petting)
            play(M.special.stretch);
    }
    function bat(): void {
        if (!petting)
            play(M.special.bat);
    }

    // one of the 64 (or, six times in ten, the 63), every 12–30 s; never while locked or in game mode
    Timer {
        interval: 12000 + Math.random() * 18000
        running: !Svc.State.locked && Live.mode !== "game" && !root.busy && !root.petting
        onTriggered: {
            const d = new Date();
            const ctx = { month: d.getMonth(), hour: d.getHours(), music: Players.active?.isPlaying ?? false, weather: Weather.kind, cold: Weather.ok && Weather.temp < 3, day: Weather.day, at: root.spots };
            const pool = (Math.random() < 0.6 ? M.big : M.moves).filter(m => !root.recent.includes(m.n) && (!m.when || m.when(ctx)));
            const m = pool[Math.floor(Math.random() * pool.length)];
            root.recent = root.recent.concat([m.n]).slice(-15);
            interval = 12000 + Math.random() * 18000;
            root.play(m);
        }
    }

    Component.onCompleted: {
        const bad = M.check();
        if (bad.length)
            console.warn("Cat moves:", bad.join("; "));
    }

    Connections {
        target: Svc.State
        function onLockedChanged(): void {
            if (!Svc.State.locked)
                comeBack.restart();
        }
    }
    // after the shutter has risen, so the stretch is seen
    Timer {
        id: comeBack
        interval: Theme.anim.shutter + 200
        onTriggered: root.stretch()
    }
    property int tickets: Notifs.list.length
    onTicketsChanged: {
        if (tickets > seen)
            bat();
        seen = tickets;
    }
    property int seen: tickets

    // ---- petting: stroke it to make it purr, hearts rise; ten seconds of it earns one soft swat ----
    property bool petting: false
    property real petStart: 0
    property int nextHeart: 0

    function pet(on: bool): void {
        if (on === petting)
            return;
        petting = on;
        if (on) {
            stepper.stop();
            settler.stop();
            busy = true;
            petStart = Date.now();
            dur = Theme.anim.normal;
            linear = false;
            curve = Theme.anim.curve;
            eyes = "happy";
            earL = -18;
            earR = 18;
            pawO = 0;
            p1o = 0;
            p2o = 0;
        } else {
            settle();
        }
    }
    function lean(x: real): void {
        dur = Theme.anim.fast;
        hx = Math.max(-1, Math.min(1.5, (x - 8) / 8));
        hr = Math.max(-8, Math.min(8, (x - 12) / 1.5));
    }
    Timer {
        interval: 140
        repeat: true
        running: root.petting
        property bool up
        onTriggered: {
            up = !up;
            root.dur = Theme.anim.fast;
            root.sy = up ? 1.025 : 0.995;
        }
    }
    Timer {
        id: calm
        interval: 900
        onTriggered: root.pet(false)
    }
    Timer {
        id: rubFade
        interval: 400
        onTriggered: root.rub = 0
    }
    Timer {
        id: cooldown
        interval: 4000
    }

    property real lastX: NaN
    property real rub: 0
    property real sinceHeart: 0
    function stroked(x: real): void {
        const dx = isNaN(lastX) ? 0 : Math.abs(x - lastX);
        lastX = x;
        rub += dx;
        rubFade.restart();
        if (!petting && rub > 40 && !cooldown.running)
            pet(true);
        if (!petting)
            return;
        calm.restart();
        lean(x);
        sinceHeart += dx;
        if (sinceHeart > 90) {
            sinceHeart = 0;
            hearts.itemAt(nextHeart).rise();
            nextHeart = (nextHeart + 1) % 3;
        }
        if (Date.now() - petStart > 10000) {
            petting = false;
            calm.stop();
            cooldown.restart();
            rub = 0;
            play(M.special.swat);
        }
    }

    MouseArea {
        enabled: !root.away
        width: root.width
        height: 13
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor

        onPositionChanged: m => root.stroked(m.x)
        onEntered: if (!root.busy) root.eyes = "winkL"
        onExited: {
            root.lastX = NaN;
            if (!root.busy)
                root.eyes = "shut";
        }
        onClicked: if (!root.petting) root.play(M.special.boop)
    }

    // ---- drawing ----

    // a part drawn from up to three path layers: { f: fill, s: stroke, w: stroke width, d: SVG path }
    component Layers: Shape {
        id: layers
        property var l: []
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: layers.l[0]?.f ?? "transparent"
            strokeColor: layers.l[0]?.s ?? "transparent"
            strokeWidth: layers.l[0]?.w || -1
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: layers.l[0]?.d ?? "M0 0" }
        }
        ShapePath {
            fillColor: layers.l[1]?.f ?? "transparent"
            strokeColor: layers.l[1]?.s ?? "transparent"
            strokeWidth: layers.l[1]?.w || -1
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: layers.l[1]?.d ?? "M0 0" }
        }
        ShapePath {
            fillColor: layers.l[2]?.f ?? "transparent"
            strokeColor: layers.l[2]?.s ?? "transparent"
            strokeWidth: layers.l[2]?.w || -1
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: layers.l[2]?.d ?? "M0 0" }
        }
    }
    // a prop, centred on its x, y
    component Prop: Layers {
        property string kind
        width: 1
        height: 1
        transformOrigin: Item.TopLeft
        l: M.propLayers(kind)
        visible: kind !== "" && opacity > 0
    }

    // clips only while it ducks behind the rim (peekaboo), so walks and leaps stay free; wide for the walks
    Item {
        x: -1000
        y: -20
        width: 1100
        height: 36
        clip: root.by > 0.5 && !root.free

        Item {
            x: 1000 + root.bx
            y: 20 + root.by
            width: 30
            height: 16
            transform: [
                Scale { origin.x: 15; origin.y: 16; xScale: root.face },
                Rotation { origin.x: 15; origin.y: 16; angle: root.rot }
            ]

            // a soft shadow where it lies on the glass
            Rectangle {
                x: 5
                y: 14
                width: 23
                height: 3
                radius: 1.5
                color: Theme.c.shadow
                opacity: root.free ? 0 : 0.5
            }

            // the tail, curled round the front; up and swinging when it is about something
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                opacity: 1 - root.tailUp
                ShapePath {
                    strokeColor: root.shade
                    strokeWidth: 2.6
                    fillColor: "transparent"
                    capStyle: ShapePath.RoundCap
                    PathSvg { path: "M26.5 11.5C29.5 15 25 15.6 19 15.6" }
                }
            }
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                opacity: root.tailUp
                visible: opacity > 0
                transform: Rotation { origin.x: 26.5; origin.y: 13; angle: root.tail }
                ShapePath {
                    strokeColor: root.shade
                    strokeWidth: 2.4
                    fillColor: "transparent"
                    capStyle: ShapePath.RoundCap
                    PathSvg { path: "M26.5 13C30 12.5 31 8 29.2 4.5" }
                }
            }

            // legs, when it stands: the far pair in shade behind, the near pair swinging the other way
            Repeater {
                // s: the trot's diagonal pairs; g: the gallop's, front against back
                model: [{ x: 9, c: root.shade, s: -1, g: 1 }, { x: 22.5, c: root.shade, s: 1, g: -1 }, { x: 7, c: root.fur, s: 1, g: 1 }, { x: 20.5, c: root.fur, s: -1, g: -1 }]
                Rectangle {
                    required property var modelData
                    x: modelData.x
                    y: 12.5
                    width: 2.4
                    height: 6.5
                    radius: 1.2
                    color: modelData.c
                    antialiasing: true
                    opacity: root.stand
                    visible: opacity > 0
                    transformOrigin: Item.Top
                    rotation: (root.gallop ? modelData.g : modelData.s) * root.stride
                }
            }

            // the body, from the haunch
            Item {
                anchors.fill: parent
                transform: Scale { origin.x: 27; origin.y: 16; xScale: root.sx; yScale: root.sy }
                Shape {
                    anchors.fill: parent
                    preferredRendererType: Shape.CurveRenderer
                    ShapePath {
                        strokeWidth: -1
                        fillColor: root.fur
                        PathSvg { path: "M5.5 15.8C5 11 8.5 6.4 15.5 6C22.5 5.6 27.6 9 27.6 13.3C27.6 15 26.6 15.8 25 15.8Z" }
                    }
                    // the cel shade on its back and haunch
                    ShapePath {
                        strokeWidth: -1
                        fillColor: root.shade
                        PathSvg { path: "M18.5 15.8C22 14.6 24.6 12 26.1 8.9C27.2 10.2 27.6 11.8 27.6 13.3C27.6 15 26.6 15.8 25 15.8Z" }
                    }
                    // a stripe or two
                    ShapePath {
                        strokeColor: root.shade
                        strokeWidth: 1.2
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: "M15.5 6.4Q16.2 8.2 15.4 9.6M19.4 6.6Q19.9 8.4 19 9.8" }
                    }
                }
            }

            // the tail's tip, along the front; it lifts and thumps
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                opacity: 1 - root.tailUp
                transform: Rotation { origin.x: 19; origin.y: 15.6; angle: root.flick }
                ShapePath {
                    strokeColor: root.shade
                    strokeWidth: 2.6
                    fillColor: "transparent"
                    capStyle: ShapePath.RoundCap
                    PathSvg { path: "M19 15.6H11.5" }
                }
            }

            // front paws, under the chin
            Rectangle {
                x: 4 + root.feet
                y: 13.4 + root.fa
                width: 3.2
                height: 2.6
                radius: 1.3
                color: root.inner
                opacity: root.feetO * (1 - root.stand)
            }
            Rectangle {
                x: 6.6 + root.feet
                y: 13.4 + root.fb
                width: 3.2
                height: 2.6
                radius: 1.3
                color: root.inner
                opacity: root.feetO * (1 - root.stand)
            }

            // the head, resting on its paws
            Item {
                id: head
                x: 1 + root.hx
                y: 3.5 + root.hy
                width: 13
                height: 13
                transform: Rotation { origin.x: 6.5; origin.y: 10; angle: root.hr }

                readonly property var eye: M.eyeLayers(root.eyes, root.look, root.lookY)

                Layers {
                    anchors.fill: parent
                    transform: Rotation { origin.x: 4.2; origin.y: 4.4; angle: root.earL }
                    l: [{ f: root.fur, d: "M2.6 5.2L2.4 0.6L6 3.4Z" }, { f: root.inner, d: "M3.2 4.2L3.1 2L4.9 3.4Z" }]
                }
                Layers {
                    anchors.fill: parent
                    transform: Rotation { origin.x: 9; origin.y: 4.2; angle: root.earR }
                    l: [{ f: root.fur, d: "M7.4 3.2L10.4 0.8L10.6 5Z" }, { f: root.inner, d: "M8.4 3.2L9.8 2.1L9.9 4Z" }]
                }
                // face, muzzle and nose
                Layers {
                    anchors.fill: parent
                    l: [{ f: root.fur, d: M.ell(6.5, 7.3, 4.9, 4.5) }, { f: root.inner, d: M.ell(3.6, 9.4, 2.2, 1.7) }, { f: root.dark, d: M.ell(2.2, 8.7, 0.8, 0.6) }]
                }
                // the mouth when it opens, and the tongue
                Layers {
                    anchors.fill: parent
                    visible: root.mouth > 0.01 || root.tongue > 0.01
                    l: [{ f: root.dark, d: M.ell(3, 10.5, 0.85 * root.mouth, 1.05 * root.mouth) }, { f: Qt.rgba(0.9, 0.48, 0.48, Math.min(1, root.tongue * 4)), d: M.tongueD(root.tongue, root.lap) }]
                }
                // eyes: lines, a gold iris at night, pupils, a shine when wide
                Layers {
                    anchors.fill: parent
                    l: [{ s: root.dark, w: 1, d: head.eye.line }, { f: "#d9a63a", d: head.eye.iris }, { f: root.dark, d: head.eye.pupil }]
                }
                Layers {
                    anchors.fill: parent
                    l: [{ f: "#ffffff", d: head.eye.shine }]
                }
            }

            // the raised paw: it hangs from the shoulder and swipes, licks, washes
            Rectangle {
                x: 4 + root.pawX
                y: 11 + root.pawY
                width: 3.2
                height: root.reach
                radius: 1.6
                color: root.inner
                border.width: 0.7
                border.color: root.dark
                antialiasing: true
                opacity: root.pawO
                visible: opacity > 0
                rotation: root.paw
                transformOrigin: Item.Top
            }
        }
    }

    Prop {
        kind: root.p1
        x: root.p1x
        y: root.p1y
        rotation: root.p1r
        scale: root.p1s
        opacity: root.p1o
        transform: Scale { xScale: root.p1f }
    }
    Prop {
        kind: root.p2
        x: root.p2x
        y: root.p2y
        rotation: root.p2r
        scale: root.p2s
        opacity: root.p2o
        transform: Scale { xScale: root.p2f }
    }

    // hearts while it is stroked, each with its own rise
    Repeater {
        id: hearts
        model: 3
        Prop {
            id: h
            kind: "heart"
            opacity: 0
            function rise(): void {
                x = 3 + Math.random() * 4;
                rising.restart();
            }
            SequentialAnimation {
                id: rising
                ParallelAnimation {
                    Anim { target: h; property: "y"; from: 9; to: 5; duration: Theme.anim.slow }
                    Anim { target: h; property: "opacity"; from: 0; to: 1; duration: Theme.anim.fast }
                    Anim { target: h; property: "scale"; from: 0.5; to: 0.9; duration: Theme.anim.slow; easing.bezierCurve: Theme.anim.overshoot }
                }
                PauseAnimation { duration: 200 }
                ParallelAnimation {
                    Anim { target: h; property: "y"; to: 2; duration: Theme.anim.slow }
                    Anim { target: h; property: "opacity"; to: 0; duration: Theme.anim.slow; easing.bezierCurve: Theme.anim.exit }
                }
            }
        }
    }
}
