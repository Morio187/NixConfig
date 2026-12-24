import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/House.js" as House
import "../theme/glyphs/Skeleton.js" as Sk

// One of the house look's own icons (theme/glyphs/House.js), on its 24 px grid: the outline, a faint part, and the
// one solid accent. At small sizes it takes the drawing's simpler variant and the thinner stroke (House.rule). A name the
// house doesn't draw itself is a shared skeleton in the house's pen (Skeleton.js). A house-family look's prop comes in as d
// (WorldGlyph); a gauge filling up (solid) tints its level under the outline, so the lines inside it stay seen.
Item {
    id: root

    required property string name
    property int size: 20
    property color color: Theme.c.ink
    property bool solid: false

    property var d: House.at(name, size) ?? Sk.pen("house", name, size, House.rule.smallAt)
    readonly property real stroke: House.stroke(size)

    implicitWidth: size
    implicitHeight: size

    Shape {
        visible: !!root.d
        width: 24
        height: 24
        scale: root.size / 24
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            strokeWidth: -1
            fillColor: Qt.rgba(root.color.r, root.color.g, root.color.b, root.color.a * 0.4)
            PathSvg { path: root.solid ? root.d?.level ?? "" : "" }
        }
        ShapePath {
            strokeWidth: -1
            fillColor: root.color
            PathSvg { path: root.d?.fill ?? "" }
        }
        ShapePath {
            strokeWidth: root.stroke
            strokeColor: Qt.rgba(root.color.r, root.color.g, root.color.b, root.color.a * House.rule.faint)
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.d?.faint ?? "" }
        }
        ShapePath {
            strokeWidth: root.stroke
            strokeColor: root.color
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.d?.d ?? "" }
        }
    }
}
