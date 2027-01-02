import QtQuick
import "CafeArt.js" as A

// One of the café's drawings (CafeArt.js) at its own size. dim 0..0.6: the night over it, for what is drawn over the
// room's shade or stands out in the street.
Image {
    id: root

    property string name
    property int level: 0
    property real dim: 0
    property real px: 1 // how much a parent enlarges it, for its sharpness

    readonly property var art: A.art[name](level)
    readonly property real dimmed: Math.round(dim * 20) / 20

    width: art.w
    height: art.h
    source: visible ? A.src(name, level, dimmed) : ""
    sourceSize: Qt.size(Math.ceil(art.w * px * Screen.devicePixelRatio), Math.ceil(art.h * px * Screen.devicePixelRatio))
    retainWhileLoading: true
}
