import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.club
import "../bar"
import "../bar/CatMoves.js" as M
import "../bar/Skins.js" as S
import "../../services/Club.js" as C

// The cat's place: Super+C zooms the bar cat's corner up to the whole screen. The cat, big, on its rug in front of
// the café window (CatRoom.qml), with every piece of furniture bought in the back room on the floor (Piece.qml).
// Click a piece and the cat comes to play with it; fling one and it chases it; hold right-click for a laser dot;
// the treat sign drops a fish it runs to eat (Miro's is a green heart lollipop, and Miro bangs on the post for it). The club sign opens the café club's tabs, larger, over the room.
Scope {
    id: root

    readonly property bool open: Svc.State.catPlace

    property real p: open ? 1 : 0
    Behavior on p {
        Anim {
            duration: Theme.anim.slow
            easing.bezierCurve: root.open ? Theme.anim.curve : Theme.anim.exit
        }
    }

    onOpenChanged: {
        if (open) {
            tried = {};
            Svc.Club.count("placeVisits", 1);
            if (Weather.ok && Weather.day && Date.now() - Weather.wetAt < 3600000 && !["drizzle", "rain", "storm", "fog", "snow"].includes(Weather.kind))
                Svc.Club.count("placeRainbow", 1, true);
            if (Weather.ok) {
                if (["drizzle", "rain", "storm"].includes(Weather.kind))
                    Svc.Club.count("placeRain", 1, true);
                if (Weather.kind === "snow")
                    Svc.Club.count("placeSnow", 1, true);
                if (!Weather.day)
                    Svc.Club.count("placeNight", 1, true);
                else if (Weather.kind === "clear")
                    Svc.Club.count("placeSun", 1, true);
            }
        }
    }
    // the club stat for one way of playing, and "every trick in the book" once all four came up in one visit
    property var tried: ({})
    function played(stat: string): void {
        Svc.Club.count(stat, 1);
        tried[stat] = true;
        if (["toyPlays", "flings", "lasers", "treats"].every(k => tried[k]))
            Svc.Club.count("placeAll", 1, true);
    }
    property bool lamp: true
    // the lock screen needs the keyboard
    Connections {
        target: Svc.State
        function onLockedChanged(): void {
            if (Svc.State.locked)
                Svc.State.catPlace = false;
        }
    }

    LazyLoader {
        active: root.open || root.p > 0

        PanelWindow {
            id: win

            color: "transparent"
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.namespace: "crema-catplace"
            // a layer surface joins the top of its layer when it maps or moves there: the bar and notifications move up
            // to Overlay a moment after this window shows, so they land above it, and back down once it is gone
            onBackingWindowVisibleChanged: if (backingWindowVisible) lift.start()
            Component.onDestruction: Svc.State.overPlace = false
            Timer {
                id: lift
                interval: Theme.anim.tap
                onTriggered: Svc.State.overPlace = true
            }
            WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

            Item {
                id: stage

                // px a cat unit: the 30-unit cat about a seventh of the screen's height
                readonly property real k: height / 150
                readonly property real ground: room.floorY + (height - room.floorY) * 0.45
                readonly property real rugX: width / 2

                width: win.width
                height: win.height
                scale: 0.08 + 0.92 * root.p
                transformOrigin: Item.TopRight
                opacity: root.p
                clip: true
                focus: true
                Keys.onEscapePressed: {
                    if (stage.club)
                        stage.club = false;
                    else
                        Svc.State.catPlace = false;
                }

                CatRoom {
                    id: room
                    anchors.fill: parent
                    lamp: root.lamp
                    // in a storm the cat dives under the rug, and shivers there at each thunder
                    onThunder: {
                        if (stage.hiding)
                            shiver.restart();
                        else if (!cat.busy && !stage.pending)
                            stage.reach(stage.rugX, 0, "run", () => [{ d: 200, sy: 0.6, by: 3, eyes: "shut" }], 200, () => stage.hiding = true);
                    }
                    onKindChanged: if (kind !== "storm") stage.hiding = false
                }
                Lamp {
                    k: stage.k
                    on: root.lamp
                    dark: !room.day
                    x: stage.width * 0.11
                    y: room.floorY + 6 - height
                    onToggled: root.lamp = !root.lamp
                }

                // hold right-click anywhere for the laser dot
                MouseArea {
                    anchors.fill: parent
                    acceptedButtons: Qt.RightButton
                    onPressed: m => stage.laserAt(m.x, m.y)
                    onPositionChanged: m => stage.laserAt(m.x, m.y)
                    onReleased: laser.on = false
                }

                // ---- the cat and what it plays with ----

                // a step list's length in ms, as the cat's player runs it
                function ms(steps: var): real {
                    return steps.reduce((t, s) => t + Math.min(s.d ?? Theme.anim.normal, Theme.anim.slow) + (s.h ?? 0), 0);
                }
                // what it does once it gets there; hit runs `at` ms in
                property var pending: null
                // walks (at pace) until its mouth is at x, the thing's edge half from its centre, then does after(dir),
                // dir -1 for a thing on its left
                function reach(x: real, half: real, pace: string, after: var, at: real, hit: var): void {
                    hiding = false;
                    begging = false;
                    const left = x < cat.x + 15 * k;
                    const dir = left ? -1 : 1;
                    let bx = left ? (x + half * 0.6 - cat.x) / k - M.mouthX(1) : (x - half * 0.6 - cat.x) / k - M.mouthX(-1);
                    bx = Math.max(-cat.x / k, Math.min((width - 30 * k - cat.x) / k, bx));
                    pending = { s: [{ d: Theme.anim.fast, face: -dir }].concat(after(dir)), at: at + Theme.anim.fast, hit: hit };
                    cat.stay = true;
                    if (Math.abs(bx - cat.bx) < 1 && !cat.away)
                        start();
                    else
                        cat.play({ n: "goes over", s: M.go(cat.bx, bx, pace) });
                }
                function start(): void {
                    const q = pending;
                    pending = null;
                    cat.play({ n: "plays", s: q.s });
                    if (q.hit) {
                        hitter.fn = q.hit;
                        hitter.interval = q.at;
                        hitter.restart();
                    }
                }
                Timer {
                    id: hitter
                    property var fn: null
                    onTriggered: fn?.()
                }
                Connections {
                    target: cat
                    // done: where it stopped is home now, then on with what it came for
                    function onBusyChanged(): void {
                        if (cat.busy)
                            return;
                        cat.dur = 0;
                        cat.x += cat.bx * stage.k;
                        cat.bx = 0;
                        if (stage.pending)
                            stage.start();
                        else if (stage.begging)
                            stage.knock();
                        else
                            cat.stay = false;
                    }
                }

                // the second cat naps on the rug's far end, as on the bar
                CafeCat {
                    skinId: Svc.Club.second
                    visible: skinId !== "" && Svc.Club.catLevel >= 10
                    alive: false
                    fx: false
                    scale: stage.k
                    transformOrigin: Item.TopLeft
                    x: stage.width * 0.66
                    y: stage.ground - 15.5 * stage.k
                }

                // Where the toys lie when they are out, as if tipped from the basket: x as a share of the width, depth
                // 0..1 in front of the floor line, a resting lean. Clear of the basket (0.2-0.31), the cat's spot on the
                // rug (0.44-0.56), the second cat (0.66-0.79) and the post; three on the rug. More than ten stay in the basket.
                readonly property var spots: [[0.03, 0.12, -8], [0.12, 0.72, 12], [0.37, 0.08, 6], [0.4, 0.62, -10], [0.645, 0.55, 8],
                    [0.77, 0.72, -5], [0.84, 0.08, 14], [0.865, 0.6, -12], [0.33, 0.97, 6], [0.7, 1, -6]]
                readonly property var owned: C.furniture.filter(f => Svc.Club.furniture.includes(f.id))
                Repeater {
                    id: pieces
                    model: stage.owned.slice(0, stage.spots.length)
                    Piece {
                        id: piece
                        required property var modelData
                        required property int index
                        f: modelData
                        k: stage.k
                        stow: Svc.Club.toysAway ? 1 : 0
                        box: Qt.point(toyBox.x + toyBox.width / 2, toyBox.y + 3 * stage.k)
                        depth: stage.spots[index][1] * (stage.height - stage.ground) * 0.7
                        tilt: stage.spots[index][2]
                        z: depth / 1000 // the nearer ones over the farther
                        ground: stage.ground
                        maxX: stage.width
                        x: stage.spots[index][0] * stage.width
                        onPoked: {
                            root.played("toyPlays");
                            if (f.id === "box") { // it hops in and peeks out over the rim
                                const peek = dir => [{ d: 120, by: -4, bx: dir * 6, stand: 1 }, { d: 120, by: 0, bx: dir * 11.5, stand: 0 },
                                    { d: 200, eyes: "wide", hy: -2, earL: 10, earR: -10, h: 700 }, { d: 200, hy: 2, eyes: "open", h: 900 },
                                    { d: 120, hy: -1.5, eyes: "happy", h: 600 }, { d: 200, hy: 0 }, { d: 120, by: -4, bx: dir * 6, stand: 1 }, { d: 120, by: 0, bx: 0, stand: 0 }];
                                stage.reach(x, 0, "trot", peek, 200, () => piece.cover(stage.ms(peek(1)) - 400));
                                return;
                            }
                            const m = M.extra[f.m];
                            const s = !m ? M.special.bat.s : typeof m.s === "function" ? m.s(60, {}) : m.s;
                            stage.reach(x, half, "trot", () => s, m ? 400 : 300, () => piece.nudge(x < cat.x + 15 * stage.k ? -1 : 1));
                        }
                        onLanded: {
                            root.played("flings");
                            const yarn = f.id === "yarn";
                            if (yarn) // it leaves its thread behind, and the cat gets in a tangle with it
                                thread.lay(setOff, x);
                            const tangle = M.R(3, [{ d: 200, rot: -25, face: -1, eyes: "squint" }, { d: 200, rot: 20, face: 1 }]).concat([{ d: 200, rot: 0, eyes: "happy", h: 300 }]);
                            stage.reach(x, half, "run", dir => M.wig(0).concat(M.pounce(dir * 4), yarn ? tangle : []), stage.ms(M.wig(0)) + 200, () => {
                                Svc.Sounds.play("chirp"); // caught it
                                piece.nudge(x < cat.x + 15 * stage.k ? -1 : 1);
                            });
                        }
                    }
                }

                // ---- the toy basket: every toy tidied into it, or tipped back out; the cat can only play with toys that are out ----
                ToyBox {
                    id: toyBox
                    k: stage.k
                    visible: pieces.count > 0
                    // the ones past the floor's ten stay in it, a pile peeking over the rim
                    toys: Svc.Club.toysAway ? stage.owned : stage.owned.slice(stage.spots.length)
                    full: toys.length > 0
                    x: stage.width * 0.2
                    y: stage.ground + stage.k - height
                    onPicked: stage.tidy(!Svc.Club.toysAway)
                }
                // away: it walks over and looks in, ears down; out again: it runs back to the rug, clear of the toys, and bounces (13 units on: reach aims its mouth, and it comes from the basket)
                function tidy(away: bool): void {
                    Svc.Club.tidyToys(away);
                    if (away)
                        reach(toyBox.x + toyBox.width / 2, toyBox.width / 2, "walk", () => [{ d: 200, lookY: 1, hy: 1.5, eyes: "half", earL: -20, earR: 20, h: 900 },
                            { d: 200, hy: 1, h: 500 }, { d: 200, lookY: 0, hy: 0, eyes: "open", earL: 0, earR: 0 }], 0, null);
                    else
                        reach(rugX + 13 * k, 0, "run", () => [{ d: 120, by: -3, eyes: "happy", earL: 10, earR: -10 }, { d: 200, by: 0 },
                            { d: 120, by: -2 }, { d: 200, by: 0, h: 300 }, { d: 200, eyes: "open", earL: 0, earR: 0 }], 0, null);
                }

                // ---- the room's own things: the scratching post, a bird on the sill, the toy mouse, yarn's thread ----
                Post {
                    id: post
                    k: stage.k
                    x: stage.width * 0.95 - width / 2
                    y: stage.ground + stage.k - height
                    onPicked: stage.reach(x + width / 2, width / 2, "trot", () => [{ d: 200, stand: 1, rot: 18, by: -3, hy: -2, lookY: -1, eyes: "squint" }]
                        .concat(M.R(5, [{ d: 0, pawO: 1, reach: 10 }, { d: 120, paw: 160 }, { d: 120, paw: 120 }]), [{ d: 0, pawO: 0 }, { d: 200, stand: 0, rot: 0, by: 0, hy: 0, lookY: 0, eyes: "happy", h: 400 }]), 500, () => post.scratch())
                }
                // Miro (Skins.js treat) wants its own treat: it sits at the post and bangs on it with one paw, three
                // knocks and a meow, over and over until the lollipop comes. Anything else it is sent after stops it.
                readonly property string treatKind: S.byId[Svc.Wardrobe.equipped]?.treat ?? "fish"
                property bool begging: false
                readonly property var knocks: M.R(3, [{ d: 120, pawO: 1, paw: 85, reach: 9 }, { d: 70, paw: 108 }, { d: 120, paw: 90 }])
                    .concat([{ d: 120, pawO: 0, paw: 70 }, { d: 120, eyes: "wide", mouth: 0.45, lookY: -1, h: 280 }, { d: 200, mouth: 0, eyes: "open", lookY: 0, h: 1400 }])
                function beg(): void {
                    reach(post.x + post.width / 2, post.width / 2, "walk", () => knocks, 190, () => post.knock());
                    begging = true;
                }
                function knock(): void {
                    Svc.Sounds.play("meow");
                    cat.play({ n: "bangs on the post", s: knocks });
                    hitter.fn = () => post.knock();
                    hitter.interval = 190;
                    hitter.restart();
                }

                // the cat's gift, the same one as on the bar, at the rug's edge: the cat trots over and noses it to you
                Gift {
                    id: gift
                    k: stage.k
                    x: stage.rugX + 22 * stage.k
                    y: stage.ground + 3 * stage.k - height
                    onPicked: stage.reach(x + width / 2, width / 2, "trot", () => [{ d: 200, by: 2, hy: 3, eyes: "happy", h: 300 }, { d: 200, by: 0, hy: 0 }], 300, () => Svc.Club.takeGift())
                }
                Caller {
                    id: bird
                    kind: "bird"
                    flies: true
                    scale: 1.6 * stage.k
                    homeX: stage.width + 60
                    homeY: room.sillY - stage.height * 0.3
                    onArrived: {
                        birdAway.restart();
                        stage.reach(x, 0, "trot", () => [{ d: 200, eyes: "wide", lookY: -1, hy: -1.5, earL: 10, earR: -10 }].concat(M.R(8, [{ d: 70, mouth: 0.35 }, { d: 70, mouth: 0 }]), [{ d: 200, lookY: 0, hy: 0, eyes: "open", h: 300 }]), 0, null);
                    }
                    Timer {
                        id: birdAway
                        interval: 5000
                        onTriggered: bird.leave()
                    }
                }
                Caller {
                    id: mouse
                    kind: "mouse"
                    scale: 1.2 * stage.k
                    homeX: room.holeX
                    homeY: room.floorY - stage.k
                    onArrived: stage.reach(x, 2 * stage.k, "run", dir => M.wig(0).concat(M.pounce(dir * 3)), stage.ms(M.wig(0)) + 150, () => {
                        Svc.Sounds.play("chirp");
                        mouse.leave();
                    })
                }
                Thread {
                    id: thread
                    k: stage.k
                    y: stage.ground - stage.k
                }

                // now and then, while it's quiet, something happens on its own
                Timer {
                    running: root.open
                    interval: 20000
                    repeat: true
                    onTriggered: {
                        if (cat.busy || stage.pending || stage.hiding || Math.random() < 0.4)
                            return;
                        const can = [];
                        if (room.day && !room.wet)
                            can.push(() => bird.come(room.paneX + room.paneW * (0.2 + 0.6 * Math.random()), room.sillY - 3 * stage.k));
                        can.push(() => mouse.come(stage.width * (0.25 + 0.5 * Math.random()), stage.ground - 2 * stage.k));
                        if (!room.day && room.wet) // it paws at the drops running down the glass
                            can.push(() => stage.reach(room.paneX + room.paneW * (0.3 + 0.4 * Math.random()), 0, "walk", () => [{ d: 200, stand: 1, rot: 18, by: -3, hy: -2, lookY: -1, eyes: "wide" }]
                                .concat(M.R(3, [{ d: 0, pawO: 1, reach: 9 }, { d: 120, paw: 165 }, { d: 200, paw: 130 }]), [{ d: 0, pawO: 0 }, { d: 200, stand: 0, rot: 0, by: 0, hy: 0, lookY: 0, eyes: "open" }]), 0, null));
                        if (stage.treatKind === "lollipop" && !treat.visible) // Miro wants a lollipop, more often than anything else
                            can.push(() => stage.beg(), () => stage.beg());
                        if (Svc.Club.toysAway && pieces.count) // its toys are put away: it paws at the basket's rim and gives up
                            can.push(() => stage.reach(toyBox.x + toyBox.width / 2, toyBox.width / 2, "walk", () => [{ d: 200, stand: 1, rot: 12, by: -2, lookY: 1, eyes: "wide" }]
                                .concat(M.R(2, [{ d: 0, pawO: 1, reach: 9 }, { d: 120, paw: 150 }, { d: 200, paw: 120 }]), [{ d: 0, pawO: 0 }, { d: 200, stand: 0, rot: 0, by: 0, eyes: "half", earL: -15, earR: 15, h: 700 }, { d: 200, lookY: 0, eyes: "open", earL: 0, earR: 0 }]), 600, () => Svc.Sounds.play("meow")));
                        if (room.sunny) // a nap in the sun patch
                            can.push(() => stage.reach(room.sunX, 0, "walk", () => [{ d: 200, eyes: "half", h: 400 }, { d: 200, eyes: "shut", hy: 1, h: 8000 }, { d: 200, eyes: "open", hy: 0 }], 0, null));
                        can[Math.floor(Math.random() * can.length)]();
                    }
                }

                // hidden from the storm, a lump under the rug
                property bool hiding: false
                Rectangle {
                    id: lump
                    visible: stage.hiding
                    x: cat.x + 3 * stage.k
                    y: stage.ground - 8 * stage.k
                    width: 24 * stage.k
                    height: 9 * stage.k
                    radius: height / 2
                    color: room.rugColor
                    border.width: 0.8 * stage.k
                    border.color: room.rug[1]
                    SequentialAnimation {
                        id: shiver
                        loops: 3
                        NumberAnimation { target: lump; property: "rotation"; to: 2; duration: Theme.pace * 70 }
                        NumberAnimation { target: lump; property: "rotation"; to: -2; duration: Theme.pace * 70 }
                        NumberAnimation { target: lump; property: "rotation"; to: 0; duration: Theme.pace * 70 }
                    }
                }

                CafeCat {
                    id: cat
                    visible: !stage.hiding
                    club: true
                    atBar: false
                    scale: stage.k
                    transformOrigin: Item.TopLeft
                    x: stage.rugX - 15 * stage.k
                    y: stage.ground - 15.5 * stage.k
                    room: Math.max(0, x / stage.k - 5)
                }

                // ---- the laser dot: the cat chases it while it moves and pounces when it stops ----
                function laserAt(x: real, y: real): void {
                    laser.x = x;
                    laser.y = y;
                    laser.on = true;
                }
                Rectangle {
                    id: laser
                    property bool on: false
                    property real chased: -1000 // where the cat last set off for
                    width: 14
                    height: 14
                    radius: 7
                    transform: Translate { x: -7; y: -7 }
                    color: "#ff3b30"
                    border.width: 3
                    border.color: "#66ff3b30"
                    visible: on
                    Timer {
                        running: laser.on
                        interval: 300
                        repeat: true
                        triggeredOnStart: true
                        onTriggered: {
                            const near = Math.abs(laser.x - (cat.x + (cat.face > 0 ? 3.5 : 26.5) * stage.k)) < 4 * stage.k;
                            if (!near && Math.abs(laser.x - laser.chased) > 25) {
                                laser.chased = laser.x;
                                root.played("lasers");
                                stage.reach(laser.x, 0, "run", dir => M.pounce(dir * 3), 0, null);
                            } else if (near && !cat.busy) {
                                stage.reach(laser.x, 0, "run", dir => M.wig(0).concat(M.pounce(dir * 3)), 0, null);
                            }
                        }
                    }
                }

                // ---- a treat: a fish drops onto the floor; the cat runs to it and eats it ----
                property real lastCheer: 0
                PropShape {
                    id: treat
                    kind: stage.treatKind
                    rotation: kind === "lollipop" ? -100 : 0 // lying on the floor, the stick out to the right
                    scale: (kind === "lollipop" ? 2 : 3) * stage.k // the same treat, only drawn differently: about a fish long
                    transformOrigin: Item.TopLeft
                    visible: false
                    property real at: stage.ground - 1.5 * stage.k
                    NumberAnimation {
                        id: drop
                        target: treat
                        property: "y"
                        from: treat.at - stage.height * 0.3
                        to: treat.at
                        duration: Theme.anim.slow
                        easing.type: Easing.OutBounce
                        onFinished: {
                            const chew = M.R(3, [{ d: 120, mouth: 0.5 }, { d: 120, mouth: 0 }]);
                            stage.reach(treat.x, 3 * stage.k, "run", () => [{ d: 200, hy: 1.5, lookY: 1, eyes: "half" }].concat(chew, [{ d: 200, hy: 0, lookY: 0, eyes: "happy", h: 400 }], M.heart("p1")), 200 + 120, () => {
                                treat.visible = false;
                                root.played("treats");
                                if (Date.now() - stage.lastCheer > 600000) { // a little happier, once in ten minutes
                                    stage.lastCheer = Date.now();
                                    Svc.Club.cheer(5);
                                }
                            });
                        }
                    }
                }
                function giveTreat(): void {
                    if (treat.visible)
                        return;
                    treat.x = width * (0.15 + Math.random() * 0.7);
                    treat.visible = true;
                    drop.restart();
                }

                // ---- the signs, top left: a treat, the club, and the way out. Under the bar, which shows over the room ----
                readonly property real under: Theme.barTop + Theme.barHeight // the bar's bottom edge
                Row {
                    x: 24
                    y: stage.under + 24
                    spacing: Theme.gap
                    Repeater {
                        model: [{ icon: stage.treatKind === "lollipop" ? "favorite" : "set_meal", t: "Treat", go: () => stage.giveTreat() }]
                            .concat(pieces.count ? [{ icon: Svc.Club.toysAway ? "toys" : "inventory_2", t: Svc.Club.toysAway ? "Toys out" : "Tidy toys", go: () => stage.tidy(!Svc.Club.toysAway) }] : [],
                                [{ icon: "local_cafe", t: "Café club", go: () => stage.club = !stage.club }, { icon: "close", t: "Close", go: () => Svc.State.catPlace = false }])
                        Glass {
                            id: sign
                            required property var modelData
                            strong: true
                            width: signRow.width + 2 * Theme.pad
                            height: 44
                            Row {
                                id: signRow
                                anchors.centerIn: parent
                                spacing: 8
                                MIcon {
                                    anchors.verticalCenter: parent.verticalCenter
                                    icon: sign.modelData.icon
                                }
                                Txt {
                                    anchors.verticalCenter: parent.verticalCenter
                                    text: sign.modelData.t
                                }
                            }
                            Tap {
                                anchors.fill: parent
                                onClicked: sign.modelData.go()
                            }
                        }
                    }
                }
                Txt {
                    x: 24
                    y: stage.under + 24 + 44 + 10
                    width: room.paneX - 72 // on the plaster left of the window, its frame and a margin clear
                    wrapMode: Text.WordWrap
                    text: pieces.count && Svc.Club.toysAway ? "The toys are in the basket: click it, or Toys out, to tip them out · hold right-click for the laser · Esc to leave" : pieces.count ? "Click a toy to play · fling it for a chase · hold right-click for the laser · Esc to leave" : "No toys yet: furniture bought in the club's Back room lands here · hold right-click for the laser · Esc to leave"
                    color: room.day ? "#5a4636" : "#d9c7ae"
                    font.pixelSize: Theme.size.body
                }

                // ---- the café club, larger, over the room's right side ----
                property bool club: false
                Glass {
                    id: panel
                    strong: true
                    readonly property real zoom: Math.min(1.25, (stage.height - stage.under - 72) / 700, stage.width * 0.62 / 920)
                    width: 920
                    height: 700
                    scale: zoom * (0.96 + 0.04 * show)
                    transformOrigin: Item.TopRight
                    x: stage.width - 24 - width
                    y: stage.under + (stage.height - stage.under - height * zoom) / 2 // centred in the room below the bar
                    opacity: show
                    visible: show > 0
                    clip: true
                    property real show: stage.club ? 1 : 0
                    Behavior on show { Anim { duration: Theme.anim.normal } }

                    MouseArea { anchors.fill: parent } // keeps clicks off the room behind
                    ClubBody { anchors.fill: parent }
                }
            }
        }
    }
}
