import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.modules.bar
import "../bar/Skins.js" as S

// Several tins opened (or trades made) at once: every cat that came out on one card, one tile per skin (a shiny apart)
// with its count, the best tier first (S.haul), each framed in its tier's colour under its seal and marked new, shiny or +beans;
// a line sums it up. A long haul scrolls
// (GridView: only the tiles in view are made). A click shuts it.
Item {
    id: root

    property var sum: S.tally(null, []) // what came out, summed up (S.tally): a list of draws is tallied once in show()
    readonly property var best: S.rows(sum)
    property real dealt: 1000 // ms since the card came up: the tiles are dealt out by it

    anchors.fill: parent
    visible: backdrop.opacity > 0
    z: 100
    Keys.onEscapePressed: out.restart()

    // Keys: it sits on the window, outside the club's Escape, so it takes Escape itself; put away, it hands
    // the keyboard back to whatever opened it (a hidden Tab stop keeps its focus in Qt).
    property Item back: null
    function inside(): bool {
        let a = root.Window.activeFocusItem;
        while (a && a !== root)
            a = a.parent;
        return !!a;
    }
    function show(list: var): void {
        if (list.length)
            showTally(S.tally(null, list));
    }
    function showTally(t: var): void {
        if (!t.n)
            return;
        if (!inside())
            back = root.Window.activeFocusItem;
        sum = t;
        grid.positionViewAtBeginning();
        card.scale = 0.92;
        dealt = 0;
        inn.restart();
    }

    Rectangle {
        id: backdrop
        anchors.fill: parent
        color: Theme.c.surface
        opacity: 0
    }
    MouseArea {
        anchors.fill: parent
        onClicked: out.restart()
    }

    Rectangle {
        id: card
        anchors.centerIn: parent
        width: grid.implicitWidth + 40
        height: body.implicitHeight + 48
        radius: Theme.radius * 2
        color: Theme.c.raised
        opacity: backdrop.opacity
        border.width: 2
        border.color: root.best.length ? S.tierOf[root.best[0].tier].c : Theme.c.inkFaint

        MouseArea { anchors.fill: parent } // a click on the card keeps it

        ColumnLayout {
            id: body
            x: 24
            y: 24
            width: grid.implicitWidth
            spacing: 12

            Txt {
                Layout.alignment: Qt.AlignHCenter
                Layout.rightMargin: 8
                display: true
                text: `${S.fmt(root.sum.n)} ${root.sum.trade ? "trade" : "tin"}${root.sum.n === 1 ? "" : "s"}`
                font.pixelSize: Theme.size.large
                font.weight: Font.Medium
            }
            Txt {
                Layout.alignment: Qt.AlignHCenter
                Layout.rightMargin: 8
                text: {
                    const fresh = root.sum.fresh, shiny = root.sum.shiny, beans = root.sum.beans, xp = root.sum.xp;
                    return `${S.fmt(fresh)} new` + (shiny ? ` · ${S.fmt(shiny)} shiny` : "") + (beans ? ` · +${S.fmt(beans)} ${Theme.moneyMany}` : "") + ` · +${S.fmt(xp)} XP`;
                }
                color: Theme.c.inkSoft
                font.features: { "tnum": 1 }
            }
            GridView {
                id: grid
                implicitWidth: 5 * cellWidth // the last column's gap hangs into the card's padding
                implicitHeight: { // a haul taller than the window shows half a row at the foot, so it reads as more below
                    const rows = Math.ceil(count / 5), fit = Math.max(2, Math.floor((root.height - 252) / cellHeight));
                    return rows <= fit ? rows * cellHeight - 8 : (fit - 0.5) * cellHeight;
                }
                cellWidth: 112
                cellHeight: 112
                clip: true
                layer.enabled: true // drawn into its own texture, cut at its edges: the clip alone let cats run on over the words
                interactive: contentHeight > height
                boundsBehavior: Flickable.StopAtBounds
                model: root.best
                delegate: Rectangle {
                    id: tile
                    required property var modelData
                    required property int index
                    readonly property var t: S.tierOf[modelData.tier]
                    readonly property real p: Math.max(0, Math.min(1, (root.dealt - 60 - Math.min(index, 19) * 24) / (t.rank >= 4 ? 300 : 180)))
                    readonly property real b: t.rank >= 4 ? 2.6 : 1 // a rare one lands harder
                    opacity: Math.min(1, p * 3)
                    scale: 1 + (b + 1) * 0.35 * Math.pow(p - 1, 3) + b * 0.35 * (p - 1) * (p - 1)
                    width: 104
                    height: 104
                    radius: Theme.radius
                    color: "transparent"
                    border.width: 2
                    border.color: t.c
                    Rectangle { // the tier's glow
                        anchors.fill: parent
                        radius: parent.radius
                        color: tile.t.c
                        opacity: 0.08 + 0.04 * tile.t.rank
                    }
                    Txt { // copies of it in the haul
                        anchors.right: parent.right
                        anchors.top: parent.top
                        anchors.margins: 6
                        visible: tile.modelData.n > 1
                        text: `×${S.fmt(tile.modelData.n)}`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                        font.weight: Font.Medium
                        font.features: { "tnum": 1 }
                    }
                    TierSeal { // in the corner, clear of the cat's ears
                        x: 4
                        y: 4
                        width: 20
                        t: tile.t
                    }
                    CafeCat {
                        x: (tile.width - 30 * scale) / 2
                        y: 14
                        scale: 2
                        transformOrigin: Item.TopLeft
                        alive: false
                        room: 40
                        skinId: tile.modelData.id
                        shiny: tile.modelData.shiny
                    }
                    Txt {
                        x: 6
                        y: 54
                        width: tile.width - 12
                        horizontalAlignment: Text.AlignHCenter
                        text: S.byId[tile.modelData.id].name
                        font.pixelSize: Theme.size.small
                        font.weight: Font.Medium
                        elide: Text.ElideRight
                    }
                    Column { // shiny and new on one line, the beans on their own: a big Open's +125,000 beans ran past the tile
                        x: 6
                        y: 71
                        width: tile.width - 12
                        Txt {
                            width: parent.width
                            visible: text !== ""
                            horizontalAlignment: Text.AlignHCenter
                            text: [tile.modelData.shiny ? "Shiny" : "", tile.modelData.isNew ? "New" : ""].filter(x => x).join(" · ")
                            color: tile.modelData.isNew ? Theme.c.ink : Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                        }
                        Txt {
                            width: parent.width
                            visible: tile.modelData.beans > 0
                            horizontalAlignment: Text.AlignHCenter
                            text: `+${S.fmt(tile.modelData.beans)} ${Theme.moneyMany}`
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                            fontSizeMode: Text.HorizontalFit // all of the number, smaller, rather than cut
                            minimumPixelSize: 7
                            font.features: { "tnum": 1 }
                        }
                    }
                }
            }
            ClubButton {
                Layout.alignment: Qt.AlignHCenter
                Layout.rightMargin: 8
                text: "Done"
                primary: true
                onClicked: out.restart()
            }
        }
    }

    ParallelAnimation {
        id: inn
        NumberAnimation { target: backdrop; property: "opacity"; to: 0.94; duration: Theme.anim.normal }
        NumberAnimation { target: card; property: "scale"; to: 1; duration: Theme.anim.slow; easing.type: Easing.OutBack }
        NumberAnimation { target: root; property: "dealt"; to: 1000; duration: Theme.pace * 1000 }
    }
    NumberAnimation {
        id: out
        target: backdrop
        property: "opacity"
        to: 0
        duration: Theme.anim.fast
        onStarted: if (root.inside()) root.back?.forceActiveFocus()
    }
}
