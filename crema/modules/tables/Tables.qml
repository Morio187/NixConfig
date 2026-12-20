import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// Super+Tab: the café floor. Every workspace is a table seen from above, its windows lying on it
// live, where they sit on screen. Click a window to go to it, click a table to sit there, drag a
// window onto another table (or the free one) to move it there without leaving the floor. Double-click a
// table's brass token to name it; the name shows here and on the bar bean's peek.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "tables"
    property real p: 0 // 0 gone, 1 shown

    onOpenChanged: {
        if (open)
            Hyprland.refreshToplevels(); // window geometry lives in lastIpcObject
        fade.to = open ? 1 : 0;
        fade.easing.bezierCurve = open ? Theme.anim.curve : Theme.anim.exit;
        fade.restart();
    }
    Anim { id: fade; target: root; property: "p" }

    function go(lua: string): void {
        Hyprland.dispatch(lua);
        Svc.State.close();
    }

    LazyLoader {
        active: root.open || root.p > 0

        PanelWindow {
            id: win

            readonly property var mon: Hyprland.focusedMonitor
            readonly property real monW: (mon?.width ?? 1920) / (mon?.scale ?? 1)
            readonly property real monH: (mon?.height ?? 1200) / (mon?.scale ?? 1)

            // Every workspace with an id from 1 up, plus the first free number (up to 10) as an empty table.
            readonly property var tables: {
                const ids = Hyprland.workspaces.values.filter(w => w.id > 0).map(w => w.id);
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
            property int naming: -1 // the table whose name is being written

            function tableAt(x: real, y: real): int {
                for (let i = 0; i < tableRep.count; i++) {
                    const t = tableRep.itemAt(i);
                    const q = t.mapFromItem(floor, x, y);
                    if (t.contains(q))
                        return t.ws;
                }
                return -1;
            }

            WlrLayershell.namespace: "crema-tables"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"

            Item {
                id: floor
                anchors.fill: parent
                focus: true
                opacity: root.p
                Keys.onEscapePressed: Svc.State.close()

                // The room behind, out of focus (Hyprland blurs this layer).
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
                    id: tableGrid
                    anchors.centerIn: parent
                    anchors.verticalCenterOffset: -12
                    columns: win.cols
                    columnSpacing: 48
                    rowSpacing: 40
                    scale: 0.97 + 0.03 * root.p
                    transform: Arrive { p: root.p; w: tableGrid.width; h: tableGrid.height }

                    Repeater {
                        id: tableRep
                        model: win.tables

                        Item {
                            id: table

                            required property int modelData
                            readonly property int ws: modelData
                            readonly property real s: (width - 2 * 14) / win.monW
                            readonly property var seated: Hyprland.toplevels.values
                                .filter(t => t.workspace?.id === ws && t.lastIpcObject?.at !== undefined)
                                .sort((a, b) => (a.lastIpcObject.floating ? 1 : 0) - (b.lastIpcObject.floating ? 1 : 0))
                            readonly property bool here: Hyprland.focusedWorkspace?.id === ws
                            readonly property bool free: seated.length === 0 && !Hyprland.workspaces.values.some(w => w.id === ws)
                            readonly property bool target: win.held !== null && win.over === ws && win.held.workspace?.id !== ws
                            readonly property string name: Svc.State.names[ws] ?? ""

                            width: win.tableW
                            height: tabletop.height + 44

                            // The tabletop: warm wood with a little grain, a bevelled edge, its shadow on the floor.
                            Item {
                                id: tabletop
                                width: parent.width
                                height: Math.round(2 * 14 + win.monH * table.s)

                                Rectangle {
                                    id: wood
                                    anchors.fill: parent
                                    radius: Theme.r(12)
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
                                    shadowBlur: Theme.blur(0.7)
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
                                                const w = tabletop.width, h = tabletop.height;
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
                                    radius: Theme.r(9)
                                    visible: !table.free
                                    color: "transparent"
                                    border.width: 1
                                    border.color: Qt.lighter(Theme.c.raised, Theme.dark ? 1.25 : 1.04)
                                }
                                Rectangle { // your table, or the one a window is being carried to
                                    anchors.fill: parent
                                    anchors.margins: -5
                                    radius: Theme.r(16)
                                    color: "transparent"
                                    border.width: 2
                                    border.color: Theme.c.accent
                                    opacity: table.target ? 1 : table.here && win.held === null ? 0.7 : 0
                                    Behavior on opacity { Anim { duration: Theme.anim.fast } }
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: root.go(`hl.dsp.focus({ workspace = ${table.ws} })`)
                                }

                                // The windows, live, scaled from the screen onto the tabletop.
                                Repeater {
                                    model: table.seated

                                    Item {
                                        id: plate

                                        required property var modelData
                                        readonly property var ipc: modelData.lastIpcObject
                                        readonly property bool lifted: win.held === modelData

                                        x: 14 + ((ipc.at?.[0] ?? 0) - (modelData.monitor?.x ?? 0)) * table.s
                                        y: 14 + ((ipc.at?.[1] ?? 0) - (modelData.monitor?.y ?? 0)) * table.s
                                        width: Math.max(8, (ipc.size?.[0] ?? 0) * table.s)
                                        height: Math.max(8, (ipc.size?.[1] ?? 0) * table.s)
                                        opacity: lifted ? 0.35 : 1
                                        z: area.containsMouse ? 1 : 0
                                        scale: area.containsMouse && !win.held ? 1.04 : 1 // lifted a little off the table
                                        Behavior on scale { Anim { duration: Theme.anim.fast } }

                                        Rectangle {
                                            anchors.fill: parent
                                            anchors.margins: -1
                                            radius: Theme.r(4)
                                            color: Theme.c.sunken
                                            border.width: 1
                                            border.color: plate.modelData.activated || area.containsMouse ? Theme.c.accent : Qt.darker(Theme.c.raised, 1.35)
                                        }
                                        ScreencopyView {
                                            anchors.fill: parent
                                            captureSource: plate.modelData.wayland
                                            live: root.open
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
                                                if (t > 0 && t !== w.workspace?.id) {
                                                    Hyprland.dispatch(`hl.dsp.window.move({ workspace = ${t}, window = "address:0x${w.address}", follow = false })`);
                                                    settle.restart();
                                                }
                                            }
                                            onClicked: root.go(`hl.dsp.focus({ window = "address:0x${plate.modelData.address}" })`)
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
                                radius: Theme.r(14)
                                readonly property color metal: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)
                                color: table.free ? Theme.c.surface : metal
                                border.width: 1
                                border.color: table.free ? Theme.c.inkFaint : Qt.darker(metal, 1.4)

                                MouseArea { // a double-click names the table
                                    anchors.fill: parent
                                    anchors.margins: -4
                                    cursorShape: Qt.PointingHandCursor
                                    onDoubleClicked: win.naming = table.ws
                                }
                                Txt {
                                    anchors.centerIn: parent
                                    display: true
                                    text: table.ws
                                    font.pixelSize: Theme.size.label
                                    font.weight: Font.DemiBold
                                    color: table.free ? Theme.c.inkSoft : Theme.latte.ink
                                }
                            }
                            Row {
                                visible: win.naming !== table.ws
                                anchors.top: tabletop.bottom
                                anchors.topMargin: 12
                                anchors.horizontalCenter: parent.horizontalCenter
                                spacing: 6
                                Txt {
                                    visible: table.name !== ""
                                    display: true
                                    text: table.name
                                    font.pixelSize: Theme.size.label
                                    font.weight: Font.DemiBold
                                }
                                Txt {
                                    visible: table.name !== ""
                                    text: "·"
                                    color: Theme.c.inkFaint
                                    font.pixelSize: Theme.size.label
                                }
                                Txt {
                                    text: table.free ? "Free table" : table.seated.length === 1 ? "1 window" : `${table.seated.length} windows`
                                    color: table.here ? Theme.c.ink : Theme.c.inkSoft
                                    font.pixelSize: Theme.size.label
                                }
                            }
                            // writing the table's name: Enter keeps it, an empty name takes it off, Esc leaves it as it was
                            Rectangle {
                                visible: win.naming === table.ws
                                anchors.top: tabletop.bottom
                                anchors.topMargin: 7
                                anchors.horizontalCenter: parent.horizontalCenter
                                width: 180
                                height: 30
                                radius: Theme.radiusSmall
                                color: Theme.c.surface
                                border.width: 1
                                border.color: Theme.c.accent
                                onVisibleChanged: if (visible) {
                                    field.text = table.name;
                                    field.selectAll();
                                    field.forceActiveFocus();
                                }

                                TextInput {
                                    activeFocusOnTab: true
                                    id: field
                                    anchors.fill: parent
                                    anchors.leftMargin: 10
                                    anchors.rightMargin: 10
                                    verticalAlignment: TextInput.AlignVCenter
                                    horizontalAlignment: TextInput.AlignHCenter
                                    clip: true
                                    maximumLength: 24
                                    selectByMouse: true
                                    color: Theme.c.ink
                                    selectionColor: Theme.c.accentSoft
                                    selectedTextColor: Theme.c.ink
                                    font.family: Theme.display
                                    font.pixelSize: Theme.size.label
                                    font.weight: Font.DemiBold
                                    function done(keep: bool): void {
                                        if (win.naming !== table.ws)
                                            return;
                                        if (keep)
                                            Svc.State.nameTable(table.ws, text);
                                        win.naming = -1;
                                        floor.forceActiveFocus();
                                    }
                                    onAccepted: done(true)
                                    Keys.onEscapePressed: done(false)
                                    onActiveFocusChanged: if (!activeFocus) done(true)
                                }
                                Txt {
                                    anchors.centerIn: parent
                                    visible: field.text === ""
                                    text: "Name this table"
                                    color: Theme.c.inkFaint
                                    font.pixelSize: Theme.size.label
                                }
                            }
                        }
                    }
                }

                // The window being carried, under the pointer.
                ScreencopyView {
                    visible: win.held !== null
                    readonly property real s: win.tableW > 0 ? (win.tableW - 28) / win.monW : 0
                    x: win.at.x - win.grab.x
                    y: win.at.y - win.grab.y
                    width: (win.held?.lastIpcObject?.size?.[0] ?? 0) * s
                    height: (win.held?.lastIpcObject?.size?.[1] ?? 0) * s
                    captureSource: win.held?.wayland ?? null
                    live: true
                    rotation: -1.5 // held in the hand, not set down square
                    layer.enabled: true
                    layer.effect: MultiEffect {
                        shadowEnabled: true
                        shadowColor: Theme.c.shadow
                        shadowBlur: Theme.blur(0.9)
                        shadowVerticalOffset: 10
                    }
                }

                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: parent.bottom
                    anchors.bottomMargin: 40
                    text: "Click a window to go to it · drag it to another table to move it · double-click a number to name a table · Esc to close"
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.body
                }
            }

            // A moved window lands on its new table once Hyprland has placed it.
            Timer {
                id: settle
                interval: 120
                onTriggered: Hyprland.refreshToplevels()
            }
        }
    }
}
