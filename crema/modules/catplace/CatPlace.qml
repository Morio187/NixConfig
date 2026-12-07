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
import "../../services/Club.js" as C

// The cat's place: Super+C zooms the bar cat's corner up to the whole screen. The cat, big, on its rug in front of
// the café window (CatRoom.qml), with every piece of furniture bought in the back room on the floor (Piece.qml).
// Click a piece and the cat comes to play with it; fling one and it chases it; hold right-click for a laser dot;
// the treat sign drops a fish it runs to eat. The club sign opens the café club's tabs, larger, over the room.
// Music and videos playing when it opens are paused, and only those play on when it closes.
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

    // the one place the cat changes something real: the players it paused, played on again when it closes
    property var hushed: []
    onOpenChanged: {
        if (open) {
            tried = {};
            Svc.Club.count("placeVisits", 1);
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
            hushed = Players.list.filter(pl => pl.isPlaying && pl.canPause);
            hushed.forEach(pl => pl.pause());
        } else {
            hushed.forEach(pl => pl?.canPlay && pl.play());
            hushed = [];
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

                Repeater {
                    id: pieces
                    model: C.furniture.filter(f => Svc.Club.furniture.includes(f.id))
                    Piece {
                        id: piece
                        required property var modelData
                        required property int index
                        f: modelData
                        k: stage.k
                        ground: stage.ground
                        maxX: stage.width
                        // spread along the floor, leaving the rug's middle to the cat
                        x: (index % 2 ? 0.62 + 0.3 * (index / pieces.count) : 0.08 + 0.3 * (index / pieces.count)) * stage.width
                        onPoked: {
                            root.played("toyPlays");
                            const m = M.extra[f.m];
                            const s = !m ? M.special.bat.s : typeof m.s === "function" ? m.s(60, {}) : m.s;
                            stage.reach(x, half, "trot", () => s, m ? 400 : 300, () => piece.nudge(x < cat.x + 15 * stage.k ? -1 : 1));
                        }
                        onLanded: {
                            root.played("flings");
                            stage.reach(x, half, "run", dir => M.wig(0).concat(M.pounce(dir * 4)), stage.ms(M.wig(0)) + 200, () => piece.nudge(x < cat.x + 15 * stage.k ? -1 : 1));
                        }
                    }
                }

                CafeCat {
                    id: cat
                    club: true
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
                    kind: "fish"
                    scale: 3 * stage.k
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

                // ---- the signs, top left: a treat, the club, and the way out ----
                Row {
                    x: 24
                    y: 24
                    spacing: Theme.gap
                    Repeater {
                        model: [{ icon: "set_meal", t: "Treat", go: () => stage.giveTreat() }, { icon: "local_cafe", t: "Café club", go: () => stage.club = !stage.club }, { icon: "close", t: "Close", go: () => Svc.State.catPlace = false }]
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
                    y: 24 + 44 + 10
                    text: pieces.count ? "Click a toy to play · fling it for a chase · hold right-click for the laser · Esc to leave" : "No toys yet: furniture bought in the club's Back room lands here · hold right-click for the laser · Esc to leave"
                    color: room.day ? "#5a4636" : "#d9c7ae"
                    font.pixelSize: Theme.size.body
                }

                // ---- the café club, larger, over the room's right side ----
                property bool club: false
                Glass {
                    id: panel
                    strong: true
                    readonly property real zoom: Math.min(1.25, (stage.height - 96) / 700, stage.width * 0.62 / 920)
                    width: 920
                    height: 700
                    scale: zoom * (0.96 + 0.04 * show)
                    transformOrigin: Item.TopRight
                    x: stage.width - 24 - width
                    y: (stage.height - height * zoom) / 2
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
