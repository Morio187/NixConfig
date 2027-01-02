import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// The café behind the counter, growing with what was bought: a table on the floor for each one (up to six), a
// jar on the sill for each grinder, a broom at the back for each apprentice, the pastry case, the roaster, the bike
// and the cart outside; the upgrades show too: the neon cat, the awning, the slate and the bus stop outside, the bench
// under the window, the cord and its soles before the door, the beans, the ticket, the jar and the gramophone on the
// sill, the headband on its hook (the drawings: CafeArt.js); more lamps as the
// café levels up, a plant for each point of renown. The wallpaper, the floor, the lamps and the shelf are the
// decor bought on the board (Svc.Counter.decorOf). The light follows the clock: the street (Street) goes from
// sunrise to night with the weather, the room dims after sunset and the lamps glow, and the holiday tins' weeks
// and the coffee festival dress it (HolidayDecor). Fill the area above the counter with it; fromX and toX are
// where the ticket ends and the board begins (the window, the wall of fame and the door go between, the cases
// and the shelf under the ticket).
Item {
    id: root

    property real fromX: 0 // where the ticket ends
    property real toX: width // where the board begins

    // the light by the clock: minutes since midnight (a probe may set it), sunrise and sunset from the weather
    property real clock: Svc.Time.hours * 60 + Svc.Time.minutes
    readonly property real rise: mins(Svc.Weather.sunrise, 450)
    readonly property real set: mins(Svc.Weather.sunset, 1050)
    readonly property real light: clamp(Math.min((clock - rise + 30) / 70, (set + 30 - clock) / 70)) // 1 day .. 0 night
    readonly property real warm: clamp(Math.max(1 - Math.abs(clock - rise) / 50, 1 - Math.abs(clock - set) / 50))
    readonly property real night: 1 - light
    property string weather: Svc.Weather.ok ? Svc.Weather.kind : "clear"
    property var holidays: Svc.Club.holidays

    readonly property string wallDecor: Svc.Counter.decorOf("wall")
    readonly property string floorDecor: Svc.Counter.decorOf("floor")
    readonly property string lampDecor: Svc.Counter.decorOf("lamp")
    readonly property string shelfDecor: Svc.Counter.decorOf("shelf")

    readonly property bool day: true // the room's own colours; the clock's shade goes over them
    readonly property color wall: "#e9d9c0"
    readonly property color wood: "#9a6433"
    readonly property color woodDark: "#7a4a24"
    readonly property real floorY: height * 0.86
    readonly property real winX: fromX + 30
    readonly property bool fame: Svc.Counter.stars > 0 || Svc.Counter.photos.length > 0
    readonly property real winW: Math.max(200, toX - fromX - 220 - (fame ? 136 : 0)) // narrower for the wall of fame
    readonly property real winY: height * 0.1
    readonly property real winH: floorY - height * 0.3 - winY
    readonly property real doorX: winX + winW + 30 + (fame ? 136 : 0)
    readonly property real dadoY: floorY - height * 0.2
    readonly property real sillY: floorY - height * 0.3
    readonly property real tight: Math.min(1, winW / 700) // what stands on the sill shrinks in a narrow window

    function clamp(v: real): real {
        return Math.max(0, Math.min(1, v));
    }
    function mins(hm: string, or: real): real {
        const m = /^(\d+):(\d+)/.exec(hm ?? "");
        return m ? +m[1] * 60 + +m[2] : or;
    }
    // a colour as it looks in the room now, for what is drawn over the shade
    function d(c: color): color {
        const k = night * 0.6;
        return Qt.rgba(c.r + (0.07 - c.r) * k, c.g + (0.03 - c.g) * k, c.b + (0.02 - c.b) * k, c.a);
    }

    // ---- the wall, the wainscot, the floor ----
    Rectangle {
        width: parent.width
        height: root.floorY
        color: root.wall
    }
    WallPattern {
        width: parent.width
        height: root.dadoY - 4
        kind: root.wallDecor
        spot: Qt.rect(root.doorX - 20, 0, 190, root.winY)
        bay: Qt.rect(62, root.height * 0.4, 190, height - root.height * 0.4)
    }
    Rectangle {
        y: root.dadoY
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
        FloorPattern {
            anchors.fill: parent
            kind: root.floorDecor
            doorX: root.doorX
        }
    }

    // ---- the window's frame ----
    Rectangle { // the frame; the street in it and the bars go over the shade
        x: root.winX
        y: root.winY
        width: root.winW
        height: root.winH
        radius: 4
        color: root.wood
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
        x: root.doorX
        y: root.winY
        width: 130
        height: root.floorY - y
        radius: 4
        color: root.woodDark
        Rectangle { // its panel, below the glass
            x: 18
            y: parent.height * 0.5
            width: parent.width - 36
            height: parent.height * 0.42
            radius: 3
            color: "transparent"
            border.width: 2
            border.color: root.wood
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

    // ---- the roaster: a black engine by the far wall ----
    Drawn {
        visible: Svc.Counter.owned("roaster") > 0
        name: "roaster"
        x: 180
        y: root.floorY - height * scale
        transformOrigin: Item.TopLeft
        scale: 0.8
    }

    // ---- the pastry case on the back counter ----
    Drawn {
        visible: Svc.Counter.owned("pastry") > 0
        name: "pastry"
        level: Math.min(5, Svc.Counter.owned("pastry"))
        x: 14
        y: root.floorY - height
    }

    // ---- the bench built in under the window's sill, behind the tables ----
    Drawn {
        visible: Svc.Counter.level("bench") > 0
        name: "bench"
        level: Math.max(1, Svc.Counter.level("bench"))
        x: root.winX + (root.winW - width) / 2
        y: root.floorY - height - 2
        scale: Math.min(1, root.winW / width)
        transformOrigin: Item.Bottom
    }

    // ---- the brooms, one for each apprentice up to three, walking on the spot behind the tables ----
    Repeater {
        model: Math.min(3, Svc.Counter.owned("apprentice"))
        Drawn {
            id: broom
            required property int index
            name: "broom"
            level: index
            x: root.winX + 20 + (index * 2 + 1) * (root.winW + 60) / 6 - width / 2 - 2
            y: root.floorY - height
            transformOrigin: Item.Bottom
            SequentialAnimation on rotation {
                running: broom.visible
                loops: Animation.Infinite
                NumberAnimation { to: 4; duration: 620 + broom.index * 70; easing.type: Easing.InOutSine }
                NumberAnimation { to: -4; duration: 620 + broom.index * 70; easing.type: Easing.InOutSine }
            }
        }
    }

    // ---- the tables, one for each bought, up to six ----
    Repeater {
        model: Math.min(6, Svc.Counter.owned("tables"))
        Drawn {
            required property int index
            name: "table"
            x: root.winX + 18 + index * (root.winW + 60) / 6
            y: root.floorY - 71
            transformOrigin: Item.Bottom
            scale: Math.min(1, (root.winW + 60) / 6 / 98)
        }
    }

    // ---- two posts and a cord beside the door, painted soles for those who may wait ----
    Drawn {
        visible: Svc.Counter.level("queue") > 0
        name: "queue"
        level: Svc.Counter.level("queue")
        x: root.doorX - width - 2
        y: root.floorY - 52
    }

    // ---- on two hooks beside the door: the headband of whoever trains here, the hat of whoever sent the brooms ----
    Drawn {
        visible: Svc.Counter.level("training") > 0
        name: "training"
        x: root.doorX - 102
        y: root.dadoY - 78
    }
    Drawn {
        visible: Svc.Counter.owned("apprentice") > 0
        name: "hat"
        x: root.doorX - 138
        y: root.dadoY - 78
    }

    // ---- the shelf under the ticket ----
    Drawn {
        visible: root.shelfDecor !== "bare"
        name: visible ? root.shelfDecor : "books"
        x: 24
        y: root.dadoY - 110
    }

    // ---- the clock's shade over the room: dim after sunset, warm-dark ----
    Rectangle {
        anchors.fill: parent
        color: "#120804"
        opacity: root.night * 0.6
    }

    // ---- over the shade: the street through the window and the door, the lamps' light, the decorations ----
    Street {
        x: root.winX + 10
        y: root.winY + 10
        width: root.winW - 20
        height: root.winH - 20
        light: root.light
        warm: root.warm
        sun: root.clamp((root.clock - root.rise) / Math.max(1, root.set - root.rise))
        kind: root.weather
        bike: Svc.Counter.owned("bike") > 0
        cart: Svc.Counter.owned("cart") > 0
        board: Svc.Counter.level("board")
        tram: Svc.Counter.level("tram")
        holidays: root.holidays
        fest: Svc.Counter.fest
    }
    Item { // outside, its edge in the top of the pane, two small lamps under it
        id: awning
        visible: Svc.Counter.level("awning") > 0
        x: root.winX + 10
        y: root.winY + 10
        width: root.winW - 20
        height: canvas.height
        Drawn {
            id: canvas
            name: "awning"
            level: Math.max(1, Svc.Counter.level("awning"))
            width: parent.width
            fillMode: Image.TileHorizontally
            horizontalAlignment: Image.AlignLeft
            dim: root.night * 0.6
        }
        Repeater {
            model: [0.25, 0.75]
            Item {
                required property real modelData
                x: awning.width * modelData - 13
                y: canvas.height - 9
                Rectangle { // its light, after dark
                    x: -17
                    y: -12
                    width: 60
                    height: 60
                    radius: 30
                    visible: root.night > 0.01
                    opacity: root.night * 0.16
                    color: "#ffd88a"
                }
                Drawn { name: "awninglamp"; dim: root.night * 0.15 }
            }
        }
    }
    Rectangle { // the window's cross bars
        x: root.winX + root.winW / 2 - 3
        y: root.winY
        width: 6
        height: root.winH
        color: root.d(root.wood)
    }
    Rectangle {
        x: root.winX
        y: root.winY + root.winH * 0.42
        width: root.winW
        height: 6
        color: root.d(root.wood)
    }
    Rectangle { // the door's glass: the sky outside
        x: root.doorX + 18
        y: root.winY + 18
        width: 94
        height: (root.floorY - root.winY) * 0.4
        radius: 3
        gradient: Gradient {
            GradientStop { position: 0; color: Qt.rgba(0.11 + 0.5 * root.light, 0.14 + 0.63 * root.light, 0.22 + 0.64 * root.light, 1) }
            GradientStop { position: 1; color: Qt.rgba(0.23 + 0.68 * root.light, 0.21 + 0.68 * root.light, 0.31 + 0.5 * root.light, 1) }
        }
        Rectangle { // its sheen
            x: parent.width * 0.6
            width: 10
            height: parent.height
            rotation: 0
            color: "#14ffffff"
        }
    }
    Rectangle { // the neon cat hung in the door's glass, and its glow on the glass after dark
        visible: sign.visible
        anchors.fill: sign
        anchors.margins: -5
        radius: 12
        color: "#ff9a5a"
        opacity: 0.08 + 0.2 * root.night
    }
    Drawn {
        id: sign
        visible: Svc.Counter.level("sign") > 0
        name: "sign"
        x: root.doorX + 23
        y: root.winY + 18 + (root.floorY - root.winY) * 0.4 - height - 12
    }
    // ---- jars of dreams on the sill, one for each grinder ----
    Row {
        x: root.winX + root.winW - width - 8
        y: root.sillY - height
        spacing: 1
        transformOrigin: Item.BottomRight
        scale: root.tight
        Repeater {
            model: Math.min(10, Svc.Counter.owned("grinder"))
            Drawn {
                required property int index
                name: "dream"
                level: index
                dim: root.night * 0.2
            }
        }
    }

    // ---- either side of the centre bar on the sill: the ticket, the beans and the jar, the gramophone ----
    Row {
        x: root.winX + root.winW / 2 - width - 8
        y: root.sillY - height
        height: 46
        spacing: 6
        transformOrigin: Item.BottomRight
        scale: root.tight
        Drawn {
            visible: Svc.Counter.level("card") > 0
            anchors.bottom: parent.bottom
            name: "card"
            level: Svc.Counter.level("card")
            dim: root.night * 0.4
        }
        Drawn {
            visible: Svc.Counter.level("price") > 0
            anchors.bottom: parent.bottom
            name: "price"
            level: Svc.Counter.level("price")
            dim: root.night * 0.2
        }
        Drawn {
            visible: Svc.Counter.level("tips") > 0
            anchors.bottom: parent.bottom
            name: "tips"
            level: Svc.Counter.level("tips")
            dim: root.night * 0.6
        }
    }
    Drawn {
        id: music
        visible: Svc.Counter.level("music") > 0
        name: "music"
        level: Svc.Counter.level("music")
        dim: root.night * 0.6
        x: root.winX + root.winW / 2 + 10
        y: root.sillY - height
        transformOrigin: Item.BottomLeft
        scale: root.tight
        Rectangle { // the mark on the label that shows the disc turning
            property real a: 0
            x: 35 + 5 * Math.cos(a)
            y: 39.8 + Math.sin(a)
            width: 2
            height: 1.4
            color: "#17141a"
            NumberAnimation on a { from: 0; to: 2 * Math.PI; duration: 1800; loops: Animation.Infinite; running: music.visible }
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
                color: root.d("#b5653a")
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
                    color: root.d("#5d7a3a")
                    transformOrigin: Item.Bottom
                    rotation: -50 + index * 25
                }
            }
        }
    }

    // ---- the lamps: more as the café levels up, the style bought on the board; all over the window, clear of
    // the plaque, and behind the festival banner ----
    Repeater {
        model: Math.min(5, 2 + Math.floor(Svc.Counter.cafeLevel / 2))
        CafeLamp {
            required property int index
            readonly property int n: Math.min(5, 2 + Math.floor(Svc.Counter.cafeLevel / 2))
            x: root.winX + (index + 0.5) * root.winW / n - 30
            width: 60
            height: root.height * 0.3
            kind: root.lampDecor
            on: root.night
            shade: root.d(Theme.c.accent)
            cord: root.d("#2a2523")
            phase: index
        }
    }

    HolidayDecor {
        anchors.fill: parent
        holidays: root.holidays
        fest: Svc.Counter.fest
        night: root.night
        win: Qt.rect(root.winX, root.winY, root.winW, root.winH)
        door: Qt.rect(root.doorX, root.winY, 130, root.floorY - root.winY)
        sillY: root.sillY
        floorY: root.floorY
        year: Svc.Club.today.getFullYear()
    }
}
