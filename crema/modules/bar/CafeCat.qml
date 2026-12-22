import QtQuick
import QtQuick.Shapes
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
    property bool roaming: false // out on the window tops (WindowWalk.qml): stroked where it stands, and the trip waits for it
    property var paused: null // the rest of the trip, kept while it is stroked
    property bool stay: false // stops where a move ends instead of walking home (the cat's place moves its home there)
    property var acc: skinId === Wardrobe.equipped ? Wardrobe.wearing : ({}) // accessories, over the skin
    readonly property var lk: silhouette ? S.shadow(S.look(skinId), silhouette) : S.dress(S.look(skinId, shiny), acc)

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
    readonly property color light: silhouette ? fur : Qt.tint(fur, "#38fff6ec") // the lit top of its back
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
    property real reach: 8
    property real fa: 0
    property real fb: 0
    property real feet: 0
    property real feetO: 1
    property real tailUp: 0
    property real tail: 0
    property real flick: 0
    property real stand: 0
    property real sit: 0 // sat up on its folded hind legs: the body tips up 14° round the rump, the front legs straight down
    property real scratch: 0 // the near hind leg brought up behind its ear (0 the foot on the floor, 1 at the ear)
    property real stride: 0
    property real wing: 0 // a winged skin's wings, swung up and down
    property bool gallop: false
    // which way the legs are swinging and how far they go this walk: the leg swinging forward lifts its paw
    // procedural walk: the legs swing on a sine of the distance covered, so the paws stay planted at any speed
    property real gait: 0
    property real gaitLen: 7
    Behavior on gait { Move {} }
    readonly property real phase: -bx * face * Math.PI / gaitLen
    readonly property real gaitSwing: Math.asin(Math.min(1, gaitLen / 13)) * 180 / Math.PI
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
    Behavior on reach { Move {} }
    Behavior on fa { Move {} }
    Behavior on fb { Move {} }
    Behavior on feet { Move {} }
    Behavior on feetO { Move {} }
    Behavior on tailUp { Move { lag: 1.3 } }
    Behavior on tail { Move { lag: 1.45 } }
    Behavior on flick { Move { lag: 1.45 } }
    Behavior on stand { Move {} }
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
    property int pre: -1 // the step a front-first (or chest-first) step was already played for
    property var recent: []

    function play(move: var): void {
        stepper.stop();
        settler.stop();
        busy = true;
        steps = typeof move.s === "function" ? move.s(Math.max(60, room), spots) : move.s;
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
        if (pre !== at && s.rot === undefined && s.stand !== undefined && Math.abs(s.stand - stand) > 0.5) {
            pre = at;
            at--;
            const up = s.stand > stand;
            dur = Math.max(110, Math.min(220, (s.d ?? Theme.anim.normal) * 0.6));
            linear = false;
            curve = root.pose;
            stand = up ? 0.55 : stand;
            rot = (up ? 5 : -5) * (s.face ?? face); // chest up first, or chest down first (face 1: head on the left, a positive turn lifts it)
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
            steps = (face < 0 ? [{ d: 220, face: 1, stride: 0, gait: 0 }] : []).concat([{ d: 240, rot: -5, hy: 0.4, stride: 0, gait: 0, tail: 0 }, { d: 320, stand: 0, rot: 0, by: 0, hy: 0, tailUp: 0, sy: 0.97 }, { d: 260, sy: 1, h: 120 }]);
            at = 0;
            pre = -1;
            next();
            return;
        }
        dur = Theme.anim.slow;
        linear = false;
        curve = root.pose;
        for (const k in M.rest)
            if (k !== "p1" && k !== "p2" && !(stay && (k === "bx" || k === "face")))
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
                flat: UPower.displayDevice.isPresent && UPower.displayDevice.percentage < 0.1 && UPower.displayDevice.state !== UPowerDeviceState.Charging };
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
            const pool = now.length && Math.random() < 0.25 ? now : x < 0.3 && own.length ? own : x >= 0.3 && x < 0.42 && gifts.length ? gifts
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
        if (!alive)
            return;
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

    readonly property string tailKind: lk.tail.n > 1 ? "fan" : lk.tail.k
    readonly property string upTail: "M26.5 13C30 12.5 31 8 29.2 4.5"
    readonly property string upTip: "M29.95 6.68C29.81 5.94 29.56 5.2 29.2 4.5" // the last fifth of upTail
    // a lynx's ear tufts, one per ear
    readonly property var tufts: lk.ear.x === "M0 0" ? [] : lk.ear.x.split("M").filter(s => s.trim()).map(s => "M" + s)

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
                root.earL = left ? -22 : 0;
                root.earR = left ? 0 : 22;
                twitchBack.twice = Math.random() < 0.35;
                twitchBack.interval = 150;
            } else if (r < 0.8) {
                root.dur = 220;
                root.flick = 10 + Math.random() * 8;
                twitchBack.twice = false;
                twitchBack.interval = 420;
            } else {
                root.dur = 700;
                root.hr = (left ? -1 : 1) * (2 + Math.random() * 2);
                root.hx = (left ? -0.3 : 0.3);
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
            root.earL = 0;
            root.earR = 0;
            root.flick = 0;
            root.hr = 0;
            root.hx = 0;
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

    // clips only while it ducks behind the rim (peekaboo), so walks and leaps stay free; wide for the walks
    Item {
        x: -1000
        y: -20
        width: 1100
        height: 36
        clip: root.by > 0.5 && !root.free

        Item {
            x: 1000 + root.bx + root.jx
            y: 20 + root.by + root.bob - 0.8 * root.stand // standing, its paws are on the line it lay on (y 16)
            width: 30
            height: 16
            opacity: root.lk.fx.alpha * root.flickO
            transform: [
                Rotation { origin.x: 26; origin.y: 15.8; angle: root.sit * 14 }, // sitting: tipped up round the rump, before it is turned
                Scale { origin.x: 15; origin.y: 16; xScale: root.face },
                Rotation { origin.x: 15; origin.y: 16; angle: root.rot - root.bob * 3 * root.face } // a floater rocks as it bobs, nose up as it rises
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

            // the tail, curled round the front; up and swinging when it is about something.
            // A bobtail is short, a curly tail curls over the back, a stub is a pompom, a fan is nine tails up at once.
            CatTail {
                cat: root
                visible: root.tailKind === "cat" && root.tailUp < 0.35
                d: "M26.5 11.5C29.5 15 25 15.6 19 15.6"
            }
            CatTail {
                cat: root
                visible: root.tailKind === "cat" && root.tailUp >= 0.35
                transform: Rotation { origin.x: 26.5; origin.y: 13; angle: root.tail + (1 - root.tailUp) * 75 }
                d: root.upTail
                tipD: root.upTip
            }
            CatTail {
                cat: root
                visible: root.tailKind === "bob" && root.tailUp < 0.35
                d: "M26.5 11.5C28.4 12.6 28.2 14 26.6 14.6"
                tipD: "M27.86 13.24C27.85 13.8 27.4 14.3 26.6 14.6"
            }
            CatTail {
                cat: root
                visible: root.tailKind === "bob" && root.tailUp >= 0.35
                transform: Rotation { origin.x: 26.5; origin.y: 13; angle: root.tail + (1 - root.tailUp) * 75 }
                d: "M26.5 13C28 12.6 28.8 11.6 28.8 10.2"
                tipD: "M28.21 11.98C28.6 11.5 28.8 10.9 28.8 10.2"
            }
            CatTail {
                cat: root
                visible: root.tailKind === "curl"
                transform: Rotation { origin.x: 26.8; origin.y: 11.4; angle: root.tail * 0.4 }
                d: "M26.8 11.4C30.4 10.6 30.2 6.4 26.8 7.2C25.4 7.6 25.8 9.4 27.2 9.2"
            }
            Repeater {
                model: root.tailKind === "fan" ? root.lk.tail.n : 0
                CatTail {
                    cat: root
                    required property int index
                    transform: Rotation { origin.x: 26.5; origin.y: 13; angle: (index - (root.lk.tail.n - 1) / 2) * 14 + root.tail }
                    d: root.upTail
                    tipD: root.upTip
                }
            }
            Shape {
                anchors.fill: parent
                visible: root.tailKind === "stub"
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeWidth: -1
                    strokeColor: "transparent"
                    fillColor: root.tint(root.lk.tail.c)
                    PathSvg { path: M.ell(27.6, 12.2, 0.6 + root.lk.tail.w * 0.45, 0.6 + root.lk.tail.w * 0.45) }
                }
            }

            // legs, when it stands: the far pair in shade behind, the near pair swinging the other way
            Repeater {
                // s: the trot's diagonal pairs; g: the gallop's, front against back
                model: [{ x: 9, c: root.tint(root.lk.legs[0]), s: -1, g: 1 }, { x: 22.5, c: root.tint(root.lk.legs[0]), s: 1, g: -1 }, { x: 7, c: root.tint(root.lk.legs[1]), s: 1, g: 1 }, { x: 20.5, c: root.tint(root.lk.legs[1]), s: -1, g: -1 }]
                Rectangle {
                    required property var modelData
                    x: modelData.x
                    y: 12.5
                    width: 2.4
                    // swinging forward (its rotation growing) the paw comes up off the glass, most at mid-swing; planted it is full length
                    readonly property real lift: root.gait > 0.01 ? 0.3 * root.gait * Math.max(0, modelData.s * Math.cos(root.phase))
                        : (root.gallop ? modelData.g : modelData.s) * root.strideDir > 0 ? 0.28 * (1 - Math.min(1, Math.pow(root.stride / root.strideAmp, 2))) : 0
                    // sitting, a front leg reaches straight down from the tipped-up chest to the floor (y 16)
                    readonly property bool front: modelData.x < 15
                    readonly property real sitLen: 16 - (15.8 + (modelData.x + 1.2 - 26) * 0.2419 + (12.5 - 15.8) * 0.9703)
                    height: Math.max(5.8 * root.stand * (1 - lift), front ? root.sit * sitLen : 0)
                    radius: 1.2
                    color: modelData.c
                    antialiasing: true
                    visible: root.stand > 0.02 || (front && root.sit > 0.02)
                    transformOrigin: Item.Top
                    rotation: (root.gallop ? modelData.g * root.stride : modelData.s * (root.stride + root.gait * root.gaitSwing * Math.sin(root.phase))) - (front ? 14 * root.sit : 0)
                    Rectangle { // a sock, ending in a paw a little wider than the leg and set forward, as a cat stands on its toes
                        x: -0.45
                        y: parent.height - height
                        width: parent.width + 0.6
                        height: Math.min(1.9, parent.height)
                        radius: 0.95
                        color: root.lk.sock
                        antialiasing: true
                    }
                }
            }

            // what grows from its back (wings), swung by the rig's wing
            Item {
                anchors.fill: parent
                transform: Rotation { origin.x: 17; origin.y: 7.5; angle: root.wing }
                Repeater {
                    model: root.lk.marks.back
                    CatMark {}
                }
            }

            // the body, from the haunch, with the skin's marks on it
            Item {
                anchors.fill: parent
                transform: Scale { origin.x: 27; origin.y: 16; xScale: root.sx; yScale: root.sy * (1 + 0.035 * root.breathAmp * root.breath) }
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
                    // and the light along the top of its back
                    ShapePath {
                        strokeWidth: -1
                        fillColor: root.light
                        PathSvg { path: "M10.9 7C12.2 6.5 13.8 6.1 15.5 6C18.7 5.8 21.4 6.4 23.5 7.5C21.2 7.3 18.4 7.1 15.5 7.2C13.6 7.3 12 7.4 10.9 7Z" }
                    }
                }
                Repeater {
                    model: root.lk.marks.body
                    CatMark {}
                }
            }

            // sitting: the folded hind leg, a thigh on the haunch with its foot forward on the floor; scratching, that leg
            // comes up behind the ear
            Shape {
                id: hind
                anchors.fill: parent
                visible: root.sit > 0.02
                opacity: Math.min(1, root.sit * 1.5)
                preferredRendererType: Shape.CurveRenderer
                readonly property real fx: 18.6 + (10.8 + root.hx - 18.6) * root.scratch
                readonly property real fy: 15.4 + 2.2 * root.sit + (7.6 + root.hy - 15.4 - 2.2 * root.sit) * root.scratch
                ShapePath {
                    strokeWidth: 2.3
                    strokeColor: root.scratch > 0.02 ? root.tint(root.lk.legs[0]) : "transparent"
                    fillColor: "transparent"
                    capStyle: ShapePath.RoundCap
                    PathSvg { path: `M22.3 12.8L${hind.fx} ${hind.fy}` }
                }
                ShapePath {
                    strokeWidth: 0.5
                    strokeColor: root.shade
                    fillColor: root.fur
                    PathSvg { path: M.ell(22.3, 12.6, 3.6, 2.9) }
                }
                ShapePath {
                    strokeWidth: -1
                    fillColor: root.lk.paw
                    PathSvg { path: M.ell(hind.fx, hind.fy, 1.7, 0.85) }
                }
            }

            // the tail's tip, along the front; it lifts and thumps
            CatTail {
                cat: root
                visible: root.tailKind === "cat"
                opacity: 1 - root.tailUp
                transform: Rotation { origin.x: 19; origin.y: 15.6; angle: root.flick }
                d: "M19 15.6H11.5"
                tipD: "M14 15.6H11.5"
            }

            // front paws, under the chin
            Rectangle {
                x: 4 + root.feet
                y: 13.4 + root.fa
                width: 3.2
                height: 2.6
                radius: 1.3
                color: root.lk.paw
                opacity: root.feetO * (1 - root.pawO)
                visible: root.stand < 0.5 && root.sit < 0.3
            }
            Rectangle {
                x: 6.6 + root.feet
                y: 13.4 + root.fb
                width: 3.2
                height: 2.6
                radius: 1.3
                color: root.lk.paw
                opacity: root.feetO
                visible: root.stand < 0.5 && root.sit < 0.3
            }

            // the head, resting on its paws
            Item {
                id: head
                x: 1 + root.hx
                y: 3.5 + root.hy - 0.22 * root.breathAmp * root.breath
                width: 13
                height: 13
                transform: Rotation { origin.x: 6.5; origin.y: 10; angle: root.hr - 10 * root.sit } // sitting, it holds its head nearly level

                readonly property var eye: M.eyeLayers(root.eyes, root.look, root.lookY)

                // a mane or what hangs behind the head
                Repeater {
                    model: root.lk.marks.behind
                    CatMark {}
                }
                Layers {
                    anchors.fill: parent
                    transform: Rotation { origin.x: 4.2; origin.y: 4.4; angle: root.earL }
                    l: [{ f: root.tint(root.lk.ear.c), d: root.lk.ear.L }, { f: root.lk.ear.inC, d: root.lk.ear.Li }, root.tufts[0] ? { s: root.dark, w: 0.6, d: root.tufts[0] } : {}]
                }
                Layers {
                    anchors.fill: parent
                    transform: Rotation { origin.x: 9; origin.y: 4.2; angle: root.earR }
                    l: [{ f: root.tint(root.lk.ear.c), d: root.lk.ear.R }, { f: root.lk.ear.inC, d: root.lk.ear.Ri }, root.tufts[1] ? { s: root.dark, w: 0.6, d: root.tufts[1] } : {}]
                }
                // face, its shaded back and muzzle, the skin's face marks, then the nose
                Layers {
                    anchors.fill: parent
                    l: [{ f: root.fur, d: M.ell(6.5, 7.3, 4.9, 4.5) }, { f: root.shade, d: "M9.65 3.85A4.9 4.5 0 0 1 5.65 11.73A5.6 5.6 0 0 0 9.65 3.85Z" }, { f: root.inner, d: M.ell(4.1, 9.6, 1.35, 1.1) + M.ell(5.9, 9.6, 1.35, 1.1) }]
                }
                Repeater {
                    model: root.lk.marks.head
                    CatMark {}
                }
                Layers {
                    anchors.fill: parent
                    l: [{ f: root.lk.nose, d: "M4.3 8.35Q5 8.1 5.7 8.35Q5.4 9.1 5 9.2Q4.6 9.1 4.3 8.35Z" }, { s: root.dark, w: 0.3, d: "M5 9.2V9.7M5 9.7Q4.5 10.3 3.9 10M5 9.7Q5.5 10.3 6.1 10" }]
                }
                // whiskers, fine and pale, fanned from the muzzle
                Layers {
                    anchors.fill: parent
                    opacity: 0.75
                    l: [{ s: root.silhouette || Qt.lighter(root.lk.inner, 1.25), w: 0.22, d: "M3.2 9.3Q1.6 8.6 0 8.6M3.1 9.8Q1.5 9.7 0 10.2M7 9.3Q8.8 8.5 10.6 8.4M7 9.8Q8.8 9.7 10.6 10.2" }]
                }
                // the mouth when it opens, and the tongue
                Layers {
                    anchors.fill: parent
                    visible: root.mouth > 0.01 || root.tongue > 0.01
                    l: [{ f: root.dark, d: M.ell(5, 10.2 + 0.5 * root.mouth, 0.85 * root.mouth, 1.05 * root.mouth) }, { f: Qt.rgba(0.9, 0.48, 0.48, Math.min(1, root.tongue * 4)), d: M.tongueD(root.tongue, root.lap) }, { f: "#f4ead8", d: M.fangsD(root.mouth) }]
                }
                // eyes: lines, an iris when slit, pupils, a shine when wide
                Layers {
                    anchors.fill: parent
                    l: [{ s: root.lk.eye, w: 1, d: head.eye.line }, { f: root.lk.iris, d: head.eye.iris }, { f: root.eyes === "slit" ? root.dark : root.lk.eye, d: head.eye.pupil }]
                }
                Layers {
                    anchors.fill: parent
                    l: [{ f: root.silhouette || "#ffffff", d: head.eye.shine }]
                }
                // hats, glasses, collars
                Repeater {
                    model: root.lk.marks.top
                    CatMark {}
                }
            }

            // the raised paw: it hangs from the shoulder and swipes, licks, washes
            Rectangle {
                x: 4 + root.pawX
                y: 11 + root.pawY
                width: 3.2
                height: root.reach
                radius: 1.6
                color: root.tint(root.lk.legs[0])
                border.width: 0.45
                border.color: root.shade
                antialiasing: true
                opacity: root.pawO
                visible: opacity > 0
                rotation: root.paw
                transformOrigin: Item.Top
                Rectangle { // the toe
                    y: parent.height - height
                    width: parent.width
                    height: Math.min(2.6, parent.height)
                    radius: 1.6
                    color: root.lk.paw
                    border.width: 0.45
                    border.color: root.shade
                    antialiasing: true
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
