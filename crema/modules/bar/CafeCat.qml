import QtQuick
import QtQuick.Shapes
import QtQuick.Effects
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import "CatMoves.js" as M
import "Skins.js" as S
import Quickshell.Services.UPower

// The café cat: a caramel cat curled up asleep on top of the right island. Every 12–30 s it does one of
// 64 little things (CatMoves.js) or, more often, one of 63 bigger ones that take it along
// the island on four legs; it stretches when you come back from the lock screen, bats at
// each new ticket, purrs when stroked and boops when clicked. Drawn in code as a rig of parts that a small
// step player moves; its colours stay the same day and night, like the order board's.
// It wears the skin picked in the wardrobe (Skins.js, Wardrobe.qml); a skin with tricks of its own does
// them now and then. The wardrobe draws more of them: alive off for no moves, fx off for no sparkle,
// silhouette for a skin not yet won.
Item {
    id: root

    property string skinId: Wardrobe.equipped
    property bool alive: true
    property bool fx: true
    property bool awake: !Svc.State.locked && !Svc.State.dark // no one sees it then: its loops rest
    property string silhouette: ""
    property bool shiny: skinId === Wardrobe.equipped && Wardrobe.equippedShiny
    property bool club: false // the bar's own cat: its pets count, and it does the club's moves (Club.qml)
    property bool atBar: true // off the bar (the cat's place) it skips the moves that need the bar (M.barOnly)
    property bool rimmed: false // the bar's own cats, just left of the clock: a long tail folds rather than reach past it (M.tailP's room)
    property bool roaming: false // out on the window tops (WindowWalk.qml): stroked where it stands, and the trip waits for it
    property var paused: null // the rest of the trip, kept while it is stroked
    property bool stay: false // stops where a move ends instead of walking home (the cat's place moves its home there)
    property var acc: skinId === Wardrobe.equipped ? Wardrobe.wearing : ({}) // accessories, over the skin
    property real px: 8 // texture pixels per unit for what is drawn through a layer (a puddle's reflection, a fog's fade): sharp up to 8x
    readonly property var pud: [15 - 1.5 * sit, trunk.floor + 1.1, 14.5 - 3 * sit, 2.4] // a puddle skin's puddle: centre, radii (M.puddleD)
    readonly property real refl: 0.18 // how squashed its reflection lies in it
    readonly property var lk: silhouette ? S.shadow(S.look(skinId), silhouette) : S.dress(S.look(skinId, shiny), acc)
    // a still picture holds its look's own still pose (Skins.js still: a lucky cat sits beckoning) where a live cat rests
    property bool still: !alive
    readonly property var restPose: still && lk.still ? Object.assign({}, M.rest, lk.still) : M.rest
    onRestPoseChanged: if (still && !busy) hold()
    function hold(): void {
        dur = 0;
        for (const k in restPose)
            root[k] = restPose[k];
    }

    // the rainbow skin's fur turns round the colour wheel a step at a time
    property real hue: 0
    Behavior on hue { NumberAnimation { duration: Theme.anim.slow } }
    Timer {
        running: root.lk.fx.hue && root.fx && root.awake && root.visible
        interval: 1400
        repeat: true
        onTriggered: root.hue += 0.07
    }
    readonly property color fur: lk.fx.hue ? Qt.hsla(hue % 1, 0.6, 0.66, 1) : lk.fur
    readonly property color shade: lk.fx.hue ? Qt.hsla((hue + 0.06) % 1, 0.5, 0.5, 1) : lk.shade
    readonly property color inner: lk.inner
    readonly property color dark: lk.dark
    readonly property color light: silhouette ? fur : Qt.tint(fur, fur.hslLightness < 0.15 ? "#58a8b8d4" : fur.hslLightness < 0.3 ? "#40a8b8d4" : "#38fff6ec") // the lit top of its back; on a dark coat a cool sheen
    // a pale creature's coat is edged a little darker round the trunk, the skull, the ears, the legs and the tail, so it reads on the
    // light ground as on the dark (a house cat's only on latte, where a white cat would sink into the ground)
    // a look's rim (Skins.js): a light edge round its dark parts, so a dark coat holds on a dark ground
    readonly property var hem: plan.body.hem ? M.hemD(trunk, plan.body.hem) : ({ d: "M0 0", edge: "M0 0" })
    readonly property var rimC: Theme.dark && lk.rimDark ? lk.rimDark : lk.rim // a look's rim, lighter on a dark ground if it has one there
    readonly property color edge: !silhouette && rimC && fur.hslLightness < 0.3 ? rimC : !silhouette && (plan !== M.CAT || !Theme.dark) && fur.hslLightness > 0.78 ? Qt.darker(shade, Theme.dark ? 1.4 : 1.6) : !silhouette && !Theme.dark && lk.rimLight ? lk.rimLight : "transparent"
    readonly property color earEdge: !silhouette && rimC && tint(lk.ear.c).hslLightness < 0.3 ? rimC : edge.a > 0 && tint(lk.ear.c).hslLightness > 0.78 ? edge : "transparent" // a dark ear on a pale coat keeps its own edge
    // the skin's own colours, with its fur and shade following the rainbow's
    function tint(c: string): color {
        return c === lk.fur ? fur : c === lk.shade ? shade : c;
    }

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
    // the tongue laps: flat going out, its tip scooping up on the way back in (curl), and while it stays out
    // it sways slowly (sway), so it is never a stiff pink tab
    property real curl: 0
    property real tongueWas: 0
    onTongueChanged: {
        const back = tongue < tongueWas - 0.001, out = tongue > tongueWas + 0.001;
        tongueWas = tongue;
        if (back)
            curl = 1;
        else if (out)
            curl = 0;
    }
    Behavior on curl { NumberAnimation { duration: 90; easing.type: Easing.OutSine } }
    property real sway: 0
    SequentialAnimation on sway {
        running: root.tongue > 0.05 && !Prefs.still
        loops: Animation.Infinite
        NumberAnimation { to: 1; duration: 260; easing.type: Easing.InOutSine }
        NumberAnimation { to: 0; duration: 260; easing.type: Easing.InOutSine }
        onRunningChanged: if (!running) root.sway = 0
    }
    readonly property real lap: Math.min(1, curl + 0.45 * sway)
    property real paw: 70
    property real pawO: 0
    property real pawX: 0
    property real pawY: 0
    property real pawUp: 0
    property real reach: 8
    property real pads: 0
    property real fa: 0
    property real fb: 0
    property real feet: 0
    property real feetO: 1
    property real tailUp: 0
    property real tail: 0
    property real flick: 0
    property real stand: 0
    property real bow: 0 // the spine: 1 the chest down and the rump up, -1 the chest up and the rump down
    property real arch: 0 // humped up, or hollow below 0
    property real crouch: 0 // sunk between its shoulders on bent legs
    property real ring: 0 // lying curled into a ring, nose to tail
    property real side: 0 // flopped on its side, belly and legs to you
    property real sit: 0 // sat up on its folded hind legs, the front legs straight down
    property real scratch: 0 // the near hind leg brought up behind its ear (0 the foot on the floor, 1 at the ear)
    property real stride: 0
    property real wing: 0 // a winged skin's wings, swung up and down
    property bool gallop: false
    // procedural walk: the feet step by the distance covered, so the paws stay planted at any speed
    property real gait: 0
    property real gaitLen: 7
    Behavior on gait { Move {} }
    readonly property real phase: -bx * face * Math.PI / (gaitLen * M.stepK(plan)) // drawn at its plan's size, on its legs, a step covers that much more or less of the bar
    property real strideWas: 0
    property int strideDir: 0
    property real strideAmp: 1
    onStrideChanged: {
        if (stride !== strideWas)
            strideDir = stride > strideWas ? 1 : -1;
        strideWas = stride;
        strideAmp = Math.max(stand > 0.5 ? strideAmp : 1, Math.abs(stride));
    }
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
    property var curve: pose
    property bool linear: false
    // a body eases in and out of a pose (a UI curve snaps there and drifts); a stepped world keeps its steps
    readonly property var pose: Theme.world?.steps ? Theme.anim.curve : [0.42, 0, 0.2, 1, 1, 1]
    // Named exception (DESIGN.md, Motion): a step may take up to 910 ms, so a stretch or a yawn builds; Less motion still snaps it
    readonly property int longest: Theme.anim.slow * 3.25
    component Move: NumberAnimation {
        property real lag: 1 // the ears and the tail trail the body, the head a little: follow-through
        duration: root.dur * lag
        easing.type: root.linear ? Easing.Linear : Easing.BezierSpline
        easing.bezierCurve: root.curve
    }
    Behavior on bx { Move {} }
    Behavior on by { Move {} }
    Behavior on rot { Move {} }
    Behavior on face {
        SequentialAnimation {
            PauseAnimation { duration: root.dur / 2 }
            PropertyAction {}
        }
    }
    Behavior on sx { Move {} }
    Behavior on sy { Move {} }
    Behavior on hx { Move { lag: 1.12 } }
    Behavior on hy { Move { lag: 1.12 } }
    Behavior on hr { Move { lag: 1.12 } }
    Behavior on earL { Move { lag: 1.35 } }
    Behavior on earR { Move { lag: 1.35 } }
    Behavior on look { Move {} }
    Behavior on lookY { Move {} }
    Behavior on mouth { Move {} }
    Behavior on tongue { Move {} }
    Behavior on paw { Move {} }
    Behavior on pawO { Move {} }
    Behavior on pawX { Move {} }
    Behavior on pawY { Move {} }
    Behavior on pawUp { Move {} }
    Behavior on reach { Move {} }
    Behavior on pads { Move {} }
    Behavior on fa { Move {} }
    Behavior on fb { Move {} }
    Behavior on feet { Move {} }
    Behavior on feetO { Move {} }
    Behavior on tailUp { Move { lag: 1.3 } }
    Behavior on tail { Move { lag: 1.45 } }
    Behavior on flick { Move { lag: 1.45 } }
    Behavior on stand { Move {} }
    Behavior on bow { Move {} }
    Behavior on arch { Move {} }
    Behavior on crouch { Move {} }
    Behavior on ring { Move {} }
    Behavior on side { Move {} }
    Behavior on sit { Move {} }
    Behavior on scratch { Move {} }
    Behavior on stride { Move {} }
    Behavior on wing { Move {} }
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
    readonly property var pawPose: ["paw", "pawX", "pawY", "reach", "pads", "pawUp"] // the raised paw goes back once it has faded, or it swings out as it goes
    property int pre: -1 // the step a front-first (or chest-first) step was already played for
    property var recent: []

    function play(move: var): void {
        stepper.stop();
        settler.stop();
        busy = true;
        steps = typeof move.s === "function" ? move.s(Math.max(60, room), spots) : move.s;
        if (ring > 0.5 && !move.lies)
            steps = [M.wake].concat(steps);
        at = 0;
        pre = -1;
        next();
    }
    function next(): void {
        if (at >= steps.length) {
            settle();
            return;
        }
        const s = steps[at++];
        // every move, the skins' and the themes' too: standing up goes front first and lying down chest first
        // (a step played once before the one asked for, then that one)
        if (pre !== at && s.bow === undefined && s.rot === undefined && s.stand !== undefined && Math.abs(s.stand - stand) > 0.5) {
            pre = at;
            at--;
            const up = s.stand > stand;
            dur = Math.max(110, Math.min(220, (s.d ?? Theme.anim.normal) * 0.6));
            linear = false;
            curve = root.pose;
            stand = up ? 0.5 : stand;
            bow = up ? -0.45 : 0.6; // the spine bends: one end goes before the other
            hy = hy + (up ? -0.5 : 0.4);
            stepper.interval = dur;
            stepper.restart();
            return;
        }
        // and a body has weight: a big change of its shape or tilt takes half as long again (ears, eyes and paws keep their snap)
        // a move's tilt is written for face 1 (head on the left, a positive turn lifts it): facing right it turns the
        // other way, or a cat that started a move facing right stood up rump first
        const tilt = s.rot === undefined ? undefined : s.rotAbs ? s.rot : s.rot * (s.face ?? face); // rotAbs: worked out for its facing already
        const heavy = !s.e && ((s.sx !== undefined && Math.abs(s.sx - sx) > 0.1) || (s.sy !== undefined && Math.abs(s.sy - sy) > 0.1) || (tilt !== undefined && Math.abs(tilt - rot) > 12));
        dur = Math.min((s.d ?? Theme.anim.normal) * (heavy && (s.d ?? 200) >= 120 ? 1.5 : 1), root.longest);
        linear = s.e === "lin";
        curve = s.e === "in" ? Theme.anim.exit : s.e === "over" ? Theme.anim.overshoot : root.pose;
        if (pre === at)
            bow = 0;
        for (const k in s)
            if (k !== "d" && k !== "h" && k !== "e" && k !== "rotAbs")
                root[k] = k === "rot" ? tilt : s[k];
        stepper.interval = dur + (s.h ?? 0) * (0.85 + Math.random() * 0.3); // no two holds alike
        stepper.restart();
    }
    function settle(): void {
        // stroked out on the windows: back on its feet and on with the trip
        if (paused) {
            steps = [{ d: 200, eyes: "open", earL: 0, earR: 0, hx: 0, hr: 0, sy: 1 }].concat(paused);
            paused = null;
            at = 0;
            pre = -1;
            next();
            return;
        }
        // out along the island: walk home first
        if (away && !roaming && !stay) {
            steps = [{ d: 200, eyes: "open", p1o: 0, p2o: 0 }].concat(M.go(bx, 0, "trot"));
            at = 0;
            pre = -1;
            next();
            return;
        }
        // still on its feet: it lies down the way a cat does, front first (the chest drops, the rump still up), then the rump
        if (stand > 0.5 && !stay) {
            steps = (face < 0 ? [{ d: 220, face: 1, stride: 0, gait: 0 }] : []).concat([{ d: 280, bow: 0.7, arch: 0, crouch: 0, hy: 0.4, stride: 0, gait: 0, tail: 0 }, { d: 340, stand: 0, bow: 0, rot: 0, by: 0, hy: 0, tailUp: 0, sy: 0.97 }, { d: 260, sy: 1, h: 120 }]);
            at = 0;
            pre = -1;
            next();
            return;
        }
        dur = Theme.anim.slow;
        linear = false;
        curve = root.pose;
        for (const k in restPose)
            if (k !== "p1" && k !== "p2" && !pawPose.includes(k) && !(stay && (k === "bx" || k === "face")))
                root[k] = restPose[k];
        if (alive)
            for (const k in asleep)
                root[k] = asleep[k];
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
            for (const k of root.pawPose)
                root[k] = root.restPose[k];
            root.busy = false;
        }
    }

    function stretch(): void {
        if (!petting && alive && !roaming)
            play(M.special.stretch);
    }
    // says hello to a visitor, when it is free to: true if it did
    function greet(): bool {
        if (petting || !alive || roaming || busy || away)
            return false;
        play(M.special.greet);
        return true;
    }
    function bat(): void {
        if (!petting && alive && !roaming)
            play(M.special.bat);
    }

    // one of the 64 (or, six times in ten, the 63), every 12–30 s; never while locked or in game mode.
    // A skin with tricks of its own does one of them about one time in three (its big one too, once the cat is level 100).
    // The bar's own cat also does its club moves: a set's reward about one time in eight, a mood one in seven, a learnt trick one in eight.
    Timer {
        interval: 12000 + Math.random() * 18000
        running: root.alive && root.awake && Live.mode !== "game" && !root.busy && !root.petting
        onTriggered: {
            const d = new Date();
            const ctx = { month: d.getMonth(), hour: d.getHours(), music: Players.active?.isPlaying ?? false, weather: Weather.kind, cold: Weather.ok && Weather.temp < 3, day: Weather.day, at: root.spots,
                hot: Weather.ok && Weather.temp > 28, moon: M.fullMoon(d),
                flat: UPower.displayDevice.isPresent && UPower.displayDevice.percentage < 0.1 && UPower.displayDevice.state !== UPowerDeviceState.Charging,
                charging: UPower.displayDevice.state === UPowerDeviceState.Charging };
            const fresh = m => m && !root.recent.includes(m.n) && root.fits(m);
            const named = n => M.extra[n] ?? M.moves.find(m => m.n === n);
            const big = root.club && Club.catLevel >= 100 && root.lk.bigMove ? [root.lk.bigMove] : []; // a skin's big move, from cat level 100
            const own = root.lk.moves.concat(big).map(n => M.extra[n]).filter(fresh);
            // the club's: tricks learnt by level and the ones the bar furniture out and the café theme teach,
            // moods, and the rewards of the sets turned on
            const learnt = root.club ? Club.learnt.concat(Club.props.map(f => f.m), [Theme.cafe?.idle]).filter(m => m).map(named).filter(fresh) : [];
            const moody = !root.club ? [] : M.mood[Club.mood < 40 ? "low" : Club.mood >= 65 ? "high" : ""]?.map(named).filter(fresh) ?? [];
            const gifts = root.club ? Club.rewards.map(r => r.m ? M.extra[r.m] : { n: "reward " + r.t + " " + r.p, s: M.reward(r) }).filter(fresh) : [];
            const now = M.moments.filter(m => fresh(m) && m.when(ctx)); // the weather, the moon, the battery: one draw in four
            const x = Math.random();
            const pool = M.calms(ctx) ? M.calm.filter(m => !m.when || m.when(ctx)) : now.length && Math.random() < 0.25 ? now : x < 0.3 && own.length ? own : x >= 0.3 && x < 0.42 && gifts.length ? gifts
                : x >= 0.42 && x < 0.57 && moody.length ? moody : x >= 0.57 && x < 0.69 && learnt.length ? learnt
                : (Math.random() < 0.6 ? M.big : M.moves).filter(m => fresh(m) && (!m.when || m.when(ctx)));
            const m = pool[Math.floor(Math.random() * pool.length)];
            root.recent = root.recent.concat([m.n]).slice(-15);
            if (root.club && m.n === "full-moon zoomies")
                Club.count("moonZoomies", 1, true);
            interval = 12000 + Math.random() * 18000;
            root.play(m);
        }
    }

    Component.onCompleted: {
        if (!alive) {
            if (still && lk.still)
                hold();
            return;
        }
        const bad = M.check();
        if (bad.length)
            console.warn("Cat moves:", bad.join("; "));
        for (const k in asleep)
            root[k] = asleep[k];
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
    // the charger went in: it looks up and purrs
    Connections {
        target: UPower
        enabled: root.alive
        function onOnBatteryChanged(): void {
            if (!UPower.onBattery && root.awake && Live.mode !== "game" && !root.busy && !root.petting && !root.roaming)
                root.play(M.special.plug);
        }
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
        if (on && club)
            Club.pet();
        if (on && roaming && !paused)
            paused = steps.slice(at);
        if (on) {
            stepper.stop();
            settler.stop();
            busy = true;
            petStart = Date.now();
            dur = Theme.anim.normal;
            linear = false;
            curve = Theme.anim.curve;
            eyes = "happy";
            earL = -5; // relaxed ears, a little out; flat out sideways would read as annoyed
            earR = 5;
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
        hy = x < 13 ? -0.6 : 0; // stroked on the head it pushes up into the hand
    }
    // stroked, it breathes slow and deep, content (a purr itself is too fast to see)
    Timer {
        interval: 700
        repeat: true
        triggeredOnStart: true
        running: root.petting
        property bool up
        onTriggered: {
            up = !up;
            Svc.Sounds.play("purr"); // its gap keeps one purr going while the stroking lasts
            interval = up ? 700 : 950;
            root.dur = interval;
            root.linear = false;
            root.curve = root.pose;
            root.sy = up ? 1.035 : 1;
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

    signal wardrobe // right-clicked: the bar opens the wardrobe

    // the cursor's x over the bar, in the cat's x (NaN off the bar): an idle cat opens its eyes and follows it
    property real watch: NaN
    // it notices a moment late (150–350 ms) and keeps looking a moment after the pointer has gone (0.4–0.9 s);
    // once it is looking it follows at once
    onWatchChanged: {
        if (busy || petting || pat.containsMouse || !alive)
            return;
        if (isNaN(watch) || eyes === "shut") {
            notice.interval = isNaN(watch) ? 400 + Math.random() * 500 : 150 + Math.random() * 200;
            if (!notice.running)
                notice.restart();
            return;
        }
        react();
    }
    Timer {
        id: notice
        onTriggered: if (!root.busy && !root.petting && !pat.containsMouse && root.alive) root.react()
    }
    function react() {
        dur = Theme.anim.normal;
        linear = false;
        curve = root.pose;
        eyes = isNaN(watch) ? "shut" : "open";
        look = isNaN(watch) ? 0 : Math.max(-1, Math.min(1, (watch - width / 2) / 120));
        // the head turns a little after the eyes (its lag), and the ears point the same way
        hr = isNaN(watch) ? 0 : look * -10;
        hx = isNaN(watch) ? 0 : look * -0.5;
        hy = isNaN(watch) ? 0 : -0.5;
        earL = isNaN(watch) ? 0 : look * 6;
        earR = isNaN(watch) ? 0 : look * 6;
    }
    // watching, it blinks now and then, as a cat does
    Timer {
        interval: 3000
        repeat: true
        running: root.alive && root.awake && !root.busy && !root.petting && !isNaN(root.watch) && root.eyes === "open"
        onTriggered: {
            interval = 2500 + Math.random() * 4000;
            const r = Math.random();
            root.linear = false;
            root.curve = root.pose;
            if (r < 0.55) { // a blink
                root.eyes = "shut";
                unblink.interval = 110;
            } else if (r < 0.7) { // the slow blink, a cat's smile: half shut, shut, and slowly open
                root.dur = 260;
                root.eyes = "half";
                unblink.interval = 520;
            } else if (r < 0.87) { // one ear swivels back to a sound behind it
                root.dur = 90;
                if (Math.random() < 0.5)
                    root.earL = -24;
                else
                    root.earR = 24;
                unblink.interval = 700 + Math.random() * 600;
            } else { // the tail's tip flicks
                root.dur = 180;
                root.flick = 14;
                unblink.interval = 260;
            }
            unblink.restart();
        }
    }
    Timer {
        id: unblink
        onTriggered: {
            if (root.busy || root.petting || isNaN(root.watch))
                return;
            root.dur = root.eyes === "half" ? 420 : 200;
            root.eyes = "open";
            const l = Math.max(-1, Math.min(1, (root.watch - root.width / 2) / 120));
            root.earL = l * 6;
            root.earR = l * 6;
            root.flick = 0;
        }
    }

    // double-clicked: its signature move (a skin's big one from level 100, else its own first, else zoomies), once a minute
    readonly property var signature: [club && Club.catLevel >= 100 && lk.bigMove ? M.extra[lk.bigMove] : null, M.extra[lk.moves[0]]].find(m => m && fits(m)) ?? M.moves.find(m => m.n === "zoomies")
    function fits(m: var): bool {
        return atBar || !M.barOnly.includes(m.n);
    }
    property real lastSignature: 0

    MouseArea {
        id: pat
        enabled: (!root.away || root.roaming) && root.alive
        x: root.roaming ? root.bx : 0
        y: root.roaming ? root.by : 0
        width: root.width
        height: 13
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor
        acceptedButtons: Qt.LeftButton | Qt.RightButton

        onPositionChanged: m => root.stroked(m.x)
        onEntered: if (!root.busy) root.eyes = "winkL"
        onExited: {
            root.lastX = NaN;
            if (!root.busy)
                root.eyes = "shut";
        }
        onClicked: m => {
            if (m.button === Qt.RightButton)
                root.wardrobe();
            else if (!root.petting && !root.roaming)
                root.play(M.special.boop);
        }
        onDoubleClicked: m => {
            if (m.button !== Qt.LeftButton || root.petting || root.roaming || Date.now() - root.lastSignature < 60000)
                return;
            root.lastSignature = Date.now();
            root.play(root.signature);
        }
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

    // how far its face is turned from you toward where it goes (M.yawD): further on its feet, back toward you as it looks round;
    // a snout already turns a face, so a long one turns less on top (else its features crowd forward, one cheek left huge)
    // (the nose and mouth keep the whole turn, turn: M.tipD)
    readonly property real turn: Math.max(-12, Math.min(30, 10 + 10 * Math.max(stand, sit) - 14 * look))
    readonly property real yaw: turn * (1 - 0.6 * plan.head.muzzle)
    readonly property string tailKind: lk.tail.n > 1 ? "fan" : lk.tail.k
    // what kind of animal it is drawn as (CatMoves.js planOf; Skins.js plans): the house cat unless the look says
    readonly property var plan: M.planOf(lk.plan)
    // a build with its own trunk (CatMoves.js shapes): no neck, no shade crescent behind the cheek, its belly shade and back light soft
    // (not painted stripes) and gone sitting up, where they would fold it
    readonly property bool shaped: plan.body.shape !== ""
    readonly property bool shins: shaped && !!M.shapes[plan.body.shape].shins // and its legs show from the elbow and knee down
    readonly property var neck: M.neckOf(plan)
    // on the rim, how far right a plan's tail may reach (the clock's line, back through the plan's size and the tail's width)
    readonly property real tailRoom: rimmed && plan !== M.CAT ? 16 + 14.3 / plan.size - 0.62 * lk.tail.w : 0
    // the face through its plan: the muzzle drawn out (M.snoutD), then turned three-quarters (yaw)
    function faceD(d: string): string {
        return M.yawD(M.snoutD(d, plan.head.muzzle), yaw);
    }
    // the body's lines for this pose (CatMoves.js): the trunk and the tail change with the pose, the legs with the walk too
    readonly property bool waves: shaped && !!M.shapes[plan.body.shape].wave // a wyrm's walking hump (and only then does the trunk follow the stride)
    readonly property var trunk: M.trunk(stand, sit, bow, arch, crouch, sx, sy, ring, side, plan, waves ? phase : 0, waves ? gait : 0)
    readonly property var legs: [0, 1, 2, 3].map(i => M.legJ(trunk, i, { phase, gait, gaitLen, stride, gallop, dir: strideDir, amp: strideAmp }, feet, i ? fb : fa))
    readonly property real low: plan.tail.carry === "plume" || plan.tail.carry === "flat" || plan.tail.carry === "serpent" || plan.tail.flipper || plan.tail.fin > 0 ? 0 : (1 - Math.max(tailUp, trunk.sh)) * (1 - sit) + (M.wraps(plan) || plan.tail.carry === "sickle" ? sit : 0) // 1: the tail lies round the front (a hung tail sitting, round the feet; an axolotl's never)
    readonly property real tailCurl: M.curlW(plan, tailUp, trunk.sh, sit) // a husky's tail curled over its back lies on the near flank, all of it
    readonly property color pawC: Qt.color(lk.sock).a > 0 ? lk.sock : lk.paw
    // the head hangs on the neck: where a point of its own 13 x 13 is on the body
    readonly property var headAt: {
        const p = M.headAt(trunk);
        return [p[0] + hx, p[1] + hy - 0.22 * breathAmp * breath];
    }
    function onHead(x: real, y: real): var {
        const p = M.turn([x, y], [6.5, 10], hr);
        return [headAt[0] + p[0] * plan.head.k, headAt[1] + p[1] * plan.head.k];
    }
    // a skin with dark eyes gets its iris round a dark pupil; a bright-eyed one keeps its colour as the iris
    readonly property bool darkEyed: Qt.color(lk.eye).hslLightness < 0.3
    readonly property color irisC: darkEyed ? lk.iris : lk.eye
    // a dark eye's lines (squint, shut, happy) on a dark face: the look's rim, or the fur lightened, so they read on both grounds
    readonly property color eyeLine: !silhouette && fur.hslLightness < 0.3 && Qt.color(lk.eye).hslLightness < 0.45 ? (rimC ? rimC : Qt.tint(fur, Qt.rgba(0.91, 0.86, 0.8, 0.6))) : lk.eye
    readonly property color pupilC: darkEyed || silhouette ? lk.eye : dark
    // a lynx's ear tufts, one per ear
    readonly property var tufts: lk.ear.x === "M0 0" ? [] : lk.ear.x.split("M").filter(s => s.trim()).map(s => "M" + s)
    readonly property color tuftRim: rimC && dark.hslLightness < 0.3 ? rimC : "transparent" // dark tufts hold on a dark ground (a look's rim)

    // a glitching skin skips sideways and flickers now and then; a floating one bobs
    property real jx: 0
    property real flickO: 1
    Timer {
        running: root.lk.fx.glitch && root.fx && root.awake && root.visible
        interval: 2600 + Math.random() * 3000
        repeat: true
        onTriggered: {
            interval = 2600 + Math.random() * 3000;
            glitch.restart();
        }
    }
    SequentialAnimation {
        id: glitch
        PropertyAction { target: root; property: "jx"; value: 1.2 }
        PropertyAction { target: root; property: "flickO"; value: 0.35 }
        PauseAnimation { duration: Theme.anim.tap }
        PropertyAction { target: root; property: "jx"; value: -0.8 }
        PropertyAction { target: root; property: "flickO"; value: 0.8 }
        PauseAnimation { duration: Theme.anim.tap }
        PropertyAction { target: root; property: "jx"; value: 0 }
        PropertyAction { target: root; property: "flickO"; value: 1 }
    }
    // asleep at rest it breathes: a slow rise of the back, the head riding on it (owner's call: it costs a redraw while it runs)
    readonly property var asleep: M.asleepFor(lk.marks) // curled up, its head as low as what it wears allows
    onAsleepChanged: if (alive && ring > 0.5 && !busy && !petting) for (const k in asleep) root[k] = asleep[k]; // gear put on in its sleep lifts the head at once
    readonly property var lying: ring > 0.5 ? asleep : M.rest // the pose its twitches go back to
    readonly property bool sleeping: alive && awake && visible && !busy && !petting && eyes === "shut" && !away && !Prefs.still
    property real breath: 0
    readonly property bool watching: alive && awake && visible && !busy && !petting && !isNaN(watch) && !away && !Prefs.still
    readonly property real breathAmp: watching ? 0.5 : 1
    // asleep it breathes slow and deep; awake and watching, quicker and shallower. Stepped 15 times a second, not
    // animated: the breath moves the cat by about half a pixel, so 15 steps look the same as 60 and the bar is
    // redrawn a quarter as often (the breath ran all the time the cat slept: 8.6 % of a core at idle before)
    property real breathAt: 0
    Timer {
        interval: 66
        repeat: true
        running: root.sleeping || root.watching
        onRunningChanged: if (!running) { root.breath = 0; root.breathAt = 0; }
        onTriggered: {
            const up = root.watching ? 900 : 1500, down = root.watching ? 1100 : 1900, rest = root.watching ? 300 : 700;
            const t = (root.breathAt + interval) % (up + down + rest);
            root.breathAt = t;
            root.breath = t < up ? (1 - Math.cos(Math.PI * t / up)) / 2 : t < up + down ? (1 + Math.cos(Math.PI * (t - up) / down)) / 2 : 0;
        }
    }
    // and it is never quite still: an ear twitches (sometimes twice), the tail's tip lifts, the head shifts on its paws
    Timer {
        interval: 5000
        repeat: true
        running: root.sleeping
        onTriggered: {
            interval = 3500 + Math.random() * 8000;
            const r = Math.random(), left = Math.random() < 0.5;
            root.dur = 80;
            root.linear = false;
            root.curve = root.pose;
            if (r < 0.5) {
                root.earL = left ? -22 : root.lying.earL;
                root.earR = left ? root.lying.earR : 22;
                twitchBack.twice = Math.random() < 0.35;
                twitchBack.interval = 150;
            } else if (r < 0.8) {
                root.dur = 220;
                root.flick = 10 + Math.random() * 8;
                twitchBack.twice = false;
                twitchBack.interval = 420;
            } else {
                root.dur = 700;
                root.hr = root.lying.hr + (left ? -1 : 1) * (2 + Math.random() * 2);
                root.hx = root.lying.hx + (left ? -0.3 : 0.3);
                twitchBack.twice = false;
                twitchBack.interval = 2600;
            }
            twitchBack.restart();
        }
    }
    Timer {
        id: twitchBack
        property bool twice
        onTriggered: {
            if (root.busy || root.petting)
                return;
            const was = [root.earL, root.earR];
            root.dur = twice ? 90 : 300;
            root.earL = root.lying.earL;
            root.earR = root.lying.earR;
            root.flick = 0;
            root.hr = root.lying.hr;
            root.hx = root.lying.hx;
            if (twice) { // flick, flick
                twice = false;
                again.was = was;
                again.restart();
            }
        }
    }
    Timer {
        id: again
        interval: 140
        property var was: [0, 0]
        onTriggered: {
            if (root.busy || root.petting)
                return;
            root.dur = 80;
            root.earL = was[0];
            root.earR = was[1];
            twitchBack.interval = 150;
            twitchBack.restart();
        }
    }
    property real bob: 0
    SequentialAnimation on bob {
        running: root.lk.fx.float && root.fx && root.awake && root.visible && !Prefs.still // a running animation redraws every frame, even unseen
        loops: Animation.Infinite
        onRunningChanged: if (!running) root.bob = 0
        // buoyant: it rises slowly and sinks a little quicker, and rests a moment at the top
        NumberAnimation { to: -0.7; duration: 1100; easing.type: Easing.InOutSine }
        PauseAnimation { duration: 180 }
        NumberAnimation { to: 0.2; duration: 800; easing.type: Easing.InOutSine }
    }

    // a tilt on its feet turns on the paws that stay down: the hind ones as it rears, the front ones as its rump goes up;
    // a roll or a flip (past 50°) turns about its middle, as does a cat lying down
    readonly property real tilt: rot - bob * 3 * face
    readonly property real lift: (roaming ? 0 : Math.max(0, -(by + 1.5 * stand))) + hop // how far it is off the bar, in a jump
    // trotting, it is off the floor for a moment between each diagonal pair's beats (CatMoves footfall: down 0.4 of the beat)
    // a plan's own gait (a rabbit's hop, a bear's amble) lifts it its own way instead (M.gaitLift)
    readonly property real hop: M.gaitLift(plan, phase, gait) || (gaitLen < 8 || gait < 0.01 || plan.gait !== "walk" ? 0 : 0.9 * gait * Math.pow(Math.max(0, Math.cos(4 * Math.PI * ((((phase / (2 * Math.PI) - 0.45) % 0.5) + 0.5) % 0.5))), 8))
    readonly property real pivot: {
        const w = stand * Math.max(0, Math.min(1, (50 - Math.abs(rot)) / 20));
        return 15 + face * (rot * face > 0 ? 8.4 : -4.6) * w;
    }
    readonly property real pivotY: trunk.floor - 5 * Math.max(0, Math.min(1, (Math.abs(rot) - 30) / 20)) // a flip turns about the body's middle
    // clips only while it ducks behind the rim (peekaboo), so walks and leaps stay free; wide for the walks
    Item {
        x: -1000
        y: -20
        width: 1100
        height: 36
        clip: root.by > 0.5 && !root.free

        Item {
            x: 1000 + root.bx + root.jx
            y: 20 + root.by + root.bob - root.hop - 0.8 * root.stand // standing, its paws are on the line it lay on (y 16)
            width: 30
            height: 16
            opacity: root.lk.fx.alpha * root.flickO
            transform: [
                Scale { origin.x: 16; origin.y: root.trunk.floor; xScale: root.plan.size; yScale: root.plan.size }, // a small animal or a big one, on the same feet
                Scale { origin.x: 15; origin.y: 16; xScale: root.face },
                Rotation { origin.x: root.pivot; origin.y: root.pivotY; angle: root.tilt } // a floater rocks as it bobs, nose up as it rises
            ]

            // a skin's glow: a soft halo behind it
            Shape {
                id: halo
                anchors.fill: parent
                visible: root.lk.fx.glow !== ""
                preferredRendererType: Shape.CurveRenderer
                readonly property string g: (root.lk.fx.glow || "#000000").slice(1)
                ShapePath {
                    strokeWidth: -1
                    strokeColor: "transparent"
                    fillGradient: RadialGradient {
                        centerX: 15
                        centerY: 10
                        centerRadius: 13
                        focalX: 15
                        focalY: 10
                        GradientStop { position: 0; color: "#90" + halo.g }
                        GradientStop { position: 0.55; color: "#40" + halo.g }
                        GradientStop { position: 1; color: "#00" + halo.g }
                    }
                    PathSvg { path: M.ell(15, 10, 13, 13) }
                }
            }

            // a soft shadow under it, as long as it is, flat on the floor however it tilts; in a jump on the bar it
            // stays on the floor, smaller and fainter the higher the cat goes (out on the windows by is where it stands)
            Shape {
                id: floorShadow
                anchors.fill: parent
                visible: !root.lk.fx.puddle
                readonly property real k: Math.max(0.4, 1 - root.lift / 18)
                transform: [
                    Scale { origin.x: 16 - 1.5 * root.sit; origin.y: root.trunk.floor; xScale: floorShadow.k; yScale: floorShadow.k },
                    Translate { y: root.lift },
                    Rotation { origin.x: 15 + root.face * (root.pivot - 15); origin.y: root.pivotY; angle: -root.tilt * root.face }
                ]
                opacity: root.free ? 0 : 0.5 * k
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeWidth: -1
                    fillColor: Theme.c.shadow
                    PathSvg { path: M.shadowD(root.plan, root.sit, root.trunk.floor) }
                }
            }

            // a puddle skin (fx.puddle): it stands in rainwater, the shadow is the puddle (an uneven edge, flat on the floor,
            // pale with the sky so its reflection shows dark in it), the reflection upside down and squashed, kept inside the
            // puddle's edge (puddleMask); a drop's two rings
            Shape {
                anchors.fill: parent
                visible: root.lk.fx.puddle && !root.free
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    fillColor: "#9fb4c4"
                    strokeColor: "#6c869a"
                    strokeWidth: 0.3
                    PathSvg { path: M.puddleD(...root.pud) }
                }
            }
            ShaderEffectSource { // the figure as it stands, for its reflection
                id: reflection
                visible: false
                sourceItem: root.lk.fx.puddle && !root.free ? figureBox : null
                width: 54
                height: 32
                textureSize: Qt.size(54 * root.px, 32 * root.px)
            }
            MultiEffect { // upside down and squashed about the floor, faint, kept inside the puddle's edge
                visible: root.lk.fx.puddle && !root.free
                source: reflection
                x: -12
                y: -14
                width: 54
                height: 32
                opacity: 0.55
                maskEnabled: true
                maskSource: puddleMask
                maskThresholdMin: 0.5
                maskSpreadAtMin: 1
                transform: Scale { origin.y: root.trunk.floor + 14; yScale: -root.refl }
            }
            Shape { // the puddle as the reflection sees it before it is flipped and squashed (its box -12 .. 42, -14 .. 18), unseen
                id: puddleMask
                visible: root.lk.fx.puddle && !root.free
                opacity: 0 // not visible: false, which leaves a Shape unbuilt and the mask empty
                width: 54
                height: 32
                layer.enabled: visible
                layer.textureSize: Qt.size(54 * root.px, 32 * root.px)
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    fillColor: "white"
                    strokeWidth: -1
                    PathSvg { path: M.puddleD(root.pud[0] + 12, root.trunk.floor + 14 - (root.pud[1] - root.trunk.floor) / root.refl, root.pud[2] - 0.15, (0.15 - root.pud[3]) / root.refl) }
                }
            }
            Shape {
                anchors.fill: parent
                visible: root.lk.fx.puddle && !root.free
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    fillColor: "transparent"
                    strokeColor: "#e4eef6"
                    strokeWidth: 0.25
                    PathSvg { path: M.ell(7 - 1.5 * root.sit, root.trunk.floor + 2, 1.2, 0.32) + M.ell(7 - 1.5 * root.sit, root.trunk.floor + 2, 2.5, 0.7) }
                }
            }

            // the cat itself; a fog skin (fx.fade) is whole at the head and thins to nothing toward the tail
            Item { // the layer's box (-12 .. 42, -14 .. 18): a layer sized to its own item, no sourceRect, which the effect stretched to nothing
                id: figureBox
                x: -12
                y: -14
                width: 54
                height: 32
                layer.enabled: root.lk.fx.fade
                layer.textureSize: Qt.size(54 * root.px, 32 * root.px)
                layer.effect: MultiEffect {
                    maskEnabled: true
                    maskSource: fadeMask
                    maskThresholdMin: 0.5 // with spread 1 the mask alpha maps 0..1 straight to 0..1 (at 0 every alpha passed)
                    maskSpreadAtMin: 1
                }
            Item {
                id: figure
                x: 12
                y: 14
                width: 30
                height: 16

                // the tail: round the front, hanging or up. A bobtail is short, a curly tail curls over the back, a stub is
                // a pompom, a fan is nine tails up at once.
                Repeater {
                    model: root.tailKind === "stub" || root.tailKind === "none" ? 0 : root.tailKind === "fan" ? root.lk.tail.n : 1
                    CatTail {
                        required property int index
                        readonly property bool fan: root.tailKind === "fan"
                        cat: root
                        // a fan's tails a little darker the further back they lie, so each stands off the next
                        dim: fan && root.plan.tail.vary ? 0.16 * (1 - index / (root.lk.tail.n - 1)) : 0
                        line: fan ? M.fanP(root.trunk, index, root.lk.tail.n, root.tailUp, root.tail, root.flick, root.phase, root.gait, 2 * Math.PI * root.breathAt / (root.watching ? 2300 : 4100), root.tailRoom) : M.tailP(root.trunk, root.tailKind, root.tailUp, root.tail, root.flick, root.tailRoom)
                    }
                }
                Shape {
                    anchors.fill: parent
                    visible: root.tailKind === "stub"
                    preferredRendererType: Shape.CurveRenderer
                    ShapePath {
                        fillColor: root.tint(root.lk.tail.c)
                        strokeColor: root.lk.tail.edge || root.edge // a white scut on a darker coat has its own edge
                        strokeWidth: root.lk.tail.edge || root.edge.a > 0 ? 0.3 : -1
                        PathSvg { path: M.ell(M.stubAt(root.trunk)[0], M.stubAt(root.trunk)[1], 0.6 + root.lk.tail.w * 0.45, 0.6 + root.lk.tail.w * 0.45) }
                    }
                }

                // the far legs, in shade
                CatLeg { cat: root; i: 1 }
                CatLeg { cat: root; i: 1; lower: true }
                CatLeg { cat: root; i: 0 }
                CatLeg { cat: root; i: 0; lower: true; opacity: Math.max(root.feetO, root.trunk.sf, root.sit) }

                // what grows from its back (wings), swung by the rig's wing, going with the withers
                Item {
                    id: withers
                    anchors.fill: parent
                    readonly property var at: M.along(root.trunk.t, 0.45)
                    transform: [
                        Rotation { origin.x: 17; origin.y: 7.5; angle: root.wing + (M.legShows(root.plan, 0) ? (root.lk.marks.back.some(m => m.fold) ? 38 : -30) * root.sit * (1 - root.stand) : 0) }, // a bird's folded wing lies down along the sloped back; on a two-legged build (a firebird's) it lies as drawn however it sits
                        Translate { x: withers.at[0] - 17; y: withers.at[1] - 6.6 }
                    ]
                    Repeater {
                        model: root.lk.marks.back
                        CatMark {}
                    }
                }

                // the trunk with the neck, the skin's marks laid on it, and the near legs
                Item {
                    anchors.fill: parent
                    transform: Scale { origin.x: 27; origin.y: root.trunk.floor; yScale: 1 + 0.035 * root.breathAmp * root.breath }
                    Shape {
                        anchors.fill: parent
                        preferredRendererType: Shape.CurveRenderer
                        ShapePath {
                            strokeWidth: root.edge.a > 0 ? 0.35 : -1
                            strokeColor: root.edge
                            fillColor: root.fur
                            fillRule: ShapePath.WindingFill
                            PathSvg { path: M.trunkD(root.trunk, root.onHead(root.neck[0][0], root.neck[0][1]), root.onHead(root.neck[1][0], root.neck[1][1])) }
                        }
                        ShapePath { // a wyrm's tail runs on out of its rump with no seam
                            strokeWidth: -1
                            fillColor: root.fur
                            PathSvg { path: root.plan.tail.carry === "serpent" ? M.seamD(root.trunk) : "M0 0" }
                        }
                        ShapePath { // an edged stub runs on into the rump: only its outer side edged, no ring
                            strokeWidth: -1
                            fillColor: root.tint(root.lk.tail.c)
                            PathSvg { path: root.tailKind === "stub" && root.edge.a > 0 ? M.ell(M.stubAt(root.trunk)[0], M.stubAt(root.trunk)[1], 0.4 + root.lk.tail.w * 0.45, 0.4 + root.lk.tail.w * 0.45) : "M0 0" }
                        }
                        ShapePath { // the belly turns under (a pale coat's a step darker on latte)
                            strokeWidth: -1
                            readonly property color belly: !Theme.dark && root.fur.hslLightness > 0.78 ? Qt.darker(root.shade, 1.12) : root.shade
                            fillColor: root.shaped ? Qt.rgba(belly.r, belly.g, belly.b, belly.a * 0.45 * (1 - root.sit)) : belly
                            PathSvg { path: M.bandD(root.trunk, 0.1, 0.95, 0.7, 1) }
                        }
                        ShapePath { // flopped on its side, the pale belly turned to you
                            strokeWidth: -1
                            fillColor: Qt.rgba(root.inner.r, root.inner.g, root.inner.b, 0.8 * root.side)
                            PathSvg { path: root.side > 0.01 ? M.bandD(root.trunk, 0.12, 0.9, 0.5, 1) : "M0 0" }
                        }
                        ShapePath { // and the light runs along the back (sitting up, not on a build with its own trunk: it would fold it); soft on a lighter coat, where a hard pale strip reads as folded paper
                            strokeWidth: -1
                            fillColor: Qt.rgba(root.light.r, root.light.g, root.light.b, root.light.a * (root.shaped ? 0.45 * (1 - root.sit) : 1) * (root.fur.hslLightness < 0.3 ? 1 : 0.5))
                            PathSvg { path: M.bandD(root.trunk, 0.14, 0.92, 0, 0.17) }
                        }
                        ShapePath { // a ghost's hem hangs on under the belly (a plan's body.hem, M.hemD), its wavy lower line edged
                            strokeWidth: -1
                            fillColor: root.plan.body.hem ? root.fur : "transparent"
                            PathSvg { path: root.hem.d }
                        }
                        ShapePath {
                            strokeWidth: root.plan.body.hem ? 0.35 : -1
                            strokeColor: root.edge.a > 0 ? root.edge : root.shade
                            fillColor: "transparent"
                            PathSvg { path: root.hem.edge }
                        }
                    }
                    Repeater {
                        model: root.lk.marks.body.filter(m => (m.under || M.underHaunch(m.d)) && !m.over && !m.front) // over: worn over the near shoulder (an apron's bib); under: the coat's own, under the near legs
                        CatMark { trunk: root.trunk }
                    }
                    CatLeg { cat: root; i: 3 }
                    CatLeg { cat: root; i: 2; opacity: 1 - root.pawO }
                    Repeater {
                        model: root.lk.marks.body.filter(m => (!(m.under || M.underHaunch(m.d)) || m.over) && !m.front)
                        CatMark { trunk: root.trunk }
                    }
                    // a hedgehog's spines over its back, in the tail's colours (M.spinesD)
                    Shape {
                        id: spines
                        anchors.fill: parent
                        visible: root.plan.coat.spines > 0
                        preferredRendererType: Shape.CurveRenderer
                        readonly property var sp: visible ? M.spinesD(root.trunk, root.plan.coat.spines) : ({ d: "M0 0", tips: "M0 0" })
                        ShapePath {
                            strokeWidth: 0.25
                            strokeColor: root.shade
                            joinStyle: ShapePath.MiterJoin
                            fillColor: root.tint(root.lk.tail.c)
                            PathSvg { path: spines.sp.d }
                        }
                        ShapePath {
                            strokeWidth: 0.35
                            strokeColor: root.lk.tail.tip || root.light
                            fillColor: "transparent"
                            capStyle: ShapePath.RoundCap
                            PathSvg { path: spines.sp.tips }
                        }
                    }
                }
                CatLeg { cat: root; i: 3; lower: true }

                // the tail where it lies round the front
                CatTail {
                    cat: root
                    visible: root.tailKind === "cat" && root.low > 0.01
                    opacity: root.low
                    front: true
                    line: M.tailP(root.trunk, "cat", root.tailUp, root.tail, root.flick)
                }
                // a husky's, all of it, curled over its back, fading in over the one behind as it curls
                CatTail {
                    cat: root
                    visible: root.tailKind === "cat" && root.tailCurl > 0.01
                    opacity: root.tailCurl
                    front: true
                    whole: true
                    line: M.tailP(root.trunk, "cat", root.tailUp, root.tail, root.flick, root.tailRoom)
                }
                CatLeg { cat: root; i: 2; lower: true; opacity: (1 - root.pawO) * Math.max(root.feetO, root.trunk.sf, root.sit) }
                Repeater { // what lies on the floor in front of it
                    model: root.lk.marks.body.filter(m => m.front)
                    CatMark { trunk: root.trunk }
                }

                // the head
                Item {
                    id: head
                    x: root.headAt[0]
                    y: root.headAt[1]
                    width: 13
                    height: 13
                    transform: [Rotation { origin.x: 6.5; origin.y: 10; angle: root.hr }, Scale { xScale: root.plan.head.k; yScale: root.plan.head.k }]

                    readonly property var eye: M.planEyes(M.eyeLayers(root.eyes, root.look, root.lookY), root.plan.head)

                    // a mane or what hangs behind the head
                    Repeater {
                        model: root.lk.marks.behind
                        CatMark {}
                    }
                    Layers { // a pale coat's edge round the skull, the skull over its inner half; not over the crown between the ears
                        anchors.fill: parent
                        visible: root.edge.a > 0
                        l: [{ s: root.edge, w: 0.6, d: M.snoutD(M.pouchD(root.shaped || root.plan.head.skull ? M.faceRimOf(root.plan.head) : M.skullRim, root.plan.head.pouch), root.plan.head.muzzle) }]
                    }
                    Layers {
                        anchors.fill: parent
                        transform: [Scale { origin.x: 4.2; origin.y: 4.4; xScale: root.plan.ear.scale; yScale: root.plan.ear.scale }, Rotation { origin.x: 4.2; origin.y: 4.4; angle: root.earL }]
                        l: [{ f: root.tint(root.lk.ear.c), s: root.earEdge, w: 0.35, d: M.earD(root.lk.ear.L) }, { f: root.lk.ear.inC, d: M.earD(root.lk.ear.Li) }, root.tufts[0] ? { f: root.dark, s: root.tuftRim, w: 0.3, d: root.tufts[0] } : {}]
                    }
                    Layers {
                        anchors.fill: parent
                        transform: [Scale { origin.x: 9; origin.y: 4.2; xScale: root.plan.ear.scale; yScale: root.plan.ear.scale }, Rotation { origin.x: 9; origin.y: 4.2; angle: root.earR }]
                        l: [{ f: root.tint(root.lk.ear.c), s: root.earEdge, w: 0.35, d: M.earD(root.lk.ear.R) }, { f: root.lk.ear.inC, d: M.earD(root.lk.ear.Ri) }, root.tufts[1] ? { f: root.dark, s: root.tuftRim, w: 0.3, d: root.tufts[1] } : {}]
                    }
                    // skull (a plan's own, M.skullOf), the shade under its cheek, the light on its brow (the cat's round skull's); the face on it turned three-quarters (yaw); a plan's cheek pouches swell the first two
                    Layers {
                        anchors.fill: parent
                        l: [{ f: root.fur, d: M.snoutD(M.pouchD(M.skullAt(root.plan.head, (1 - root.trunk.sf) * (1 - root.trunk.sit)), root.plan.head.pouch), root.plan.head.muzzle) }, { f: root.shade, d: root.shaped || root.plan.head.skull ? "M0 0" : root.faceD(M.pouchD(M.cheek, root.plan.head.pouch)) }, { f: root.light, d: root.plan.head.skull ? "M0 0" : root.faceD(M.brow) }]
                    }
                    // muzzle: chin and whisker pads
                    Layers {
                        anchors.fill: parent
                        l: [{ f: root.inner, d: (M.skulls[root.plan.head.skull] || {}).bare ? "M0 0" : root.faceD(M.muzzle) }] // not on a horse's face or a bird's beak
                    }
                    Repeater {
                        model: root.lk.marks.head
                        CatMark { yaw: root.yaw; snout: root.plan.head.muzzle }
                    }
                    Layers {
                        anchors.fill: parent
                        readonly property var nz: M.noses[root.plan.head.nose]
                        l: [{ f: root.lk.nose, d: M.tipD(nz.nose, nz.nose, root.plan.head.muzzle, root.turn) }, { s: root.dark, w: 0.28, d: M.tipD(nz.mouth, nz.nose, root.plan.head.muzzle, root.turn) }]
                    }
                    // whiskers, fine and pale, fanned from the muzzle
                    Layers {
                        anchors.fill: parent
                        opacity: 0.75 * root.plan.head.whiskers
                        l: [{ s: root.silhouette || Qt.lighter(root.lk.inner, 1.25), w: 0.2, d: root.faceD(M.whiskersD(root.plan.head.whiskerLen)) }]
                    }
                    // the mouth when it opens, and the tongue
                    Layers {
                        anchors.fill: parent
                        visible: root.mouth > 0.01 || root.tongue > 0.01
                        l: [{ f: root.dark, d: root.faceD(M.ell(5, 10.2 + 0.5 * root.mouth, 0.85 * root.mouth, 1.05 * root.mouth)) }, { f: Qt.rgba(0.9, 0.48, 0.48, Math.min(1, root.tongue * 4)), d: root.faceD(M.tongueD(root.tongue, root.lap)) }, { f: "#f4ead8", d: root.faceD(M.fangsD(root.mouth)) }]
                    }
                    // eyes: lines, the iris in its dark rim, pupils, a shine
                    Layers {
                        anchors.fill: parent
                        l: [{ f: root.irisC, s: root.dark, w: 0.32, d: root.faceD(head.eye.iris) }, { s: root.eyeLine, w: 0.75, d: root.faceD(head.eye.line) }, { f: root.pupilC, d: root.faceD(head.eye.pupil) }]
                    }
                    Layers {
                        anchors.fill: parent
                        l: [{ f: root.silhouette || "#ffffff", d: root.faceD(head.eye.shine) }]
                    }
                    // hats, glasses (on a plan's eyes), collars; on a dark ground a dark one's thin warm edge under them all (M.edgedWorn),
                    // so it does not sink into the ground, its own parts drawn over the edges between them
                    Repeater {
                        model: Theme.dark ? root.lk.marks.top.filter(m => !m.paw && M.edgedWorn(m)) : []
                        CatMark { yaw: root.yaw; pouch: root.plan.head.pouch; eyes: root.plan.head; edge: true }
                    }
                    Repeater {
                        model: root.lk.marks.top.filter(m => !m.paw)
                        CatMark { yaw: root.yaw; pouch: root.plan.head.pouch; eyes: root.plan.head; worn: Theme.dark }
                    }
                }

                // scratching, the near hind foot comes up behind the ear; and the raised front paw, which swipes, licks, washes
                CatLeg { cat: root; i: 2; raised: true; opacity: root.pawO }

                // what it holds (Skins.js dress: paw), its grip on the near front paw, down or raised, at the head's size
                Item {
                    id: held
                    anchors.fill: parent
                    readonly property var marks: root.lk.marks.top.filter(m => m.paw)
                    readonly property var at: marks.length ? M.mixP(root.legs[2][3], M.raisedJ(root.trunk, root.paw, root.pawX, root.pawY, root.reach, root.pawUp)[3], root.pawO) : [0, 0]
                    visible: marks.length > 0
                    // what it holds up (dress lift: its size) is held out ahead of the paw, low, clear of the chest and the face; the staff (lift 1) stands up beside the head, sitting leant back clear of the cheek; lying, either is laid on the floor ahead of the paws
                    readonly property real lift: marks.reduce((a, m) => m.lift || a, 0) // its size (dress lift)
                    readonly property real lean: marks.reduce((a, m) => m.lean || a, 0) // laid down lying, and how far it leans when held (dress lean)
                    readonly property real lie: lift || lean ? 1 - Math.max(root.stand, root.sit) : 0
                    readonly property real laid: marks.reduce((a, m) => m.laid || a, 0) // lying, slid back along itself (dress laid)
                    transform: [Translate { x: -4.4; y: -12.6 }, Translate { x: held.marks.reduce((a, m) => m.rise || a, 0) * held.lie; y: held.laid * held.lie }, Rotation { angle: held.lift > 1 ? -68 - 32 * held.lie : (held.lean - 90) * held.lie + (held.lift ? 14 * root.sit : 0) }, Translate { y: 0.4 * held.lie }, Scale { xScale: root.plan.head.k * (held.lift || 1); yScale: root.plan.head.k * (held.lift || 1) }, Translate { x: held.at[0]; y: held.at[1] }]
                    Repeater {
                        model: held.marks
                        CatMark {}
                    }
                }
            }
            }
            Rectangle { // the fade's mask over the figure's layer (-12 .. 42): whole to x 11, a trace left by x 33
                id: fadeMask
                visible: false
                layer.enabled: true
                width: 54
                height: 32
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0.43; color: "#ffffffff" }
                    GradientStop { position: 0.62; color: "#80ffffff" }
                    GradientStop { position: 0.83; color: "#10ffffff" }
                }
            }
        }
    }

    // a skin's sparkle: three twinkles around it, each in its own time; snow, leaves and petals drift down
    Repeater {
        model: root.lk.fx.spark && root.fx ? 3 : 0
        Prop {
            id: tw
            required property int index
            readonly property bool falls: ["snow", "leaf", "petal"].includes(root.lk.fx.spark)
            property real baseY
            property real dy
            kind: root.lk.fx.spark
            opacity: 0
            scale: 0.5
            y: baseY + dy
            // the waits are Timers, not PauseAnimations: a running animation redraws the bar every frame, even paused
            Timer {
                running: root.awake && !Svc.State.still && root.visible && root.opacity > 0
                repeat: true
                interval: 700 + tw.index * 1100 + Theme.anim.slow * 2 + 500 + 1800
                onTriggered: {
                    tw.x = root.bx + 3 + Math.random() * 24;
                    tw.baseY = (tw.falls ? 3 + Math.random() * 3 : 6 + Math.random() * 5) + (root.roaming ? root.by : 0);
                    tw.dy = 0;
                    twIn.restart();
                    twHold.restart();
                }
            }
            ParallelAnimation {
                id: twIn
                Anim { target: tw; property: "opacity"; to: 1; duration: Theme.anim.normal }
                Anim { target: tw; property: "scale"; from: 0.2; to: 0.55; duration: Theme.anim.slow; easing.bezierCurve: Theme.anim.overshoot }
            }
            Timer {
                id: twHold
                interval: Theme.anim.slow + 500
                onTriggered: twOut.restart()
            }
            ParallelAnimation {
                id: twOut
                Anim { target: tw; property: "opacity"; to: 0; duration: Theme.anim.slow; easing.bezierCurve: Theme.anim.exit }
                Anim { target: tw; property: "dy"; to: tw.falls ? 2 : -2; duration: Theme.anim.slow }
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

    // hearts while it is stroked, each with its own rise; out on the windows they rise where it stands
    Item {
        x: root.roaming ? root.bx : 0
        y: root.roaming ? root.by : 0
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
}
