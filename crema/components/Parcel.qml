import QtQuick

// One of the cat's gifts drawn as a small parcel in its colour, tied with a ribbon; 10 × 10 units of k px.
// With `shadow` set it is that colour flat, for a gift not found yet. Used on the bar (Gift.qml) and in the club.
Item {
    id: root

    property real k: 1
    property color c: "transparent"
    property color shadow: "transparent"
    readonly property bool flat: shadow.a > 0
    readonly property color fill: flat ? shadow : c
    readonly property color edge: flat ? shadow : Qt.darker(c, 1.35)
    readonly property color ribbon: flat ? Qt.darker(shadow, 1.15) : c.hslLightness > 0.6 ? "#b5562f" : "#f6efe4"

    width: 10 * k
    height: 10 * k

    Rectangle { // the box
        x: 0.5 * root.k
        y: 3 * root.k
        width: 9 * root.k
        height: 7 * root.k
        radius: 0.8 * root.k
        color: root.fill
        border.color: root.edge
        border.width: Math.max(1, 0.4 * root.k)
    }
    Rectangle { // the lid
        y: 2 * root.k
        width: 10 * root.k
        height: 2.4 * root.k
        radius: 0.8 * root.k
        color: root.flat ? root.fill : Qt.lighter(root.c, 1.08)
        border.color: root.edge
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
