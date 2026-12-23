import QtQuick
import QtQuick.Window
import "TinArt.js" as A

// A tier's seal (TinArt.js): its own shape and metal, so a find reads without its colour. t is a Skins.js tier.
Image {
    property var t

    width: 24
    height: width
    source: t ? A.url(A.seal(t.id, t.c)) : ""
    sourceSize: Qt.size(width * Screen.devicePixelRatio, height * Screen.devicePixelRatio)
}
