import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/House.js" as House
import "../theme/glyphs/Skeleton.js" as Sk
import "../theme/glyphs/Glyphs.js" as Glyphs

// One of the house look's own icons (theme/glyphs/House.js), on its 24 px grid: the outline, a faint part, and the
// one solid accent. At small sizes it takes the drawing's simpler variant and the thinner stroke (House.rule). A name the
// house doesn't draw itself is a shared skeleton in the house's pen (Skeleton.js). Given a house-family set
// (HouseLooks.js), it draws from that set: its props, and the house's marks; a gauge filling up (solid) tints its level.
Item {
    id: root

    required property string name
    property int size: 20
    property color color: Theme.c.ink
    property string set: ""
    property bool solid: false

    readonly property var d: set ? Glyphs.at(set, name, size) : House.at(name, size) ?? Sk.pen("house", name, size, House.rule.smallAt)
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

        ShapePath { // a gauge's level, tinted under the outline so every line inside it stays seen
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
