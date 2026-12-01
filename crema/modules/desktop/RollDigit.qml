import QtQuick
import qs.theme
import qs.components

// One clock character. When `char` changes the old one slides up and out while the new one
// slides in from below. The cell is sized from `sample` so digits do not jitter.
Item {
    id: root

    property string char: ""
    property string sample: "0"
    property color color: "white"

    property string cur: ""
    property string prev: ""
    property real p: 1   // 0 = old digit shown, 1 = new digit shown

    implicitWidth: probe.implicitWidth
    implicitHeight: probe.implicitHeight
    clip: true

    onCharChanged: {
        if (cur === "") {
            cur = char;
        } else {
            prev = cur;
            cur = char;
            roll.restart();
        }
    }
    Component.onCompleted: if (cur === "") cur = char

    component Face: Txt {
        display: true
        color: root.color
        font.pixelSize: Theme.size.clock
        font.weight: Font.Medium
        elide: Text.ElideNone
    }

    Face { id: probe; text: root.sample; visible: false }
    Face {
        text: root.prev
        y: -root.height * root.p
        opacity: 1 - root.p
    }
    Face {
        text: root.cur
        y: root.height * (1 - root.p)
        opacity: root.p
    }

    Anim { id: roll; target: root; property: "p"; from: 0; to: 1 }
}
