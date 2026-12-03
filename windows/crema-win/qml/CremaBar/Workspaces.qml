import QtQuick
import CremaWin
import qs.theme
import qs.components

// crema/modules/bar/Workspaces.qml on GlazeWM: coffee beans on a roast scale, empty outline,
// occupied medium roast, focused dark roast. GlazeWM names its workspaces 1-10 (windows/glazewm).
Row {
    id: root

    readonly property var spaces: Sys.workspaces
    readonly property int count: Math.max(5, ...spaces.map(w => w.id))
    readonly property int focusedId: spaces.find(w => w.focused)?.id ?? 1

    function go(n: int): void {
        if (n >= 1 && n <= count && n !== focusedId)
            Sys.go(n);
    }

    Repeater {
        model: root.count

        Tap {
            id: tap

            required property int index
            readonly property int wsId: index + 1
            readonly property var ws: root.spaces.find(w => w.id === wsId) ?? null
            readonly property bool focused: wsId === root.focusedId
            readonly property bool occupied: ws?.occupied ?? false

            width: 26
            height: Theme.barHeight - 8
            onClicked: root.go(wsId)

            // coaster behind the focused bean
            Rectangle {
                anchors.fill: parent
                anchors.margins: 1
                radius: Theme.radiusSmall
                color: Theme.c.accentSoft
                opacity: tap.focused ? 1 : 0
                z: -1
                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                Behavior on color { CAnim {} }
            }

            CoffeeIcon {
                anchors.centerIn: parent
                name: "bean"
                size: 18
                filled: tap.focused || tap.occupied
                color: tap.focused ? (Theme.dark ? Theme.c.accent : Theme.c.ink)
                    : tap.occupied ? (Theme.dark ? Theme.c.inkSoft : Theme.c.accent)
                    : Theme.c.inkSoft
                cutColor: Theme.c.accentInk
                // the newly focused bean pops past its size and settles; the old one eases back
                scale: tap.focused ? 1.25 : 1
                Behavior on scale {
                    Anim {
                        duration: Theme.anim.normal
                        easing.bezierCurve: tap.focused ? Theme.anim.overshoot : Theme.anim.curve
                    }
                }
                Behavior on color { CAnim { duration: Theme.anim.fast } }
            }
        }
    }
}
