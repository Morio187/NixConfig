import QtQuick

// The striped awning outside, its scalloped edge hanging into the top of the window (Counter "awning"): deeper with
// each level. Colours come in already shaded for the hour (CafeBack's d()).
Item {
    id: root

    property int level: 1
    property color stripe: "#8a5a3a"
    property color cream: "#f3ead8"

    readonly property real w: 26 // one stripe
    readonly property real drop: 14 + 3 * level

    height: drop + w / 2
    clip: true

    Row {
        Repeater {
            model: Math.ceil(root.width / root.w)
            Item {
                required property int index
                width: root.w
                height: root.height
                Rectangle {
                    width: root.w
                    height: root.drop
                    color: index % 2 ? root.cream : root.stripe
                }
                Rectangle { // its scallop
                    y: root.drop - root.w / 2
                    width: root.w
                    height: root.w
                    radius: root.w / 2
                    color: index % 2 ? root.cream : root.stripe
                }
            }
        }
    }
}
