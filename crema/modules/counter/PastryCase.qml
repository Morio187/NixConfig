import QtQuick
import qs.theme
import qs.components

// The bakery counter's glass case (the bakery perk): a croissant and a slice of cake on a wooden shelf under a
// glass dome. Tap one to plate it beside the cup (plate); the plated one is picked. Empty, the case offers a
// refill on its tag instead (restock).
Prop {
    id: root

    property string plated: ""
    property real stock: 1 // what is left, of a full case
    property int refill: 4
    readonly property bool out: stock <= 0.001
    signal plate(string kind)
    signal restock()

    label: out ? `Out · ${refill} to refill` : plated === "croissant" ? "Croissant" : plated === "cake" ? "Cake" : "Pastries"
    picked: plated !== "" || out
    artWidth: 96
    artHeight: 78
    onClicked: m => {
        if (out)
            return root.restock();
        // Enter from the keyboard has no pointer: it plates the croissant.
        root.plate(m && m.x - (width - artWidth) / 2 >= artWidth / 2 ? "cake" : "croissant");
    }

    // the shelf
    Rectangle {
        y: 62
        width: root.artWidth
        height: 14
        radius: 3
        gradient: Gradient {
            GradientStop { position: 0; color: "#8a5a32" }
            GradientStop { position: 1; color: "#5e3a1c" }
        }
        border.width: 1
        border.color: "#4a2c14"
    }
    // the croissant: a crescent of three swells, glazed
    Item {
        visible: !root.out
        x: 8
        y: 42
        width: 40
        height: 22
        opacity: root.plated === "cake" ? 0.55 : 1
        Repeater {
            model: [[0, 8, 14, 13], [9, 2, 22, 19], [26, 8, 14, 13]]
            Rectangle {
                required property var modelData
                x: modelData[0]
                y: modelData[1]
                width: modelData[2]
                height: modelData[3]
                radius: height / 2
                color: "#d89a4a"
                border.width: 1
                border.color: "#9a5e24"
                Rectangle {
                    x: parent.width * 0.25
                    y: 2
                    width: parent.width * 0.45
                    height: 3
                    radius: 1.5
                    color: "#f2c98a"
                }
            }
        }
    }
    // the slice of cake: sponge, cream, a pink top and a cherry
    Item {
        visible: !root.out
        x: 54
        y: 36
        width: 34
        height: 28
        opacity: root.plated === "croissant" ? 0.55 : 1
        Rectangle {
            y: 8
            width: parent.width
            height: 20
            radius: 2
            color: "#f4e2c0"
            border.width: 1
            border.color: "#c9a878"
            Rectangle {
                y: 9
                width: parent.width
                height: 3
                color: "#fff8ee"
            }
        }
        Rectangle {
            y: 4
            width: parent.width
            height: 7
            radius: 3
            color: "#f2b8cf"
            border.width: 1
            border.color: "#d48aa6"
        }
        Rectangle {
            x: parent.width / 2 - 4
            y: 0
            width: 8
            height: 8
            radius: 4
            color: "#c23a3a"
        }
    }
    // the glass dome over both, a highlight down its left side
    Rectangle {
        x: 2
        y: 14
        width: root.artWidth - 4
        height: 50
        radius: 22
        color: Qt.rgba(1, 1, 1, 0.1)
        border.width: 1.5
        border.color: Qt.rgba(1, 1, 1, 0.55)
        Rectangle {
            x: 9
            y: 10
            width: 3
            height: 24
            radius: 1.5
            color: Qt.rgba(1, 1, 1, 0.6)
        }
    }
}
