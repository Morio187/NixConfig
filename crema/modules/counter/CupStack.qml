import QtQuick
import qs.theme
import qs.components

// Clean glasses of one size, nested in a stack; drag one out (whatever is in hand goes in the bin).
Prop {
    id: root

    property string size: "M"

    label: ({ S: "Small", M: "Medium", L: "Large" })[size]
    artWidth: base.implicitWidth
    artHeight: base.implicitHeight + 24
    cursorShape: Qt.OpenHandCursor

    Repeater {
        model: 2
        CupView {
            required property int index
            y: index * 12
            size: root.size
            shadow: false
        }
    }
    CupView {
        id: base
        y: 24
        size: root.size
        shadow: false // the prop's own is under it
    }
}
