import QtQuick
import QtQuick.Shapes

// A paper doily under a pastry: a scalloped round with a ring of punched holes, drawn in code. Paper, so
// it stays the same cream day and night.
Item {
    id: root

    readonly property real c: 20 // centre
    readonly property int n: 14 // scallops

    // scalloped edge, then each hole as its own circle; odd-even fill punches the holes through
    readonly property string lace: {
        const R = 17, rs = 4.2, rh = 1.1, ring = 14.4;
        const at = (r, a) => `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
        let p = `M${at(R, 0)}`;
        for (let i = 1; i <= n; i++)
            p += `A${rs} ${rs} 0 0 1 ${at(R, i * 2 * Math.PI / n)}`;
        p += "Z";
        for (let i = 0; i < n; i++) {
            const a = (i + 0.5) * 2 * Math.PI / n;
            const x = c + ring * Math.cos(a), y = c + ring * Math.sin(a);
            p += `M${(x + rh).toFixed(2)} ${y.toFixed(2)}A${rh} ${rh} 0 1 0 ${(x - rh).toFixed(2)} ${y.toFixed(2)}A${rh} ${rh} 0 1 0 ${(x + rh).toFixed(2)} ${y.toFixed(2)}Z`;
        }
        return p;
    }

    width: 40
    height: 40

    // its shadow on the glass shelf
    Shape {
        width: parent.width
        height: parent.height
        y: 1.2
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillColor: Qt.rgba(0.17, 0.1, 0.05, 0.2)
            fillRule: ShapePath.OddEvenFill
            PathSvg { path: root.lace }
        }
    }
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillColor: "#f5ede1"
            fillRule: ShapePath.OddEvenFill
            PathSvg { path: root.lace }
        }
        // an embossed ring inside the lace
        ShapePath {
            strokeColor: "#e2d5c2"
            strokeWidth: 0.8
            fillColor: "transparent"
            PathAngleArc { centerX: root.c; centerY: root.c; radiusX: 11.6; radiusY: 11.6; startAngle: 0; sweepAngle: 360 }
        }
    }
}
