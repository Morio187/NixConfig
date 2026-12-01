import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc

// The menu board: type to find an app, Enter to order it.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "launcher"
    readonly property int rowH: 52
    readonly property int maxRows: 8
    property alias query: field.text
    readonly property var results: rank(field.text)
    readonly property int pageRows: Math.max(1, Math.floor(list.height / rowH) - 1)

    // Panel presence 0..1. Opening eases out over 200ms, closing leaves in 120ms.
    property real p: open ? 1 : 0
    Behavior on p {
        Anim {
            duration: root.open ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: root.open ? Theme.anim.curve : Theme.anim.exit
        }
    }

    // Row stagger clock in ms: row i starts at min(i, 8) * 15. Rests at its end so rows made while typing appear at once.
    property real t: 260
    NumberAnimation { id: stagger; target: root; property: "t"; from: 0; to: 260; duration: 260 }

    // Height of the list area; eases when the result count changes.
    property real listH: results.length === 0 ? 112 : Math.min(results.length, maxRows) * rowH
    Behavior on listH { Anim { duration: Theme.anim.fast } }

    // Mouse position (window coords) of the last hover select, so rows scrolling under a still cursor do not steal the selection.
    property real mx: -1
    property real my: -1
    // Live y of the sliding highlight, read by rows to pick their text colour.
    property real hlY: 0

    onOpenChanged: if (open) {
        stagger.restart();
        field.forceActiveFocus();
    }
    onPChanged: if (p === 0) {
        field.text = "";
        list.currentIndex = 0;
        list.contentY = 0;
    }
    // New results start at the top; wait a tick so the model has settled.
    onResultsChanged: Qt.callLater(() => {
        scrollAnim.stop();
        list.currentIndex = 0;
        list.contentY = 0;
    })

    function score(e, t): int {
        const name = e.name.toLowerCase();
        if (name === t) return 100;
        if (name.startsWith(t)) return 90;
        if (name.split(/[\s\-_.]+/).some(w => w.startsWith(t))) return 75;
        if (name.includes(t)) return 60;
        const generic = e.genericName.toLowerCase();
        if (generic.startsWith(t)) return 50;
        if (generic.includes(t)) return 45;
        if (e.keywords.some(k => k.toLowerCase().includes(t))) return 40;
        if (e.id.toLowerCase().includes(t)) return 25;
        // Letters in order, anywhere in the name ("ffx" finds Firefox).
        let i = 0;
        for (const ch of name)
            if (ch === t[i]) i++;
        return t.length > 1 && i === t.length ? 30 : 0;
    }

    // Every word must match something; best total first, then shorter, then alphabetical.
    function rank(query): var {
        const apps = DesktopEntries.applications.values.filter(e => !e.noDisplay);
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        if (!words.length)
            return apps.sort((a, b) => a.name.localeCompare(b.name));
        const hits = [];
        for (const e of apps) {
            let total = 0;
            for (const w of words) {
                const s = score(e, w);
                if (s === 0) { total = 0; break; }
                total += s;
            }
            if (total > 0) hits.push({ e, total });
        }
        hits.sort((a, b) => b.total - a.total || a.e.name.length - b.e.name.length || a.e.name.localeCompare(b.e.name));
        return hits.map(h => h.e);
    }

    function launch(entry): void {
        if (!entry)
            return;
        if (entry.runInTerminal)
            Quickshell.execDetached(["foot", ...entry.command]);
        else
            entry.execute();
        Svc.State.close();
    }

    function move(d: int): void {
        if (!results.length)
            return;
        list.currentIndex = Math.max(0, Math.min(results.length - 1, list.currentIndex + d));
        const top = list.currentIndex * rowH;
        let y = list.contentY;
        if (top < y)
            y = top;
        else if (top + rowH > y + list.height)
            y = top + rowH - list.height;
        scrollAnim.to = Math.max(0, Math.min(y, list.contentHeight - list.height));
        scrollAnim.restart();
    }

    PanelWindow {
        id: win

        visible: root.open || root.p > 0
        color: "transparent"
        anchors { top: true; bottom: true; left: true; right: true }
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.namespace: "crema-launcher"
        WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

        // Click anywhere outside the panel to close.
        MouseArea {
            anchors.fill: parent
            onClicked: Svc.State.close()
        }

        Glass {
            id: panel

            strong: true
            x: 10
            y: 10 + Theme.barHeight + Theme.gap
            width: 480
            height: Theme.pad * 2 + search.height + Theme.gap + root.listH
            opacity: root.p
            scale: 0.97 + 0.03 * root.p
            transformOrigin: Item.TopLeft
            transform: Translate { y: (root.p - 1) * 6 }

            MouseArea { anchors.fill: parent }

            Rectangle {
                id: search

                x: Theme.pad
                y: Theme.pad
                width: parent.width - 2 * Theme.pad
                height: 44
                radius: Theme.radius
                color: Theme.c.sunken
                Behavior on color { CAnim {} }

                MIcon {
                    id: searchIcon
                    icon: "search"
                    size: 20
                    color: Theme.c.inkSoft
                    x: 12
                    anchors.verticalCenter: parent.verticalCenter
                }

                TextInput {
                    id: field

                    anchors {
                        left: searchIcon.right
                        right: parent.right
                        leftMargin: 10
                        rightMargin: 12
                        verticalCenter: parent.verticalCenter
                    }
                    focus: true
                    clip: true
                    color: Theme.c.ink
                    selectionColor: Theme.c.accent
                    selectedTextColor: Theme.c.accentInk
                    selectByMouse: true
                    font.family: Theme.ui
                    font.pixelSize: Theme.size.title
                    renderType: Text.QtRendering
                    cursorDelegate: Rectangle { width: 2; radius: 1; color: Theme.c.accent }

                    Keys.onPressed: event => {
                        switch (event.key) {
                        case Qt.Key_Escape: Svc.State.close(); break;
                        case Qt.Key_Down: case Qt.Key_Tab: root.move(1); break;
                        case Qt.Key_Up: case Qt.Key_Backtab: root.move(-1); break;
                        case Qt.Key_PageDown: root.move(root.pageRows); break;
                        case Qt.Key_PageUp: root.move(-root.pageRows); break;
                        case Qt.Key_Return: case Qt.Key_Enter: root.launch(root.results[list.currentIndex]); break;
                        default: return;
                        }
                        event.accepted = true;
                    }
                }

                Txt {
                    anchors.fill: field
                    visible: !field.text
                    text: "Search apps"
                    color: Theme.c.inkFaint
                    font.pixelSize: Theme.size.title
                    verticalAlignment: Text.AlignVCenter
                }
            }

            ListView {
                id: list

                x: Theme.pad
                y: search.y + search.height + Theme.gap
                width: parent.width - 2 * Theme.pad
                height: root.listH
                clip: true
                boundsBehavior: Flickable.StopAtBounds
                model: ScriptModel { values: root.results }

                NumberAnimation {
                    id: scrollAnim
                    target: list
                    property: "contentY"
                    duration: Theme.anim.fast
                    easing.type: Easing.BezierSpline
                    easing.bezierCurve: Theme.anim.curve
                }

                // One crema/accent bar slides to the chosen row; rows whose centre it covers flip to light text.
                highlightFollowsCurrentItem: false
                highlight: Rectangle {
                    y: list.currentIndex * root.rowH
                    width: list.width
                    height: root.rowH
                    radius: Theme.radius
                    color: Theme.c.accent
                    visible: list.count > 0
                    onYChanged: root.hlY = y
                    Behavior on y { Anim { duration: Theme.anim.fast } }
                    Behavior on color { CAnim {} }
                }

                delegate: Item {
                    id: row

                    required property var modelData
                    required property int index
                    readonly property bool lit: Math.abs(root.hlY - index * root.rowH) < root.rowH / 2
                    readonly property real a: {
                        const x = Math.max(0, Math.min(1, (root.t - Math.min(index, 8) * 15) / 140));
                        return 1 - Math.pow(1 - x, 3);
                    }
                    readonly property string sub: modelData.genericName || modelData.comment

                    width: list.width
                    height: root.rowH
                    opacity: a

                    Item {
                        width: parent.width
                        height: parent.height
                        y: (1 - row.a) * 6

                        RowLayout {
                            anchors { fill: parent; leftMargin: 10; rightMargin: 10 }
                            spacing: 12

                            Item {
                                Layout.preferredWidth: 32
                                Layout.preferredHeight: 32

                                Image {
                                    id: icon
                                    anchors.fill: parent
                                    source: Quickshell.iconPath(row.modelData.icon, true)
                                    sourceSize: Qt.size(32, 32)
                                    fillMode: Image.PreserveAspectFit
                                    asynchronous: true
                                    visible: status === Image.Ready
                                }
                                MIcon {
                                    anchors.centerIn: parent
                                    visible: icon.status !== Image.Ready
                                    icon: "apps"
                                    size: 26
                                    color: row.lit ? Theme.c.accentInk : Theme.c.inkSoft
                                }
                            }

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 1

                                Txt {
                                    Layout.fillWidth: true
                                    text: row.modelData.name
                                    font.pixelSize: Theme.size.label
                                    color: row.lit ? Theme.c.accentInk : Theme.c.ink
                                }
                                Txt {
                                    Layout.fillWidth: true
                                    visible: row.sub !== ""
                                    text: row.sub
                                    font.pixelSize: Theme.size.small
                                    color: row.lit ? Qt.alpha(Theme.c.accentInk, 0.8) : Theme.c.inkSoft
                                }
                            }
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onPositionChanged: mouse => {
                            const g = mapToItem(null, mouse.x, mouse.y);
                            if (g.x === root.mx && g.y === root.my)
                                return;
                            root.mx = g.x;
                            root.my = g.y;
                            list.currentIndex = row.index;
                        }
                        onClicked: root.launch(row.modelData)
                    }
                }

                // Thin themed scroll marker, only when there is more to see.
                Rectangle {
                    parent: list
                    x: list.width - 4
                    y: list.visibleArea.yPosition * list.height
                    width: 3
                    height: list.visibleArea.heightRatio * list.height
                    radius: 1.5
                    color: Theme.c.inkFaint
                    opacity: list.contentHeight > list.height ? 0.5 : 0
                    visible: opacity > 0
                }
            }

            // Nothing matched: the menu board has no such item.
            Column {
                x: list.x
                y: list.y
                width: list.width
                height: list.height
                visible: root.results.length === 0
                spacing: 6

                Item { width: 1; height: 14 }
                CoffeeIcon {
                    anchors.horizontalCenter: parent.horizontalCenter
                    name: "cup"
                    size: 28
                    color: Theme.c.inkFaint
                    cutColor: Theme.c.sunken
                }
                Txt {
                    width: parent.width
                    horizontalAlignment: Text.AlignHCenter
                    display: true
                    text: "Nothing on the menu"
                    font.pixelSize: Theme.size.title
                }
                Txt {
                    width: parent.width - 2 * Theme.pad
                    anchors.horizontalCenter: parent.horizontalCenter
                    horizontalAlignment: Text.AlignHCenter
                    text: field.text ? "No app matches “" + field.text.trim() + "”. Try fewer letters." : "No apps are installed."
                    color: Theme.c.inkSoft
                }
            }
        }
    }
}
