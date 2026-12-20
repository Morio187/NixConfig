import QtQuick
import qs.theme
import qs.services

// Roasting's first crack: two beans take turns hopping out of a cup and dropping back in.
// Lay it over the cup's mouth: its bottom edge is the rim, its height the room to hop.
// Each hop is a 280ms rise and a 200ms fall; a stopped loop finishes its hop instead of freezing mid-air.
Item {
    id: root

    property bool running: false
    property real bean: 8

    Repeater {
        model: 2

        CoffeeIcon {
            id: b

            required property int index
            readonly property real x0: root.width * (index ? 0.58 : 0.18)
            readonly property real dir: index ? 1 : -1

            name: "bean"
            filled: true
            size: root.bean
            color: Theme.c.accent
            cutColor: Theme.c.glassStrong
            x: x0
            y: root.height
            opacity: 0
            transformOrigin: Item.Center

            // one 1400ms period per bean; the second bean is half a period behind
            SequentialAnimation {
                running: root.running && !Prefs.still
                loops: Animation.Infinite
                alwaysRunToEnd: true

                PauseAnimation { duration: b.index * 700 }
                ScriptAction { script: { b.x = b.x0; b.rotation = 0; } }
                ParallelAnimation {
                    NumberAnimation { target: b; property: "opacity"; to: 1; duration: Theme.anim.tap }
                    NumberAnimation { target: b; property: "y"; from: root.height - root.bean * 0.4; to: 0; duration: Theme.anim.slow; easing.type: Easing.OutQuad }
                    NumberAnimation { target: b; property: "x"; to: b.x0 + b.dir * 3; duration: Theme.anim.slow + 200 }
                    NumberAnimation { target: b; property: "rotation"; to: b.dir * 150; duration: Theme.anim.slow + 200 }
                    SequentialAnimation {
                        PauseAnimation { duration: Theme.anim.slow }
                        NumberAnimation { target: b; property: "y"; to: root.height; duration: Theme.anim.normal; easing.type: Easing.InQuad }
                    }
                    SequentialAnimation {
                        PauseAnimation { duration: Theme.anim.slow + Theme.anim.normal - Theme.anim.fast }
                        NumberAnimation { target: b; property: "opacity"; to: 0; duration: Theme.anim.fast }
                    }
                }
                PauseAnimation { duration: 1400 - b.index * 700 - Theme.anim.slow - Theme.anim.normal }
            }
        }
    }
}
