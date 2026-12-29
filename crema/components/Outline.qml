import QtQuick
import QtQuick.Shapes
import qs.theme

// A look's outline where a rounded box will not do (Theme.world.outline), drawn instead of a panel's or a card's
// Rectangle: "tag" (Earl Grey's tea tag: the corners at its end cut, a brass eyelet on the end; a tall panel's end is
// its top, a short one's its left) and "shield" (Renowned: a short panel's ends cut to a point, a tall one's foot
// drawn to a point below it); "inked" (Cup and saucer: the rounded box in a thick ink line with a hard ink drop below
// and right), "pricked" (Dalgona game: a needle's dashed line inside the square edge), "gable" (Small-town refill: the
// top rising to a ridge in the middle, like the gazebo's roof) and "skew" (Phantom roast: the sides leaning right, a
// card thrown at a slant). "arch" (per-corner radii) and "bamboo" (Nodes.qml) stay Rectangles. With `double` the
// outline runs again 3 px inside, in a thinner line (trim "double"). A button's face draws its own kind (QuickToggle).
Shape {
    id: root

    property string kind: Theme.world.outline
    property color fill
    property color line: Theme.c.brass
    property real edge: 1
    property real radius: Theme.radius // "inked"'s corners
    property bool double: false
    property bool eyelet: true
    readonly property bool drawn: ["tag", "shield", "inked", "pricked", "gable", "skew"].includes(kind)
    property real tallFrom: 60
    readonly property bool tall: height >= tallFrom
    // how far in from the left and right a short panel's cut reaches (a skewed one's at any height), so a texture can stay inside it
    readonly property real cut: kind === "tag" ? (tall ? 16 : Math.round(height * 0.3)) : kind === "shield" ? (tall ? 0 : Math.round(height * 0.32))
        : kind === "skew" ? (tall ? 14 : Math.round(height * 0.3)) : 0
    readonly property real rise: kind === "gable" ? (tall ? 16 : Math.round(height * 0.22)) : 0 // the gable's rise above its eaves
    readonly property real foot: kind === "shield" && tall ? 18 : 0 // below the panel
    readonly property color ink: kind === "inked" ? Theme.c.ink : line

    visible: drawn
    preferredRendererType: Shape.CurveRenderer

    // the outline inset by i (half the stroke, or the double's distance)
    function d(w: real, h: real, i: real): string {
        if (kind === "tag") {
            const k = cut + 0.414 * i;
            return tall ? `M${k} ${i}L${w - k} ${i}L${w - i} ${k}L${w - i} ${h - i}L${i} ${h - i}L${i} ${k}Z`
                : `M${k} ${i}L${w - i} ${i}L${w - i} ${h - i}L${k} ${h - i}L${i} ${h - k}L${i} ${k}Z`;
        }
        if (kind === "inked" || kind === "pricked") {
            const q = Math.max(0, Math.min(radius, h / 2, w / 2) - i);
            return `M${i + q} ${i}H${w - i - q}A${q} ${q} 0 0 1 ${w - i} ${i + q}V${h - i - q}A${q} ${q} 0 0 1 ${w - i - q} ${h - i}`
                + `H${i + q}A${q} ${q} 0 0 1 ${i} ${h - i - q}V${i + q}A${q} ${q} 0 0 1 ${i + q} ${i}Z`;
        }
        if (kind === "gable")
            return `M${i} ${rise + i * 0.5}L${w / 2} ${i}L${w - i} ${rise + i * 0.5}L${w - i} ${h - i}L${i} ${h - i}Z`;
        if (kind === "skew")
            return `M${cut + i} ${i}L${w - i} ${i}L${w - cut - i} ${h - i}L${i} ${h - i}Z`;
        if (tall) {
            const f = foot - i;
            return `M${i} ${i}L${w - i} ${i}L${w - i} ${h}C${w - i} ${h + f * 0.45} ${w * 0.62} ${h + f * 0.8} ${w / 2} ${h + f}`
                + `C${w * 0.38} ${h + f * 0.8} ${i} ${h + f * 0.45} ${i} ${h}Z`;
        }
        const c = cut + i * 0.5;
        return `M${c} ${i}L${w - c} ${i}L${w - i} ${h / 2}L${w - c} ${h - i}L${c} ${h - i}L${i} ${h / 2}Z`;
    }

    // the cartoon's hard drop, under the panel
    Shape {
        visible: root.kind === "inked"
        x: 3
        y: 3
        z: -1
        width: root.width
        height: root.height
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: Theme.dark ? "#000000" : Theme.c.ink
            strokeColor: "transparent"
            PathSvg { path: root.kind === "inked" && root.width > 0 ? root.d(root.width, root.height, 0) : "" }
        }
    }
    ShapePath {
        fillColor: root.fill
        strokeColor: root.ink
        strokeWidth: root.edge
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.drawn && root.width > 0 ? root.d(root.width, root.height, root.edge / 2) : "" }
    }
    // the double rule, or the needle's dashed line
    ShapePath {
        id: rule
        readonly property bool pricked: root.kind === "pricked"
        fillColor: "transparent"
        strokeColor: pricked ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.6) : root.double ? root.line : "transparent"
        strokeWidth: pricked ? 1.5 : Math.max(1, root.edge - 1)
        strokeStyle: pricked ? ShapePath.DashLine : ShapePath.SolidLine
        dashPattern: [2, 2]
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.drawn && (root.double || rule.pricked) && root.width > 0 ? root.d(root.width, root.height, root.edge + (rule.pricked ? 3 : 2.5)) : "" }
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
