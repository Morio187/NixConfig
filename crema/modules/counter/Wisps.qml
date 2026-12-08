import QtQuick
import QtQuick.Shapes

// Steam off a hot drink: three soft curls rising from the bottom edge, each swaying, thinning and fading out as it
// goes, one after another. heat (0..1) is how much shows; nothing at 0.
Item {
    id: root

    property real heat: 1

    property real clock: 0
    opacity: Math.max(0, Math.min(1, heat))
    NumberAnimation on clock {
        loops: Animation.Infinite
        from: 0
        to: 1
        duration: 2600
        running: root.visible
    }

    Repeater {
        model: 3
        Shape {
            id: curl
            required property int index
            readonly property real t: (root.clock + index / 3) % 1 // 0..1 through its rise, each a third behind the last
            readonly property real lean: [-1, 0.4, 1][index]
            x: root.width * [0.18, 0.42, 0.62][index]
            y: root.height * (1 - 0.55 * t) - height
            width: root.width * 0.22
            height: root.height * 0.7
            opacity: Math.sin(Math.PI * t) * 0.55
            scale: 0.8 + 0.4 * t
            transformOrigin: Item.Bottom
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: "transparent"
                strokeColor: "#d0ffffff"
                strokeWidth: 3.2 - curl.t * 1.6
                capStyle: ShapePath.RoundCap
                PathSvg { // an S that sways the further up it has gone
                    path: {
                        const w = curl.width, h = curl.height, sway = Math.sin(curl.t * Math.PI * 2 + curl.index) * w * 0.35 * curl.lean;
                        return `M ${w / 2} ${h} C ${w / 2 - w * 0.5} ${h * 0.7}, ${w / 2 + w * 0.5 + sway} ${h * 0.45}, ${w / 2 + sway} ${h * 0.05}`;
                    }
                }
            }
        }
    }
}
