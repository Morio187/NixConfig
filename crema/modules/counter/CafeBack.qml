import QtQuick
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// The café behind the counter, growing with what was bought: a table on the floor for each one (up to six), a
// jar on the shelf for each grinder, the pastry case, the roaster, the delivery bike outside, more lamps as the
// café levels up, a plant for each point of renown. Its own plaster and wood, warm by day and lamp-lit at night,
// like the cat's place. Fill the area above the counter with it; fromX and toX are where the ticket ends and
// the board begins (the window, the wall of fame and the door go between, the cases under the ticket).
Item {
    id: root

    property real fromX: 0 // where the ticket ends
    property real toX: width // where the board begins

    readonly property bool day: !Theme.dark
    readonly property color wall: day ? "#e9d9c0" : "#3b2a20"
    readonly property color wood: day ? "#9a6433" : "#5c3a20"
    readonly property color woodDark: day ? "#7a4a24" : "#3e2715"
    readonly property real floorY: height * 0.86
    readonly property real winX: fromX + 30
    readonly property bool fame: Svc.Counter.stars > 0 || Svc.Counter.photos.length > 0
    readonly property real winW: Math.max(200, toX - fromX - 220 - (fame ? 136 : 0)) // narrower for the wall of fame

    // ---- the wall, the wainscot, the floor ----
    Rectangle {
        width: parent.width
        height: root.floorY
        color: root.wall
    }
    Rectangle {
        y: root.floorY - root.height * 0.2
        width: parent.width
        height: root.height * 0.2
        color: root.woodDark
        opacity: 0.55
    }
    Rectangle { // the dado rail
        y: root.floorY - root.height * 0.2 - 4
        width: parent.width
        height: 5
        color: root.wood
    }
    Rectangle {
        y: root.floorY
        width: parent.width
        height: root.height - root.floorY
        color: root.wood
        Row {
            Repeater {
                model: Math.ceil(root.width / 90)
                Rectangle {
                    width: 90
                    height: root.height - root.floorY
                    color: "transparent"
                    border.width: 1
                    border.color: root.woodDark
                }
            }
        }
    }

    // ---- the window, the street, the bike ----
    Rectangle {
        x: root.winX
        y: root.height * 0.1
        width: root.winW
        height: root.floorY - root.height * 0.3 - y
        radius: 4
        color: root.wood
        Rectangle {
            id: pane
            anchors.fill: parent
            anchors.margins: 10
            clip: true
            gradient: Gradient {
                GradientStop { position: 0; color: root.day ? "#9cc4dc" : "#1b2338" }
                GradientStop { position: 1; color: root.day ? "#e8e2d0" : "#3a3550" }
            }
            Rectangle { // the street's far side
                y: parent.height * 0.72
                width: parent.width
                height: parent.height
                color: root.day ? "#b9ad98" : "#2a2630"
            }
            Repeater { // the houses opposite
                model: 6
                Rectangle {
                    required property int index
                    x: index * pane.width / 6 + 8
                    y: pane.height * (0.3 + 0.08 * (index % 3))
                    width: pane.width / 6 - 16
                    height: pane.height * 0.72 - y + 2
                    color: root.day ? ["#d8b9a0", "#c9c2b0", "#b9a48f"][index % 3] : ["#3d3442", "#35303e", "#41384a"][index % 3]
                    Rectangle { // a lit window
                        x: parent.width / 2 - 8
                        y: 14
                        width: 16
                        height: 20
                        color: root.day ? "#8fb3c8" : "#e8c070"
                        opacity: root.day ? 0.6 : 0.85
                    }
                }
            }
            Item { // the delivery bike, parked
                visible: Svc.Counter.owned("bike") > 0
                x: pane.width * 0.62
                y: pane.height * 0.72 - 34
                width: 90
                height: 40
                Repeater {
                    model: [8, 66]
                    Rectangle {
                        required property real modelData
                        x: modelData
                        y: 16
                        width: 26
                        height: 26
                        radius: 13
                        color: "transparent"
                        border.width: 3
                        border.color: "#2a2523"
                    }
                }
                Rectangle { // the frame and the box on the front
                    x: 20
                    y: 22
                    width: 58
                    height: 4
                    color: "#2a2523"
                }
                Rectangle {
                    x: 58
                    y: 2
                    width: 30
                    height: 20
                    radius: 3
                    color: Theme.c.accent
                }
            }
        }
        Rectangle { // the cross bars
            x: parent.width / 2 - 3
            width: 6
            height: parent.height
            color: root.wood
        }
        Rectangle {
            y: parent.height * 0.42
            width: parent.width
            height: 6
            color: root.wood
        }
    }

    // ---- the wall of fame, between the window and the door ----
    WallPhotos {
        visible: root.fame
        x: root.winX + root.winW + 14
        y: root.height * 0.1
        width: 108
        height: root.floorY - root.height * 0.2 - 12 - y
    }

    // ---- the door ----
    Rectangle {
        x: root.winX + root.winW + 30 + (root.fame ? 136 : 0)
        y: root.height * 0.1
        width: 130
        height: root.floorY - y
        radius: 4
        color: root.woodDark
        Rectangle { // its glass
            x: 18
            y: 18
            width: parent.width - 36
            height: parent.height * 0.4
            radius: 3
            color: root.day ? "#9cc4dc" : "#1b2338"
            opacity: 0.85
        }
        Rectangle { // the handle
            x: parent.width - 26
            y: parent.height * 0.55
            width: 8
            height: 26
            radius: 4
            color: "#c9a25a"
        }
    }

    // ---- bean jars on the sill, one for each grinder ----
    Item {
        x: root.winX + root.winW - 180
        y: root.floorY - root.height * 0.3 - 38
        width: 170
        height: 40
        Row {
            x: 4
            spacing: 3
            Repeater {
                model: Math.min(10, Svc.Counter.owned("grinder"))
                Rectangle {
                    width: 13
                    height: 34
                    y: 2
                    radius: 3
                    color: "#55e8e2d8"
                    border.width: 1
                    border.color: "#9a9188"
                    Rectangle {
                        anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 2 }
                        height: parent.height * 0.6
                        radius: 2
                        color: "#5a3320"
                    }
                }
            }
        }
    }

    // ---- the roaster: a drum on legs by the far wall ----
    Item {
        visible: Svc.Counter.owned("roaster") > 0
        x: 180
        y: root.floorY - 130 * scale
        width: 150
        height: 130
        transformOrigin: Item.TopLeft
        scale: 0.8
        Rectangle { // the hopper
            x: 56
            width: 36
            height: 30
            radius: 4
            color: "#8f877d"
        }
        Rectangle { // the drum
            x: 10
            y: 26
            width: 130
            height: 70
            radius: 35
            color: Theme.c.accent
            border.width: 3
            border.color: "#2a2523"
            Rectangle {
                anchors.centerIn: parent
                width: 30
                height: 30
                radius: 15
                color: "#2a2523"
            }
        }
        Rectangle { // the cooling tray
            y: 96
            width: 150
            height: 14
            radius: 7
            color: "#5b534b"
        }
        Repeater {
            model: [20, 120]
            Rectangle {
                required property real modelData
                x: modelData
                y: 110
                width: 8
                height: 20
                color: "#2a2523"
            }
        }
    }

    // ---- the pastry case on the back counter ----
    Item {
        visible: Svc.Counter.owned("pastry") > 0
        x: 16
        y: root.floorY - 110
        width: 156
        height: 110
        Rectangle { // the cabinet
            y: 50
            width: parent.width
            height: 60
            radius: 4
            color: root.woodDark
        }
        Rectangle { // the glass
            width: parent.width
            height: 54
            radius: 6
            color: "#40e8e2d8"
            border.width: 2
            border.color: "#9a9188"
            Row {
                anchors.bottom: parent.bottom
                anchors.bottomMargin: 6
                x: 10
                spacing: 6
                Repeater {
                    model: Math.min(5, 1 + Svc.Counter.owned("pastry"))
                    Rectangle { // a croissant, or near enough
                        width: 22
                        height: 14
                        radius: 7
                        color: "#d9a050"
                        border.width: 1
                        border.color: "#a06a2a"
                    }
                }
            }
        }
    }

    // ---- the tables, one for each bought, up to six ----
    Repeater {
        model: Math.min(6, Svc.Counter.owned("tables"))
        Item {
            required property int index
            x: root.winX + 20 + index * (root.winW + 60) / 6
            y: root.floorY - 58
            width: 90
            height: 70
            Rectangle { // the top, a cup on it
                width: 90
                height: 8
                radius: 4
                color: root.wood
                Rectangle {
                    x: 36
                    y: -12
                    width: 16
                    height: 12
                    radius: 3
                    color: "#f6f0e6"
                }
            }
            Rectangle { // the leg and foot
                x: 42
                y: 8
                width: 6
                height: 50
                color: "#2a2523"
            }
            Rectangle {
                x: 26
                y: 56
                width: 38
                height: 5
                radius: 2
                color: "#2a2523"
            }
        }
    }

    // ---- plants on the sill, one for each point of renown, up to four ----
    Repeater {
        model: Math.min(4, Svc.Counter.renown)
        Item {
            required property int index
            x: root.winX + 20 + index * 60
            y: root.floorY - root.height * 0.3 - 74
            width: 50
            height: 80
            Rectangle { // the pot
                x: 10
                y: 48
                width: 30
                height: 32
                radius: 4
                color: "#b5653a"
            }
            Repeater {
                model: 5
                Rectangle {
                    required property int index
                    x: 18
                    y: 8
                    width: 14
                    height: 44
                    radius: 7
                    color: root.day ? "#5d7a3a" : "#3e5226"
                    transformOrigin: Item.Bottom
                    rotation: -50 + index * 25
                }
            }
        }
    }

    // ---- the lamps: more as the café levels up ----
    Repeater {
        model: Math.min(5, 2 + Math.floor(Svc.Counter.cafeLevel / 2))
        Item {
            required property int index
            readonly property int n: Math.min(5, 2 + Math.floor(Svc.Counter.cafeLevel / 2))
            x: root.winX + (index + 0.5) * (root.winW + 160) / n - 30
            width: 60
            height: root.height * 0.3
            Rectangle { // the cord
                anchors.horizontalCenter: parent.horizontalCenter
                width: 2
                height: parent.height - 30
                color: "#2a2523"
            }
            Rectangle { // the glow, at night
                anchors.horizontalCenter: parent.horizontalCenter
                y: parent.height - 30
                width: 120
                height: 120
                radius: 60
                color: "#f2c46a"
                opacity: root.day ? 0 : 0.18
            }
            Rectangle { // the shade
                y: parent.height - 34
                width: 60
                height: 30
                radius: 30
                color: Theme.c.accent
                Rectangle {
                    y: 15
                    width: 60
                    height: 15
                    color: Theme.c.accent
                }
            }
        }
    }
}
