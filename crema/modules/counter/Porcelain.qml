import QtQuick
import QtQuick.Shapes
import qs.theme

// A cup you cannot see through (CupView's ware other than glass), a little from above, so the drink shows
// through the mouth: a cup or a demitasse in white porcelain on its saucer, a speckled mug dipped in glaze, a
// paper cup in a ribbed sleeve, lidded once it is done. The inside is drawn first (the far wall, the floor, the
// order's line, the drink with its crown and topping), then the body over everything below the near lip.
// Fills its CupView and reads the geometry from it.
Item {
    id: root

    required property Item cup
    readonly property string ware: cup.ware
    readonly property real cx: cup.cx
    readonly property real a: cup.w / 2
    readonly property real k: cup.k
    readonly property real e: a * k
    readonly property real mY: cup.mouthY
    readonly property real bY: cup.bottomY
    readonly property real f: cup.foot / 2
    readonly property real s: cup.saucer / 2
    readonly property bool bowl: ware === "cup" || ware === "demitasse"
    readonly property color body: ({ paper: "#f4efe6", mug: "#efe4d0" })[ware] ?? "#fbf8f3"
    readonly property color edge: Qt.darker(body, 1.55)
    readonly property color inside: Qt.darker(body, 1.12)
    readonly property real depth: bY - mY - 7 // to the floor inside

    // the inside's half width and the centre of its circle, at a depth 0..1 down from the rim
    function wid(d: real): real {
        return a - 3 - (a - f) * (bowl ? d * d : d) - (bowl ? 3 * d : 0);
    }
    function at(d: real): real {
        return mY + d * cup.drop;
    }
    // the outside's half width at a height on the body
    function side(y: real): real {
        const t = (y - mY) / (bY - mY);
        return a - (a - f) * (bowl ? t * t : t);
    }

    // ---- the saucers, one on another ----
    Repeater {
        model: root.s ? 1 : 0
        Shape {
            readonly property real y0: root.bY + 3
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // its edge, seen below the top
                fillColor: Qt.darker(root.body, 1.3)
                strokeColor: "transparent"
                startX: root.cx - root.s; startY: y0
                PathArc { x: root.cx + root.s; y: y0; radiusX: root.s; radiusY: root.s * root.k; direction: PathArc.Counterclockwise }
                PathLine { x: root.cx + root.s - 2; y: y0 + 4 }
                PathArc { x: root.cx - root.s + 2; y: y0 + 4; radiusX: root.s - 2; radiusY: (root.s - 2) * root.k; direction: PathArc.Clockwise }
            }
            ShapePath { // the top, lit from the left
                strokeColor: Qt.darker(root.body, 1.22)
                strokeWidth: 1
                fillGradient: LinearGradient {
                    x1: root.cx - root.s; y1: 0; x2: root.cx + root.s; y2: 0
                    GradientStop { position: 0; color: root.body }
                    GradientStop { position: 0.35; color: "#ffffff" }
                    GradientStop { position: 1; color: Qt.darker(root.body, 1.12) }
                }
                startX: root.cx - root.s; startY: y0
                PathArc { x: root.cx + root.s; y: y0; radiusX: root.s; radiusY: root.s * root.k; direction: PathArc.Clockwise }
                PathArc { x: root.cx - root.s; y: y0; radiusX: root.s; radiusY: root.s * root.k; direction: PathArc.Clockwise }
            }
            ShapePath { // the well the cup sits in
                fillColor: "transparent"
                strokeColor: Qt.darker(root.body, 1.15)
                strokeWidth: 1.2
                startX: root.cx - root.s * 0.62; startY: y0
                PathArc { x: root.cx + root.s * 0.62; y: y0; radiusX: root.s * 0.62; radiusY: root.s * 0.62 * root.k; direction: PathArc.Clockwise }
                PathArc { x: root.cx - root.s * 0.62; y: y0; radiusX: root.s * 0.62; radiusY: root.s * 0.62 * root.k; direction: PathArc.Clockwise }
            }
            ShapePath { // a gold line round the rim
                fillColor: "transparent"
                strokeColor: "#c9a25a"
                strokeWidth: 1
                startX: root.cx - root.s + 4; startY: y0
                PathArc { x: root.cx + root.s - 4; y: y0; radiusX: root.s - 4; radiusY: (root.s - 4) * root.k; direction: PathArc.Counterclockwise }
            }
        }
    }

    // ---- the handle, behind the body where it joins ----
    Shape {
        id: hd
        visible: root.ware !== "paper"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        readonly property real hx: root.cx + root.side(root.mY + (root.bY - root.mY) * 0.25) - 3
        readonly property real hy1: root.mY + (root.bY - root.mY) * (root.bowl ? 0.12 : 0.18)
        readonly property real hy2: root.mY + (root.bY - root.mY) * (root.bowl ? 0.62 : 0.78)
        readonly property real reach: root.cup.handle
        ShapePath {
            fillColor: "transparent"
            strokeColor: root.edge
            strokeWidth: root.ware === "mug" ? 11 : 7
            capStyle: ShapePath.RoundCap
            startX: hd.hx; startY: hd.hy1
            PathCubic { x: hd.hx - (root.bowl ? 6 : 2); y: hd.hy2; control1X: hd.hx + hd.reach * 1.25; control1Y: hd.hy1 - 4; control2X: hd.hx + hd.reach * 1.1; control2Y: hd.hy2 + 2 }
        }
        ShapePath {
            fillColor: "transparent"
            strokeColor: root.ware === "mug" ? "#7a3f2a" : root.body
            strokeWidth: root.ware === "mug" ? 8 : 4.5
            capStyle: ShapePath.RoundCap
            startX: hd.hx; startY: hd.hy1
            PathCubic { x: hd.hx - (root.bowl ? 6 : 2); y: hd.hy2; control1X: hd.hx + hd.reach * 1.25; control1Y: hd.hy1 - 4; control2X: hd.hx + hd.reach * 1.1; control2Y: hd.hy2 + 2 }
        }
        ShapePath { // light along its top
            fillColor: "transparent"
            strokeColor: "#70ffffff"
            strokeWidth: 1.5
            capStyle: ShapePath.RoundCap
            startX: hd.hx + 4; startY: hd.hy1 - 3
            PathQuad { x: hd.hx + hd.reach * 0.85; y: hd.hy1 + 8; controlX: hd.hx + hd.reach * 0.75; controlY: hd.hy1 - 4 }
        }
    }

    // ---- the inside: the far wall, the floor, the order's line ----
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: LinearGradient {
                x1: 0; y1: root.mY - root.e; x2: 0; y2: root.mY + root.e
                GradientStop { position: 0; color: Qt.darker(root.inside, 1.2) }
                GradientStop { position: 0.55; color: root.inside }
                GradientStop { position: 1; color: Qt.darker(root.inside, 1.08) }
            }
            startX: root.cx - root.a + 1; startY: root.mY
            PathArc { x: root.cx + root.a - 1; y: root.mY; radiusX: root.a - 1; radiusY: root.e; direction: PathArc.Clockwise }
            PathArc { x: root.cx - root.a + 1; y: root.mY; radiusX: root.a - 1; radiusY: root.e; direction: PathArc.Clockwise }
        }
        ShapePath { // the floor
            fillColor: Qt.darker(root.inside, 1.05)
            strokeColor: Qt.darker(root.inside, 1.3)
            strokeWidth: 1
            startX: root.cx - root.wid(1); startY: root.at(1)
            PathArc { x: root.cx + root.wid(1); y: root.at(1); radiusX: root.wid(1); radiusY: root.wid(1) * root.k; direction: PathArc.Clockwise }
            PathArc { x: root.cx - root.wid(1); y: root.at(1); radiusX: root.wid(1); radiusY: root.wid(1) * root.k; direction: PathArc.Clockwise }
        }
    }
    Shape { // the order's line round the far wall, gone under the drink once it is reached
        id: mark
        readonly property real d: 1 - root.cup.target
        visible: root.cup.target > 0 && root.cup.shown < root.cup.target - 0.01
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: "transparent"
            strokeColor: Theme.c.cherry
            strokeWidth: 1.5
            strokeStyle: ShapePath.DashLine
            dashPattern: [2, 2]
            startX: root.cx - root.wid(mark.d); startY: root.at(mark.d)
            PathArc { x: root.cx + root.wid(mark.d); y: root.at(mark.d); radiusX: root.wid(mark.d); radiusY: root.wid(mark.d) * root.k; direction: PathArc.Clockwise }
        }
    }

    // ---- the drink: an ellipse of it, its crown (foam or crema) inside, the topping dusted over ----
    Item {
        id: drink
        readonly property real d: 1 - root.cup.shown
        readonly property real w: root.wid(d)
        readonly property real cy: root.at(d)
        // how far the crown reaches toward the wall: milk foam the further the more of it there is
        readonly property real cr: root.cup.milky ? 0.7 + 0.24 * Math.min(1, root.cup.foam * 1.6) : 0.84
        visible: root.cup.shown > 0.01
        anchors.fill: parent
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: root.cup.drink
                strokeColor: Qt.darker(root.cup.drink, 1.3)
                strokeWidth: 1
                startX: root.cx - drink.w; startY: drink.cy
                PathArc { x: root.cx + drink.w; y: drink.cy; radiusX: drink.w; radiusY: drink.w * root.k; direction: PathArc.Clockwise }
                PathArc { x: root.cx - drink.w; y: drink.cy; radiusX: drink.w; radiusY: drink.w * root.k; direction: PathArc.Clockwise }
            }
            ShapePath { // the crown, a little short of the wall, lit toward the back
                strokeColor: "transparent"
                fillGradient: RadialGradient {
                    centerX: root.cx - drink.w * 0.2; centerY: drink.cy - drink.w * root.k * 0.3
                    centerRadius: drink.w; focalX: centerX; focalY: centerY
                    GradientStop { position: 0; color: Qt.lighter(root.cup.crown, 1.08) }
                    GradientStop { position: 0.7; color: root.cup.crown }
                    GradientStop { position: 1; color: Qt.darker(root.cup.crown, 1.15) }
                }
                startX: root.cx - drink.w * drink.cr; startY: drink.cy
                PathArc { x: root.cx + drink.w * drink.cr; y: drink.cy; radiusX: drink.w * drink.cr; radiusY: drink.w * drink.cr * root.k; direction: PathArc.Clockwise }
                PathArc { x: root.cx - drink.w * drink.cr; y: drink.cy; radiusX: drink.w * drink.cr; radiusY: drink.w * drink.cr * root.k; direction: PathArc.Clockwise }
            }
        }
        Repeater { // crema's tiger flecks, on coffee
            model: root.cup.milky || root.cup.topping || !root.cup.shotFill ? 0 : 14
            Rectangle {
                required property int index
                readonly property real r: Math.sqrt((index + 0.5) / 14) * 0.75
                readonly property real t: index * 2.39996
                x: root.cx + Math.cos(t) * r * drink.w - width / 2
                y: drink.cy + Math.sin(t) * r * drink.w * root.k - height / 2
                width: 3 + index % 3
                height: 1.6
                radius: 0.8
                rotation: t * 57
                color: "#8a5530"
                opacity: 0.5
            }
        }
        Shape { // the topping's tint, thickest in the middle
            visible: root.cup.topping !== ""
            anchors.fill: parent
            opacity: 0.2 + 0.4 * root.cup.dust
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillGradient: RadialGradient {
                    centerX: root.cx; centerY: drink.cy; centerRadius: drink.w * 0.85; focalX: root.cx; focalY: drink.cy
                    GradientStop { position: 0; color: root.cup.dustTone }
                    GradientStop { position: 1; color: "transparent" }
                }
                startX: root.cx - drink.w * 0.85; startY: drink.cy
                PathArc { x: root.cx + drink.w * 0.85; y: drink.cy; radiusX: drink.w * 0.85; radiusY: drink.w * 0.85 * root.k; direction: PathArc.Clockwise }
                PathArc { x: root.cx - drink.w * 0.85; y: drink.cy; radiusX: drink.w * 0.85; radiusY: drink.w * 0.85 * root.k; direction: PathArc.Clockwise }
            }
        }
        Repeater { // the topping
            model: root.cup.topping ? Math.round(90 * root.cup.dust) : 0
            Rectangle {
                required property int index
                readonly property real r: Math.sqrt((index + 0.5) / 90) * 0.86
                readonly property real t: index * 2.39996
                x: root.cx + Math.cos(t) * r * drink.w - width / 2
                y: drink.cy + Math.sin(t) * r * drink.w * root.k - height / 2
                width: index % 5 ? 1.1 : 1.9
                height: width
                radius: width / 2
                color: index % 3 ? Qt.darker(root.cup.dustTone, 1.2) : Qt.lighter(root.cup.dustTone, 1.25)
                opacity: 0.45 + (index * 7 % 10) / 25
            }
        }
        Repeater { // ice, the cubes' tops showing through the surface
            model: root.cup.ice ? 4 : 0
            Rectangle {
                required property int index
                readonly property real s: drink.w * 0.42
                x: root.cx + [-0.5, 0.1, -0.12, 0.42][index] * drink.w - width / 2
                y: drink.cy + [-0.3, -0.45, 0.35, 0.1][index] * drink.w * root.k - height / 2
                width: s
                height: s * 0.62
                radius: s * 0.16
                rotation: [-12, 18, 6, -24][index]
                color: "#a0eef7fa"
                border.width: 1
                border.color: "#e0ffffff"
                Rectangle {
                    x: parent.width * 0.15
                    y: parent.height * 0.18
                    width: parent.width * 0.5
                    height: 1.5
                    radius: 0.75
                    color: "#ffffff"
                }
            }
        }
        Rectangle { // a glint of light on it
            x: root.cx - drink.w * 0.45
            y: drink.cy - drink.w * root.k * 0.55
            width: drink.w * 0.35
            height: 2
            radius: 1
            color: "#ffffff"
            opacity: 0.35
        }
    }

    // ---- the body, over all of the inside below the near lip ----
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: root.edge
            strokeWidth: 1
            joinStyle: ShapePath.RoundJoin
            fillGradient: LinearGradient { // round, lit from the front left
                x1: root.cx - root.a; y1: 0; x2: root.cx + root.a; y2: 0
                GradientStop { position: 0; color: Qt.darker(root.body, 1.2) }
                GradientStop { position: 0.28; color: Qt.lighter(root.body, 1.04) }
                GradientStop { position: 0.45; color: root.body }
                GradientStop { position: 0.85; color: Qt.darker(root.body, 1.12) }
                GradientStop { position: 1; color: Qt.darker(root.body, 1.3) }
            }
            startX: root.cx - root.a; startY: root.mY
            PathArc { x: root.cx + root.a; y: root.mY; radiusX: root.a; radiusY: root.e; direction: PathArc.Counterclockwise }
            PathCubic {
                x: root.cx + root.f; y: root.bY
                control1X: root.bowl ? root.cx + root.a + 1 : root.cx + root.a; control1Y: root.bowl ? root.mY + (root.bY - root.mY) * 0.62 : root.mY
                control2X: root.bowl ? root.cx + root.f + root.a * 0.3 : root.cx + root.f; control2Y: root.bY
            }
            PathArc { x: root.cx - root.f; y: root.bY; radiusX: root.f; radiusY: root.f * root.k; direction: PathArc.Clockwise }
            PathCubic {
                x: root.cx - root.a; y: root.mY
                control1X: root.bowl ? root.cx - root.f - root.a * 0.3 : root.cx - root.f; control1Y: root.bY
                control2X: root.bowl ? root.cx - root.a - 1 : root.cx - root.a; control2Y: root.bowl ? root.mY + (root.bY - root.mY) * 0.62 : root.mY
            }
        }
        ShapePath { // the long light down the left
            fillColor: "transparent"
            strokeColor: "#90ffffff"
            strokeWidth: root.ware === "demitasse" ? 2 : 3
            capStyle: ShapePath.RoundCap
            startX: root.cx - root.a * 0.62; startY: root.mY + root.e + 5
            PathQuad {
                x: root.cx - root.f * 0.7; y: root.bY - (root.bowl ? 6 : 10)
                controlX: root.cx - root.a * (root.bowl ? 0.75 : 0.66); controlY: (root.mY + root.bY) / 2
            }
        }
    }

    // ---- the mug: speckles, the glaze it was dipped in, a drip or two ----
    Repeater {
        model: root.ware === "mug" ? 26 : 0
        Rectangle {
            required property int index
            // a steady scatter: the fractions of two sines, not a pattern the eye picks out
            readonly property real t: Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1
            readonly property real yy: root.mY + root.e + 4 + Math.abs(Math.sin(index * 78.233) * 24634.6345) % 1 * (root.bY - root.mY) * 0.36
            x: root.cx + (t * 2 - 1) * root.side(yy) * 0.86
            y: yy
            width: index % 4 ? 1.4 : 2.2
            height: width
            radius: width / 2
            color: "#5a3a26"
            opacity: 0.35
        }
    }
    Shape {
        id: gz
        visible: root.ware === "mug"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        readonly property real gy: root.mY + (root.bY - root.mY) * 0.5
        readonly property real gl: root.cx - root.side(gy)
        readonly property real gr: root.cx + root.side(gy)
        ShapePath {
            strokeColor: "transparent"
            fillGradient: LinearGradient {
                x1: root.cx - root.a; y1: 0; x2: root.cx + root.a; y2: 0
                GradientStop { position: 0; color: "#4e2a1c" }
                GradientStop { position: 0.28; color: "#9a5a3c" }
                GradientStop { position: 0.5; color: "#7a3f2a" }
                GradientStop { position: 1; color: "#3f2116" }
            }
            startX: gz.gl; startY: gz.gy
            PathQuad { x: root.cx - root.a * 0.45; y: gz.gy + 6; controlX: root.cx - root.a * 0.75; controlY: gz.gy + 7 }
            PathQuad { x: root.cx - root.a * 0.25; y: gz.gy + 18; controlX: root.cx - root.a * 0.38; controlY: gz.gy + 17 }
            PathQuad { x: root.cx - root.a * 0.08; y: gz.gy + 8; controlX: root.cx - root.a * 0.14; controlY: gz.gy + 18 }
            PathQuad { x: root.cx + root.a * 0.4; y: gz.gy + 10; controlX: root.cx + root.a * 0.15; controlY: gz.gy + 6 }
            PathQuad { x: root.cx + root.a * 0.55; y: gz.gy + 22; controlX: root.cx + root.a * 0.5; controlY: gz.gy + 22 }
            PathQuad { x: root.cx + root.a * 0.66; y: gz.gy + 9; controlX: root.cx + root.a * 0.61; controlY: gz.gy + 21 }
            PathQuad { x: gz.gr; y: gz.gy; controlX: root.cx + root.a * 0.86; controlY: gz.gy + 4 }
            PathLine { x: root.cx + root.f; y: root.bY }
            PathArc { x: root.cx - root.f; y: root.bY; radiusX: root.f; radiusY: root.f * root.k; direction: PathArc.Clockwise }
            PathLine { x: gz.gl; y: gz.gy }
        }
        ShapePath { // the glaze's own shine
            fillColor: "transparent"
            strokeColor: "#50ffffff"
            strokeWidth: 2.5
            capStyle: ShapePath.RoundCap
            startX: root.cx - root.a * 0.6; startY: gz.gy + 12
            PathLine { x: root.cx - root.f * 0.66; y: root.bY - 4 }
        }
    }

    // ---- the paper cup's ribbed sleeve, a bean printed on it ----
    Shape {
        id: sleeve
        visible: root.ware === "paper"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        readonly property real y1: root.mY + (root.bY - root.mY) * 0.34
        readonly property real y2: root.mY + (root.bY - root.mY) * 0.74
        ShapePath {
            strokeColor: "#7a5434"
            strokeWidth: 1
            fillGradient: LinearGradient {
                x1: root.cx - root.a; y1: 0; x2: root.cx + root.a; y2: 0
                GradientStop { position: 0; color: "#8c6040" }
                GradientStop { position: 0.3; color: "#c89668" }
                GradientStop { position: 0.55; color: "#b8865a" }
                GradientStop { position: 1; color: "#7c5232" }
            }
            startX: root.cx - root.side(sleeve.y1) - 1; startY: sleeve.y1
            PathArc { x: root.cx + root.side(sleeve.y1) + 1; y: sleeve.y1; radiusX: root.side(sleeve.y1) + 1; radiusY: (root.side(sleeve.y1) + 1) * root.k; direction: PathArc.Counterclockwise }
            PathLine { x: root.cx + root.side(sleeve.y2) + 1; y: sleeve.y2 }
            PathArc { x: root.cx - root.side(sleeve.y2) - 1; y: sleeve.y2; radiusX: root.side(sleeve.y2) + 1; radiusY: (root.side(sleeve.y2) + 1) * root.k; direction: PathArc.Clockwise }
            PathLine { x: root.cx - root.side(sleeve.y1) - 1; y: sleeve.y1 }
        }
    }
    Repeater { // the ribs, round the sleeve
        model: root.ware === "paper" ? 5 : 0
        Shape {
            required property int index
            readonly property real yy: sleeve.y1 + (sleeve.y2 - sleeve.y1) * (index + 1) / 6
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: "transparent"
                strokeColor: "#30000000"
                strokeWidth: 1
                startX: root.cx - root.side(yy); startY: yy
                PathArc { x: root.cx + root.side(yy); y: yy; radiusX: root.side(yy); radiusY: root.side(yy) * root.k; direction: PathArc.Counterclockwise }
            }
        }
    }
    Item { // the bean on the sleeve
        visible: root.ware === "paper"
        x: root.cx - 8
        y: (sleeve.y1 + sleeve.y2) / 2 + root.side(sleeve.y2) * root.k * 0.8 - 7
        width: 16
        height: 12
        Rectangle {
            anchors.fill: parent
            radius: height / 2
            color: "#f1e4cf"
            rotation: -20
            Rectangle {
                anchors.centerIn: parent
                width: parent.width - 4
                height: 1.6
                radius: 0.8
                color: "#9a6838"
                rotation: 8
            }
        }
    }

    // ---- the rim: a gold line under it on porcelain, a rolled lip on paper ----
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: "transparent"
            strokeColor: root.ware === "paper" ? "#fbf8f2" : Qt.lighter(root.body, 1.04)
            strokeWidth: root.ware === "paper" ? 3.5 : 2.5
            startX: root.cx - root.a; startY: root.mY
            PathArc { x: root.cx + root.a; y: root.mY; radiusX: root.a; radiusY: root.e; direction: PathArc.Clockwise }
            PathArc { x: root.cx - root.a; y: root.mY; radiusX: root.a; radiusY: root.e; direction: PathArc.Clockwise }
        }
        ShapePath { // the near lip's own shadow line
            fillColor: "transparent"
            strokeColor: root.edge
            strokeWidth: 0.8
            startX: root.cx - root.a - 1; startY: root.mY + 1
            PathArc { x: root.cx + root.a + 1; y: root.mY + 1; radiusX: root.a + 1; radiusY: root.e + 1; direction: PathArc.Counterclockwise }
        }
        ShapePath {
            fillColor: "transparent"
            strokeColor: root.bowl ? "#c9a25a" : "transparent"
            strokeWidth: 1.2
            startX: root.cx - root.side(root.mY + 5); startY: root.mY + 5
            PathArc { x: root.cx + root.side(root.mY + 5); y: root.mY + 5; radiusX: root.side(root.mY + 5); radiusY: root.side(root.mY + 5) * root.k; direction: PathArc.Counterclockwise }
        }
    }

    // ---- the lid, on a paper cup that is done: a dark dome, a sip hole at the front ----
    Shape {
        visible: root.ware === "paper" && root.cup.lid
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "#1e1612"
            strokeWidth: 1
            fillGradient: LinearGradient {
                x1: root.cx - root.a; y1: 0; x2: root.cx + root.a; y2: 0
                GradientStop { position: 0; color: "#2a1e18" }
                GradientStop { position: 0.3; color: "#54423a" }
                GradientStop { position: 1; color: "#221812" }
            }
            startX: root.cx - root.a - 3; startY: root.mY
            PathLine { x: root.cx - root.a + 3; y: root.mY - 7 }
            PathArc { x: root.cx + root.a - 3; y: root.mY - 7; radiusX: root.a - 3; radiusY: (root.a - 3) * root.k; direction: PathArc.Clockwise }
            PathLine { x: root.cx + root.a + 3; y: root.mY }
            PathArc { x: root.cx - root.a - 3; y: root.mY; radiusX: root.a + 3; radiusY: root.e + 1.5; direction: PathArc.Clockwise }
        }
        ShapePath { // its top
            strokeColor: "#6a5850"
            strokeWidth: 1
            fillColor: "#3a2c25"
            startX: root.cx - root.a + 3; startY: root.mY - 7
            PathArc { x: root.cx + root.a - 3; y: root.mY - 7; radiusX: root.a - 3; radiusY: (root.a - 3) * root.k; direction: PathArc.Clockwise }
            PathArc { x: root.cx - root.a + 3; y: root.mY - 7; radiusX: root.a - 3; radiusY: (root.a - 3) * root.k; direction: PathArc.Clockwise }
        }
        ShapePath { // the sip hole
            strokeColor: "transparent"
            fillColor: "#120c0a"
            startX: root.cx + root.a * 0.25; startY: root.mY - 7 + (root.a - 3) * root.k * 0.55
            PathArc { x: root.cx + root.a * 0.55; y: root.mY - 7 + (root.a - 3) * root.k * 0.55; radiusX: root.a * 0.15; radiusY: 2.5; direction: PathArc.Clockwise }
            PathArc { x: root.cx + root.a * 0.25; y: root.mY - 7 + (root.a - 3) * root.k * 0.55; radiusX: root.a * 0.15; radiusY: 2.5; direction: PathArc.Clockwise }
        }
        ShapePath { // light across the top
            fillColor: "transparent"
            strokeColor: "#60ffffff"
            strokeWidth: 1.5
            capStyle: ShapePath.RoundCap
            startX: root.cx - root.a * 0.6; startY: root.mY - 9
            PathQuad { x: root.cx - root.a * 0.1; y: root.mY - 7 - (root.a - 3) * root.k * 0.85; controlX: root.cx - root.a * 0.45; controlY: root.mY - 7 - (root.a - 3) * root.k }
        }
    }
}
