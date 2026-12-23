import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs
import "../theme/glyphs/Circuit.js" as Circuit

// One drawing of a look's own set, on its 24 px grid, in that set's style (its rule in Nib.js or Circuit.js), or a
// shared skeleton drawn in that set's pen (Skeleton.js):
//   nib      the strokes inked with a broad nib: the thin line laid down at copies spread along the nib's edge, so the
//            stroke is thick across the nib and thin along it, its ends cut square to the nib; the gilt fill under it
//   circuit  one trail, square caps and mitred joins, in whole pixels on the pixel grid (Circuit.snap)
// Either way what is not reached (a level, a thing switched off) is drawn faint.
Item {
    id: root

    required property string set
    required property string name
    property real size: 20
    property color color: Theme.c.ink
    property bool solid: false // a gauge filling up: the drawing's level block is lit too

    readonly property var d: Glyphs.at(set, name, size)
    readonly property var rule: Glyphs.ruleOf(set) ?? ({})
    readonly property bool nib: set === "nib"
    readonly property bool small: size <= (rule.smallAt ?? 0)
    readonly property real thin: small ? rule.smallThin ?? 0 : rule.thin ?? 0
    readonly property real reach: ((small ? rule.smallThick : rule.thick) ?? 0) - thin // the nib's width past the thin line
    readonly property real angle: (rule.angle ?? 0) * Math.PI / 180

    implicitWidth: size
    implicitHeight: size

    Item {
        visible: !!root.d && root.nib
        width: 24
        height: 24
        scale: root.size / 24
        transformOrigin: Item.TopLeft

        Shape { // the lit part under the ink
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: -1
                fillColor: Theme.dark ? root.rule.gilt?.[0] ?? "transparent" : root.rule.gilt?.[1] ?? "transparent"
                PathSvg { path: root.nib ? root.d?.gilt ?? "" : "" }
            }
        }
        Repeater { // the ink, and what is not reached faint (one layer, so the overlapping copies don't add up)
            model: root.nib ? [root.d?.faint ?? "", root.d?.d ?? ""] : []
            Item {
                id: ink
                required property string modelData
                required property int index
                anchors.fill: parent
                opacity: index === 0 ? root.rule.faint ?? 0.35 : 1
                layer.enabled: index === 0 && modelData !== ""
                layer.textureSize: Qt.size(Math.ceil(root.size * 2), Math.ceil(root.size * 2)) // at the real size, not the 24 px grid
                layer.smooth: true
                Repeater { // the thin line at points along the nib's edge
                    model: ink.modelData ? 7 : 0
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
                            PathSvg { path: ink.modelData }
                        }
                    }
                }
            }
        }
    }
    Shape { // circuit: the trail, a gauge's level block, and the faint trail, in real pixels
        visible: !!root.d && !root.nib
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillColor: root.color
            PathSvg { path: root.nib || !root.solid ? "" : Circuit.snap(root.d?.level ?? "", root.size) }
        }
        ShapePath {
            strokeWidth: Circuit.width(root.size)
            strokeColor: Qt.rgba(root.color.r, root.color.g, root.color.b, root.color.a * (root.rule.faint ?? 0.35))
            fillColor: "transparent"
            capStyle: ShapePath.SquareCap
            joinStyle: ShapePath.MiterJoin
            PathSvg { path: root.nib ? "" : Circuit.snap(root.d?.faint ?? "", root.size) }
        }
        ShapePath {
            strokeWidth: Circuit.width(root.size)
            strokeColor: root.color
            fillColor: "transparent"
            capStyle: ShapePath.SquareCap
            joinStyle: ShapePath.MiterJoin
            PathSvg { path: root.nib ? "" : Circuit.snap(root.d?.d ?? "", root.size) }
        }
    }
}
