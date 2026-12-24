import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// The bean jar: a glass jar with a brass lid, filled with roasted beans up to `frac`. The beans are a roast brown
// in every theme, so they look like beans; a dark theme gets a lighter roast (3:1 on its raised colour). The house draws it in its icon rule: an ink
// outline of lid, neck and shoulders, the beans the one solid part, their tops a row of bumps; a look with its own pen
// draws its prop_jar (Nib.js, Circuit.js); another world keeps the glass.
Item {
    id: root
    property real frac: 0
    property real shown: frac
    Behavior on shown { Anim {} }
    readonly property bool house: !Theme.world.props
    readonly property bool pen: Glyphs.has(Theme.world.glyphs, "prop_jar")
    readonly property color bean: Theme.dark ? "#a8703f" : "#6b4226"
    property real size: 66 // the house and a pen draw at this real size (crisp lines at a bar's 16 px); the glass stays 52 by 66
    width: 52 * size / 66
    height: size

    Shape {
        id: jar
        visible: root.house
        x: (root.width - root.size) / 2
        width: 24
        height: 24
        scale: root.size / 24
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer
        readonly property real beanTop: 20.5 - Math.min(1, root.shown) * 8.5
        ShapePath { // the beans, up to frac: bumps along the top
            strokeWidth: -1
            fillColor: root.shown > 0 ? root.bean : "transparent"
            PathSvg { path: "M4.5 " + jar.beanTop + "a1.875 1.3 0 0 1 3.75 0a1.875 1.3 0 0 1 3.75 0a1.875 1.3 0 0 1 3.75 0a1.875 1.3 0 0 1 3.75 0V19.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1Z" }
        }
        ShapePath { // lid, neck, shoulders and body, 2.5 px at this size
            strokeWidth: (root.size <= 18 ? 1.5 : 2.5) / (root.size / 24) // 1.5 real px at small sizes, as the house pen
            strokeColor: Theme.c.ink
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: "M6 2.5h12a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1ZM7 6.5V8C4.8 9 3.5 10.8 3.5 13v6.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V13c0-2.2-1.3-4-3.5-5V6.5" }
        }
    }

    WorldGlyph {
        visible: root.pen
        x: (root.width - root.size) / 2
        set: Theme.world.glyphs || "nib"
        name: "prop_jar"
        size: root.size
        solid: root.shown > 0
    }

    Rectangle { // the glass
        id: glass
        visible: !root.house && !root.pen
        y: 9
        width: parent.width
        height: parent.height - 9
        radius: 10
        color: Theme.c.sunken
        border.width: 1.5
        border.color: Theme.c.inkFaint
        clip: true
        Rectangle { // the beans
            x: 3
            width: parent.width - 6
            radius: 7
            y: parent.height - 3 - height
            height: root.frac > 0 ? Math.max(8, (parent.height - 6) * Math.min(1, root.frac)) : 0
            color: root.bean
            Behavior on height { Anim {} }
            Repeater { // a few on top, so it reads as beans and not coffee
                model: [[0.18, 1], [0.46, 3], [0.72, 0]]
                CoffeeIcon {
                    required property var modelData
                    name: "bean"
                    filled: true
                    size: 10
                    color: "#8a5a36"
                    cutColor: "#4a2c18"
                    x: parent.width * modelData[0] - 5
                    y: modelData[1]
                    rotation: modelData[1] * 25 - 30
                }
            }
        }
    }
    Rectangle { // the lid
        visible: !root.house && !root.pen
        x: 6
        width: parent.width - 12
        height: 11
        radius: 3
        color: Theme.c.brass
    }
}
