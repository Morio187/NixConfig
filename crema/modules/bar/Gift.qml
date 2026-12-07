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
    readonly property color ribbon: Qt.color(g?.c ?? "#c08550").hslLightness > 0.6 ? "#b5562f" : "#f6efe4"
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
        Rectangle { // the box
            x: 0.5 * root.k
            y: 3 * root.k
            width: 9 * root.k
            height: 7 * root.k
            radius: 0.8 * root.k
            color: root.g?.c ?? "transparent"
            border.color: Qt.darker(color, 1.35)
            border.width: Math.max(1, 0.4 * root.k)
        }
        Rectangle { // the lid
            y: 2 * root.k
            width: 10 * root.k
            height: 2.4 * root.k
            radius: 0.8 * root.k
            color: Qt.lighter(root.g?.c ?? "transparent", 1.08)
            border.color: Qt.darker(root.g?.c ?? "transparent", 1.35)
            border.width: Math.max(1, 0.4 * root.k)
        }
        Rectangle { // the ribbon, down the middle
            x: 4.2 * root.k
            y: 2 * root.k
            width: 1.6 * root.k
            height: 8 * root.k
            color: root.ribbon
        }
        Repeater { // the bow: two loops
            model: 2
            Rectangle {
                required property int index
                x: (index ? 5 : 2) * root.k
                y: 0.2 * root.k
                width: 3 * root.k
                height: 2.2 * root.k
                radius: height / 2
                rotation: index ? 20 : -20
                color: "transparent"
                border.color: root.ribbon
                border.width: Math.max(1, 0.7 * root.k)
            }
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
