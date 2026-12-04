import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Wayland
import qs.services as Svc // bare State would be QtQuick's State type

// One rounded screen corner: black outside a quarter circle, so the display reads as a rounded glass.
// Click-through, over everything, except a hot corner: its outermost 3 px open a panel when the pointer rests there.
PanelWindow {
    id: root

    required property int at // 0 top left, 1 top right, 2 bottom right, 3 bottom left
    readonly property int r: 12
    property string hot: "" // the panel a pointer resting in this corner opens; "" for none
    readonly property int tipX: at === 1 || at === 2 ? r - 3 : 0
    readonly property int tipY: at >= 2 ? r - 3 : 0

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
    mask: Region { x: root.tipX; y: root.tipY; width: root.hot ? 3 : 0; height: root.hot ? 3 : 0 }

    MouseArea {
        x: root.tipX
        y: root.tipY
        width: 3
        height: 3
        hoverEnabled: root.hot !== ""
        onContainsMouseChanged: containsMouse ? dwell.restart() : dwell.stop()
        Timer {
            id: dwell
            interval: 120 // a pass-through on the way somewhere else does not count (as the bar's top-left one)
            onTriggered: if (Svc.State.open !== root.hot) Svc.State.toggle(root.hot)
        }
    }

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
