import QtQuick
import qs.theme
import qs.components

// The password as coffee beans: one lights up per character, 16 slots.
Item {
    id: root

    property int count: 0
    property bool failed: false     // lit beans turn cherry
    property bool checking: false
    readonly property int slots: 16
    readonly property int beanSize: 30 // int-ok: pixels
    readonly property int gap: 6

    implicitWidth: slots * beanSize + (slots - 1) * gap
    implicitHeight: beanSize + 8

    function shake(): void {
        shakeAnim.restart();
    }

    onCheckingChanged: if (checking)
        pulseAnim.restart()

    Item {
        id: shaker
        width: root.width
        height: root.height

        Row {
            id: row
            anchors.centerIn: parent
            spacing: root.gap

            Repeater {
                model: root.slots

                CoffeeIcon {
                    id: bean

                    required property int index
                    readonly property bool lit: index < root.count

                    name: "bean"
                    size: root.beanSize
                    filled: lit
                    color: lit ? (root.failed ? Theme.c.cherry : Theme.c.accent) : Theme.c.inkFaint
                    cutColor: Theme.c.surface
                    rotation: ((index * 7) % 5 - 2) * 9
                    scale: lit ? 1 : 0.8

                    // Lit beans pop in with a small overshoot.
                    Behavior on scale {
                        Anim {
                            duration: 140
                            easing.bezierCurve: Theme.anim.overshoot
                        }
                    }
                    Behavior on color {
                        CAnim {
                            duration: Theme.anim.tap
                        }
                    }
                }
            }
        }
    }

    // Wrong password: a quick shake, 6 steps of 45 ms.
    SequentialAnimation {
        id: shakeAnim

        Anim { target: shaker; property: "x"; to: -12; duration: Theme.pace * 45 }
        Anim { target: shaker; property: "x"; to: 12; duration: Theme.pace * 45 }
        Anim { target: shaker; property: "x"; to: -8; duration: Theme.pace * 45 }
        Anim { target: shaker; property: "x"; to: 8; duration: Theme.pace * 45 }
        Anim { target: shaker; property: "x"; to: -4; duration: Theme.pace * 45 }
        Anim { target: shaker; property: "x"; to: 0; duration: Theme.pace * 45 }
    }

    // While the password is being checked, the row swells once.
    SequentialAnimation {
        id: pulseAnim

        Anim { target: row; property: "scale"; to: 1.1; duration: Theme.anim.fast }
        Anim { target: row; property: "scale"; to: 1; duration: Theme.anim.fast }
    }
}
