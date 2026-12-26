import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs
import "../theme/glyphs/Circuit.js" as Circuit

// One of a theme world's own drawings (theme/glyphs/Props.js): a smooth 24 px drawing, outlined in 2 px round
// strokes like the house CoffeeIcon, or solid (a gauge filling up: the silhouette filled, its lines drawn over it, so a
// prop made mostly of lines, a fishing rod, a pickaxe, keeps its shape). With set "paint" it draws one colour layer of a
// painted prop (Glyphs.paintLayers). cell is a tenth of the icon's size, so the drawing is 10 cells across.
// A look with a set of its own (Glyphs.own) draws it in that set's style instead (WorldGlyph; the house family's, HouseGlyph).
Item {
    id: root

    required property string set
    required property string name
    property real cell: 2
    property color color: Theme.c.ink
    property bool solid: false
    property var gilt // a nib drawing's lit part in this colour instead of its rule's (WorldGlyph)

    readonly property var shape: set === "paint" ? Glyphs.layer(name) : Glyphs.shape(set, name)
    readonly property bool painted: set === "paint"
    readonly property bool house: Glyphs.ruleOf(set)?.engine === "house"

    implicitWidth: (shape?.w ?? 0) * cell
    implicitHeight: (shape?.h ?? 0) * cell

    Shape {
        visible: !!root.shape && !root.shape.style
        width: 24
        height: 24
        scale: root.shape?.pixel ? 1 : root.cell * Glyphs.box / 24 // a sprite's layer is put on whole pixels instead
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath { // the silhouette, or a paint layer
            fillRule: ShapePath.OddEvenFill
            strokeWidth: root.painted ? (root.shape?.stroke ? 1.5 : -1) : 2
            strokeColor: root.painted ? (root.shape?.stroke ? root.color : "transparent") : root.color
            fillColor: root.painted ? (root.shape?.stroke ? "transparent" : root.color) : root.solid ? root.color : "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.shape?.pixel ? Circuit.snap(root.shape.body, root.cell * Glyphs.box, root.shape.pixel) : root.shape?.body ?? "" }
        }
        ShapePath { // the detail lines
            strokeWidth: root.painted ? -1 : 2
            strokeColor: root.painted ? "transparent" : root.color
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.painted ? "" : root.shape?.line ?? "" }
        }
    }
    Loader {
        active: !!root.shape?.style && !root.house
        sourceComponent: WorldGlyph {
            set: root.set
            name: root.name
            size: root.cell * Glyphs.box
            color: root.color
            solid: root.solid
            gilt: root.gilt
        }
    }
    Loader {
        active: !!root.shape?.style && root.house
        sourceComponent: HouseGlyph {
            set: root.set
            name: root.name
            size: Math.round(root.cell * Glyphs.box)
            color: root.color
            solid: root.solid
        }
    }
}
