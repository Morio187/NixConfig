import QtQuick
import qs.theme

// Frosted panel body. Blur comes from Hyprland's layer rule on the window namespace.
// A theme world may make it solid, square, textured and bevelled (Themes.js, worlds), and a café look give it an
// outline of its own (Theme.world.outline): arched along the top, a tag, a shield, inked, pricked, a gable, skewed, a
// hull plate, a screen, taped, notched (Outline.qml) or a bamboo frame (Nodes.qml).
Rectangle {
    id: glass

    property bool strong: false
    readonly property string outline: Theme.world.outline
    readonly property color body: strong ? Theme.c.glassStrong : Theme.c.glass
    readonly property real arch: Math.min(height / 2, 40)
    // a skewed outline's lean (its cut at the top left and the foot right): content kept that far in on both sides stays inside
    readonly property real slant: shape.kind === "skew" ? shape.cut : 0

    color: shape.drawn ? "transparent" : body
    radius: Theme.radius
    topLeftRadius: outline === "arch" ? arch : radius
    topRightRadius: outline === "arch" ? arch : radius
    bottomLeftRadius: outline === "arch" ? Math.min(radius, 2) : radius
    bottomRightRadius: outline === "arch" ? Math.min(radius, 2) : radius
    border.width: shape.drawn ? 0 : Theme.world.bevel ? 1 : Theme.border
    border.color: Theme.c.brass

    Outline {
        id: shape
        anchors.fill: parent
        fill: glass.body
        edge: Theme.border
        radius: glass.radius
        double: Theme.world.trim === "double"
    }
    Texture {
        anchors.fill: parent
        // kept clear of chamfered, round, bowed or notched corners too
        anchors.margins: Math.max((shape.drawn ? Theme.border : parent.border.width) + parent.radius / 3, shape.inset)
        // kept inside a cut or arched outline
        anchors.leftMargin: Math.max(anchors.margins, shape.tall && shape.kind !== "skew" ? 0 : shape.cut, shape.kind === "awning" ? 8 : 0)
        anchors.rightMargin: Math.max(anchors.margins, shape.tall && shape.kind !== "skew" || shape.kind === "tag" ? 0 : shape.cut, shape.kind === "awning" ? 8 : 0)
        anchors.topMargin: Math.max(anchors.margins, shape.tall && shape.kind === "tag" ? shape.cut / 2 : 0, glass.outline === "arch" ? glass.arch / 3 : 0, shape.kind === "vanity" ? (shape.tall ? 9 : 5) : 0, shape.rise)
        anchors.bottomMargin: Math.max(anchors.margins, shape.kind === "outrigger" ? (shape.tall ? 28 : 8) : 0) // above the hull's curve
    }
    Trim {
        anchors.fill: parent
        strong: parent.strong
        radius: parent.radius
        edge: parent.border.width
        shaped: shape.drawn
    }
    Nodes {
        edge: Theme.border
    }
    Bevel {
        visible: Theme.world.bevel && !shape.drawn
        anchors.fill: parent
        anchors.margins: 1
    }

    Behavior on color { CAnim {} }
    Behavior on border.color { CAnim {} }
}
