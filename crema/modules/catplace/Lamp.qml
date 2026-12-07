import QtQuick
import QtQuick.Shapes
import qs.components

// The standing lamp by the cat's place wall: click it on or off. Lit after dark, it throws a warm pool of light.
Item {
    id: root

    property bool on: true
    property bool dark // the glow only shows after dark
    property real k: 1 // px a cat unit
    signal toggled

    width: 16 * k
    height: 62 * k

    Rectangle { // the glow
        anchors.horizontalCenter: parent.horizontalCenter
        y: -8 * root.k
        width: 46 * root.k
        height: width
        radius: width / 2
        color: "#ffd58a"
        opacity: root.on && root.dark ? 0.16 : 0
        Behavior on opacity { Anim {} }
    }
    Rectangle { // the pole
        anchors.horizontalCenter: parent.horizontalCenter
        y: 10 * root.k
        width: 1.2 * root.k
        height: parent.height - 12 * root.k
        color: "#3a2a1e"
    }
    Rectangle { // the foot
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        width: 10 * root.k
        height: 2 * root.k
        radius: height / 2
        color: "#3a2a1e"
    }
    Shape { // the shade
        width: root.width
        height: 12 * root.k
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillColor: root.on ? "#f4d8a0" : "#c9b291"
            PathSvg { path: `M ${4 * root.k} 0 L ${12 * root.k} 0 L ${16 * root.k} ${12 * root.k} L 0 ${12 * root.k} Z` }
        }
    }
    Tap {
        anchors.fill: parent
        tint: false
        onClicked: root.toggled()
    }
}
