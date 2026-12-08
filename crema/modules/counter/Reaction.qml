import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../bar"

// What a customer makes of the cup they are handed: a speech bubble over its head with a face in it (a heart for
// a perfect cup, a frown for one handed back, sparkles for the critic's rave), and, if it was their last drink,
// the customer itself stepping out of the line and fading. show() starts it; a new one replaces the last.
Item {
    id: root

    property string icon: "favorite"
    property color tone: Theme.c.cherry
    property string kind: "" // who walks out; "" stays
    property point at // the customer's feet, in the parent's coordinates

    function show(p: point, r: var, who: string): void {
        at = p;
        const done = r.beans > 0;
        icon = r.rave ? "auto_awesome" : !done && !r.tray ? "sentiment_dissatisfied"
            : ["sentiment_neutral", "sentiment_satisfied", "sentiment_very_satisfied", "favorite"][r.stars] ?? "sentiment_satisfied";
        tone = r.rave || r.vip === "star" ? "#c9a25a" : !done && !r.tray ? Theme.c.inkSoft : r.stars >= 3 ? Theme.c.cherry : Theme.c.accent;
        kind = done ? who : "";
        play.restart();
    }

    anchors.fill: parent

    // the customer, gone from the line, walking out to the right
    PropShape {
        id: ghost
        visible: root.kind !== "" && opacity > 0
        kind: root.kind || "bird"
        x: root.at.x
        y: root.at.y
        scale: 11
        opacity: 0
    }

    Item {
        id: bubble
        x: root.at.x + 22
        y: root.at.y - 96
        width: 52
        height: 46
        opacity: 0
        transformOrigin: Item.BottomLeft
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath { // a round bubble, its tail down to the head
                fillColor: Theme.c.raised
                strokeColor: Theme.c.brass
                strokeWidth: 1.5
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: "M14 2 H38 A12 12 0 0 1 50 14 V24 A12 12 0 0 1 38 36 H20 L8 45 L11 36 A11 11 0 0 1 2 25 V14 A12 12 0 0 1 14 2 Z" }
            }
        }
        MIcon {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 6
            icon: root.icon
            fill: 1
            size: 26
            color: root.tone
        }
    }

    SequentialAnimation {
        id: play
        ScriptAction {
            script: {
                ghost.opacity = root.kind ? 1 : 0;
                ghost.x = root.at.x;
                bubble.opacity = 0;
                bubble.scale = 0.5;
                bubble.y = root.at.y - 80;
            }
        }
        ParallelAnimation { // pops up over the head; the customer turns and goes
            NumberAnimation { target: bubble; property: "opacity"; to: 1; duration: Theme.anim.fast }
            NumberAnimation { target: bubble; property: "scale"; to: 1; duration: Theme.anim.normal; easing.type: Easing.OutBack }
            NumberAnimation { target: bubble; property: "y"; to: root.at.y - 98; duration: Theme.anim.slow; easing.type: Easing.OutCubic }
            NumberAnimation { target: ghost; property: "x"; to: root.at.x + 40; duration: Theme.anim.slow; easing.type: Easing.InCubic }
            NumberAnimation { target: ghost; property: "opacity"; to: 0; duration: Theme.anim.slow; easing.type: Easing.InCubic }
        }
        PauseAnimation { duration: 1400 }
        NumberAnimation { target: bubble; property: "opacity"; to: 0; duration: Theme.anim.normal }
    }
}
