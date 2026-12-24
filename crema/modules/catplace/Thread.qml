import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// The yarn ball's thread, left lying on the floor of the cat's place where it rolled; it fades after a while.
Shape {
    id: root

    property real k: 1 // px a cat unit
    property real from
    property real to

    function lay(a: real, b: real): void {
        from = Math.min(a, b);
        to = Math.max(a, b);
        opacity = 0.9;
        fade.restart();
    }

    opacity: 0
    preferredRendererType: Shape.CurveRenderer
    Behavior on opacity { Anim { duration: Theme.anim.slow } }
    Timer {
        id: fade
        interval: 8000
        onTriggered: root.opacity = 0
    }
    // a loose wave from end to end
    readonly property string wave: {
        const n = Math.max(1, Math.round((to - from) / (6 * k)));
        let d = `M ${from} 0`;
        for (let i = 1; i <= n; i++)
            d += ` Q ${from + (i - 0.5) * (to - from) / n} ${(i % 2 ? -1 : 1) * k} ${from + i * (to - from) / n} 0`;
        return d;
    }
    ShapePath { // the yarn's own two tones (ToyArt.js)
        fillColor: "transparent"
        strokeColor: "#8e3a35"
        strokeWidth: root.k
        capStyle: ShapePath.RoundCap
        PathSvg { path: root.wave }
    }
    ShapePath {
        fillColor: "transparent"
        strokeColor: "#dd6f64"
        strokeWidth: 0.55 * root.k
        capStyle: ShapePath.RoundCap
        PathSvg { path: root.wave }
    }
}
