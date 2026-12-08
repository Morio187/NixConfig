import QtQuick

// The café's floor over its planks, the decor bought on the board: a black-and-white checker, herringbone oak or
// terrazzo (planks draws nothing; CafeBack's own boards show). Painted once, again when the kind or size changes.
Canvas {
    id: root

    property string kind: "planks"
    property color wood: "#7a4a24"

    visible: kind !== "planks"
    onKindChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()

    function h(i: real): real {
        const x = Math.sin(i * 12.9898) * 43758.5453;
        return x - Math.floor(x);
    }

    onPaint: {
        const g = getContext("2d"), W = width, H = height;
        g.reset();
        if (kind === "checker") {
            const s = 40;
            for (let r = 0; r * s < H; r++)
                for (let c = 0; c * s < W; c++) {
                    g.fillStyle = (r + c) % 2 ? "#2e2a28" : "#ece4d4";
                    g.fillRect(c * s, r * s, s, s);
                }
            g.fillStyle = "rgba(255,255,255,0.06)";
            g.fillRect(0, 0, W, 4);
        } else if (kind === "herringbone") { // short oak boards at right angles, rows of zigzags
            g.fillStyle = "#6a4020";
            g.fillRect(0, 0, W, H);
            const l = 36, t = 12;
            for (let r = 0, y = -l; y < H + l; y += t * 2, r++)
                for (let c = 0, x = -l; x < W + l; x += t * 2, c++)
                    for (const k of [0, 1]) {
                        g.save();
                        g.translate(x + k * t, y + k * t);
                        g.rotate(k ? -Math.PI / 4 : Math.PI / 4);
                        const v = h(r * 131 + c * 7 + k);
                        g.fillStyle = Qt.rgba(0.66 + v * 0.12, 0.44 + v * 0.08, 0.24 + v * 0.05, 1);
                        g.fillRect(0, 0, l, t - 1.5);
                        g.restore();
                    }
        } else if (kind === "terrazzo") { // pale stone with chips of marble in it
            g.fillStyle = "#ddd4c6";
            g.fillRect(0, 0, W, H);
            const tones = ["#b46a4a", "#7f8f7a", "#3a3634", "#e8e0d2", "#c9a25a", "#9a8a7a"];
            for (let i = 0; i < W * H / 90; i++) {
                g.fillStyle = tones[Math.floor(h(i * 3) * tones.length)];
                const x = h(i * 3 + 1) * W, y = h(i * 3 + 2) * H, r = 1 + h(i * 7) * 3.5;
                g.beginPath();
                g.moveTo(x - r, y);
                g.lineTo(x, y - r * 0.8);
                g.lineTo(x + r, y + r * 0.2);
                g.lineTo(x + r * 0.2, y + r);
                g.closePath();
                g.fill();
            }
            for (let x = 160; x < W; x += 160) { // the brass strips between its slabs
                g.fillStyle = "#b8944a";
                g.fillRect(x, 0, 2, H);
            }
        }
    }
}
