import QtQuick

// The café's floor, the decor bought on the board: oak planks with a path worn to the door, a chessboard's maple and
// walnut, a red room's zigzag or terrazzo. Painted once, again when the kind or the size changes.
Canvas {
    id: root

    property string kind: "planks"
    property real doorX: width - 160 // the door's left edge, it is 130 wide

    onKindChanged: requestPaint()
    onDoorXChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()

    function h(i: real): real {
        const x = Math.sin(i * 12.9898) * 43758.5453;
        return x - Math.floor(x);
    }

    onPaint: {
        const g = getContext("2d"), W = width, H = height;
        const grain = (x, y, w, t, n, c, seed) => { // n lines of grain along w, c their colour
            g.strokeStyle = c;
            g.lineWidth = 1;
            for (let i = 0; i < n; i++) {
                const a = x + 3 + h(seed + i * 3) * w * 0.3, b = x + w - 3 - h(seed + i * 3 + 1) * w * 0.3, v = y + t * (i + 0.5 + h(seed + i * 3 + 2) * 0.5) / (n + 0.5);
                g.beginPath();
                g.moveTo(a, v);
                g.quadraticCurveTo((a + b) / 2, v + (h(seed + i) - 0.5) * 5, b, v);
                g.stroke();
            }
        };
        g.reset();
        g.lineCap = "round";
        if (kind === "planks") { // boards of every length, two nails at each end
            const rows = 4, t = H / rows;
            g.fillStyle = "#5e3719";
            g.fillRect(0, 0, W, H);
            for (let r = 0; r < rows; r++)
                for (let x = -h(r + 5) * 160, i = 0; x < W; i++) {
                    const l = 130 + h(r * 53 + i) * 190, k = h(r * 29 + i * 3), y = r * t;
                    g.fillStyle = Qt.rgba(0.56 + k * 0.1, 0.36 + k * 0.07, 0.18 + k * 0.05, 1);
                    g.fillRect(x + 0.8, y + 0.8, l - 1.6, t - 1.6);
                    g.fillStyle = "rgba(255,226,180,0.12)";
                    g.fillRect(x + 0.8, y + 0.8, l - 1.6, 1.6);
                    grain(x, y, l, t, 3, "rgba(74,40,16,0.28)", r * 211 + i * 17);
                    g.fillStyle = "#3a2210";
                    for (const nx of [x + 6, x + l - 8])
                        for (const ny of [y + t * 0.28, y + t * 0.72])
                            g.fillRect(nx, ny, 2, 2);
                    x += l;
                }
            g.strokeStyle = "rgba(244,214,166,0.045)"; // where everybody walks: in at the door, then along the bar
            for (let w = 20; w <= 90; w += 10) {
                g.lineWidth = w;
                g.beginPath();
                g.moveTo(doorX + 65, -20);
                g.bezierCurveTo(doorX + 60, H * 0.8, doorX - 60, H * 0.95, doorX - 460, H);
                g.stroke();
            }
        } else if (kind === "checker") { // maple and walnut, the grain turned from square to square
            const s = Math.max(24, H / 3);
            for (let r = 0; r * s < H; r++)
                for (let c = 0; c * s < W; c++) {
                    const k = h(r * 71 + c), dark = (r + c) % 2;
                    g.fillStyle = dark ? Qt.rgba(0.34 + k * 0.06, 0.19 + k * 0.04, 0.11 + k * 0.03, 1) : Qt.rgba(0.84 + k * 0.05, 0.66 + k * 0.05, 0.42 + k * 0.05, 1);
                    g.fillRect(c * s, r * s, s, s);
                    g.save();
                    g.translate(c * s, r * s);
                    if (dark) {
                        g.translate(s, 0);
                        g.rotate(Math.PI / 2);
                    }
                    grain(0, 0, s, s, 4, dark ? "rgba(20,8,2,0.35)" : "rgba(150,92,40,0.32)", r * 131 + c * 7);
                    g.restore();
                }
            g.fillStyle = "rgba(255,255,255,0.10)"; // varnish
            g.fillRect(0, 0, W, 2);
            g.save(); // black's king, laid down
            g.translate(doorX - 210, H * 0.3);
            g.rotate(0.09);
            g.fillStyle = "rgba(20,8,2,0.35)";
            g.beginPath();
            g.ellipse(-30, 5, 66, 9);
            g.fill();
            g.fillStyle = "#221a1a";
            g.strokeStyle = "#0c0808";
            g.lineWidth = 1;
            g.beginPath(); // from the foot, right, to the crown, left
            g.moveTo(34, -10);
            g.lineTo(34, 10);
            g.lineTo(29, 10);
            g.quadraticCurveTo(27, 8, 25, 8);
            g.quadraticCurveTo(18, 3.5, -4, 3.5);
            g.lineTo(-5, 7);
            g.lineTo(-8, 7);
            g.lineTo(-9, 4.5);
            g.lineTo(-22, 7.5);
            g.quadraticCurveTo(-27, 4, -26, 0);
            g.quadraticCurveTo(-27, -4, -22, -7.5);
            g.lineTo(-9, -4.5);
            g.lineTo(-8, -7);
            g.lineTo(-5, -7);
            g.lineTo(-4, -3.5);
            g.quadraticCurveTo(18, -3.5, 25, -8);
            g.quadraticCurveTo(27, -8, 29, -10);
            g.closePath();
            g.fill();
            g.stroke();
            g.fillStyle = "#e6c48a"; // its pale finial
            g.fillRect(-34, -1.4, 8, 2.8);
            g.fillRect(-32, -4, 2.8, 8);
            g.fillStyle = "rgba(255,236,220,0.4)"; // the light along it
            g.fillRect(-3, -2.4, 24, 1.3);
            g.fillRect(30, -7, 1.6, 9);
            g.fillRect(-20, -5, 10, 1.3);
            g.restore();
        } else if (kind === "herringbone") { // one cream zigzag after another right across, a red curtain's hem on top
            const p = 52, a = H / 4.2, t = H / 4.4;
            g.fillStyle = "#3a231b";
            g.fillRect(0, 0, W, H);
            g.fillStyle = "#e9dcc2";
            for (let y = -t * 0.4; y < H + a; y += t * 2) {
                g.beginPath();
                g.moveTo(-p, y + a);
                for (let x = -p, i = 0; x < W + p * 2; x += p / 2, i++)
                    g.lineTo(x, y + (i % 2 ? 0 : a));
                for (let x = Math.ceil((W + p * 3) / p) * p, i = 0; x >= -p; x -= p / 2, i++)
                    g.lineTo(x, y + t + (i % 2 ? 0 : a));
                g.closePath();
                g.fill();
            }
            g.fillStyle = "rgba(20,4,4,0.35)";
            g.fillRect(0, 0, W, 13);
            for (let x = 0, i = 0; x < W; i++) { // its folds
                const w = 13 + h(i) * 9, c = g.createLinearGradient(x, 0, x + w, 0);
                c.addColorStop(0, "#5a0c12");
                c.addColorStop(0.4, "#c0262c");
                c.addColorStop(1, "#6e1016");
                g.fillStyle = c;
                g.beginPath();
                g.moveTo(x, 0);
                g.lineTo(x, 7);
                g.quadraticCurveTo(x + w / 2, 12, x + w, 7);
                g.lineTo(x + w, 0);
                g.fill();
                x += w;
            }
        } else if (kind === "terrazzo") { // pale cement, chips of stone in three sizes, brass strips between the slabs
            g.fillStyle = "#ddd4c6";
            g.fillRect(0, 0, W, H);
            const tones = ["#b46a4a", "#7f8f7a", "#3f3a38", "#f0e9dc", "#c9a25a", "#9a8a7a"];
            for (let i = 0; i < W * H / 110; i++) {
                const x = h(i * 3 + 1) * W, y = h(i * 3 + 2) * H, r = i % 9 === 0 ? 6 + h(i * 7) * 3 : i % 3 === 0 ? 3 + h(i * 7) * 1.5 : 1 + h(i * 7), a = h(i * 11) * 6.3, n = 5 + i % 2;
                g.fillStyle = tones[Math.floor(h(i * 3) * tones.length)];
                g.beginPath();
                for (let j = 0; j < n; j++) {
                    const q = r * (0.72 + h(i * 13 + j) * 0.4), b = a + j * Math.PI * 2 / n;
                    g[j ? "lineTo" : "moveTo"](x + Math.cos(b) * q, y + Math.sin(b) * q * 0.8);
                }
                g.fill();
            }
            for (let x = 160; x < W; x += 160) {
                g.fillStyle = "#8a6a2e";
                g.fillRect(x + 2, 0, 1, H);
                g.fillStyle = "#d8b566";
                g.fillRect(x, 0, 2, H);
            }
        }
    }
}
