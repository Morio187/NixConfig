import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Wayland

// One rounded screen corner: black outside a quarter circle, so the display reads as a rounded glass.
// Click-through, over everything.
PanelWindow {
    id: root

    required property int at // 0 top left, 1 top right, 2 bottom right, 3 bottom left
    readonly property int r: 12

    WlrLayershell.namespace: "crema-corner"
    WlrLayershell.layer: WlrLayer.Overlay
    exclusionMode: ExclusionMode.Ignore
    anchors {
        top: at < 2
        bottom: at >= 2
        left: at === 0 || at === 3
        right: at === 1 || at === 2
    }
    implicitWidth: r
    implicitHeight: r
    color: "transparent"
    mask: Region {}

    // drawn for the top left, turned for the others
    Shape {
        anchors.fill: parent
        rotation: root.at * 90
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillColor: "black"
            PathSvg { path: `M0 0H${root.r}A${root.r} ${root.r} 0 0 0 0 ${root.r}Z` }
        }
    }
}
