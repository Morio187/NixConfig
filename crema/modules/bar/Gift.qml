import QtQuick
import qs.theme
import qs.components
import qs.services as Svc

// The cat's gift on the counter (Gifts.js): a small parcel in its colour, tied with a ribbon. Click it to
// take it. Drawn in cat units of k px; it pops up when the cat leaves one and is gone once taken.
Item {
    id: root

    property real k: 1
    readonly property var g: Svc.Club.giftOf[Svc.Club.gift] ?? null
    signal picked

    width: 10 * k
    height: 10 * k
    visible: scale > 0.01
    scale: g ? 1 : 0
    transformOrigin: Item.Bottom
    Behavior on scale { Anim { duration: Theme.anim.fast } }

    Item {
        anchors.fill: parent
        y: tap.containsMouse ? -k : 0
        Behavior on y { Anim { duration: Theme.anim.tap } }
        Parcel {
            k: root.k
            c: root.g?.c ?? "transparent"
        }
    }
    Tap {
        id: tap
        anchors.fill: parent
        anchors.margins: -2
        tint: false
        onClicked: root.picked()
    }
}
