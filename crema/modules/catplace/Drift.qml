import QtQuick
import qs.theme
import "../bar"

// Things that fall past, a step at a time like the bar's beads: autumn leaves outside the window, drops down
// the glass. Each takes a short step every so often and starts again at the top once it leaves the area.
Item {
    id: root

    property string kind
    property int count: 0
    property real s: 1 // the prop's scale
    property real fall: 20 // px a step down
    property real sway: 0 // px a step to the side, at most
    property size area

    width: area.width
    height: area.height

    Repeater {
        model: root.count
        PropShape {
            id: bit
            required property int index
            property bool wrap: false
            kind: root.kind
            scale: root.s
            x: (index * 0.37 % 1) * root.area.width
            y: (index * 0.61 % 1) * root.area.height
            Behavior on x { enabled: !bit.wrap; NumberAnimation { duration: Theme.anim.slow; easing.type: Easing.InOutSine } }
            Behavior on y { enabled: !bit.wrap; NumberAnimation { duration: Theme.anim.slow; easing.type: Easing.InOutSine } }
            Behavior on rotation { enabled: !bit.wrap; NumberAnimation { duration: Theme.anim.slow } }
            Timer {
                running: root.visible
                interval: 700 + bit.index * 130
                repeat: true
                onTriggered: {
                    if (bit.y > root.area.height + 10) {
                        bit.wrap = true;
                        bit.y = -10;
                        bit.x = Math.random() * root.area.width;
                        bit.wrap = false;
                        return;
                    }
                    bit.y += root.fall * (0.7 + Math.random() * 0.6);
                    bit.x += (Math.random() * 2 - 1) * root.sway;
                    if (root.sway)
                        bit.rotation = Math.random() * 90 - 45;
                }
            }
        }
    }
}
