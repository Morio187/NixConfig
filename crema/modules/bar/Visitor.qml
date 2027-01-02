import QtQuick
import Quickshell
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import "../../services/Club.js" as C

// Now and then a visitor comes along the right island's rim: one of fifteen (Club.js visitors), each with its
// gait: a bird hops, a mouse scurries, a snail crawls, a ghost floats. Click it to say hello (beans, XP,
// a happier cat; Club.qml); left alone it goes after a while. When it stops, the cat says hello if it is free,
// and the visitor leaves a tip of beans (tip(n), from Bar.qml). The owl comes only between 1 and 4 am, and then
// one visitor in three is the owl.
// One in twenty is the courier, a bird with an envelope, who leaves a café tin. CREMA_VISIT=20 sends one
// every 20 s, for testing.
Item {
    id: root

    property real from: 0 // where it comes in, the island's left end
    property real to: 100 // the furthest it comes, short of the cat
    property string kind: ""
    property bool rare: false
    readonly property var v: C.visitorById[kind] ?? null
    readonly property var gait: C.gaits[v?.move ?? "hop"]
    property string phase: "" // in, stay, out
    property real goal: 0
    property int bob: 0
    readonly property real s: 2.2 // the props are drawn in the cat's pixels; a visitor is a bit bigger
    // turned to face where it is going, and the cat while it waits
    readonly property real dir: (goal >= x ? 1 : -1) * (v?.face === 1 ? 1 : -1)
    signal arrived // stopped where it waits

    width: 7 * s
    height: 4 * s
    visible: kind !== ""
    opacity: phase === "in" || phase === "stay" ? 1 : 0
    Behavior on opacity { NumberAnimation { duration: Theme.anim.slow } }
    Behavior on x { NumberAnimation { duration: Theme.anim.slow; easing.type: Easing.Linear } }

    function come(): void {
        const h = new Date().getHours(), day = C.visitors.filter(v => v.id !== "owl");
        rare = Math.random() < 0.05;
        kind = rare ? "bird" : h >= 1 && h < 4 && Math.random() < 1 / 3 ? "owl" : day[Math.floor(Math.random() * day.length)].id;
        x = from;
        goal = from + (to - from) * (0.4 + Math.random() * 0.6);
        phase = "in";
    }
    function leave(): void {
        goal = from - width;
        phase = "out";
    }

    // a hop, a scurry, a flap or a crawl every 300 ms until it is where it is going
    Timer {
        running: root.phase === "in" || root.phase === "out"
        interval: 300
        repeat: true
        onTriggered: {
            root.bob = 1 - root.bob;
            const step = root.gait.step;
            if (Math.abs(root.goal - root.x) <= step) {
                root.x = root.goal;
                if (root.phase === "in") {
                    root.phase = "stay";
                    stay.restart();
                    root.arrived();
                } else {
                    root.phase = "";
                    gone.restart();
                }
                return;
            }
            root.x += root.goal > root.x ? step : -step;
        }
    }
    // a butterfly or a ghost keeps going while it waits
    Timer {
        running: root.phase === "stay" && !!root.gait.still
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
        running: root.enabled && root.kind === "" && !Svc.State.locked && Live.mode !== "game"
        interval: test ? test * 1000 : (10 + Math.random() * 15) * 60000
        onTriggered: {
            interval = test ? test * 1000 : (10 + Math.random() * 15) * 60000;
            root.come();
        }
    }

    Item {
        id: body
        x: root.width / 2
        y: root.height - 1.2 * root.s - (root.gait.still ? 1 : 0) - root.gait.up * root.bob
        rotation: root.v?.move === "waddle" ? (root.bob ? 6 : -6) : 0
        Behavior on y { NumberAnimation { duration: Theme.anim.fast } }
        Behavior on rotation { NumberAnimation { duration: Theme.anim.fast } }
        transform: Scale { xScale: root.dir * root.s * (root.bob && root.v?.move === "flutter" ? 0.5 : 1); yScale: root.s * (root.bob && root.v?.move === "squish" ? 0.8 : 1) }
        PropShape { kind: root.kind; px: root.s }
        PropShape { kind: root.rare ? "envelope" : ""; x: -3; y: -0.6; scale: 0.45; px: 0.45 * root.s; visible: root.rare }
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

    // the tip: a bean and its count rise from where the visitor waits, once the cat has said hello
    function tip(n: int): void {
        tipText.text = "+" + n;
        tipped.restart();
    }
    Item {
        id: tipBox
        x: root.width / 2
        opacity: 0
        PropShape { kind: "bean"; scale: root.s * 0.8 }
        Txt {
            id: tipText
            x: 6
            y: -height / 2
            color: Theme.c.brass
            font.pixelSize: Theme.size.small
            font.weight: Font.DemiBold
            font.features: { "tnum": 1 }
        }
    }
    SequentialAnimation {
        id: tipped
        PauseAnimation { duration: 700 }
        ParallelAnimation {
            NumberAnimation { target: tipBox; property: "opacity"; from: 0; to: 1; duration: Theme.anim.fast }
            NumberAnimation { target: tipBox; property: "y"; from: 0; to: -4; duration: Theme.anim.slow }
        }
        PauseAnimation { duration: 900 }
        NumberAnimation { target: tipBox; property: "opacity"; to: 0; duration: Theme.anim.fast }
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
