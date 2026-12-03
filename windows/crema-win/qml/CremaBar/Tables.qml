import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// crema/modules/tables/Tables.qml on Windows (Win+Tab): GlazeWM's workspaces and windows, each placed where
// it sits on its screen (Sys.windows), instead of Hyprland's. Windows has no live copy of another window for
// Qt to draw, so each plate is a snapshot taken as the floor opens (image://shot, PrintWindow), or the app's
// icon when a window draws nothing for it. Minimized windows are off the table. The drawing is crema's.
Panel {
    id: win

    readonly property bool open: Svc.State.open === "tables"
    property real p: 0 // 0 gone, 1 shown
    property var seen: [] // the windows as the floor opened: the plates are not taken again each second
    property int shot: 0  // a fresh snapshot each time it opens

    onOpenChanged: {
        if (open) {
            shot++; // before seen: the plates load once, with the new number
            seen = Sys.windows;
            floor.forceActiveFocus();
        }
        fade.to = open ? 1 : 0;
        fade.easing.bezierCurve = open ? Theme.anim.curve : Theme.anim.exit;
        fade.restart();
    }
    Anim { id: fade; target: win; property: "p" }

    function go(act): void {
        act();
        Svc.State.close();
    }

    readonly property var mon: (seen.find(t => t.focused) ?? seen[0])?.mon ?? ({ gx: Screen.virtualX, gy: Screen.virtualY, gw: Screen.width, gh: Screen.height })
    readonly property real monW: mon.gw
    readonly property real monH: mon.gh

    // Every workspace with an id from 1 up, plus the first free number (up to 10) as an empty table.
    readonly property var tables: {
        const ids = Sys.workspaces.map(w => w.id).filter(id => id > 0);
        let free = 1;
        while (ids.includes(free))
            free++;
        if (free <= 10)
            ids.push(free);
        return ids.sort((a, b) => a - b);
    }
    readonly property int cols: tables.length <= 4 ? tables.length : Math.ceil(tables.length / (tables.length <= 8 ? 2 : 3))
    readonly property real tableW: Math.min(420, (width - 240 - (cols - 1) * 48) / Math.max(1, cols))

    // Dragging a window: what, where the pointer holds it, and which table it is over.
    property var held: null
    property point grab
    property point at
    property int over: -1

    function tableAt(x: real, y: real): int {
        for (let i = 0; i < tableRep.count; i++) {
            const t = tableRep.itemAt(i);
            const q = t.mapFromItem(floor, x, y);
            if (t.contains(q))
                return t.ws;
        }
        return -1;
    }

    title: "crema-tables"
    shown: open
    fading: p > 0
    x: mon.gx
    y: mon.gy
    width: mon.gw
    height: mon.gh

    Item {
        id: floor
        anchors.fill: parent
        focus: true
        opacity: win.p
        Keys.onEscapePressed: Svc.State.close()

        // The room behind, out of focus (Windows blurs what is under it).
        Rectangle {
            anchors.fill: parent
            color: Theme.c.surface
            opacity: 0.6
        }
        MouseArea {
            anchors.fill: parent
            onClicked: Svc.State.close()
        }

        Grid {
            anchors.centerIn: parent
            anchors.verticalCenterOffset: -12
            columns: win.cols
            columnSpacing: 48
            rowSpacing: 40
            scale: 0.97 + 0.03 * win.p

            Repeater {
                id: tableRep
                model: win.tables

                Item {
                    id: table

                    required property int modelData
                    readonly property int ws: modelData
                    readonly property real s: (width - 2 * 14) / win.monW
                    readonly property var seated: win.seen
                        .filter(t => t.space === String(ws) && !t.minimized)
                        .sort((a, b) => (a.floating ? 1 : 0) - (b.floating ? 1 : 0))
                    readonly property bool here: Sys.workspaces.some(w => w.focused && w.id === ws)
                    readonly property bool free: seated.length === 0 && !Sys.workspaces.some(w => w.id === ws)
                    readonly property bool target: win.held !== null && win.over === ws && win.held.space !== String(ws)

                    width: win.tableW
                    height: top.height + 44

                    // The tabletop: warm wood with a little grain, a bevelled edge, its shadow on the floor.
                    Item {
                        id: top
                        width: parent.width
                        height: Math.round(2 * 14 + win.monH * table.s)

                        Rectangle {
                            id: wood
                            anchors.fill: parent
                            radius: 12
                            color: table.free ? "transparent" : Theme.c.raised
                            border.width: table.free ? 1.5 : 1
                            border.color: table.free ? Theme.c.inkFaint : Qt.darker(Theme.c.raised, 1.25)
                            visible: false
                        }
                        MultiEffect {
                            source: wood
                            anchors.fill: wood
                            shadowEnabled: !table.free
                            shadowColor: Theme.c.shadow
                            shadowBlur: 0.7
                            shadowVerticalOffset: 5
                        }
                        Shape { // grain, along the length of the board
                            anchors.fill: parent
                            visible: !table.free
                            preferredRendererType: Shape.CurveRenderer
                            ShapePath {
                                strokeColor: Qt.darker(Theme.c.raised, 1.09)
                                strokeWidth: 1
                                fillColor: "transparent"
                                capStyle: ShapePath.RoundCap
                                PathSvg {
                                    path: {
                                        const w = top.width, h = top.height;
                                        let p = "";
                                        for (let i = 1; i < 6; i++) {
                                            const y = h * i / 6 + 5 * Math.sin(i * 2.3 + table.ws);
                                            p += `M12 ${y}C${w * 0.3} ${y - 6} ${w * 0.55} ${y + 7} ${w - 12} ${y - 2}`;
                                        }
                                        return p;
                                    }
                                }
                            }
                        }
                        Rectangle { // a lighter bevel just inside the edge
                            anchors.fill: parent
                            anchors.margins: 3
                            radius: 9
                            visible: !table.free
                            color: "transparent"
                            border.width: 1
                            border.color: Qt.lighter(Theme.c.raised, Theme.dark ? 1.25 : 1.04)
                        }
                        Rectangle { // your table, or the one a window is being carried to
                            anchors.fill: parent
                            anchors.margins: -5
                            radius: 16
                            color: "transparent"
                            border.width: 2
                            border.color: Theme.c.accent
                            opacity: table.target ? 1 : table.here && win.held === null ? 0.7 : 0
                            Behavior on opacity { Anim { duration: Theme.anim.fast } }
                        }

                        MouseArea {
                            anchors.fill: parent
                            cursorShape: Qt.PointingHandCursor
                            onClicked: win.go(() => Sys.go(table.ws))
                        }

                        // The windows, live, scaled from the screen onto the tabletop.
                        Repeater {
                            model: table.seated

                            Item {
                                id: plate

                                required property var modelData
                                readonly property bool lifted: win.held === modelData

                                x: 14 + modelData.fx * win.monW * table.s
                                y: 14 + modelData.fy * win.monH * table.s
                                width: Math.max(8, modelData.fw * win.monW * table.s)
                                height: Math.max(8, modelData.fh * win.monH * table.s)
                                opacity: lifted ? 0.35 : 1
                                z: area.containsMouse ? 1 : 0
                                scale: area.containsMouse && !win.held ? 1.04 : 1 // lifted a little off the table
                                Behavior on scale { Anim { duration: Theme.anim.fast } }

                                Rectangle {
                                    anchors.fill: parent
                                    anchors.margins: -1
                                    radius: 4
                                    color: Theme.c.sunken
                                    border.width: 1
                                    border.color: plate.modelData.focused || area.containsMouse ? Theme.c.accent : Qt.darker(Theme.c.raised, 1.35)
                                }
                                Image { // a snapshot as the floor opened: Windows has no live copy of another window. Loaded in step: Python
                                    // (PrintWindow) cannot run on the image thread while the hook holds the interpreter
                                    id: shot
                                    anchors.fill: parent
                                    source: `image://shot/${plate.modelData.handle}?${win.shot}`
                                    sourceSize.width: 480
                                }
                                Image { // a window that draws nothing for the snapshot: its app's icon
                                    anchors.centerIn: parent
                                    width: Math.min(32, parent.width / 2, parent.height / 2)
                                    height: width
                                    sourceSize: Qt.size(64, 64)
                                    source: plate.modelData.icon
                                    visible: shot.status !== Image.Ready
                                }

                                MouseArea {
                                    id: area
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    cursorShape: win.held ? Qt.ClosedHandCursor : Qt.PointingHandCursor
                                    property point down

                                    onPressed: m => down = Qt.point(m.x, m.y)
                                    onPositionChanged: m => {
                                        const f = mapToItem(floor, m.x, m.y);
                                        if (!win.held && Math.hypot(m.x - down.x, m.y - down.y) > 6) {
                                            win.grab = Qt.point(down.x, down.y);
                                            win.held = plate.modelData;
                                        }
                                        if (win.held) {
                                            win.at = f;
                                            win.over = win.tableAt(f.x, f.y);
                                        }
                                    }
                                    onReleased: m => {
                                        if (!win.held)
                                            return;
                                        const t = win.over, w = win.held;
                                        win.held = null;
                                        win.over = -1;
                                        if (t > 0 && String(t) !== w.space) {
                                            Sys.moveWindow(w.id, t);
                                            settle.restart();
                                        }
                                    }
                                    onClicked: win.go(() => Sys.focusWindow(plate.modelData.id))
                                }
                            }
                        }
                    }

                    // The table number on a brass token, and who is sitting there.
                    Rectangle {
                        x: -8
                        y: -8
                        width: 28
                        height: 28
                        radius: 14
                        readonly property color metal: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)
                        color: table.free ? Theme.c.surface : metal
                        border.width: 1
                        border.color: table.free ? Theme.c.inkFaint : Qt.darker(metal, 1.4)

                        Txt {
                            anchors.centerIn: parent
                            display: true
                            text: table.ws
                            font.pixelSize: Theme.size.label
                            font.weight: Font.DemiBold
                            color: table.free ? Theme.c.inkSoft : Theme.latte.ink
                        }
                    }
                    Txt {
                        anchors.top: top.bottom
                        anchors.topMargin: 12
                        anchors.horizontalCenter: parent.horizontalCenter
                        text: table.free ? "Free table" : table.seated.length === 1 ? "1 window" : `${table.seated.length} windows`
                        color: table.here ? Theme.c.ink : Theme.c.inkSoft
                        font.pixelSize: Theme.size.label
                    }
                }
            }
        }

        // The window being carried, under the pointer.
        Image {
            visible: win.held !== null
            readonly property real s: win.tableW > 0 ? (win.tableW - 28) / win.monW : 0
            x: win.at.x - win.grab.x
            y: win.at.y - win.grab.y
            width: (win.held?.fw ?? 0) * win.monW * s
            height: (win.held?.fh ?? 0) * win.monH * s
            source: win.held ? `image://shot/${win.held.handle}?${win.shot}` : ""
            sourceSize.width: 480
            rotation: -1.5 // held in the hand, not set down square
            layer.enabled: true
            layer.effect: MultiEffect {
                shadowEnabled: true
                shadowColor: Theme.c.shadow
                shadowBlur: 0.9
                shadowVerticalOffset: 10
            }
        }

        Txt {
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 40
            text: "Click a window to go to it · drag it to another table to move it · Esc to close"
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.body
        }
    }

    // A moved window lands on its new table once GlazeWM has placed it and Sys has looked again.
    Timer {
        id: settle
        interval: 300
        onTriggered: win.seen = Sys.windows
    }
}
