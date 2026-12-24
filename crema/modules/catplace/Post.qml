import QtQuick
import qs.theme
import qs.components
import "../bar"
import "../bar/ToyArt.js" as A

// The scratching post in the cat's place: click it and the cat sharpens its claws on it. The marks it leaves
// fade over a few minutes. knock() rocks it three times, for a cat banging on it with a paw.
Item {
    id: root

    property real k: 1 // px a cat unit
    property real marks: 0 // how fresh the claw marks are, 0..1
    signal picked

    width: 14 * k
    height: 44 * k

    function scratch(): void {
        marks = 1;
        swing.restart();
    }
    function knock(): void {
        rock.restart();
        swing.restart();
    }
    property real t: 1.6 // seconds into its pompom's swing; past the end at rest
    NumberAnimation on t { id: swing; running: false; from: 0; to: 1.6; duration: Theme.pace * 1600 }
    transformOrigin: Item.Bottom
    SequentialAnimation {
        id: rock
        loops: 3 // one per hit, in step with the paw (CatPlace.qml knocks)
        NumberAnimation { target: root; property: "rotation"; to: 3; duration: Theme.pace * 70; easing.type: Easing.OutQuad }
        NumberAnimation { target: root; property: "rotation"; to: 0; duration: Theme.pace * 120; easing.type: Easing.OutBack }
        PauseAnimation { duration: 120 }
    }
    Behavior on marks { Anim { duration: Theme.anim.slow } }
    Timer {
        running: root.marks > 0
        interval: 15000
        repeat: true
        onTriggered: root.marks = Math.max(0, root.marks - 0.1)
    }

    PropShape {
        kind: "roomPost"
        scale: root.k
        transformOrigin: Item.TopLeft
        pose: A.postPose(root.t, root.marks)
    }
    Tap {
        anchors.fill: parent
        tint: false
        onClicked: root.picked()
    }
}
