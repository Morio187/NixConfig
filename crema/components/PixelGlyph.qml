import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// One hand-drawn icon from a world's glyph set (theme/glyphs), in the set's render style: hard square cells,
// scanlines, dots, stitches, a traced line... cell is the size of one drawing cell in screen pixels; hard styles
// want whole numbers so every edge stays on the grid, smooth ones take any size.
Item {
    id: root

    required property string set
    required property string name
    property real cell: 2
    property color color: Theme.c.ink
    property bool heavy: false // fattened for small sizes (Glyphs.heavy): fills outlined in their colour, lines ×1.9

    readonly property var shape: Glyphs.shape(set, name, heavy)

    implicitWidth: (shape?.w ?? 0) * cell
    implicitHeight: (shape?.h ?? 0) * cell

    Shape {
        visible: !!root.shape
        width: root.shape?.w ?? 0
        height: root.shape?.h ?? 0
        scale: root.cell
        transformOrigin: Item.TopLeft
        antialiasing: root.shape?.smooth ?? false
        preferredRendererType: root.shape?.smooth ? Shape.CurveRenderer : Shape.GeometryRenderer

        // a voxel's shaded side, dropped behind the face
        ShapePath {
            strokeWidth: -1
            fillColor: Qt.rgba(root.color.r, root.color.g, root.color.b, 0.4)
            PathSvg { path: root.shape?.shade ?? "" }
        }
        ShapePath {
            strokeWidth: root.heavy ? 0.36 : -1
            strokeColor: root.heavy ? root.color : "transparent"
            joinStyle: ShapePath.RoundJoin
            fillColor: root.color
            PathSvg { path: root.shape?.fill ?? "" }
        }
        ShapePath {
            strokeWidth: root.shape?.sw ? root.shape.sw * (root.heavy ? 1.9 : 1) : -1
            strokeColor: root.shape?.sw ? root.color : "transparent"
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.shape?.stroke ?? "" }
        }
    }
}
