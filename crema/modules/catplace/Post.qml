import QtQuick
import qs.theme
import qs.components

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
    }
    function knock(): void {
        rock.restart();
    }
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

    Rectangle { // the top platform
        anchors.horizontalCenter: parent.horizontalCenter
        width: parent.width
        height: 3 * root.k
        radius: root.k
        color: "#b98d66"
    }
    Rectangle { // the post, wound with rope
        id: rope
        anchors.horizontalCenter: parent.horizontalCenter
        y: 3 * root.k
        width: 6 * root.k
        height: parent.height - 6 * root.k
        color: "#d9b886"
        Repeater {
            model: root.k > 0 ? Math.max(0, Math.floor(rope.height / (2 * root.k))) : 0
            Rectangle {
                required property int index
                y: index * 2 * root.k
                width: rope.width
                height: 0.5 * root.k
                color: "#a9875a"
            }
        }
        Repeater { // claw marks
            model: 3
            Rectangle {
                required property int index
                x: (1.4 + index * 1.4) * root.k
                y: rope.height * 0.35
                width: 0.4 * root.k
                height: 8 * root.k
                rotation: 8
                color: "#6b4a2c"
                opacity: root.marks * 0.8
            }
        }
    }
    Rectangle { // the base
        anchors.bottom: parent.bottom
        width: parent.width
        height: 3 * root.k
        radius: root.k
        color: "#b98d66"
    }
    Tap {
        anchors.fill: parent
        tint: false
        onClicked: root.picked()
    }
}
