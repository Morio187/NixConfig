import QtQuick
import qs.theme
import qs.components
import "../bar"
import "../bar/ToyArt.js" as A

// The standing lamp by the cat's place wall: click it on or off. Lit after dark, it throws a warm pool of light.
Item {
    id: root

    property bool on: true
    property bool dark // the glow only shows after dark
    property real k: 1 // px a cat unit
    signal toggled

    width: 16 * k
    height: 62 * k

    // seconds into the tug on its chain; past the end at rest
    property real t: 1
    onOnChanged: tug.restart()
    NumberAnimation on t { id: tug; running: false; from: 0; to: 1; duration: Theme.pace * 1000 }

    PropShape {
        kind: "roomGlow"
        scale: root.k
        transformOrigin: Item.TopLeft
        opacity: root.on && root.dark ? 1 : 0
        Behavior on opacity { Anim {} }
    }
    PropShape {
        kind: "roomLamp"
        scale: root.k
        transformOrigin: Item.TopLeft
        pose: A.lampPose(root.t, root.on)
    }
    Tap {
        anchors.fill: parent
        tint: false
        onClicked: root.toggled()
    }
}
