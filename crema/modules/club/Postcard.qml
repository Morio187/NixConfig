import QtQuick
import qs.theme
import qs.components
import "../../services/Club.js" as C

// A postcard from a letter writer's town (Club.js writers: town, sky, land), stuck on the letter's paper at a
// slight tilt: a small landscape drawn on a canvas, the same every time for the same writer (seeded by the
// key), and "Greetings from …" under it. Fixed colours, like the paper.
Item {
    id: root

    property string who
    readonly property var w: C.writers[who] ?? null

    implicitWidth: card.width
    implicitHeight: card.height + caption.height + 6
    visible: !!w
    onWhoChanged: art.requestPaint()

    Rectangle {
        id: card
        width: 140
        height: 92
        rotation: -3
        antialiasing: true
        color: "#fffaf2"
        border.color: "#e2d3bc"
        border.width: 1

        Canvas {
            id: art
            x: 5
            y: 5
            width: parent.width - 10
            height: parent.height - 10
            onPaint: {
                const g = getContext("2d"), W = width, H = height, w = root.w;
                g.reset();
                if (!w)
                    return;
                // the same scene for the same writer
                let seed = 7;
                for (const ch of root.who)
                    seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
                const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
                const has = k => w.land.split(" ").includes(k);
                const pal = {
                    day: { top: "#9cc7dc", low: "#e8efe2", sun: "#f4d06a", far: "#9db88a", near: "#6f9460", lit: "#6c8597" },
                    dusk: { top: "#d98d6a", low: "#f2d3a3", sun: "#f08a4b", far: "#a7826a", near: "#7a5d4c", lit: "#f2d27a" },
                    night: { top: "#1f2745", low: "#46507a", sun: "#eee6c8", far: "#36425e", near: "#252e44", lit: "#f2d27a" }
                }[w.sky];
                const sky = g.createLinearGradient(0, 0, 0, H);
                sky.addColorStop(0, pal.top);
                sky.addColorStop(1, pal.low);
                g.fillStyle = sky;
                g.fillRect(0, 0, W, H);
                if (w.sky === "night") { // stars
                    g.fillStyle = "#f6efe2";
                    for (let i = 0; i < 14; i++)
                        g.fillRect(rnd() * W, rnd() * H * 0.45, 1, 1);
                }
                g.fillStyle = pal.sun; // the sun, low at dusk, or the moon
                g.beginPath();
                g.arc(W * (0.15 + 0.7 * rnd()), w.sky === "dusk" ? H * 0.5 : H * (0.18 + 0.12 * rnd()), w.sky === "night" ? 6 : 8, 0, Math.PI * 2);
                g.fill();
                const ground = has("water") ? H * 0.72 : H * 0.82;
                const hill = (y0, amp, col) => { // a rolling ridge across the card
                    g.fillStyle = col;
                    g.beginPath();
                    g.moveTo(0, H);
                    g.lineTo(0, y0);
                    const n = 3, ph = rnd() * Math.PI * 2;
                    for (let i = 0; i <= 24; i++)
                        g.lineTo(W * i / 24, y0 - amp * Math.sin(ph + i / 24 * Math.PI * n) * (0.6 + 0.4 * Math.sin(i / 7)));
                    g.lineTo(W, H);
                    g.closePath();
                    g.fill();
                };
                if (has("hills"))
                    hill(H * 0.55, 9, pal.far);
                hill(ground, has("hills") ? 5 : 2, pal.near);
                if (has("water")) {
                    g.fillStyle = w.sky === "night" ? "#2c3a5c" : w.sky === "dusk" ? "#c98a6e" : "#6fa3bf";
                    g.fillRect(0, ground + 4, W, H - ground - 4);
                    g.strokeStyle = "rgba(255,255,255,0.45)";
                    g.lineWidth = 1;
                    for (let i = 0; i < 5; i++) {
                        const x = rnd() * W, y = ground + 8 + rnd() * (H - ground - 12);
                        g.beginPath();
                        g.moveTo(x, y);
                        g.lineTo(x + 6 + rnd() * 6, y);
                        g.stroke();
                    }
                }
                if (has("trees"))
                    for (let i = 0, n = 3 + Math.floor(rnd() * 3); i < n; i++) {
                        const x = W * (0.05 + 0.9 * rnd()), r = 4 + rnd() * 3;
                        g.fillStyle = "#5a4232";
                        g.fillRect(x - 1, ground - 4, 2, 6);
                        g.fillStyle = w.sky === "night" ? "#22303a" : w.sky === "dusk" ? "#5f6a3e" : "#4f7a45";
                        g.beginPath();
                        g.arc(x, ground - 4 - r, r, 0, Math.PI * 2);
                        g.fill();
                    }
                if (has("roofs")) {
                    const walls = ["#efe2c8", "#e4cfae", "#d9b991", "#e9d7c0"], roofs = ["#b5562f", "#8a4a3a", "#6b4a33"];
                    let x = W * (0.12 + 0.3 * rnd());
                    for (let i = 0, n = 3 + Math.floor(rnd() * 3); i < n && x < W - 10; i++) {
                        const bw = 10 + rnd() * 6, bh = 8 + rnd() * 8, y = ground + 2 - bh;
                        g.fillStyle = walls[Math.floor(rnd() * walls.length)];
                        g.fillRect(x, y, bw, bh);
                        g.fillStyle = roofs[Math.floor(rnd() * roofs.length)];
                        g.beginPath();
                        g.moveTo(x - 1.5, y);
                        g.lineTo(x + bw / 2, y - 5 - rnd() * 3);
                        g.lineTo(x + bw + 1.5, y);
                        g.closePath();
                        g.fill();
                        g.fillStyle = pal.lit; // a window, lit after dark
                        g.fillRect(x + bw / 2 - 1.5, y + 3, 3, 3);
                        x += bw + 2 + rnd() * 6;
                    }
                }
            }
        }
    }
    Txt {
        id: caption
        y: card.height + 6
        width: card.width
        horizontalAlignment: Text.AlignHCenter
        text: root.w ? `Greetings from ${root.w.town}` : ""
        color: "#8a7460"
        font.pixelSize: Theme.size.small
        font.italic: true
        elide: Text.ElideRight
    }
}
