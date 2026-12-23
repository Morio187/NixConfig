import QtQuick
import QtQuick.Shapes
import qs.theme
import "TinArt.js" as A

// The light and the bits behind something just won, centred on this item: bigger with every tier. A Common gets a few
// beans; from Rare on a ring runs out; from Epic on rays open and turn to a stop; Mythic and up get a second ring,
// Insanity a second set of rays turning against the first. One clock (ms), which stops: nothing here loops.
// With "Less motion" only the rays are there, standing still.
Item {
    id: root

    property var tier // a Skins.js tier
    property real t: over
    readonly property int over: 2200
    readonly property int rank: tier?.rank ?? 0
    readonly property color c: tier?.c ?? "transparent"
    readonly property bool gem: tier?.id === "unique"
    readonly property int big: gem ? 4 : rank // unique sits last in the list but is staged like a Legendary
    readonly property real spread: 104 + big * 13 // how far the bits fly
    readonly property real open: 1 - Math.pow(1 - Math.min(1, t / 420), 3)

    function start(): void {
        clock.restart();
    }
    function end(): void {
        clock.stop();
        t = over;
    }
    NumberAnimation {
        id: clock
        target: root
        property: "t"
        from: 0
        to: root.over
        duration: Theme.pace * root.over
    }

    Shape { // a soft glow under it all
        x: -root.spread
        y: -root.spread
        width: 2 * root.spread
        height: width
        scale: root.open
        opacity: 0.4 + 0.07 * root.big
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: RadialGradient {
                centerX: root.spread; centerY: root.spread; centerRadius: root.spread; focalX: centerX; focalY: centerY
                GradientStop { position: 0; color: Qt.alpha(root.c, 0.75) }
                GradientStop { position: 0.45; color: Qt.alpha(root.c, 0.4) }
                GradientStop { position: 1; color: Qt.alpha(root.c, 0) }
            }
            PathAngleArc { centerX: root.spread; centerY: root.spread; radiusX: root.spread; radiusY: root.spread; startAngle: 0; sweepAngle: 360 }
        }
    }
    Repeater { // the rays
        model: root.big >= 6 ? 2 : root.big >= 3 ? 1 : 0
        Shape {
            id: rays
            required property int index
            readonly property real r: root.spread * (index ? 1.05 : 1.3)
            readonly property color hue: index ? "#27d3e0" : Qt.lighter(root.c, 1.25)
            x: -r
            y: -r
            width: 2 * r
            height: width
            scale: root.open
            rotation: (index ? -1 : 1) * (60 * (1 - Math.exp(-root.t / 700)) + index * 13)
            opacity: 0.9
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillGradient: RadialGradient {
                    centerX: rays.r; centerY: rays.r; centerRadius: rays.r; focalX: centerX; focalY: centerY
                    GradientStop { position: 0; color: Qt.alpha(rays.hue, 0.75) }
                    GradientStop { position: 0.55; color: Qt.alpha(rays.hue, 0.42) }
                    GradientStop { position: 1; color: Qt.alpha(rays.hue, 0) }
                }
                PathSvg {
                    path: { // long and short by turns
                        const r = rays.r, n = root.big >= 4 ? 16 : 12;
                        let d = "";
                        for (let i = 0; i < n; i++) {
                            const a = i * 2 * Math.PI / n, w = i % 2 ? 0.05 : 0.095, q = i % 2 ? r * 0.8 : r;
                            d += `M${r} ${r}L${r + q * Math.cos(a - w)} ${r + q * Math.sin(a - w)}L${r + q * Math.cos(a + w)} ${r + q * Math.sin(a + w)}Z`;
                        }
                        return d;
                    }
                }
            }
        }
    }
    Repeater { // the ring that runs out
        model: !Theme.pace ? 0 : root.big >= 5 ? 2 : root.big >= 2 ? 1 : 0
        Rectangle {
            required property int index
            readonly property real p: Math.max(0, Math.min(1, (root.t - index * 170) / 560))
            readonly property real e: 1 - (1 - p) * (1 - p) * (1 - p)
            width: 2 * root.spread * (0.25 + 1.05 * e)
            height: width
            x: -width / 2
            y: -width / 2
            radius: width / 2 // round in every world: it is light, not a corner
            color: "transparent"
            border.width: 1 + 7 * (1 - e)
            border.color: Qt.lighter(root.c, 1.2)
            opacity: p > 0 ? 1 - p : 0
            visible: opacity > 0
        }
    }
    Repeater { // the tier's own bits, thrown up and out, then falling
        model: Theme.pace ? [6, 9, 12, 16, 24, 28, 36][root.big] : 0
        Image {
            required property int index
            readonly property real life: 900 + 110 * root.big + (index * 53 % 7) * 40
            readonly property real u: root.t / life
            readonly property real a: index * 2.39996 // the golden angle: even all round, never in rows
            readonly property real reach: root.spread * (0.62 + (index * 37 % 11) / 17)
            readonly property real e: 1 - Math.pow(1 - Math.min(1, u), 3)
            visible: root.t > 0 && u < 1
            width: 13 + (index * 7 % 5) * 2.4
            height: width
            x: Math.cos(a) * reach * e - width / 2
            y: Math.sin(a) * reach * e - 26 * e + 48 * u * u - width / 2
            rotation: (index % 2 ? -1 : 1) * 260 * e + index * 40
            scale: Math.min(1, u * 9) * (u > 0.7 ? (1 - u) / 0.3 : 1)
            source: root.tier ? A.url(A.spark(root.tier.id, root.tier.c)) : ""
            sourceSize: Qt.size(64, 64)
        }
    }
}
