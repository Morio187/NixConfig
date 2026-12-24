import QtQuick
import qs.theme
import qs.components
import "../bar"
import "../bar/ToyArt.js" as A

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
    onStowChanged: if (stow > 0) { flung.stop(); knock.complete(); spin = 0; lift = 0; }
    visible: stow < 1
    opacity: 1 - stow * stow
    transform: [
        Scale { xScale: 1 - 0.6 * root.stow; yScale: 1 - 0.6 * root.stow },
        Translate { x: (root.box.x - root.x) * root.stow; y: (root.box.y - root.y) * root.stow - Math.sin(Math.PI * root.stow) * 30 * root.k }
    ]

    signal poked
    signal landed

    y: ground + depth - low - lift

    // seconds into its own move after a knock (ToyArt.js acts); past the end at rest
    property real t: A.SPAN
    readonly property var pose: flung.running ? flight.at(flung.p) : A.pose(f.id, t, knock.dir)
    readonly property var art: A.art(f.id)
    property var flight: null // the fling it is on

    Image { // its shadow on the floor, thrown a little right by the light from the left, smaller and fainter the higher it is
        readonly property real unit: root.f.s * root.k
        readonly property real up: root.lift / root.k - (root.pose?.y ?? 0) * root.f.s
        readonly property real part: 1 / (1 + Math.max(0, up) / 24)
        visible: root.f.id !== "portal"
        width: root.art.foot * unit * 2.5 * (0.6 + 0.4 * part) * (root.pose?.sx > 0 ? root.pose.sx : 1)
        height: Math.min(width * 0.2, 3 * root.k)
        x: ((root.art.sx ?? 0) + (root.pose?.x ?? 0)) * unit + 0.05 * width - width / 2
        y: root.low + root.lift - height * 0.55
        opacity: 0.9 * part
        source: A.shadow
        sourceSize: Qt.size(200, 40)
    }
    PropShape {
        kind: root.f.id
        scale: root.f.s * root.k
        rotation: root.spin + root.tilt * (A.ballR[root.f.id] ? 1 : 0.25) // what cannot roll stands nearly flat
        transformOrigin: Item.TopLeft
        pose: root.pose
        inside: root.z === 2
    }

    // a knock from the cat's paw
    function nudge(dir: real): void {
        knock.dir = dir;
        knock.restart();
    }
    NumberAnimation on t {
        id: knock
        property real dir: 1
        running: false
        from: 0
        to: A.SPAN
        duration: Theme.pace * 1000 * A.SPAN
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

    // flung: it flies on, falls, bounces by its weight and rolls to a stop
    NumberAnimation {
        id: flung
        property real p
        property real toX
        target: flung
        property: "p"
        from: 0
        to: 1
        onPChanged: {
            if (!running)
                return;
            const q = root.flight.at(p);
            root.x = root.setOff + (toX - root.setOff) * q.x;
            root.lift = q.lift * root.k;
            root.spin = q.spin;
        }
        onFinished: {
            root.x = toX;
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
            root.spin = 0;
            knock.complete();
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
            root.setOff = root.x;
            root.flight = A.flight(root.f.id, root.f.s, root.lift / root.k, (flung.toX - root.x) / root.k);
            flung.duration = Theme.pace * root.flight.ms;
            flung.restart();
        }
    }
}
