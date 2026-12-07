import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components

// The yarn ball's thread, left lying on the floor of the cat's place where it rolled; it fades after a while.
Shape {
    id: root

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
    ShapePath {
        fillColor: "transparent"
        strokeColor: "#d0574b"
        strokeWidth: 2
        capStyle: ShapePath.RoundCap
        // a loose wave from end to end
        PathSvg {
            path: {
                const n = Math.max(1, Math.round((root.to - root.from) / 40));
                let d = `M ${root.from} 0`;
                for (let i = 1; i <= n; i++)
                    d += ` Q ${root.from + (i - 0.5) * (root.to - root.from) / n} ${i % 2 ? -8 : 8} ${root.from + i * (root.to - root.from) / n} 0`;
                return d;
            }
        }
    }
}
