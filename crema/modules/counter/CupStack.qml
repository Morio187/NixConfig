import QtQuick
import qs.theme
import qs.components

// A stack of clean cups of one size; click to take one (whatever is in hand goes in the bin).
Prop {
    id: root

    property string size: "M"
    readonly property real cw: ({ S: 40, M: 48, L: 56 })[size]
    readonly property real ch: ({ S: 30, M: 38, L: 46 })[size]

    label: ({ S: "Small", M: "Medium", L: "Large" })[size]
    artWidth: cw + 22
    artHeight: ch * 2.6

    Repeater {
        model: 3
        Item {
            required property int index
            width: root.cw + 22
            height: root.ch
            y: root.artHeight - root.ch - index * root.ch * 0.8
            z: index
            Rectangle { // the handle
                x: root.cw - 6
                y: parent.height * 0.18
                width: 20
                height: parent.height * 0.5
                radius: height / 2
                color: "transparent"
                border.width: 4
                border.color: "#e9e1d3"
            }
            Rectangle {
                width: root.cw
                height: parent.height
                radius: 8
                color: "#f6f0e6"
                border.width: 1
                border.color: "#b9a78f"
                Rectangle { // the rim
                    x: 1
                    y: 1
                    width: parent.width - 2
                    height: 4
                    radius: 2
                    color: "#e2d6c3"
                }
                Rectangle { // a stripe of the house colour
                    y: parent.height * 0.45
                    width: parent.width
                    height: 4
                    color: Theme.c.accent
                    opacity: 0.8
                }
            }
        }
    }
}
