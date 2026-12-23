import QtQuick
import QtQuick.Shapes
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs
import "../theme/glyphs/House.js" as House

// Authored coffee icons on a 24px grid, 2px rounded strokes to sit with Material Symbols Rounded.
// filled: body is filled with `color` and the detail line is cut out in `cutColor`.
Item {
    id: root

    required property string name
    property int size: 20
    property color color: Theme.c.ink
    property color cutColor: Theme.c.surface
    property bool filled: false

    readonly property var paths: ({
        bean: {
            body: "M12 2.5C7.9 2.5 5 6.7 5 12s2.9 9.5 7 9.5 7-4.2 7-9.5-2.9-9.5-7-9.5Z",
            line: "M12.6 3.2C10.6 6 10.6 9 12 12s1.4 6-.6 8.8"
        },
        cup: {
            body: "M5 9h11v4.5A5.5 5.5 0 0 1 10.5 19A5.5 5.5 0 0 1 5 13.5Z",
            line: "M16 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16M3.5 21.5h15"
        },
        cupHot: {
            body: "M5 10h11v4A5 5 0 0 1 11 19h-1a5 5 0 0 1-5-5Z",
            line: "M16 11.5h1.2a2.2 2.2 0 0 1 0 4.4H16M3.5 21.5h15M8.5 2.8c-.9 1.1.9 2.1 0 3.4M12.5 2.8c-.9 1.1.9 2.1 0 3.4"
        },
        // a to-go lid on the cup: the microphone is muted
        cupLid: {
            body: "M5 9h11v4.5A5.5 5.5 0 0 1 10.5 19A5.5 5.5 0 0 1 5 13.5Z",
            line: "M16 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16M3.5 21.5h15M3.5 6.8h14M5.5 6.8l1-2.4h8l1 2.4"
        },
        // a to-go cup with its lid and sleeve: Bluetooth headphones
        togo: {
            body: "M6.6 8.5h10.8l-1.3 11.6a1.6 1.6 0 0 1-1.6 1.4H9.5a1.6 1.6 0 0 1-1.6-1.4Z",
            line: "M5.2 8.5h13.6M6.8 8.5l.9-3.2h8.6l.9 3.2M7.5 12.5h9M8 16.5h8"
        },
        bell: {
            body: "M5 17a7 7 0 0 1 14 0Z",
            line: "M3 20.5h18M12 10V8.2M10.4 7.2h3.2"
        },
        ticket: {
            body: "M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5Z",
            line: "M9 8h6M9 12h6M9 16h3"
        }
    })
    // the house's simpler drawings at small sizes (House.rule.smallAt): a fatter bean with a heavier crease, the cup
    // without its saucer, one wisp of steam
    readonly property var small: ({
        bean: {
            body: "M12 3C7.6 3 4.5 7 4.5 12s3.1 9 7.5 9 7.5-4 7.5-9-3.1-9-7.5-9Z",
            line: "M13 3.6C10.8 6.4 10.6 9 12 12s1.2 5.6-1 8.4"
        },
        cup: {
            body: "M4 7h13v6a6.5 6.5 0 0 1-6.5 6.5A6.5 6.5 0 0 1 4 13Z",
            line: "M17 9h1.2a2.9 2.9 0 0 1 0 5.8H16.6"
        },
        cupHot: {
            body: "M4 10h13v4a5.5 5.5 0 0 1-5.5 5.5h-2A5.5 5.5 0 0 1 4 14Z",
            line: "M17 11.5h1.2a2.7 2.7 0 0 1 0 5.4H16.6M10.5 2c-1.5 1.1-1.5 2.2 0 3.3s1.5 2.2 0 3.2"
        }
    })
    readonly property bool house: !Theme.world.props
    readonly property bool tiny: house && size <= House.rule.smallAt && !!small[name]
    readonly property var p: tiny ? small[name] : paths[name === "micOn" ? "cupHot" : name] ?? paths.bean
    // A world swaps the coffee for its own things: the bean for its money, the cup for its emblem, the hot cup for its
    // tool; the lidded cup (a muted mic), the to-go cup (headphones), the bell and the ticket for what they stand for.
    // The house keeps its coffee, but a cup never stood for a microphone or headphones: those are the plain things,
    // and a world whose own set draws them (Great hall, Light cycle) takes the house's choice too.
    property bool own: true // false keeps the coffee drawing in a world too (the café counter's own button)
    readonly property string swap: !own ? "" : house ? ({ cupLid: "mic_off", micOn: "mic", togo: "headphones" })[name] ?? ""
        : ({ bean: Theme.world.props.money[2], cup: Theme.prop("emblem"), cupHot: Theme.prop("tool"), micOn: Glyphs.has(Theme.world.glyphs, "mic") ? "mic" : Theme.prop("tool"),
        cupLid: "mic_off", togo: Glyphs.has(Theme.world.glyphs, "headphones") ? "headphones" : "bluetooth_connected", bell: "notifications", ticket: "receipt_long" })[name] ?? ""
    readonly property string glyph: swap || "cafe_" + name
    // a world draws its own prop (a smooth drawing), or the plain Material symbol for what the cup stood for
    readonly property bool pixel: Glyphs.has(Theme.world.glyphs, glyph)
    readonly property bool symbol: swap !== "" && !pixel

    implicitWidth: size
    implicitHeight: size

    Loader {
        active: root.pixel
        x: Math.round((root.size - width) / 2)
        y: Math.round((root.size - height) / 2)
        sourceComponent: PixelGlyph {
            set: Theme.world.glyphs
            name: root.glyph
            cell: root.size / 10
            color: root.color
        }
    }

    MIcon {
        visible: root.symbol
        anchors.centerIn: parent
        icon: root.symbol ? root.swap : "add"
        size: root.size
        color: root.color
        fill: root.filled ? 1 : 0
    }

    Shape {
        visible: !root.pixel && !root.symbol
        width: 24
        height: 24
        scale: root.size / 24
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            strokeColor: root.color
            strokeWidth: root.house ? House.stroke(root.size) : 2
            fillColor: root.filled ? root.color : "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.p.body }
        }
        ShapePath {
            strokeColor: root.filled ? root.cutColor : root.color
            strokeWidth: root.filled ? 1.6 : root.house ? House.stroke(root.size) : 2
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.p.line }
        }
    }
}
