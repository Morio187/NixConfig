import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// One drawing of a look's own set, on its 24 px grid, in that set's style (its rule in Nib.js or Circuit.js):
//   nib      the strokes inked with a broad nib: the thin line laid down at copies spread along the nib's edge, so the
//            stroke is thick across the nib and thin along it, its ends cut square to the nib; the gilt fill under it
//   circuit  one trail, square caps and mitred joins, never under the rule's least width in real pixels
Item {
    id: root

    required property string set
    required property string name
    property real size: 20
    property color color: Theme.c.ink
    property bool solid: false // a gauge filling up: the drawing's level block is lit too

    readonly property var d: Glyphs.of(set, name)
    readonly property var rule: Glyphs.ruleOf(set) ?? ({})
    readonly property bool nib: set === "nib"
    readonly property bool small: size <= (rule.smallAt ?? 0)
    readonly property real thin: small ? rule.smallThin ?? 0 : rule.thin ?? 0
    readonly property real reach: ((small ? rule.smallThick : rule.thick) ?? 0) - thin // the nib's width past the thin line
    readonly property real angle: (rule.angle ?? 0) * Math.PI / 180

    implicitWidth: size
    implicitHeight: size

    Item {
        visible: !!root.d
        width: 24
        height: 24
        scale: root.size / 24
        transformOrigin: Item.TopLeft

        Shape { // the lit part under the ink (nib), or a gauge's level block (circuit)
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: -1
                fillColor: !root.nib ? root.color : Theme.dark ? root.rule.gilt?.[0] ?? "transparent" : root.rule.gilt?.[1] ?? "transparent"
                PathSvg { path: root.nib ? root.d?.gilt ?? "" : root.solid ? root.d?.level ?? "" : "" }
            }
        }
        Repeater { // nib: the thin line at points along the nib's edge
            model: root.nib ? 7 : 0
            Shape {
                required property int index
                readonly property real t: (index / 6 - 0.5) * root.reach
                width: 24
                height: 24
                x: t * Math.cos(root.angle)
                y: -t * Math.sin(root.angle)
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeWidth: root.thin
                    strokeColor: root.color
                    fillColor: "transparent"
                    capStyle: ShapePath.FlatCap
                    joinStyle: ShapePath.MiterJoin
                    PathSvg { path: root.d?.d ?? "" }
                }
            }
        }
        Shape { // circuit: the trail
            visible: !root.nib
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: Math.max(root.rule.stroke ?? 0, (root.rule.minPx ?? 0) * 24 / root.size)
                strokeColor: root.color
                fillColor: "transparent"
                capStyle: ShapePath.SquareCap
                joinStyle: ShapePath.MiterJoin
                PathSvg { path: root.nib ? "" : root.d?.d ?? "" }
            }
        }
    }
}
