import QtQuick
import qs.theme

// A firework over the roofs: a spark rises, bursts into a ring of sparks that fall and fade, and goes again a
// while later somewhere else. New Year's nights in the café window.
Item {
    id: root

    property size area
    property int delay: 0
    property real t: 0 // 0 rise .. 0.25 burst .. 1 gone
    property color tone: "#f2c46a"

    width: area.width
    height: area.height

    function again(): void {
        cx = area.width * (0.1 + Math.random() * 0.8);
        cy = area.height * (0.2 + Math.random() * 0.5);
        tone = ["#f2c46a", "#e8705a", "#8fd0e0", "#c79ae8", "#f4f0e0"][Math.floor(Math.random() * 5)];
        go.restart();
    }
    property real cx: area.width / 2
    property real cy: area.height / 3

    Timer {
        running: root.visible
        interval: root.delay + 400
        onTriggered: root.again()
    }
    SequentialAnimation {
        id: go
        NumberAnimation { target: root; property: "t"; from: 0; to: 1; duration: 2600; easing.type: Easing.Linear }
        PauseAnimation { duration: 1500 + Math.random() * 2500 }
        ScriptAction { script: if (root.visible) root.again(); }
    }

    Rectangle { // the rising spark
        visible: root.t < 0.25
        x: root.cx - 1.5
        y: root.area.height - (root.area.height - root.cy) * (root.t / 0.25)
        width: 3
        height: 8
        radius: 1.5
        color: root.tone
    }
    Repeater { // the ring
        model: 14
        Rectangle {
            required property int index
            readonly property real k: Math.max(0, (root.t - 0.25) / 0.75) // 0..1 after the burst
            readonly property real a: index / 14 * Math.PI * 2
            visible: root.t >= 0.25
            x: root.cx + Math.cos(a) * 46 * Math.sqrt(k) - 2
            y: root.cy + Math.sin(a) * 46 * Math.sqrt(k) + k * k * 26 - 2
            width: 4
            height: 4
            radius: 2
            color: root.tone
            opacity: 1 - k
        }
    }
    Rectangle { // the flash at the burst
        visible: root.t >= 0.25 && root.t < 0.4
        x: root.cx - 12
        y: root.cy - 12
        width: 24
        height: 24
        radius: 12
        color: root.tone
        opacity: (0.4 - root.t) / 0.15 * 0.5
    }
}
