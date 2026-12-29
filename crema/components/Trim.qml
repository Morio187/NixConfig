import QtQuick
import qs.theme

// A theme world's trim on a glass panel (Theme.world.trim): "double" draws a second line inside the edge
// (a dialog box, a maze wall); any other name lays a strip along the foot of popups (strong glass), tiled
// from theme/textures/<trim>-latte.svg / -espresso.svg (Overworld's brick ground). Two are drawn here on every
// panel: "fret" (a tea house's window frame: a line inside the edge whose corners step in, a small solid square in
// each step) and "pass" (a kitchen's steel: the bar brushed with a rail along its foot; a popup an order ticket,
// feed holes down both sides and its foot torn off in teeth). No trim in the house look.
Item {
    id: root

    property bool strong: false
    property real radius: 0
    property int edge: 1
    property bool shaped: false // the panel's own outline (Outline.qml) draws its double line
    readonly property string kind: Theme.world.trim

    Rectangle {
        visible: root.kind === "double" && !root.shaped
        anchors.fill: parent
        anchors.margins: root.edge + 2
        radius: Math.max(0, root.radius - root.edge - 2)
        color: "transparent"
        border.width: Math.max(1, root.edge - 1)
        border.color: Theme.c.brass
    }
    Canvas {
        id: fret
        visible: root.kind === "fret"
        anchors.fill: parent
        readonly property color line: Theme.c.brass
        onLineChanged: requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onVisibleChanged: requestPaint()
        onPaint: {
            const c = getContext("2d"), w = width, h = height;
            c.reset();
            if (!visible || w < 24 || h < 20)
                return;
            const i = root.edge + 2.5, n = h >= 60 ? 7 : 4, q = n - 2.5;
            c.strokeStyle = line;
            c.fillStyle = line;
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(i + n, i); c.lineTo(w - i - n, i); c.lineTo(w - i - n, i + n); c.lineTo(w - i, i + n);
            c.lineTo(w - i, h - i - n); c.lineTo(w - i - n, h - i - n); c.lineTo(w - i - n, h - i); c.lineTo(i + n, h - i);
            c.lineTo(i + n, h - i - n); c.lineTo(i, h - i - n); c.lineTo(i, i + n); c.lineTo(i + n, i + n);
            c.closePath();
            c.stroke();
            for (const [x, y] of [[i - 0.5, i - 0.5], [w - i - q + 0.5, i - 0.5], [i - 0.5, h - i - q + 0.5], [w - i - q + 0.5, h - i - q + 0.5]])
                c.fillRect(x, y, q, q);
        }
    }

    // pass: the bar brushed steel with its rail; a popup a ticket with its feed holes and torn-off foot
    Image {
        visible: root.kind === "pass" && !root.strong
        anchors.fill: parent
        anchors.margins: root.edge
        source: visible ? Qt.resolvedUrl(`../theme/textures/brushed-${Theme.dark ? "espresso" : "latte"}.svg`) : ""
        fillMode: Image.Tile
        horizontalAlignment: Image.AlignLeft
        verticalAlignment: Image.AlignTop
        smooth: false
        asynchronous: true
    }
    Rectangle {
        visible: root.kind === "pass" && !root.strong
        x: root.edge
        width: parent.width - 2 * root.edge
        y: parent.height - root.edge - height
        height: 3
        color: Theme.c.brass
        Rectangle { width: parent.width; height: 1; color: Theme.c.foam; opacity: 0.6 }
    }
    Repeater {
        model: root.kind === "pass" && root.strong ? 2 * Math.max(0, Math.floor((root.height - 14) / 12)) : 0
        Rectangle {
            required property int index
            x: index % 2 ? root.width - root.edge - 4 - width : root.edge + 4
            y: 10 + Math.floor(index / 2) * 12
            width: 5
            height: 5
            radius: 2.5
            color: Theme.c.sunken
            border.width: 1
            border.color: Theme.c.brass
        }
    }
    Canvas {
        id: torn
        visible: root.kind === "pass" && root.strong
        y: parent.height - root.edge
        width: parent.width
        height: 6 + root.edge
        readonly property color paper: Theme.c.glassStrong
        readonly property color line: Theme.c.brass
        onPaperChanged: requestPaint()
        onLineChanged: requestPaint()
        onWidthChanged: requestPaint()
        onVisibleChanged: requestPaint()
        onPaint: {
            const c = getContext("2d"), w = width, e = root.edge;
            c.reset();
            if (!visible)
                return;
            const teeth = Math.max(2, Math.round(w / 8)), step = w / teeth;
            c.beginPath();
            c.moveTo(0, 0);
            for (let k = 0; k < teeth; k++) {
                c.lineTo(k * step + step / 2, e + 5);
                c.lineTo((k + 1) * step, e + 1);
            }
            c.lineTo(w, 0);
            c.closePath();
            c.fillStyle = paper;
            c.fill();
            c.beginPath();
            c.moveTo(e / 2, 0);
            c.lineTo(e / 2, e + 1);
            for (let k = 0; k < teeth; k++) {
                c.lineTo(k * step + step / 2, e + 5);
                c.lineTo(Math.min(w - e / 2, (k + 1) * step), e + 1);
            }
            c.lineTo(w - e / 2, 0);
            c.lineWidth = e;
            c.strokeStyle = line;
            c.stroke();
        }
    }
    Image {
        visible: root.strong && root.kind !== "" && root.kind !== "double" && root.kind !== "fret" && root.kind !== "pass"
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
