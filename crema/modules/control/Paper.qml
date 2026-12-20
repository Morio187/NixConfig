import QtQuick
import QtQuick.Shapes
import QtQuick.Effects
import qs.theme

// A sheet of paper lying on the panel: a soft shadow under it and a dotted line printed just inside
// the edge. fold turns the bottom-right corner over, the way a napkin's does. Put content on top of it.
Item {
    id: root

    property bool fold: false

    readonly property real r: Theme.radius
    readonly property real cut: fold ? 18 : 0

    // rounded rectangle; with a cut, the bottom-right corner is a straight diagonal instead
    function outline(x: real, y: real, w: real, h: real, r: real, c: real): string {
        const corner = c > 0 ? `V${y + h - c}L${x + w - c} ${y + h}` : `V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}`;
        return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}${corner}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    }

    Shape {
        id: sheet
        anchors.fill: parent
        visible: false
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            fillColor: Theme.c.surface
            strokeColor: "transparent"
            PathSvg { path: root.outline(0, 0, root.width, root.height, root.r, root.cut) }
        }
    }
    MultiEffect {
        source: sheet
        anchors.fill: sheet
        shadowEnabled: true
        shadowColor: Theme.c.shadow
        shadowBlur: Theme.blur(0.4)
        shadowVerticalOffset: 2
    }

    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer

        // the printed border
        ShapePath {
            fillColor: "transparent"
            strokeColor: Theme.c.inkFaint
            strokeWidth: 1.2
            strokeStyle: ShapePath.DashLine
            dashPattern: [0.01, 3]
            capStyle: ShapePath.RoundCap
            PathSvg { path: root.outline(5, 5, root.width - 10, root.height - 10, root.r - 2, Math.max(0, root.cut - 2)) }
        }
        // the folded-over flap, its back a shade darker
        ShapePath {
            fillColor: root.fold ? Theme.c.raised : "transparent"
            strokeColor: "transparent"
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.fold ? `M${root.width} ${root.height - root.cut}L${root.width - root.cut} ${root.height - root.cut}L${root.width - root.cut} ${root.height}Z` : "" }
        }
    }
}
