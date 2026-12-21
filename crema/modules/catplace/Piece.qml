import QtQuick
import qs.theme
import qs.components
import "../bar"

// One of the cat's furniture on the floor of the cat's place (CatPlace.qml), drawn about its centre like on the bar.
// Click it and the cat comes to play with it; drag it about, or fling it and it bounces and rolls to a stop.
Item {
    id: root

    required property var f // its Club.js furniture entry
    property real k: 1 // px a cat unit
    property real ground: 0 // the floor line it stands on
    property real maxX: 1000
    property real lift: 0 // up off the floor, while held or flung
    property real depth: 0 // px in front of the floor line, so a spread of toys has some depth
    property real tilt: 0 // its resting lean, degrees
    property real spin: 0
    readonly property real half: Math.max(20, f.w * f.s * k)
    readonly property real low: f.b * f.s * k // how far it reaches below its centre
    readonly property bool held: grab.pressed || flung.running
    property real setOff // where its last fling left the hand
    // 0 on the floor, 1 tidied into the toy basket at `box` (the parent's coordinates): it arcs over, shrinking, and is gone
    property real stow: 0
    property point box
    Behavior on stow { Anim { duration: Theme.anim.slow } }
    onStowChanged: if (stow > 0) { flung.stop(); knock.stop(); lift = 0; }
    visible: stow < 1
    opacity: 1 - stow * stow
    transform: [
        Scale { xScale: 1 - 0.6 * root.stow; yScale: 1 - 0.6 * root.stow },
        Translate { x: (root.box.x - root.x) * root.stow; y: (root.box.y - root.y) * root.stow - Math.sin(Math.PI * root.stow) * 30 * root.k }
    ]

    signal poked
    signal landed

    y: ground + depth - low - lift

    PropShape {
        kind: root.f.id
        scale: root.f.s * root.k
        rotation: root.spin + root.tilt
        transformOrigin: Item.TopLeft
    }

    // a knock from the cat's paw
    function nudge(dir: real): void {
        knock.dir = dir;
        knock.restart();
    }
    SequentialAnimation {
        id: knock
        property real dir: 1
        NumberAnimation { target: root; property: "spin"; to: 10 * knock.dir; duration: Theme.pace * 70 }
        NumberAnimation { target: root; property: "spin"; to: -6 * knock.dir; duration: Theme.pace * 120 }
        NumberAnimation { target: root; property: "spin"; to: 0; duration: Theme.pace * 120 }
    }

    // in front of the cat for ms, while it sits inside (the box)
    function cover(ms: real): void {
        z = 2;
        uncover.interval = ms;
        uncover.restart();
    }
    Timer {
        id: uncover
        onTriggered: root.z = 0
    }

    // flung: it flies on along the floor, bounces down and rolls a turn
    ParallelAnimation {
        id: flung
        property real toX
        property real turn
        NumberAnimation { target: root; property: "x"; to: flung.toX; duration: Theme.anim.slow; easing.type: Easing.OutQuad }
        NumberAnimation { target: root; property: "lift"; to: 0; duration: Theme.anim.slow; easing.type: Easing.OutBounce }
        NumberAnimation { target: root; property: "spin"; to: flung.turn; duration: Theme.anim.slow; easing.type: Easing.OutQuad }
        onFinished: {
            root.spin = 0;
            root.lift = 0;
            root.landed();
        }
    }

    MouseArea {
        id: grab

        readonly property real tall: Math.max(root.low, root.half)
        x: -root.half
        y: -tall
        width: root.half * 2
        height: tall * 2
        cursorShape: pressed ? Qt.ClosedHandCursor : Qt.OpenHandCursor
        preventStealing: true
        enabled: root.stow === 0 // put away: the cat cannot play with it

        property point from // where it was grabbed, in the parent's coordinates
        property real dx // the grab's offset from the centre
        property real dy
        property real moved
        property real vx // px a ms
        property real lastX
        property real lastT

        onPressed: m => {
            flung.stop();
            knock.stop();
            const p = mapToItem(root.parent, m.x, m.y);
            from = p;
            dx = p.x - root.x;
            dy = p.y - (root.y + root.lift);
            moved = 0;
            vx = 0;
            lastX = p.x;
            lastT = Date.now();
        }
        onPositionChanged: m => {
            const p = mapToItem(root.parent, m.x, m.y);
            moved = Math.max(moved, Math.hypot(p.x - from.x, p.y - from.y));
            const t = Date.now();
            if (t > lastT)
                vx = vx * 0.4 + (p.x - lastX) / (t - lastT) * 0.6;
            lastX = p.x;
            lastT = t;
            root.x = Math.max(root.half, Math.min(root.maxX - root.half, p.x - dx));
            root.lift = Math.max(0, root.ground + root.depth - root.low - (p.y - dy));
        }
        onReleased: {
            if (moved < 6) {
                root.lift = 0;
                root.poked();
                return;
            }
            flung.toX = Math.max(root.half, Math.min(root.maxX - root.half, root.x + Math.max(-1.5, Math.min(1.5, vx)) * 280));
            flung.turn = (flung.toX - root.x) / root.half * 40;
            root.setOff = root.x;
            flung.restart();
        }
    }
}
