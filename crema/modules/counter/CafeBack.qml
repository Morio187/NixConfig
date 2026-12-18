import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// The café behind the counter, growing with what was bought: a table on the floor for each one (up to six), a
// jar on the shelf for each grinder, the pastry case, the roaster, the delivery bike and the coffee cart outside;
// the upgrades show too: the "open" sign, the awning, the A-board and the tram stop outside, the window bench,
// the tip jar and the record player on the sill; more lamps as the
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
    WallPattern { // stripes, damask, tiles or brick over the plaster
        width: parent.width
        height: root.dadoY - 4
        kind: root.wallDecor
        base: root.wall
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
        FloorPattern { // checker, herringbone or terrazzo over the planks
            anchors.fill: parent
            kind: root.floorDecor
            wood: root.woodDark
        }
        Row {
            visible: root.floorDecor === "planks"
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

    // ---- the bench built in under the window's sill, behind the tables ----
    WindowBench {
        visible: Svc.Counter.level("bench") > 0
        level: Math.max(1, Svc.Counter.level("bench"))
        x: root.winX + (root.winW - width) / 2
        y: root.floorY - root.height * 0.3 + 36
        height: 70
        wood: root.wood
        woodDark: root.woodDark
        cushion: Theme.c.accent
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

    // ---- the shelf under the ticket ----
    Shelf {
        x: 24
        y: root.dadoY - 110
        width: 268
        height: 58
        kind: root.shelfDecor
        wood: root.wood
        woodDark: root.woodDark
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
    Awning { // outside, its edge in the top of the pane
        visible: Svc.Counter.level("awning") > 0
        level: Svc.Counter.level("awning")
        x: root.winX + 10
        y: root.winY + 10
        width: root.winW - 20
        stripe: root.d(Theme.c.accent)
        cream: root.d("#f3ead8")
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
    NeonSign { // hung in the door's glass, clear of the lamps
        visible: Svc.Counter.level("sign") > 0
        x: root.doorX + 23
        y: root.winY + 18 + (root.floorY - root.winY) * 0.4 - height - 12
        width: 84
        height: 34
        night: root.night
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
                    color: root.d("#55e8e2d8")
                    border.width: 1
                    border.color: root.d("#9a9188")
                    Rectangle {
                        anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 2 }
                        height: parent.height * 0.6
                        radius: 2
                        color: root.d("#5a3320")
                    }
                }
            }
        }
    }

    // ---- either side of the centre bar on the sill: the tip jar, the record player ----
    TipJar {
        visible: Svc.Counter.level("tips") > 0
        level: Svc.Counter.level("tips")
        x: root.winX + root.winW / 2 - 46
        y: root.floorY - root.height * 0.3 - height
        glass: root.d("#55e8e2d8")
        rim: root.d("#9a9188")
        coin: root.d("#c9a25a")
    }
    RecordPlayer {
        visible: Svc.Counter.level("music") > 0
        level: Math.max(1, Svc.Counter.level("music"))
        x: root.winX + root.winW / 2 + 16
        y: root.floorY - root.height * 0.3 - height
        wood: root.d(root.wood)
        vinyl: root.d("#1c1816")
        label: root.d(Theme.c.accent)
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

    HolidayDecor {
        anchors.fill: parent
        holidays: root.holidays
        fest: Svc.Counter.fest
        night: root.night
        win: Qt.rect(root.winX, root.winY, root.winW, root.winH)
        door: Qt.rect(root.doorX, root.winY, 130, root.floorY - root.winY)
        sillY: root.floorY - root.height * 0.3
        floorY: root.floorY
        year: Svc.Club.today.getFullYear()
    }

    // ---- the lamps: more as the café levels up, the style bought on the board ----
    Repeater {
        model: Math.min(5, 2 + Math.floor(Svc.Counter.cafeLevel / 2))
        CafeLamp {
            required property int index
            readonly property int n: Math.min(5, 2 + Math.floor(Svc.Counter.cafeLevel / 2))
            x: root.winX + (index + 0.5) * (root.winW + 160) / n - 30
            width: 60
            height: root.height * 0.3
            kind: root.lampDecor
            on: root.night
            shade: root.d(Theme.c.accent)
            cord: root.d("#2a2523")
            phase: index
        }
    }
}
