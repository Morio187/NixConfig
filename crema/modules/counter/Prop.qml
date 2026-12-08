import QtQuick
import qs.theme
import qs.components

// A thing on the counter that is also a control: it lifts under the pointer, dips when pressed, and carries
// its name on a tag below; picked, the tag turns to the accent. Draw the thing inside, on an art-sized item.
// One that carries (the jugs, bottles and shakers) is picked up instead and follows the pointer, springing back
// when let go. spout is where its tip is, in space's coordinates; while whoever knows where the glass is says it
// is over it, flowing fires each frame with the seconds since the last.
Tap {
    id: root

    property string label
    property bool picked: false
    property bool lifts: true // rises under the pointer
    property real artWidth: 60
    property real artHeight: 60
    default property alias art: body.data

    property bool carry: false
    property Item space
    property point tip // in the art's coordinates
    property point spout
    property bool over: false
    property string pours: "stream" // how it goes in: a stream, a drizzle or a dust
    property color stream: "white"
    signal flowing(real dt)
    // carried this far, from where it was taken
    property real dx: 0
    property real dy: 0
    property real px: 0
    property real py: 0
    property real last: 0
    Behavior on dx { enabled: !root.pressed; Anim { duration: Theme.anim.normal } }
    Behavior on dy { enabled: !root.pressed; Anim { duration: Theme.anim.normal } }

    tint: false
    opacity: 1 // a prop that will not work yet stays solid; its tag says why
    scale: carry || !pressed ? 1 : 0.92
    cursorShape: carry ? (pressed ? Qt.ClosedHandCursor : Qt.OpenHandCursor) : enabled ? Qt.PointingHandCursor : Qt.ArrowCursor
    implicitWidth: Math.max(artWidth, tag.width)
    implicitHeight: artHeight + 30

    function aim(): void {
        if (space)
            spout = mapToItem(space, (width - artWidth) / 2 + dx + tip.x, dy + tip.y);
    }
    Timer {
        running: root.carry && root.pressed
        interval: 16
        repeat: true
        onTriggered: {
            const now = Date.now();
            if (root.over)
                root.flowing((now - root.last) / 1000);
            root.last = now;
        }
    }
    onPressed: m => {
        if (!carry)
            return;
        px = m.x;
        py = m.y;
        last = Date.now();
        aim();
    }
    onPositionChanged: m => {
        if (!carry || !pressed)
            return;
        dx = m.x - px;
        dy = m.y - py;
        aim();
    }
    onReleased: dx = dy = 0
    onCanceled: dx = dy = 0

    // where it stands on the counter: a soft shadow, a darker one right under it; it stays while carried
    Item {
        anchors.horizontalCenter: parent.horizontalCenter
        y: root.artHeight - 6
        width: root.artWidth
        height: 12
        opacity: root.carry && root.pressed ? 0.35 : 1
        Behavior on opacity { Anim { duration: Theme.anim.fast } }
        Rectangle {
            anchors.centerIn: parent
            width: parent.width * 1.04
            height: 12
            radius: 6
            color: "#1c000000"
        }
        Rectangle {
            anchors.centerIn: parent
            width: parent.width * 0.86
            height: 6
            radius: 3
            color: "#2a000000"
        }
    }
    Item {
        id: body
        anchors.horizontalCenter: parent.horizontalCenter
        width: root.artWidth
        height: root.artHeight
        y: root.lifts && !(root.carry && root.pressed) && root.containsMouse && root.enabled ? -4 : 0
        Behavior on y { Anim { duration: Theme.anim.fast } }
        transform: Translate { x: root.dx; y: root.dy }
    }
    Rectangle {
        id: tag
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        width: name.implicitWidth + 14
        height: 20
        radius: 10
        color: root.picked ? Theme.c.accent : root.containsMouse ? Theme.c.surface : "transparent"
        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Txt {
            id: name
            anchors.centerIn: parent
            text: root.label
            font.pixelSize: Theme.size.small
            font.weight: root.picked ? Font.DemiBold : Font.Medium
            color: root.picked ? Theme.c.accentInk : Theme.c.ink
        }
    }
}
