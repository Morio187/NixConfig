import QtQuick
import qs.theme

// Matcha's bamboo frame (Theme.world.outline "bamboo"): the panel's thick edge is a cane, with a node across it every
// 44 px or so, a dark ring and a light one beside it, standing 2 px proud of the edge. Painted again only on resize.
Canvas {
    id: root

    property real edge: Theme.border
    readonly property bool on: Theme.world.outline === "bamboo"
    readonly property color dark: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.7)
    readonly property color light: Qt.rgba(Theme.c.foam.r, Theme.c.foam.g, Theme.c.foam.b, 0.7)

    visible: on
    anchors.fill: parent
    anchors.margins: -2
    onDarkChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()
    onVisibleChanged: requestPaint()
    onPaint: {
        const c = getContext("2d"), w = width, h = height, e = edge + 4; // across the edge and 2 px either side
        c.reset();
        if (!visible || w < 30 || h < 20)
            return;
        const node = (x, y, across) => {
            c.fillStyle = dark;
            across ? c.fillRect(x, y, 3, e) : c.fillRect(x, y, e, 3);
            c.fillStyle = light;
            across ? c.fillRect(x + 3, y, 1, e) : c.fillRect(x, y + 3, e, 1);
        };
        // along the top and the foot, evenly, none in a corner
        const nx = Math.max(1, Math.round(w / 44)), sx = w / (nx + 1);
        for (let k = 1; k <= nx; k++) {
            node(Math.round(k * sx), 0, true);
            node(Math.round(k * sx + sx * 0.3), h - e, true);
        }
        if (h < 60)
            return;
        const ny = Math.max(1, Math.round(h / 44)), sy = h / (ny + 1);
        for (let k = 1; k <= ny; k++) {
            node(0, Math.round(k * sy), false);
            node(w - e, Math.round(k * sy + sy * 0.3), false);
        }
    }
}
