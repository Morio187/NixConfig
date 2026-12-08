import QtQuick

// The café's wallpaper over its plaster, the decor bought on the board: caramel stripes, damask, metro tiles or
// bare brick (plaster draws nothing). Painted once, again when the kind or the size changes.
Canvas {
    id: root

    property string kind: "plaster"
    property color base: "#e9d9c0"

    visible: kind !== "plaster"
    onKindChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()

    // a steady 0..1 for brick i's shade
    function h(i: real): real {
        const x = Math.sin(i * 91.7) * 43758.5453;
        return x - Math.floor(x);
    }

    onPaint: {
        const g = getContext("2d"), W = width, H = height;
        g.reset();
        if (kind === "stripes") { // wide cream and caramel stripes, a darker pinstripe between
            g.fillStyle = "#efe2c8";
            g.fillRect(0, 0, W, H);
            for (let x = 0; x < W; x += 56) {
                g.fillStyle = "#d4a872";
                g.fillRect(x, 0, 28, H);
                g.fillStyle = "#9a6433";
                g.fillRect(x + 40, 0, 2, H);
            }
        } else if (kind === "damask") { // a deep teal paper, a pale motif on it in offset rows
            g.fillStyle = "#3e5f5a";
            g.fillRect(0, 0, W, H);
            g.fillStyle = "#5f827a";
            g.strokeStyle = "#5f827a";
            g.lineWidth = 2;
            for (let r = 0, y = 10; y < H + 60; y += 64, r++)
                for (let x = r % 2 ? 0 : 30; x < W + 60; x += 60) {
                    g.beginPath(); // the lozenge
                    g.moveTo(x, y - 22);
                    g.bezierCurveTo(x + 12, y - 10, x + 12, y + 10, x, y + 22);
                    g.bezierCurveTo(x - 12, y + 10, x - 12, y - 10, x, y - 22);
                    g.fill();
                    g.beginPath(); // the curls either side
                    g.arc(x - 14, y, 6, -Math.PI / 2, Math.PI / 2, true);
                    g.moveTo(x + 14, y - 6);
                    g.arc(x + 14, y, 6, -Math.PI / 2, Math.PI / 2, false);
                    g.stroke();
                    g.fillRect(x - 1, y - 30, 2, 6); // the stalk and the bud
                    g.beginPath();
                    g.arc(x, y + 27, 3, 0, Math.PI * 2);
                    g.fill();
                }
        } else if (kind === "tiles") { // white metro tiles, dark grout, a sheen on each
            g.fillStyle = "#4a4846";
            g.fillRect(0, 0, W, H);
            for (let r = 0, y = 0; y < H; y += 22, r++)
                for (let x = r % 2 ? -21 : 0; x < W; x += 42) {
                    g.fillStyle = "#f1f2ec";
                    g.fillRect(x + 1, y + 1, 40, 20);
                    g.fillStyle = "#ffffff";
                    g.fillRect(x + 4, y + 3, 18, 3);
                }
        } else if (kind === "brick") { // red-brown bricks, each its own shade, pale mortar
            g.fillStyle = "#d6c6ae";
            g.fillRect(0, 0, W, H);
            for (let r = 0, y = 0; y < H; y += 24, r++)
                for (let x = r % 2 ? -29 : 0, i = 0; x < W; x += 58, i++) {
                    const k = h(r * 97 + i);
                    g.fillStyle = Qt.rgba(0.62 + k * 0.14, 0.34 + k * 0.08, 0.24 + k * 0.05, 1);
                    g.fillRect(x + 2, y + 2, 54, 20);
                    g.fillStyle = "rgba(255,255,255,0.08)";
                    g.fillRect(x + 2, y + 2, 54, 4);
                }
        }
    }
}
