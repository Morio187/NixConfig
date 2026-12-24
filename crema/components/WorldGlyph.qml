import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs
import "../theme/glyphs/Circuit.js" as Circuit

// One drawing of a look's own set, on its 24 px grid, in that set's style (its rule: Nib.js, Circuit.js, Pixel.js), or a
// shared skeleton drawn in that set's pen (Skeleton.js). The rule's engine draws it:
//   nib      the strokes inked with a broad nib: the thin line laid down at copies spread along the nib's edge, so the
//            stroke is thick across the nib and thin along it, its ends cut square to the nib; the gilt fill under it
//   circuit  one trail, square caps and mitred joins, in whole pixels on the pixel grid (Circuit.snap, by the set's rule)
//   house    the house's own pen (HouseGlyph): a house-family look's props beside the house's marks (HouseLooks.js)
// Either way what is not reached (a level, a thing switched off) is drawn faint, and a gauge filling up (solid) lights
// its level block.
Item {
    id: root

    required property string set
    required property string name
    property real size: 20
    property color color: Theme.c.ink
    property bool solid: false // a gauge filling up: the drawing's level block is lit too

    readonly property var d: Glyphs.at(set, name, size)
    readonly property var rule: Glyphs.ruleOf(set) ?? ({})
    readonly property bool nib: rule.engine === "nib"
    readonly property bool house: rule.engine === "house"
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

        Shape { // a gauge's level (a full goblet, a full chest): the thing filled in a tint of the caller's colour, under
            // the gilt, so the ink lines inside it (the chest's straps) stay seen
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: -1
                fillColor: Qt.rgba(root.color.r, root.color.g, root.color.b, root.color.a * 0.4)
                PathSvg { path: root.nib && root.solid ? root.d?.level ?? "" : "" }
            }
        }
        Shape { // the lit part under the ink
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: -1
                fillColor: Theme.dark ? root.rule.gilt?.[0] ?? "transparent" : root.rule.gilt?.[1] ?? "transparent"
                PathSvg { path: root.nib ? root.d?.gilt ?? "" : "" }
            }
        }
        Shape { // what is not reached, faint: one even stroke as wide as the nib (seven faint copies would add up)
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: root.thin + root.reach * 0.6
                strokeColor: Qt.rgba(root.color.r, root.color.g, root.color.b, root.color.a * (root.rule.faint ?? 0.35))
                fillColor: "transparent"
                capStyle: ShapePath.FlatCap
                joinStyle: ShapePath.MiterJoin
                PathSvg { path: root.nib ? root.d?.faint ?? "" : "" }
            }
        }
        Repeater { // the ink: the thin line at points along the nib's edge
            model: root.nib && root.d?.d ? 7 : 0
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
    }
    Loader {
        active: !!root.d && root.house
        sourceComponent: HouseGlyph {
            name: root.name
            d: root.d
            size: root.size
            color: root.color
            solid: root.solid
        }
    }
    Shape { // circuit: the trail, a lit block (a full thing, a gauge's level), and the faint trail, in real pixels
        visible: !!root.d && !root.nib && !root.house
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillColor: root.color
            PathSvg { path: root.nib || root.house ? "" : Circuit.snap((root.d?.fill ?? "") + (root.solid ? root.d?.level ?? "" : ""), root.size, root.rule) }
        }
        ShapePath {
            strokeWidth: Circuit.width(root.size, root.nib ? null : root.rule)
            strokeColor: Qt.rgba(root.color.r, root.color.g, root.color.b, root.color.a * (root.rule.faint ?? 0.35))
            fillColor: "transparent"
            capStyle: ShapePath.SquareCap
            joinStyle: ShapePath.MiterJoin
            PathSvg { path: root.nib || root.house ? "" : Circuit.snap(root.d?.faint ?? "", root.size, root.rule) }
        }
        ShapePath {
            strokeWidth: Circuit.width(root.size, root.nib ? null : root.rule)
            strokeColor: root.color
            fillColor: "transparent"
            capStyle: ShapePath.SquareCap
            joinStyle: ShapePath.MiterJoin
            PathSvg { path: root.nib || root.house ? "" : Circuit.snap(root.d?.d ?? "", root.size, root.rule) }
        }
    }
}
