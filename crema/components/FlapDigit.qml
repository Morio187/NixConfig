import QtQuick
import qs.theme

// One card of a split-flap order board. When `char` changes, the old card's top half folds down
// over the hinge and the new card's bottom half slaps into place.
Item {
    id: root

    property string char: ""
    property int pixelSize: Theme.size.body
    readonly property color face: "#2e2c2b" // the slate's colours: a real board does not change with the theme
    readonly property color chalk: Theme.espresso.ink
    // Cinzel's 1 is a bare stem, which the hinge cuts into a "!": its looks' boards keep the house's figures
    readonly property string figures: Theme.display === "Cinzel" ? "Besley" : Theme.world.figures === "all" ? Theme.ui : Theme.display

    property string cur: ""
    property string prev: ""
    property real p: 1 // 0 = old card, 0.5 = flap on its edge, 1 = new card down

    implicitWidth: probe.implicitWidth + 5
    implicitHeight: Math.round(root.pixelSize * 1.6) // the digit and a little card around it, not the font's tall line box

    onCharChanged: {
        if (cur === "") {
            cur = char;
        } else {
            prev = cur;
            cur = char;
            flip.restart();
        }
    }
    Component.onCompleted: if (cur === "") cur = char

    Txt {
        id: probe
        visible: false
        display: true
        text: "0"
        font.pixelSize: root.pixelSize
        font.family: root.figures
        font.weight: Font.Medium
    }

    component Half: Item {
        id: half

        property string text
        property bool lower: false
        property real fold: 1 // how far the flap is open: 1 flat, 0 on its edge

        width: root.width
        height: root.height / 2
        y: lower ? root.height / 2 : 0
        clip: true
        transform: Scale {
            origin.y: half.lower ? 0 : half.height
            yScale: half.fold
        }

        Rectangle {
            y: half.lower ? -root.height / 2 : 0
            width: root.width
            height: root.height
            radius: 2
            color: Qt.darker(root.face, 1 + 0.6 * (1 - half.fold)) // turning away from the light

            Txt {
                anchors.centerIn: parent
                display: true
                text: half.text
                color: root.chalk
                font.pixelSize: root.pixelSize
                font.family: root.figures
                font.weight: Font.Medium
            }
        }
    }

    Half { text: root.cur }
    Half { lower: true; text: root.p < 1 ? root.prev : root.cur }
    Half { text: root.prev; visible: root.p < 0.5; fold: 1 - 2 * root.p }
    Half { lower: true; text: root.cur; visible: root.p >= 0.5 && root.p < 1; fold: 2 * root.p - 1 }

    // the hinge
    Rectangle {
        y: Math.round(root.height / 2) - 0.5
        width: root.width
        height: 1
        color: "#1a1817"
    }

    Anim {
        id: flip
        target: root
        property: "p"
        from: 0
        to: 1
        duration: Theme.anim.slow
        easing.bezierCurve: Theme.anim.exit // falls like a card under its own weight
    }
}
