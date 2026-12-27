import QtQuick
import qs.theme
import "../bar"
import "../bar/CatMoves.js" as M

// The café's cat on the counter now and then: every few minutes while the counter is open it hops up onto the
// worktop, walks along it and sits a while doing what cats do (CafeCat's own moves); about one visit in two it
// goes over to a glass standing on the counter and bats it along (nudged, -1 left or 1 right), never one under
// the spout or in hand. Then it hops down again. Stroke it, tap it for a boop, as on the bar. Lives in the
// counter's props (desk) coordinates: line is where its feet stand when no glass gives one.
Item {
    id: root

    property bool active: false // the counter is open
    property real k: 3 // the cat's scale
    property real line: 0
    property bool glassThere: false // a glass stands on the counter, free to bat
    property real glassL: 0
    property real glassR: 0
    property real glassFoot: 0
    signal nudged(int dir)

    property bool out: false
    property var after: null // what it does once a walk ends
    readonly property real catW: 30 * k

    function rand(a: real, b: real): real {
        return a + Math.random() * (b - a);
    }
    // up onto the worktop, somewhere it has room to walk to the glass
    function come(): void {
        if (out || !active)
            return;
        const bat = glassThere && Math.random() < 0.5;
        const feet = glassThere ? glassFoot - 6 : line;
        let x = rand(20, width - catW - 20);
        if (bat && Math.abs(x + catW / 2 - (glassL + glassR) / 2) < catW * 1.4) // not right on top of it
            x = (glassL + glassR) / 2 > width / 2 ? Math.max(20, glassL - catW * 2.6) : Math.min(width - catW - 20, glassR + catW * 1.6);
        cat.x = x;
        cat.y = feet - 15.5 * k;
        cat.bx = 0;
        cat.alive = false; // its own moves wait until it has done what it came for
        out = true;
        hop.from = 1;
        hop.restart();
        after = null;
        if (bat)
            Qt.callLater(goBat);
        else
            Qt.callLater(stroll);
    }
    // walks to a spot near where it landed and sits a while
    function stroll(): void {
        const to = Math.max(-cat.x / k, Math.min((width - catW - cat.x) / k, rand(-40, 40)));
        after = () => sitAWhile();
        cat.stay = true;
        cat.play({ n: "walks the counter", s: M.go(0, to, "walk") });
    }
    // walks until its paw reaches the glass, then bats it along
    function goBat(): void {
        if (!glassThere)
            return stroll();
        const left = (glassL + glassR) / 2 < cat.x + catW / 2, dir = left ? -1 : 1;
        const bx = left ? (glassR + 2 - cat.x) / k - M.mouthX(1) : (glassL - 2 - cat.x) / k - M.mouthX(-1);
        after = () => {
            cat.play({ n: "bats a glass", s: [{ d: Theme.anim.fast, face: -dir }].concat(M.special.bat.s) });
            batHit.dir = dir;
            batHit.restart();
            sitAWhile();
        };
        cat.stay = true;
        cat.play({ n: "goes over", s: M.go(0, bx, "trot") });
    }
    function sitAWhile(): void {
        stayTimer.interval = rand(20000, 40000);
        stayTimer.restart();
    }
    function leave(): void {
        cat.alive = false;
        hop.from = 0;
        hop.restart();
    }

    // ---- hopping up and down: a short rise and fade ----
    property real lift: 1 // 1 down behind the counter .. 0 on it
    NumberAnimation {
        id: hop
        property real from: 1
        target: root
        property: "lift"
        to: 1 - from
        duration: Theme.anim.slow
        easing.type: from ? Easing.OutBack : Easing.InCubic
        onFinished: if (root.lift === 1) {
            root.out = false;
            cat.stay = false;
        }
    }

    Timer { // the next visit, every three to six minutes while the counter is open
        running: root.active && !root.out
        interval: root.rand(180000, 360000)
        onTriggered: {
            interval = root.rand(180000, 360000);
            root.come();
        }
    }
    Timer {
        id: stayTimer
        onTriggered: cat.busy ? restart() : root.leave()
    }
    Timer { // the paw meets the glass a beat into the swipe
        id: batHit
        property int dir: 1
        interval: Theme.anim.fast + 120 + 120 + 70
        onTriggered: if (root.glassThere) root.nudged(dir)
    }

    CafeCat {
        id: cat
        visible: root.out
        alive: false
        still: false // it walks the counter: no still picture's pose
        atBar: false
        scale: root.k
        transformOrigin: Item.TopLeft
        room: 30
        opacity: 1 - root.lift
        transform: Translate { y: root.lift * 12 * root.k }
        onBusyChanged: {
            if (busy)
                return;
            // where it stopped is home now, then on with what it came for
            dur = 0;
            x = Math.max(0, Math.min(root.width - root.catW, x + bx * root.k)); // its own moves may wander
            bx = 0;
            const a = root.after;
            root.after = null;
            if (a)
                a();
            else if (root.out && root.lift === 0)
                alive = true; // sitting: its own moves now
        }
    }
}
