import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// One hand-drawn pixel icon from a world's glyph set (theme/glyphs), drawn as hard square cells.
// cell is the size of one pixel in screen pixels; whole numbers keep every edge on the grid.
Item {
    id: root

    required property string set
    required property string name
    property int cell: 2
    property color color: Theme.c.ink

    readonly property var shape: Glyphs.shape(set, name)

    implicitWidth: (shape?.w ?? 0) * cell
    implicitHeight: (shape?.h ?? 0) * cell

    Shape {
        visible: !!root.shape
        width: root.shape?.w ?? 0
        height: root.shape?.h ?? 0
        scale: root.cell
        transformOrigin: Item.TopLeft
        antialiasing: false

        ShapePath {
            strokeWidth: -1
            fillColor: root.color
            PathSvg { path: root.shape?.path ?? "" }
        }
    }
}
