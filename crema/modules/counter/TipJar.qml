import QtQuick

// The tip jar on the sill (Counter "tips"): fuller with each level, a few coins lying on top. Colours come in already
// shaded for the hour (CafeBack's d()).
Item {
    id: root

    property int level: 1
    property real max: 10
    property color glass: "#55e8e2d8"
    property color rim: "#9a9188"
    property color coin: "#c9a25a"

    width: 30
    height: 40

    Rectangle {
        y: 4
        width: root.width
        height: root.height - 4
        radius: 6
        color: root.glass
        border.width: 1
        border.color: root.rim
        Rectangle { // the coins inside
            anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 3 }
            height: (parent.height - 8) * root.level / root.max
            radius: 3
            color: root.coin
        }
    }
    Rectangle { // its neck
        x: 4
        width: root.width - 8
        height: 6
        radius: 2
        color: root.rim
    }
}
