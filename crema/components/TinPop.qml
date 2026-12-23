import QtQuick
import QtQuick.Shapes
import qs.theme
import "TinArt.js" as A

// A tin being opened: it falls in and lands with its weight, rattles (longer and harder for a rarer find), crouches,
// and the lid goes: up, over, down beside it, one bounce, a rattle to rest. Beans jump out after it and light stands
// in the mouth. Everything is drawn from one clock (ms), so it can be cut short anywhere: end() is the lid off and
// still, and that is all there is with "Less motion".
Item {
    id: root

    property string kind: "main"
    property int rank: 0 // the find's tier, 0..7
    property color light: "#ffdf9a"
    property real t: 0
    readonly property real k: width / A.W
    readonly property int land: 240
    readonly property int popAt: 800 + 70 * Math.max(0, rank - 2)
    readonly property int over: popAt + 1200
    readonly property real v: t - popAt // since the lid went
    readonly property bool open: v >= 0
    property bool told: false
    signal popped

    height: width * A.H / A.W

    // `again` for the next of several: the tin already stands there, so it only shuts, rattles once and opens
    function start(again: bool): void {
        clock.stop();
        told = false;
        t = again ? popAt - 330 : 0;
        clock.from = t;
        clock.duration = Theme.pace * (over - t);
        clock.start();
    }
    function end(): void {
        clock.stop();
        t = over;
    }
    onTChanged: if (t >= popAt && !told) {
        told = true;
        popped();
    }
    NumberAnimation {
        id: clock
        target: root
        property: "t"
        to: root.over
    }

    // ---- the body's squash and tilt ----
    readonly property real fall: Math.min(1, t / land)
    readonly property real squash: { // over 0 is flat, under 0 is tall
        if (t < land)
            return -0.07 * fall;
        const u = t - land, landed = 0.2 * Math.exp(-u / 80) * Math.cos(u / 42);
        if (open)
            return 0.17 * Math.exp(-v / 120) * Math.cos(v / 44);
        const c = Math.max(0, 1 + v / 130); // the crouch before the lid goes
        return landed + 0.17 * c * (2 - c);
    }
    readonly property real rattle: { // 0..1, growing until the crouch
        const from = land + 200, to = popAt - 130;
        return t > from && t < to ? (t - from) / (to - from) : 0;
    }
    readonly property real shake: Math.sin(t / 17) * rattle
    readonly property real drop: A.drop(kind) * k
    readonly property var lidAt: { // x, y, angle
        if (!open) {
            const u = (t - land) / 150; // it hops as the tin lands, then chatters
            return [0, (u > 0 && u < 1 ? -26 * u * (1 - u) : 0) * k - Math.abs(Math.sin(t / 29)) * rattle * (2 + rank * 0.7) * k, -shake * (1 + rank * 0.3)];
        }
        const peak = 230, up = 104 * k, g = up / (peak * peak), down = peak + Math.sqrt((up + drop) / g);
        if (v < down)
            return [104 * k * v / down, g * (v - peak) * (v - peak) - up, 360 * Math.pow(v / down, 1.5)]; // it clears the rim before it turns over
        const b = v - down, hop = 190;
        const y = b < hop ? -48 * k * (b / hop) * (1 - b / hop) : 0;
        return [(104 + 6 * Math.min(1, b / hop)) * k, drop + y, 9 * Math.exp(-b / 110) * Math.sin(b / 38)];
    }

    Shape { // its shadow, tight once it stands
        x: (root.width - width) / 2
        y: 135 * root.k - height / 2
        width: root.width * 1.1
        height: 16 * root.k
        scale: 0.5 + 0.5 * root.fall
        opacity: 0.45 * root.fall * root.fall
        preferredRendererType: Shape.CurveRenderer
        transform: Scale { origin.x: root.width * 0.55; xScale: 1 + root.squash * 0.7 }
        ShapePath {
            strokeColor: "transparent"
            fillGradient: RadialGradient {
                centerX: root.width * 0.55; centerY: 8 * root.k; centerRadius: root.width * 0.55; focalX: centerX; focalY: centerY
                GradientStop { position: 0; color: "#b0140a06" }
                GradientStop { position: 0.6; color: "#50140a06" }
                GradientStop { position: 1; color: "#00140a06" }
            }
            PathAngleArc { centerX: root.width * 0.55; centerY: 8 * root.k; radiusX: root.width * 0.55; radiusY: 8 * root.k; startAngle: 0; sweepAngle: 360 }
        }
    }

    Item {
        id: tin
        width: root.width
        height: root.height
        y: -(1 - root.fall * root.fall) * 210 * root.k
        opacity: Math.min(1, root.t / 60)
        transform: [
            Scale {
                origin.x: tin.width / 2
                origin.y: 135 * root.k
                xScale: 1 + root.squash * 0.7
                yScale: 1 - root.squash
            },
            Rotation {
                origin.x: tin.width / 2
                origin.y: 135 * root.k
                angle: root.shake * (1.4 + root.rank * 0.5)
            }
        ]

        TinIcon { width: root.width; kind: root.kind; part: "back" }
        Shape { // the light standing in the mouth
            id: beam
            readonly property var rim: A.rimOf(root.kind)
            readonly property real tall: 96 * root.k
            anchors.fill: parent
            visible: root.open
            opacity: Math.min(1, root.v / 90) * (0.62 + 0.38 * Math.exp(-Math.max(0, root.v) / 260))
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillGradient: LinearGradient {
                    x1: 0; y1: (beam.rim.y + 6) * root.k; x2: 0; y2: beam.rim.y * root.k - beam.tall
                    GradientStop { position: 0; color: Qt.alpha(root.light, 0.95) }
                    GradientStop { position: 0.35; color: Qt.alpha(root.light, 0.34) }
                    GradientStop { position: 1; color: Qt.alpha(root.light, 0) }
                }
                PathSvg {
                    path: {
                        const r = beam.rim, k = root.k, w = (r.rx - 3) * k, y = r.y * k, x = 60 * k, h = beam.tall;
                        return `M${x - w} ${y}A${w} ${(r.ry - 2) * k} 0 0 0 ${x + w} ${y}L${x + w * 1.5} ${y - h}H${x - w * 1.5}Z`;
                    }
                }
            }
        }
        TinIcon { width: root.width; kind: root.kind; part: "body" }
        TinIcon { // the lid while it is on, hopping
            visible: !root.open
            width: root.width
            kind: root.kind
            part: "lid"
            y: root.lidAt[1]
            rotation: root.lidAt[2]
        }
    }

    Repeater { // beans, thrown out after the lid
        model: Theme.pace ? 7 : 0
        Image {
            required property int index
            readonly property real u: root.v - index * 14
            readonly property real side: (index % 2 ? -1 : 1) * (22 + index * 9)
            visible: u > 0 && u < 720
            x: root.width / 2 - width / 2 + side * root.k * u / 420
            y: A.rimOf(root.kind).y * root.k - height + root.k * (0.00125 * u * u - (0.62 + (index * 3 % 5) * 0.05) * u)
            width: 17 * root.k
            height: width
            rotation: (index % 2 ? -0.7 : 0.8) * u + index * 50
            opacity: Math.min(1, (720 - u) / 160)
            source: A.url(A.spark("common", ""))
            sourceSize: Qt.size(64, 64)
        }
    }

    TinIcon { // the lid once it is off
        id: lid
        visible: root.open
        width: root.width
        kind: root.kind
        part: "lid"
        x: root.lidAt[0]
        y: root.lidAt[1]
        transform: Rotation {
            origin.x: lid.width / 2
            origin.y: (135 - 14) * root.k - root.drop
            angle: root.lidAt[2]
        }
    }
}
