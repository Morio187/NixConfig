import QtQuick
import QtQuick.Shapes
import qs.theme

// The crema line: a liquid level with a foam edge. Shows any 0..1 value
// (volume, brightness, battery, progress). Set `live` while a finger drags it so it tracks 1:1.
Rectangle {
    id: root

    property real value: 0
    property bool vertical: false
    property bool live: false
    property color liquid: Theme.c.liquid
    property color foam: Theme.c.foam
    property int foamWidth: 3

    readonly property real level: Math.max(0, Math.min(1, value))
    property real shown: level
    // the shaped looks' own sliders (Theme.world.slider), on a lying track tall enough for a thumb; a standing fill (the
    // mug's coffee) and a thin bar keep the house's liquid
    readonly property string kind: !vertical && height >= 10 && ["bridge", "barrel", "strap", "funicular", "shutter"].includes(Theme.world.slider) ? Theme.world.slider : ""
    readonly property bool open: kind === "bridge" || kind === "barrel" || kind === "funicular" // no trough: the ropes, the line, the rail

    color: open ? "transparent" : Theme.c.sunken
    radius: Theme.radiusSmall
    clip: true

    Behavior on shown {
        enabled: !root.live
        Anim { duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.overshoot }
    }
    Behavior on color { CAnim {} }

    Rectangle {
        id: body
        color: root.liquid
        radius: root.radius // follow the trough's corners; clip alone is square
        x: 0
        y: root.vertical ? root.height * (1 - root.shown) : 0
        width: root.vertical ? root.width : root.width * root.shown
        height: root.vertical ? root.height * root.shown : root.height
        visible: root.shown > 0.001 && !root.open

        Behavior on color { CAnim {} }

        Rectangle {
            color: root.foam
            width: root.vertical ? parent.width : Math.min(root.foamWidth, parent.width)
            height: root.vertical ? Math.min(root.foamWidth, parent.height) : parent.height
            x: root.vertical ? 0 : parent.width - width
            y: 0

            Behavior on color { CAnim {} }
        }
    }
    // the shaped looks' sliders: what is filled, the lines, then the thumb at the level, so the value reads at a glance
    // "bridge" planks between two ropes, those up to the level laid dark, the thumb a plank standing proud; "barrel" a
    // line, thick up to the level, a barrel float on it; "strap" punched holes along the strap, a buckle at the level;
    // "funicular" a rail rising to the right, the ground under it filled to the level, a cable car on it; "shutter"
    // slats over the filled part, a pull at its edge
    Shape {
        id: shaped
        readonly property real w: root.width
        readonly property real h: root.height
        readonly property real x0: Math.round(w * root.shown)
        function rail(x: real): real { return h - 4 - (h - 8) * x / Math.max(1, w); }
        anchors.fill: parent
        visible: root.kind !== ""
        preferredRendererType: Shape.CurveRenderer
        ShapePath { // the filled part
            fillColor: root.liquid
            strokeColor: "transparent"
            PathSvg {
                path: {
                    const k = root.kind, w = shaped.w, h = shaped.h, x = shaped.x0;
                    if (k === "bridge") {
                        let d = "";
                        for (let p = 2; p + 4 <= x; p += 7) d += `M${p} 5H${p + 4}V${h - 5}H${p}Z`;
                        return d;
                    }
                    if (k === "barrel") return x > 0 ? `M0 ${h / 2 - 2}H${x}V${h / 2 + 2}H0Z` : "";
                    if (k === "funicular") return x > 0 ? `M0 ${h}V${shaped.rail(0)}L${x} ${shaped.rail(x)}V${h}Z` : "";
                    return "";
                }
            }
        }
        ShapePath { // the lines: ropes, the fishing line, the rail, the slats, the strap's holes
            fillColor: root.kind === "strap" ? Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.45) : "transparent"
            strokeColor: root.kind === "strap" ? "transparent" : Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, root.kind === "shutter" ? 0.4 : 0.6)
            strokeWidth: root.kind === "barrel" ? 1.5 : root.kind === "shutter" ? 1 : 2
            PathSvg {
                path: {
                    const k = root.kind, w = shaped.w, h = shaped.h, x = shaped.x0;
                    if (k === "bridge") {
                        let d = `M0 3H${w}M0 ${h - 3}H${w}`;
                        for (let p = 2 + Math.ceil((x - 2) / 7) * 7; p + 4 <= w; p += 7) d += `M${p + 2} 6V${h - 6}`;
                        return d;
                    }
                    if (k === "barrel") return `M0 ${h / 2}H${w}`;
                    if (k === "funicular") return `M0 ${shaped.rail(0)}L${w} ${shaped.rail(w)}`;
                    if (k === "shutter") {
                        let d = "";
                        for (let p = 5; p < x; p += 5) d += `M${p} 2V${h - 2}`;
                        return d;
                    }
                    if (k === "strap") {
                        let d = "";
                        for (let p = 8; p < w - 4; p += 12) d += `M${p - 2} ${h / 2}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z`;
                        return d;
                    }
                    return "";
                }
            }
        }
        ShapePath { // the thumb
            fillColor: root.kind === "strap" ? "transparent" : root.kind === "funicular" || root.kind === "shutter" || root.kind === "bridge" ? Theme.c.ink : Theme.c.foam
            strokeColor: Theme.c.ink
            strokeWidth: root.kind === "strap" ? 2.5 : 1.5
            joinStyle: ShapePath.MiterJoin
            PathSvg {
                path: {
                    const k = root.kind, w = shaped.w, h = shaped.h, x = Math.max(0, Math.min(w, shaped.x0));
                    if (k === "bridge") { const c = Math.max(4, Math.min(w - 4, x)); return `M${c - 3} 1H${c + 3}V${h - 1}H${c - 3}Z`; }
                    if (k === "barrel") { // a barrel lying on the line, two hoops round it
                        const c = Math.max(9, Math.min(w - 9, x)), t = 3, b = h - 3;
                        return `M${c - 8} ${t + 3}Q${c - 8} ${t} ${c - 5} ${t}H${c + 5}Q${c + 8} ${t} ${c + 8} ${t + 3}V${b - 3}Q${c + 8} ${b} ${c + 5} ${b}H${c - 5}Q${c - 8} ${b} ${c - 8} ${b - 3}Z`
                            + `M${c - 4} ${t}V${b}M${c + 4} ${t}V${b}`;
                    }
                    if (k === "strap") { const c = Math.max(7, Math.min(w - 7, x)); return `M${c - 6} 2H${c + 6}V${h - 2}H${c - 6}ZM${c - 6} ${h / 2}H${c + 3}`; }
                    if (k === "funicular") { // a car standing on the rail, its floor along it, a window band
                        const c = Math.max(10, Math.min(w - 10, x)), y = shaped.rail(c), top = Math.max(1, y - 14);
                        return `M${c - 9} ${y + 1}L${c + 9} ${y - 1}V${top}H${c - 9}Z`;
                    }
                    if (k === "shutter") { const c = Math.max(3, Math.min(w - 3, x)); return `M${c - 2} 0H${c + 2}V${h}H${c - 2}ZM${c - 5} ${h / 2 - 2}H${c + 5}V${h / 2 + 2}H${c - 5}Z`; }
                    return "";
                }
            }
        }
    }
    // Cup and saucer's slider is a bendy straw (Theme.world.slider "straw"): ink stripes slanting across it every 10 px,
    // over the liquid and the trough alike
    Repeater {
        model: Theme.world.slider === "straw" ? Math.ceil((root.vertical ? root.height : root.width) / 10) + 2 : 0
        Rectangle {
            required property int index
            readonly property real across: root.vertical ? root.width : root.height
            width: 4
            height: across * 3
            rotation: root.vertical ? 55 : 35
            x: root.vertical ? (root.width - width) / 2 : index * 10 - 10
            y: root.vertical ? index * 10 - 10 - height / 2 : (root.height - height) / 2
            color: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.28)
        }
    }
    // Matcha's slider is a bamboo stalk (Theme.world.slider): a node across it every 36 px or so, a dark ring and a
    // light one beside it, over the liquid and the trough alike
    Repeater {
        id: nodes
        readonly property real length: root.vertical ? root.height : root.width
        readonly property int n: Math.max(1, Math.round(length / 36))
        model: Theme.world.slider === "bamboo" ? n - 1 : 0
        Item {
            required property int index
            readonly property real at: Math.round((index + 1) * nodes.length / nodes.n)
            x: root.vertical ? 0 : at
            y: root.vertical ? at : 0
            width: root.vertical ? root.width : 3
            height: root.vertical ? 3 : root.height
            Rectangle {
                width: root.vertical ? parent.width : 2
                height: root.vertical ? 2 : parent.height
                color: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.45)
            }
            Rectangle {
                x: root.vertical ? 0 : 2
                y: root.vertical ? 2 : 0
                width: root.vertical ? parent.width : 1
                height: root.vertical ? 1 : parent.height
                color: Qt.rgba(Theme.c.foam.r, Theme.c.foam.g, Theme.c.foam.b, 0.6)
            }
        }
    }
}
