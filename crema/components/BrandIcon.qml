import QtQuick
import QtQuick.Shapes

// A brand app's logo as an original flat drawing (theme/glyphs/Brands.js): colour layers on a 24 px grid, scaled to
// fill the item.
Item {
    id: root

    property var layers: [] // [[path, colour]…]

    Repeater {
        model: root.layers
        Shape {
            required property var modelData
            width: 24
            height: 24
            scale: Math.min(root.width, root.height) / 24
            transformOrigin: Item.TopLeft
            x: (root.width - Math.min(root.width, root.height)) / 2
            y: (root.height - Math.min(root.width, root.height)) / 2
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillRule: ShapePath.OddEvenFill
                strokeWidth: -1
                fillColor: modelData[1]
                PathSvg { path: modelData[0] }
            }
        }
    }
}
