import QtQuick
import QtQuick.Window
import "TinArt.js" as A

// A bean tin of its kind (TinArt.js), closed. `part` draws one piece of it, for a tin being opened.
Image {
    property string kind: "main"
    property string part: ""

    width: 46
    height: width * A.H / A.W
    source: A.url(A.tin(kind, part))
    sourceSize: Qt.size(width * Screen.devicePixelRatio, height * Screen.devicePixelRatio)
}
