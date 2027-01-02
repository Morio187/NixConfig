import QtQuick

// The café's wallpaper over its plaster, the decor bought on the board: trowelled plaster, crooked black and white
// stripes, a detective's damask, tiles from a city under the sea or a coffeehouse's bare brick. Painted once, again
// when the kind or the size changes. What each has only once goes on a clear piece of wall: spot is above the door, bay
// under the ticket.
Canvas {
    id: root

    property string kind: "plaster"
    property rect spot: Qt.rect(width - 190, 0, 190, 70)
    property rect bay: Qt.rect(60, height * 0.4, 190, height * 0.6)

    onKindChanged: requestPaint()
    onSpotChanged: requestPaint()
    onBayChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()

    // a steady 0..1 for brick i's shade
    function h(i: real): real {
        const x = Math.sin(i * 91.7) * 43758.5453;
        return x - Math.floor(x);
    }

    onPaint: {
        const g = getContext("2d"), W = width, H = height;
        const sx = spot.x, sy = spot.y, sw = spot.width, sh = spot.height;
        const line = (...p) => {
            g.beginPath();
            g.moveTo(p[0], p[1]);
            for (let i = 2; i < p.length; i += 2)
                g.lineTo(p[i], p[i + 1]);
        };
        g.reset();
        g.lineCap = "round";
        g.lineJoin = "round";
        if (kind === "plaster") { // broad strokes of the trowel, a little grime where the rail meets it
            for (let i = 0; i < W * H / 7000; i++) {
                const x = h(i * 3) * W - 60, y = h(i * 3 + 1) * H, l = 120 + h(i * 3 + 2) * 160;
                g.strokeStyle = i % 3 ? "rgba(255,251,240,0.16)" : "rgba(150,112,70,0.05)";
                g.lineWidth = 6 + h(i * 5) * 14;
                g.beginPath();
                g.moveTo(x, y);
                g.quadraticCurveTo(x + l * 0.6, y - 20, x + l, y + 6);
                g.stroke();
            }
            const edge = g.createLinearGradient(0, H - 34, 0, H);
            edge.addColorStop(0, "rgba(110,72,36,0)");
            edge.addColorStop(1, "rgba(110,72,36,0.22)");
            g.fillStyle = edge;
            g.fillRect(0, H - 34, W, 34);
        } else if (kind === "stripes") { // black and white, no two as wide and none quite upright
            g.fillStyle = "#ebe7da";
            g.fillRect(0, 0, W, H);
            g.fillStyle = "#28242b";
            for (let x = -20, i = 0; x < W + 20; i++) {
                const a = 15 + h(i * 7) * 22, b = 15 + h(i * 7 + 1) * 22, lean = (h(i * 7 + 2) - 0.5) * 18, bow = (h(i * 7 + 3) - 0.5) * 20;
                g.beginPath();
                g.moveTo(x, 0);
                g.quadraticCurveTo(x + bow, H / 2, x + lean, H);
                g.lineTo(x + lean + b, H);
                g.quadraticCurveTo(x + bow + (a + b) / 2, H / 2, x + a, 0);
                g.fill();
                x += Math.max(a, b) + 20 + h(i * 7 + 4) * 14;
            }
        } else if (kind === "damask") { // dark paper, a tall pale ornament in offset rows
            g.fillStyle = "#35292b";
            g.fillRect(0, 0, W, H);
            const leaf = (x, y, s, ax, ay, bx, by, cx, cy, dx, dy) => { // from (x, y) out by a, back by c
                g.beginPath();
                g.moveTo(x, y);
                g.bezierCurveTo(x + s * ax, y + ay, x + s * bx, y + by, x + s * dx, y + dy);
                g.quadraticCurveTo(x + s * cx, y + cy, x, y);
                g.fill();
            };
            for (let c = 0, x = 44; x < W + 60; x += 84, c++)
                for (let y = c % 2 ? -18 : 52; y < H + 80; y += 140) {
                    g.fillStyle = "#a8988a";
                    g.strokeStyle = "#a8988a";
                    g.lineWidth = 2.4;
                    for (const s of [-1, 1]) {
                        leaf(x, y + 2, s, 2, -24, 12, -34, 15, -14, 16, -46); // the plumes, three a side, each lower and wider
                        leaf(x, y + 10, s, 12, -16, 26, -18, 20, 0, 29, -32);
                        leaf(x, y + 18, s, 14, -4, 30, 0, 22, 12, 36, -12);
                        g.beginPath(); // the stems: out from the foot and up round the next one's tip
                        g.moveTo(x, y + 74);
                        g.bezierCurveTo(x + s * 6, y + 46, x + s * 42, y + 56, x + s * 41, y + 24);
                        g.stroke();
                        leaf(x + s * 30, y + 48, s, -4, -8, -12, -10, -6, 2, -17, -4);
                    }
                    g.beginPath(); // the middle plume and the cup that holds them all
                    g.moveTo(x, y - 62);
                    g.bezierCurveTo(x + 12, y - 40, x + 8, y - 14, x, y + 6);
                    g.bezierCurveTo(x - 8, y - 14, x - 12, y - 40, x, y - 62);
                    g.moveTo(x - 15, y + 20);
                    g.quadraticCurveTo(x, y + 12, x + 15, y + 20);
                    g.quadraticCurveTo(x + 10, y + 36, x, y + 40);
                    g.quadraticCurveTo(x - 10, y + 36, x - 15, y + 20);
                    g.fill();
                    g.fillStyle = "#35292b"; // its rib
                    g.fillRect(x - 0.8, y - 48, 1.6, 40);
                }
            const r = Math.min(26, sh * 0.36), cx = sx + sw * 0.55, cy = sy + sh * 0.46; // a ring from a spray can, shots round it
            g.strokeStyle = "rgba(238,206,58,0.22)";
            g.lineWidth = 11;
            g.beginPath();
            g.arc(cx, cy, r, 0, Math.PI * 2);
            g.stroke();
            g.strokeStyle = "#e8c93a";
            g.lineWidth = 5.5;
            g.beginPath();
            g.arc(cx, cy, r, -1.2, 5.3);
            g.stroke();
            g.lineWidth = 1.8; // where it ran
            line(cx - r * 0.72, cy + r * 0.72, cx - r * 0.72, cy + r * 0.72 + 13);
            g.stroke();
            line(cx + r * 0.3, cy + r, cx + r * 0.3, cy + r + 8);
            g.stroke();
            for (const p of [[0.38, -0.3], [1.75, -0.5], [-1.5, 0.7], [-2.1, -0.35], [1.45, 0.75]]) {
                const x = cx + p[0] * r, y = cy + p[1] * r;
                g.fillStyle = "#cfc2b2"; // the torn paper's rim, the hole in it
                g.beginPath();
                g.moveTo(x - 4.4, y - 1);
                for (let i = 1; i < 9; i++)
                    g.lineTo(x - Math.cos(i * 0.7) * (3.2 + h(i + x) * 2), y - Math.sin(i * 0.7) * (3.2 + h(i + y) * 2));
                g.fill();
                g.fillStyle = "#0e0a0b";
                g.beginPath();
                g.arc(x, y, 2.1, 0, Math.PI * 2);
                g.fill();
            }
        } else if (kind === "tiles") { // cream above, sea-green below, a brass strip between
            const s = 42, band = Math.round(sh * 0.46), low = band + 22;
            g.fillStyle = "#3c5a52";
            g.fillRect(0, 0, W, H);
            const tile = (x, y, w, t, c, k) => { // glazed: a light upper edge, a slanting gleam
                g.fillStyle = c;
                g.fillRect(x + 0.8, y + 0.8, w - 1.6, t - 1.6);
                g.fillStyle = Qt.rgba(1, 1, 1, 0.05 + k * 0.1);
                g.fillRect(x + 0.8, y + 0.8, w - 1.6, 3);
                g.beginPath();
                g.moveTo(x + w * 0.55, y + 5);
                g.lineTo(x + w * 0.75, y + 5);
                g.lineTo(x + w * 0.45, y + t - 5);
                g.lineTo(x + w * 0.25, y + t - 5);
                g.fill();
            };
            for (let y = band - s, r = 0; y > -s; y -= s, r++)
                for (let x = 0, i = 0; x < W; x += s, i++) {
                    const k = h(r * 61 + i);
                    tile(x, y, s, s, Qt.rgba(0.91 + k * 0.03, 0.87 + k * 0.03, 0.76 + k * 0.04, 1), k);
                }
            for (let y = low, r = 0; y < H; y += s * 1.5, r++)
                for (let x = 0, i = 0; x < W; x += s, i++) {
                    const k = h(r * 83 + i + 7);
                    tile(x, y, s, s * 1.5, Qt.rgba(0.44 + k * 0.06, 0.66 + k * 0.05, 0.57 + k * 0.05, 1), k);
                }
            const brass = g.createLinearGradient(0, band, 0, low);
            brass.addColorStop(0, "#f0d694");
            brass.addColorStop(0.35, "#c79b48");
            brass.addColorStop(1, "#7e5822");
            g.fillStyle = brass;
            g.fillRect(0, band, W, 22);
            g.fillStyle = "#23332f"; // the strip's sunk field, in it a fan of three rays and two steps, again and again
            g.fillRect(0, band + 3.5, W, 15);
            g.strokeStyle = "#dcb765";
            g.lineWidth = 1.6;
            for (let x = s / 2; x < W + s; x += s) {
                line(x, band + 17, x, band + 6);
                g.stroke();
                line(x - 2, band + 17, x - 8, band + 7.5);
                g.stroke();
                line(x + 2, band + 17, x + 8, band + 7.5);
                g.stroke();
                line(x + 9, band + 17, x + 14, band + 17, x + 14, band + 12, x + 18, band + 12, x + 18, band + 7, x + s - 18, band + 7, x + s - 18, band + 12, x + s - 14, band + 12, x + s - 14, band + 17, x + s - 9, band + 17);
                g.stroke();
            }
            const ex = Math.round((sx + sw) / s) * s, b = low + s * 1.5; // one corner knocked off, damp cement, water from it
            g.fillStyle = "#8a8f84";
            line(ex, low + 1, ex, low + 30, ex - 7, low + 26, ex - 12, low + 29, ex - 17, low + 19, ex - 26, low + 15, ex - 24, low + 7, ex - 31, low + 1);
            g.fill();
            g.strokeStyle = "#566058";
            g.lineWidth = 1.2;
            g.stroke();
            g.strokeStyle = "#33463f";
            line(ex - 17, low + 19, ex - 24, low + 33, ex - 21, low + 42, ex - 30, b - 2, ex - 34, b + 16);
            g.stroke();
            line(ex - 24, low + 33, ex - 37, low + 38, ex - 42, low + 47, ex - 56, low + 50);
            g.stroke();
            for (const q of [["rgba(60,96,98,0.45)", 5, 0], ["rgba(206,238,234,0.75)", 1.6, -1]]) {
                g.strokeStyle = q[0];
                g.lineWidth = q[1];
                g.beginPath();
                g.moveTo(ex - 11 + q[2], low + 27);
                g.bezierCurveTo(ex - 8 + q[2], low + H * 0.2, ex - 15 + q[2], low + H * 0.4, ex - 11 + q[2], H);
                g.stroke();
            }
        } else if (kind === "brick") { // red-brown bricks, each its own shade, in pale mortar; cream paint left on some
            g.fillStyle = "#c9b69a";
            g.fillRect(0, 0, W, H);
            const brick = (x, y, w, t, k, pale) => {
                const p = pale ? 0.62 : 0;
                const c = [0.55 + k * 0.17, 0.27 + k * 0.1, 0.19 + k * 0.06].map((v, i) => v + ([0.91, 0.85, 0.72][i] - v) * p);
                g.fillStyle = Qt.rgba(c[0], c[1], c[2], 1);
                g.fillRect(x + 1.5, y + 1.5, w - 3, t - 3);
                g.fillStyle = "rgba(255,240,220,0.13)";
                g.fillRect(x + 1.5, y + 1.5, w - 3, 2.5);
                g.fillStyle = "rgba(40,14,6,0.2)";
                g.fillRect(x + 1.5, y + t - 4, w - 3, 2.5);
            };
            for (let r = 0, y = 0; y < H; y += 20, r++)
                for (let x = r % 2 ? -27 : 0, i = 0; x < W; x += 54, i++) {
                    const k = h(r * 97 + i), old = Math.sin(x * 0.011 + 1) + Math.sin(y * 0.021 + x * 0.006) + (h(r * 31 + i * 5) - 0.5) * 1.1;
                    brick(x, y, 54, 20, k, old > 1.25);
                }
            const cx = bay.x + bay.width / 2, R = bay.width / 2, top = bay.y + R; // an arch bricked up long ago, paler
            g.fillStyle = "#d8c8ac";
            g.beginPath();
            g.arc(cx, top, R, Math.PI, 0);
            g.lineTo(cx + R, H);
            g.lineTo(cx - R, H);
            g.fill();
            g.save();
            g.beginPath();
            g.arc(cx, top, R - 21, Math.PI, 0);
            g.lineTo(cx + R - 21, H);
            g.lineTo(cx - R + 21, H);
            g.clip();
            for (let r = 0, y = bay.y + 9; y < H; y += 17, r++)
                for (let x = cx - R + (r % 2 ? -22 : 0), i = 0; x < cx + R; x += 44, i++) {
                    const k = h(r * 41 + i + 300);
                    brick(x, y, 44, 17, 0.6 + k * 0.5, k > 0.25);
                }
            g.fillStyle = "rgba(60,26,10,0.28)"; // it lies back a little
            g.beginPath();
            g.arc(cx, top, R - 21, Math.PI, 0);
            g.arc(cx + 2, top + 6, R - 21, 0, Math.PI, true);
            g.fill();
            g.restore();
            for (let i = 0; i < 17; i++) { // the ring of bricks on end round it
                g.save();
                g.translate(cx, top);
                g.rotate(-Math.PI / 2 + (i - 8) * Math.PI / 17);
                g.translate(R - 21, -R * 0.085);
                brick(0, 0, 21, R * 0.17, h(i + 900), false);
                g.restore();
            }
            for (let y = top, i = 0; y < H; y += 17, i++)
                for (const x of [cx - R, cx + R - 21])
                    brick(x, y, 21, 17, h(i * 2 + x), false);
        }
    }
}
