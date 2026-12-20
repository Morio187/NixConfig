import QtQuick
import Quickshell
import qs.theme
import qs.components

// The pastry case: every app behind glass in a brass frame, one shelf per kind, each app on a paper doily.
// Arrows walk it, Enter orders, a click orders, right-click puts the app on the house-blend shelf.
Item {
    id: root

    required property var apps // desktop entries
    property int current: 0
    // pointer position of the last hover pick, so shelves scrolling under a still pointer don't steal it
    property real mx: -1
    property real my: -1
    signal picked(var entry)
    signal pinned(var entry)

    readonly property int inset: 8
    readonly property int cellW: 72
    readonly property int cellH: 72
    readonly property int labelH: 28
    readonly property int shelfGap: 4
    readonly property int cols: Math.max(1, Math.floor((width - 2 * inset) / cellW))

    // freedesktop main categories grouped as shelves; an app stands on the first one it fits
    readonly property var kinds: [
        ["Internet", ["Network", "WebBrowser", "Email", "Chat"]],
        ["Office", ["Office"]],
        ["Graphics", ["Graphics"]],
        ["Sound and video", ["AudioVideo", "Audio", "Video"]],
        ["Games", ["Game"]],
        ["Development", ["Development"]],
        ["Learning", ["Education", "Science"]],
        ["Accessories", ["Utility"]],
        ["System", ["System", "Settings"]]
    ]
    // { name, apps, base: index of its first app in reading order }
    readonly property var shelves: {
        const out = [...kinds.map(k => ({ name: k[0], apps: [] })), { name: "Other", apps: [] }];
        for (const e of apps) {
            const cats = Array.from(e.categories);
            const i = kinds.findIndex(k => k[1].some(c => cats.includes(c)));
            out[i >= 0 ? i : kinds.length].apps.push(e);
        }
        let base = 0;
        return out.filter(s => s.apps.length).map(s => {
            const shelf = { name: s.name, apps: s.apps.sort((a, b) => a.name.localeCompare(b.name)), base };
            base += s.apps.length;
            return shelf;
        });
    }
    // every app in reading order and where it stands: { e, row (counted across shelves), col, y }
    readonly property var cells: {
        const out = [];
        let y = 0, row = 0;
        for (const s of shelves) {
            y += labelH;
            s.apps.forEach((e, i) => out.push({ e, row: row + Math.floor(i / cols), col: i % cols, y: y + Math.floor(i / cols) * cellH }));
            const rows = Math.ceil(s.apps.length / cols);
            row += rows;
            y += rows * cellH + shelfGap;
        }
        return out;
    }
    readonly property var entry: cells[current]?.e ?? null

    function reset(): void {
        current = 0;
        scroll.stop();
        flick.contentY = 0;
    }
    // dx walks the reading order; dy goes to the nearest app on the row above or below
    function move(dx: int, dy: int): void {
        if (!cells.length)
            return;
        const c = cells[current];
        if (dx) {
            current = Math.max(0, Math.min(cells.length - 1, current + dx));
        } else {
            const row = cells.filter(x => x.row === c.row + dy);
            if (row.length)
                current = cells.indexOf(row.reduce((a, b) => Math.abs(b.col - c.col) < Math.abs(a.col - c.col) ? b : a));
        }
        const y = cells[current].y;
        let t = flick.contentY;
        if (y - labelH < t)
            t = y - labelH; // the shelf's name comes into view with its first row
        else if (y + cellH > t + flick.height)
            t = y + cellH - flick.height + shelfGap;
        scroll.to = Math.max(0, Math.min(t, flick.contentHeight - flick.height));
        scroll.restart();
    }

    // the case: glass in a brass frame
    Rectangle {
        anchors.fill: parent
        radius: Theme.radius
        color: Qt.alpha(Theme.c.raised, 0.45)
        border.width: 1.2
        border.color: Theme.c.brass
        Behavior on color { CAnim {} }
    }

    Flickable {
        id: flick

        anchors.fill: parent
        anchors.margins: 1.2
        clip: true
        contentHeight: shelfCol.height + root.inset
        boundsBehavior: Flickable.StopAtBounds

        NumberAnimation {
            id: scroll
            target: flick
            property: "contentY"
            duration: Theme.anim.fast
            easing.type: Easing.BezierSpline
            easing.bezierCurve: Theme.anim.curve
        }

        Column {
            id: shelfCol

            Repeater {
                model: root.shelves

                Item {
                    id: shelf

                    required property var modelData
                    readonly property int rows: Math.ceil(modelData.apps.length / root.cols)

                    width: flick.width
                    height: root.labelH + rows * root.cellH + root.shelfGap

                    Txt {
                        x: root.inset + 4
                        y: 8
                        display: true
                        text: shelf.modelData.name
                        color: Theme.c.accent
                        font.pixelSize: Theme.size.body
                        font.weight: Font.DemiBold
                        font.capitalization: Font.SmallCaps
                        font.letterSpacing: 1.2
                    }

                    // a glass shelf under each row: a lit front edge over its shadow
                    Repeater {
                        model: shelf.rows
                        Item {
                            required property int index
                            x: root.inset
                            y: root.labelH + (index + 1) * root.cellH - 5
                            width: shelf.width - 2 * root.inset
                            height: 3
                            Rectangle { width: parent.width; height: 1.5; radius: Theme.r(0.75); color: Qt.alpha(Theme.c.foam, 0.85) }
                            Rectangle { y: 1.5; width: parent.width; height: 1.5; color: Qt.alpha(Theme.c.shadow, 0.5) }
                        }
                    }

                    Grid {
                        x: (shelf.width - root.cols * root.cellW) / 2
                        y: root.labelH
                        columns: root.cols

                        Repeater {
                            model: shelf.modelData.apps

                            Tap {
                                id: cell

                                required property var modelData
                                required property int index
                                readonly property int at: shelf.modelData.base + index
                                readonly property bool lit: root.current === at

                                width: root.cellW
                                height: root.cellH
                                tint: false
                                acceptedButtons: Qt.LeftButton | Qt.RightButton
                                onPositionChanged: mouse => {
                                    const g = mapToItem(null, mouse.x, mouse.y);
                                    if (g.x === root.mx && g.y === root.my)
                                        return;
                                    root.mx = g.x;
                                    root.my = g.y;
                                    root.current = at;
                                }
                                onClicked: mouse => mouse.button === Qt.RightButton ? root.pinned(modelData) : root.picked(modelData)

                                Rectangle {
                                    x: 2
                                    width: parent.width - 4
                                    height: parent.height - 8
                                    radius: Theme.radius
                                    color: Theme.c.accent
                                    opacity: cell.lit ? 1 : 0
                                    Behavior on opacity { Anim { duration: Theme.anim.tap } }
                                }
                                Doily { // the house look's paper doily; a theme world's tiles stand in their own frames
                                    visible: !Theme.world.props
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    y: 3
                                }
                                AppIcon {
                                    id: icon
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    y: 11
                                    width: 24
                                    height: 24
                                    name: cell.modelData.icon ?? ""
                                    source: Quickshell.iconPath(cell.modelData.icon, true)
                                    sourceSize: Qt.size(24, 24)
                                }
                                // no icon: a plain mark on the doily, ink on paper whatever the theme
                                MIcon {
                                    visible: icon.status !== Image.Ready
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    y: 11
                                    icon: "apps"
                                    size: 24
                                    color: "#8a7560"
                                }
                                Txt {
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    y: 45
                                    width: parent.width - 8
                                    horizontalAlignment: Text.AlignHCenter
                                    text: cell.modelData.name
                                    color: cell.lit ? Theme.c.accentInk : Theme.c.ink
                                    font.pixelSize: Theme.size.small
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // the glass front catches the light: two faint streaks, fixed while the shelves scroll behind them
    Item {
        anchors.fill: parent
        clip: true
        enabled: false
        Rectangle {
            x: parent.width * 0.62
            y: -parent.height * 0.2
            width: 26
            height: parent.height * 1.4
            rotation: 24
            color: Theme.c.foam
            opacity: 0.07
        }
        Rectangle {
            x: parent.width * 0.62 + 40
            y: -parent.height * 0.2
            width: 9
            height: parent.height * 1.4
            rotation: 24
            color: Theme.c.foam
            opacity: 0.05
        }
    }

    // thin scroll marker, only when there is more to see
    Rectangle {
        x: root.width - 5
        y: 1.2 + flick.visibleArea.yPosition * flick.height
        width: 3
        height: flick.visibleArea.heightRatio * flick.height
        radius: Theme.r(1.5)
        color: Theme.c.inkFaint
        opacity: flick.contentHeight > flick.height ? 0.5 : 0
        visible: opacity > 0
    }
}
