import QtQuick
import QtQuick.Window
import qs.theme
import "TinArt.js" as A
import "../theme/glyphs/Glyphs.js" as Glyphs

// A bean tin of its kind (TinArt.js), closed. `part` draws one piece of it, for a tin being opened. `drawn`: a tin as an
// icon, not a kind (the week's bonus), in the look's own pen where it has one (prop_tin in Nib.js, Circuit.js).
Image {
    id: root
    property string kind: "main"
    property string part: ""
    property bool drawn: false
    readonly property bool pen: drawn && part === "" && Glyphs.has(Theme.world.glyphs, "prop_tin")

    width: 46
    height: width * A.H / A.W
    source: pen ? "" : A.url(A.tin(kind, part))
    sourceSize: Qt.size(width * Screen.devicePixelRatio, height * Screen.devicePixelRatio)

    WorldGlyph {
        visible: root.pen
        anchors.centerIn: parent
        set: Theme.world.glyphs || "nib"
        name: "prop_tin"
        size: Math.max(root.width, root.height)
    }
}
