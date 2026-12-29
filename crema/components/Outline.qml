import QtQuick
import QtQuick.Shapes
import qs.theme

// A look's outline where a rounded box will not do (Theme.world.outline), drawn instead of a panel's or a card's
// Rectangle: "tag" (Earl Grey's tea tag: the corners at its end cut, a brass eyelet on the end; a tall panel's end is
// its top, a short one's its left) and "shield" (Renowned: a short panel's ends cut to a point, a tall one's foot
// drawn to a point below it); "inked" (Cup and saucer: the rounded box in a thick ink line with a hard ink drop below
// and right), "pricked" (Dalgona game: a needle's dashed line inside the square edge), "gable" (Small-town refill: the
// top rising to a ridge in the middle, like the gazebo's roof) and "skew" (Phantom roast: the sides leaning right, a
// card thrown at a slant); "hull" (Ship's cat: a bulkhead plate, its four corners chamfered, a rivet in each of a tall
// one's), "crt" (Macrodata refill: an old monitor's screen, its sides bowed out and its corners round), "taped" (Twenty-two
// minutes: the rounded box with a strip of tape across its top-right and bottom-left corners) and "notched" (Hollow
// roast: a carved frame, its four corners cut round into it). "arch" (per-corner radii) and "bamboo" (Nodes.qml) stay Rectangles. With `double` the
// outline runs again 3 px inside, in a thinner line (trim "double"). A button's face draws its own kind (QuickToggle).
Shape {
    id: root

    property string kind: Theme.world.outline
    property color fill
    property color line: Theme.c.brass
    property real edge: 1
    property real radius: Theme.radius // "inked"'s and "taped"'s corners
    property bool double: false
    property bool eyelet: true
    readonly property bool drawn: ["tag", "shield", "inked", "pricked", "gable", "skew", "hull", "crt", "taped", "notched"].includes(kind)
    property real tallFrom: 60
    readonly property bool tall: height >= tallFrom
    // how far in from the left and right a short panel's cut reaches (a skewed one's at any height), so a texture can stay inside it
    readonly property real cut: kind === "tag" ? (tall ? 16 : Math.round(height * 0.3)) : kind === "shield" ? (tall ? 0 : Math.round(height * 0.32))
        : kind === "skew" ? (tall ? 14 : Math.round(height * 0.3)) : 0
    readonly property real rise: kind === "gable" ? (tall ? 16 : Math.round(height * 0.22)) : 0 // the gable's rise above its eaves
    readonly property real foot: kind === "shield" && tall ? 18 : 0 // below the panel
    // the hull's chamfer, the screen's corner and bow, the notch's radius, the tape's band (from the corner, along it)
    readonly property real chamfer: tall ? 10 : Math.min(8, Math.round(height * 0.22))
    readonly property real corner: tall ? 16 : Math.min(12, Math.round(height * 0.32))
    readonly property real bow: tall ? 4 : 2
    readonly property real notch: tall ? 10 : Math.min(7, Math.round(height * 0.2))
    readonly property real tapeFrom: tall ? 9 : 4
    readonly property real tapeTo: tall ? 22 : 12
    // how far in from every edge a texture keeps clear of these corners
    readonly property real inset: kind === "hull" ? Math.ceil(chamfer / 2) + 1 : kind === "crt" ? Math.ceil(corner * 0.3) + bow
        : kind === "notched" ? Math.ceil(notch * 0.75) : 0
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
        if (kind === "hull") {
            const k = chamfer + 0.414 * i;
            return `M${k} ${i}L${w - k} ${i}L${w - i} ${k}L${w - i} ${h - k}L${w - k} ${h - i}L${k} ${h - i}L${i} ${h - k}L${i} ${k}Z`;
        }
        if (kind === "crt") {
            const r = corner, b = bow, x0 = i, y0 = i, x1 = w - i, y1 = h - i;
            return `M${x0 + r} ${y0 + b}Q${w / 2} ${y0 - b} ${x1 - r} ${y0 + b}Q${x1 - b} ${y0 + b} ${x1 - b} ${y0 + r}`
                + `Q${x1 + b} ${h / 2} ${x1 - b} ${y1 - r}Q${x1 - b} ${y1 - b} ${x1 - r} ${y1 - b}`
                + `Q${w / 2} ${y1 + b} ${x0 + r} ${y1 - b}Q${x0 + b} ${y1 - b} ${x0 + b} ${y1 - r}`
                + `Q${x0 - b} ${h / 2} ${x0 + b} ${y0 + r}Q${x0 + b} ${y0 + b} ${x0 + r} ${y0 + b}Z`;
        }
        if (kind === "notched") {
            // each corner a quarter circle round the box's own corner, bulging into the panel (0.552: a circle's cubic)
            const R = notch + i, q = 0.552 * notch;
            return `M${R} ${i}L${w - R} ${i}C${w - R} ${i + q} ${w - i - q} ${R} ${w - i} ${R}L${w - i} ${h - R}`
                + `C${w - i - q} ${h - R} ${w - R} ${h - i - q} ${w - R} ${h - i}L${R} ${h - i}`
                + `C${R} ${h - i - q} ${i + q} ${h - R} ${i} ${h - R}L${i} ${R}C${i + q} ${R} ${R} ${i + q} ${R} ${i}Z`;
        }
        if (kind === "inked" || kind === "pricked" || kind === "taped") {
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
    // the double rule (a notched frame's only on a tall panel: a short piece's text would sit on it), or the needle's dashed line
    ShapePath {
        id: rule
        readonly property bool pricked: root.kind === "pricked"
        fillColor: "transparent"
        strokeColor: pricked ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.6) : root.double ? root.line : "transparent"
        strokeWidth: pricked ? 1.5 : Math.max(1, root.edge - 1)
        strokeStyle: pricked ? ShapePath.DashLine : ShapePath.SolidLine
        dashPattern: [2, 2]
        joinStyle: ShapePath.MiterJoin
        PathSvg { path: root.drawn && (root.double && (root.tall || root.kind !== "notched") || rule.pricked) && root.width > 0 ? root.d(root.width, root.height, root.edge + (rule.pricked ? 3 : 2.5)) : "" }
    }
    // the tape: a strip across the top-right and the bottom-left corner, laid over the edge
    ShapePath {
        id: tape
        readonly property bool on: root.kind === "taped"
        readonly property real a: root.tapeFrom
        readonly property real b: root.tapeTo
        fillColor: on ? (Theme.dark ? Qt.rgba(0.78, 0.72, 0.56, 0.8) : Qt.rgba(0.88, 0.8, 0.54, 0.85)) : "transparent"
        strokeColor: "transparent"
        PathSvg {
            // each strip runs 2 px past both edges, its torn ends nicked in the middle
            path: {
                if (!tape.on || root.width <= 0) return "";
                const w = root.width, h = root.height, a = tape.a, b = tape.b, e = 2, m = (a + b) / 2;
                return `M${w - a - e} ${-e}L${w - m - e} ${-e + 1.2}L${w - b - e} ${-e}L${w + e} ${b + e}L${w + e - 1.2} ${m + e}L${w + e} ${a + e}Z`
                    + `M${-e} ${h - a - e}L${-e + 1.2} ${h - m - e}L${-e} ${h - b - e}L${b + e} ${h + e}L${m + e} ${h + e - 1.2}L${a + e} ${h + e}Z`;
            }
        }
    }
    // the hull's rivets: one in each chamfered corner of a tall plate, in the line's colour
    ShapePath {
        id: rivets
        readonly property bool on: root.kind === "hull" && root.tall
        readonly property real o: root.chamfer / 2 + 3.5
        function dot(x: real, y: real): string { return `M${x - 1.5} ${y}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z`; }
        fillColor: on ? root.line : "transparent"
        strokeColor: "transparent"
        PathSvg {
            path: !rivets.on ? "" : rivets.dot(rivets.o, rivets.o) + rivets.dot(root.width - rivets.o, rivets.o)
                + rivets.dot(rivets.o, root.height - rivets.o) + rivets.dot(root.width - rivets.o, root.height - rivets.o)
        }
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
