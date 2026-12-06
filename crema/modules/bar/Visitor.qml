import QtQuick
import Quickshell
import qs.theme
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// Now and then a visitor comes along the right island's rim: a bird hops, a mouse scurries, a butterfly
// flutters. Click it to say hello (beans, XP, a happier cat; Club.qml); left alone it goes after a while.
// One in twenty is the courier, a bird with an envelope, who leaves a café tin. CREMA_VISIT=20 sends one
// every 20 s, for testing.
Item {
    id: root

    property real from: 0 // where it comes in, the island's left end
    property real to: 100 // the furthest it comes, short of the cat
    property string kind: ""
    property bool rare: false
    property string phase: "" // in, stay, out
    property real goal: 0
    property int bob: 0
    readonly property real s: 2.2 // the props are drawn in the cat's pixels; a visitor is a bit bigger
    // the bird faces left, the mouse right; turned to face where it is going, and the cat while it waits
    readonly property real dir: (goal >= x ? 1 : -1) * (kind === "mouse" ? 1 : -1)

    width: 7 * s
    height: 4 * s
    visible: kind !== ""
    opacity: phase === "in" || phase === "stay" ? 1 : 0
    Behavior on opacity { NumberAnimation { duration: Theme.anim.slow } }
    Behavior on x { NumberAnimation { duration: Theme.anim.slow; easing.type: Easing.Linear } }

    function come(): void {
        rare = Math.random() < 0.05;
        kind = rare ? "bird" : ["bird", "mouse", "butterfly"][Math.floor(Math.random() * 3)];
        x = from;
        goal = from + (to - from) * (0.4 + Math.random() * 0.6);
        phase = "in";
    }
    function leave(): void {
        goal = from - width;
        phase = "out";
    }

    // a hop, a scurry or a flap every 300 ms until it is where it is going
    Timer {
        running: root.phase === "in" || root.phase === "out"
        interval: 300
        repeat: true
        onTriggered: {
            root.bob = 1 - root.bob;
            const step = root.kind === "mouse" ? 11 : 7;
            if (Math.abs(root.goal - root.x) <= step) {
                root.x = root.goal;
                if (root.phase === "in") {
                    root.phase = "stay";
                    stay.restart();
                } else {
                    root.phase = "";
                    gone.restart();
                }
                return;
            }
            root.x += root.goal > root.x ? step : -step;
        }
    }
    // a butterfly keeps fluttering while it waits
    Timer {
        running: root.phase === "stay" && root.kind === "butterfly"
        interval: 280
        repeat: true
        onTriggered: root.bob = 1 - root.bob
    }
    Timer {
        id: stay
        interval: 25000
        onTriggered: root.leave()
    }
    Timer {
        id: gone
        interval: Theme.anim.slow
        onTriggered: root.kind = ""
    }
    Timer {
        readonly property int test: parseInt(Quickshell.env("CREMA_VISIT") ?? "") || 0
        running: root.kind === "" && !Svc.State.locked && Live.mode !== "game"
        interval: test ? test * 1000 : (10 + Math.random() * 15) * 60000
        onTriggered: {
            interval = test ? test * 1000 : (10 + Math.random() * 15) * 60000;
            root.come();
        }
    }

    Item {
        id: body
        x: root.width / 2
        y: root.height - 1.2 * root.s - (root.kind === "butterfly" ? 1 + 2 * root.bob : root.kind === "bird" ? 2 * root.bob : 0)
        Behavior on y { NumberAnimation { duration: Theme.anim.fast } }
        transform: Scale { xScale: root.dir * root.s; yScale: root.kind === "butterfly" ? root.s * (root.bob ? 0.7 : 1) : root.s }
        PropShape { kind: root.kind }
        PropShape { kind: root.rare ? "envelope" : ""; x: -3; y: -0.6; scale: 0.45; visible: root.rare }
    }
    PropShape {
        id: heart
        kind: "heart"
        x: root.width / 2
        y: 0
        scale: root.s * 0.8
        opacity: 0
    }
    SequentialAnimation {
        id: hello
        NumberAnimation { target: heart; property: "opacity"; to: 1; duration: Theme.anim.fast }
        NumberAnimation { target: heart; property: "y"; from: 2; to: -6; duration: Theme.anim.slow }
        NumberAnimation { target: heart; property: "opacity"; to: 0; duration: Theme.anim.fast }
    }

    MouseArea {
        anchors.fill: parent
        anchors.margins: -4
        enabled: root.phase === "in" || root.phase === "stay"
        cursorShape: Qt.PointingHandCursor
        onClicked: {
            Club.visit(root.rare, root.kind);
            hello.restart();
            stay.stop();
            root.leave();
        }
    }
}
