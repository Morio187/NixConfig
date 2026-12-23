import QtQuick
import qs.theme
import qs.components
import qs.services as Svc

// The cat's gift on the counter (Gifts.js): a small parcel in its colour, tied with a ribbon. Click it to
// take it. Drawn in cat units of k px; it pops up when the cat leaves one; taken, its lid flies off and the box folds.
Item {
    id: root

    property real k: 1
    readonly property var g: Svc.Club.giftOf[Svc.Club.gift] ?? null
    property var last: null // the one being unwrapped once it is taken
    property real go: 0 // 0..1, the unwrapping
    signal picked

    onGChanged: {
        leave.stop();
        go = 0;
        if (g)
            last = g;
        else if (last)
            leave.start();
    }
    NumberAnimation { id: leave; target: root; property: "go"; to: 1; duration: Theme.pace * 420 }

    width: 10 * k
    height: 10 * k
    visible: scale > 0.01
    scale: g || leave.running ? 1 : 0
    transformOrigin: Item.Bottom
    Behavior on scale { Anim { duration: Theme.anim.slow; easing.type: Easing.OutBack } }

    Item {
        anchors.fill: parent
        y: tap.containsMouse ? -k : 0
        Behavior on y { Anim { duration: Theme.anim.tap } }
        Parcel {
            k: root.k
            c: (root.g ?? root.last)?.c ?? "transparent"
            lift: Math.min(1, root.go / 0.7)
            transformOrigin: Item.Bottom
            scale: root.go < 0.55 ? 1 + 0.12 * Math.sin(root.go / 0.55 * Math.PI) : (1 - root.go) / 0.45
        }
    }
    Tap {
        id: tap
        anchors.fill: parent
        anchors.margins: -2
        enabled: !!root.g
        tint: false
        onClicked: root.picked()
    }
}
