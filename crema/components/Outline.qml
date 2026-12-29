import QtQuick
import QtQuick.Shapes
import qs.theme

// A look's outline where a rounded box will not do (Theme.world.outline), drawn instead of a panel's or a card's
// Rectangle: "tag" (Earl Grey's tea tag: the corners at its end cut, a brass eyelet on the end; a tall panel's end is
// its top, a short one's its left) and "shield" (Renowned: a short panel's ends cut to a point, a tall one's foot
// drawn to a point below it). "arch" (per-corner radii) and "bamboo" (Nodes.qml) stay Rectangles. With `double` the
// outline runs again 3 px inside, in a thinner line (trim "double").
Shape {
    id: root

    property string kind: Theme.world.outline
    property color fill
    property color line: Theme.c.brass
    property real edge: 1
    property bool double: false
    property bool eyelet: true
    readonly property bool drawn: kind === "tag" || kind === "shield"
    property real tallFrom: 60
    readonly property bool tall: height >= tallFrom
    // how far in from the left and right a short panel's cut reaches, so a texture can stay inside it
    readonly property real cut: !drawn ? 0 : kind === "tag" ? (tall ? 16 : Math.round(height * 0.3)) : tall ? 0 : Math.round(height * 0.32)
    readonly property real foot: kind === "shield" && tall ? 18 : 0 // below the panel

    visible: drawn
    preferredRendererType: Shape.CurveRenderer

    // the outline inset by i (half the stroke, or the double's distance)
    function d(w: real, h: real, i: real): string {
        if (kind === "tag") {
            const k = cut + 0.414 * i;
            return tall ? `M${k} ${i}L${w - k} ${i}L${w - i} ${k}L${w - i} ${h - i}L${i} ${h - i}L${i} ${k}Z`
                : `M${k} ${i}L${w - i} ${i}L${w - i} ${h - i}L${k} ${h - i}L${i} ${h - k}L${i} ${k}Z`;
        }
        if (tall) {
            const f = foot - i;
            return `M${i} ${i}L${w - i} ${i}L${w - i} ${h}C${w - i} ${h + f * 0.45} ${w * 0.62} ${h + f * 0.8} ${w / 2} ${h + f}`
                + `C${w * 0.38} ${h + f * 0.8} ${i} ${h + f * 0.45} ${i} ${h}Z`;
        }
        const c = cut + i * 0.5;
        return `M${c} ${i}L${w - c} ${i}L${w - i} ${h / 2}L${w - c} ${h - i}L${c} ${h - i}L${i} ${h / 2}Z`;
    }

    ShapePath {
        fillColor: root.fill
        strokeColor: root.line
        strokeWidth: root.edge
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.drawn && root.width > 0 ? root.d(root.width, root.height, root.edge / 2) : "" }
    }
    ShapePath {
        fillColor: "transparent"
        strokeColor: root.double ? root.line : "transparent"
        strokeWidth: Math.max(1, root.edge - 1)
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.drawn && root.double && root.width > 0 ? root.d(root.width, root.height, root.edge + 2.5) : "" }
    }
    // the tag's eyelet: a brass ring on its end, the hole through it
    ShapePath {
        id: eye
        readonly property bool on: root.kind === "tag" && root.eyelet
        readonly property real cx: root.tall ? root.width / 2 : root.edge / 2
        readonly property real cy: root.tall ? root.edge / 2 : root.height / 2
        fillColor: on ? Theme.c.sunken : "transparent"
        strokeColor: on ? Qt.rgba(root.line.r, root.line.g, root.line.b, 1) : "transparent"
        strokeWidth: 2
        PathSvg { path: eye.on ? `M${eye.cx - 4} ${eye.cy}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z` : "" }
    }
}
