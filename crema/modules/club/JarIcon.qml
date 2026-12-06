import QtQuick
import qs.theme
import qs.components

// The bean jar: a glass jar with a brass lid, filled with roasted beans up to `frac`. The beans are a fixed
// roast brown, like the cat, so they look like beans in every theme.
Item {
    id: root
    property real frac: 0
    width: 52
    height: 66

    Rectangle { // the glass
        id: glass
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
            color: "#6b4226"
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
        x: 6
        width: parent.width - 12
        height: 11
        radius: 3
        color: Theme.c.brass
    }
}
