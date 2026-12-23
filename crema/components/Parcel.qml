import QtQuick
import QtQuick.Window
import "TinArt.js" as A

// One of the cat's gifts drawn as a small parcel in its colour, tied with a ribbon (TinArt.js); 10 × 10 units of k px.
// With `shadow` set it is that colour flat, for a gift not found yet. Used on the bar (Gift.qml) and in the club.
Item {
    id: root

    property real k: 1
    property color c: "transparent"
    property color shadow: "transparent"
    property real lift: 0 // 0..1, the lid coming off as it is unwrapped
    readonly property bool flat: shadow.a > 0
    readonly property string ribbon: c.hslLightness > 0.6 ? "#b5562f" : "#f6efe4"

    width: 10 * k
    height: 10 * k

    component Part: Image {
        property string part
        width: root.width
        height: root.height
        source: root.flat || root.c.a > 0 ? A.url(A.parcel(String(root.flat ? root.shadow : root.c), root.ribbon, root.flat, part)) : ""
        sourceSize: Qt.size(width * Screen.devicePixelRatio, height * Screen.devicePixelRatio)
    }
    Part { part: "box" }
    Part {
        part: "lid"
        x: 3 * root.k * root.lift
        y: -7 * root.k * root.lift * (2 - root.lift)
        rotation: 38 * root.lift
        opacity: Math.min(1, 3 * (1 - root.lift))
    }
}
