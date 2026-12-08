import QtQuick
import qs.theme
import qs.components

// Clean cups of one kind, ready to take; drag one out (whatever is in hand goes in the bin). Glasses and paper cups
// nest (glasses three deep, the taller paper cups two); a cup on its saucer, a demitasse or a mug stands in front of
// another.
Prop {
    id: root

    property string ware: "glass"
    property string size: "M"
    readonly property bool nests: ware === "glass" || ware === "paper"

    label: ware === "glass" || ware === "paper" ? ({ S: "Small", M: "Medium", L: "Large" })[size] + (ware === "paper" ? " to go" : "")
        : ({ cup: "Cup", mug: "Mug", demitasse: "Demitasse" })[ware] ?? ware
    artWidth: base.implicitWidth + (nests ? 0 : 16)
    readonly property real step: ware === "paper" ? 10 : 12
    readonly property int behind: ware === "paper" ? 1 : 2
    artHeight: base.implicitHeight + (nests ? step * behind : 10)
    cursorShape: Qt.OpenHandCursor

    Repeater {
        model: root.nests ? root.behind : 1
        CupView {
            required property int index
            x: root.nests ? 0 : 16
            y: root.nests ? index * root.step : 0
            ware: root.ware
            size: root.size
            shadow: false
        }
    }
    CupView {
        id: base
        y: root.nests ? root.step * root.behind : 10
        ware: root.ware
        size: root.size
        shadow: false // the prop's own is under it
    }
}
