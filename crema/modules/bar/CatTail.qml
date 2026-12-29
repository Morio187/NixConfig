import QtQuick
import QtQuick.Shapes
import "CatMoves.js" as M

// A café cat's tail (CafeCat.qml): its fur, the rings of a ringed tail and the tip of a tipped one,
// in the colours of the skin the cat wears. front: only the part that lies in front of the cat; whole: with front, all of
// it in front (a husky's curled over its back), edged as the front part is.
// A brush (the body plan's tail.fluff) has its shaded side and a tip that shades in from the fur; dim: how far
// back it lies in a fan of them
Shape {
    id: tl

    required property var cat
    required property var line
    property bool front: false
    property bool whole: false
    property real dim: 0
    readonly property bool outline: cat.lk.tail.n > 1 && cat.plan.tail.vary > 0
    readonly property real fluff: cat.plan.tail.fluff
    readonly property var d: M.tailD(line, cat.lk.tail.w, fluff, outline, cat.plan.tail)
    readonly property color tipC: cat.lk.tail.tip || "transparent"
    readonly property bool fade: !!cat.lk.tail.fade // a comet's trail: the fur runs into the tip over all of it, faint lying down and none on the part in front
    readonly property real up: Math.max(cat.stand, cat.sit)
    // its edge: a pale coat's, or a look's rim round a dark tail on a lighter coat (a seal point's), so it holds on espresso
    readonly property color edgeC: cat.edge.a > 0 ? cat.edge : cat.rimC && coat.hslLightness < 0.3 ? cat.rimC : "transparent"
    readonly property color coat: dim ? Qt.tint(cat.tint(cat.lk.tail.c), Qt.rgba(cat.shade.r, cat.shade.g, cat.shade.b, dim)) : cat.tint(cat.lk.tail.c)

    anchors.fill: parent
    preferredRendererType: Shape.CurveRenderer

    ShapePath { // an axolotl's fin, paler, round the tail; whole, so nothing behind it shows through
        strokeColor: tl.d.fin ? Qt.rgba(tl.cat.shade.r, tl.cat.shade.g, tl.cat.shade.b, 0.6) : "transparent"
        strokeWidth: tl.d.fin && !tl.front ? 0.2 : -1
        fillColor: tl.d.fin && !tl.front ? Qt.tint(tl.coat, "#59fff8f0") : "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.d.fin && !tl.front ? tl.d.fin : "M0 0" }
    }
    ShapePath { // a pale brush's edge round it, locks and all, laid under them: one line, not broken where a lock stands out
        id: rim
        readonly property bool on: tl.fluff && !tl.front && !tl.outline && tl.edgeC.a > 0
        strokeColor: on ? tl.edgeC : "transparent"
        strokeWidth: on ? 0.5 : -1
        fillColor: "transparent"
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: rim.on ? tl.d.edge + tl.d.locks : "M0 0" }
    }
    ShapePath { // a dark tip's light rim (a look's rim), so it holds on a dark ground: the fur laid over it hides its inner half
        id: tipRim
        readonly property bool on: !tl.front && !tl.fluff && !!tl.cat.rimC && !!tl.cat.lk.tail.tip && tl.tipC.hslLightness < 0.3
        strokeColor: on ? tl.cat.rimC : "transparent"
        strokeWidth: on ? 0.6 : -1
        fillColor: "transparent"
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: tipRim.on ? tl.d.tip : "M0 0" }
    }
    ShapePath { // a fan's tails each outlined, warmed by their tips' colour, to tell them apart
        strokeColor: tl.front ? tl.cat.shade : tl.outline ? Qt.tint(tl.cat.shade, Qt.rgba(tl.tipC.r, tl.tipC.g, tl.tipC.b, 0.35)) : tl.edgeC // told apart from the belly behind it; a pale one from the ground
        strokeWidth: tl.front ? (tl.whole ? 0.3 : -1) : tl.outline ? 0.22 : tl.edgeC.a > 0 && !tl.fluff && !tl.d.fin ? 0.35 : -1 // a finned tail's edge is its fin's
        fillColor: tl.coat
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.front && !tl.whole ? tl.d.front : tl.fluff ? tl.d.edge : tl.d.d }
    }
    ShapePath { // the part in front edged on its sides and end, not where it is cut (tailD frontEdge)
        strokeColor: tl.front && !tl.whole ? tl.cat.shade : "transparent"
        strokeWidth: tl.front && !tl.whole ? 0.3 : -1
        fillColor: "transparent"
        PathSvg { path: tl.front && !tl.whole ? tl.d.frontEdge : "M0 0" }
    }
    ShapePath { // a brush's locks, over its outline
        strokeWidth: -1
        fillColor: tl.fluff && !tl.front ? tl.coat : "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.fluff && !tl.front ? tl.d.locks : "M0 0" }
    }
    ShapePath {
        strokeWidth: -1
        fillColor: tl.fluff && !tl.front ? Qt.rgba(tl.cat.shade.r, tl.cat.shade.g, tl.cat.shade.b, tl.outline ? 0.3 : 0.4) : "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.fluff && !tl.front ? tl.d.shade : "M0 0" }
    }
    ShapePath { // a brush's top in its own colour (a skunk's white running on from its back)
        strokeWidth: -1
        fillColor: tl.cat.lk.tail.top && tl.fluff && !tl.front ? tl.cat.lk.tail.top : "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.cat.lk.tail.top && tl.fluff && !tl.front ? tl.d.top : "M0 0" }
    }
    ShapePath {
        strokeWidth: -1
        fillColor: tl.cat.lk.tail.ring || "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.cat.lk.tail.ring ? tl.d.rings : "M0 0" }
    }
    ShapePath {
        strokeWidth: -1
        fillColor: tl.cat.lk.tail.tip && (!tl.fluff || tl.front) && !(tl.fade && tl.front) ? tl.cat.lk.tail.tip : "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: tl.cat.lk.tail.tip && (!tl.fluff || tl.front) ? tl.d.tip : "M0 0" }
    }
    ShapePath { // a brush's tip comes in from the fur
        strokeWidth: -1
        fillRule: ShapePath.WindingFill
        fillGradient: LinearGradient {
            x1: tl.d.tipLine ? tl.d.tipLine[0][0] : 0; y1: tl.d.tipLine ? tl.d.tipLine[0][1] : 0
            x2: tl.d.tipLine ? tl.d.tipLine[1][0] : 1; y2: tl.d.tipLine ? tl.d.tipLine[1][1] : 0
            GradientStop { position: 0; color: tl.fade ? tl.coat : Qt.tint(tl.coat, Qt.rgba(tl.tipC.r, tl.tipC.g, tl.tipC.b, 0.4)) }
            GradientStop { position: tl.fade ? 1 : 0.45; color: tl.fade ? Qt.tint(tl.coat, Qt.rgba(tl.tipC.r, tl.tipC.g, tl.tipC.b, tl.up)) : tl.tipC }
        }
        PathSvg { path: tl.cat.lk.tail.tip && tl.fluff && !tl.front ? tl.d.tip : "M0 0" }
    }
}
