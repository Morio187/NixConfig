import QtQuick
import qs.theme

// A theme world's trim on a glass panel (Theme.world.trim): "double" draws a second line inside the edge
// (a dialog box, a maze wall); any other name lays a strip along the foot of popups (strong glass), tiled
// from theme/textures/<trim>-latte.svg / -espresso.svg (Overworld's brick ground). No trim in the house look.
Item {
    id: root

    property bool strong: false
    property real radius: 0
    property int edge: 1
    readonly property string kind: Theme.world.trim

    Rectangle {
        visible: root.kind === "double"
        anchors.fill: parent
        anchors.margins: root.edge + 2
        radius: Math.max(0, root.radius - root.edge - 2)
        color: "transparent"
        border.width: Math.max(1, root.edge - 1)
        border.color: Theme.c.brass
    }
    Image {
        visible: root.strong && root.kind !== "" && root.kind !== "double"
        source: visible ? Qt.resolvedUrl(`../theme/textures/${root.kind}-${Theme.dark ? "espresso" : "latte"}.svg`) : ""
        x: Math.max(root.edge, root.radius)
        width: root.width - 2 * x
        y: root.height - root.edge - height
        height: sourceSize.height
        fillMode: Image.TileHorizontally
        horizontalAlignment: Image.AlignLeft
        smooth: false
        asynchronous: true
    }
}
