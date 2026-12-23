import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services
import qs.services as Svc
import qs.modules.bar
import "../bar/Skins.js" as S
import "../bar/CatMoves.js" as M

// The cat's wardrobe: the skin on the stage (tap it for a trick), the tins to open, and all 300 skins on
// the shelves below, the ones not yet won as shadows. Opening a tin is a little show: it drops in, shakes
// (harder for an Epic or better), the lid pops and the skin climbs out under its tier's stamp.
Item {
    id: root

    signal back

    implicitHeight: col.implicitHeight

    property string sel: Wardrobe.equipped // the skin on the stage
    property string tier: "" // the shelves' filter; "" for every tier
    readonly property var mains: S.list.filter(s => s.pool === "main") // the café tin's; the rest are in the club window
    readonly property var ids: mains.filter(s => !tier || s.tier === tier).map(s => s.id)
    readonly property color shadowInk: Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.22))

    function ownedIn(t: string): int {
        return mains.filter(s => (!t || s.tier === t) && Wardrobe.has(s.id)).length;
    }
    // one of the skin's own tricks, or any small move; `stay`: none that sinks or walks it off (the prize must stay in view)
    function trick(cat: Item, id: string, stay: var): void {
        const keep = m => !stay || !(typeof m.s === "function" ? m.s(60, []) : m.s).some(st => (st.by ?? 0) > 0.5 || (st.bx ?? 0) !== 0);
        const own = S.look(id).moves.map(n => M.extra[n]).filter(m => m && keep(m));
        const pool = own.length ? own : M.moves.filter(m => !m.when && keep(m));
        cat.play(pool[Math.floor(Math.random() * pool.length)]);
    }
    function open(): void {
        const got = Wardrobe.open("main");
        if (!got)
            return;
        show.got = got;
        sel = got.id;
        show.run();
    }


    ColumnLayout {
        id: col
        width: parent.width
        spacing: Theme.gap

        PageHeader {
            title: "Wardrobe"
            onBack: root.back()
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                text: `${Wardrobe.count} / ${S.list.length}`
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                font.features: { "tnum": 1 }
            }
            Tap {
                anchors.verticalCenter: parent.verticalCenter
                implicitWidth: clubTxt.implicitWidth + 16
                implicitHeight: 28
                onClicked: Svc.State.showClub("tins")
                Rectangle {
                    anchors.fill: parent
                    z: -2
                    radius: Theme.radius
                    color: Theme.c.raised
                }
                Txt {
                    id: clubTxt
                    anchors.centerIn: parent
                    text: Wardrobe.allTins > Wardrobe.tins ? `Café club · ${Wardrobe.allTins - Wardrobe.tins} more tin${Wardrobe.allTins - Wardrobe.tins === 1 ? "" : "s"}` : "Café club"
                    font.pixelSize: Theme.size.small
                    font.weight: Font.Medium
                }
            }
        }

        // ---- the stage ----
        Rectangle {
            id: stage
            Layout.fillWidth: true
            implicitHeight: 150
            radius: Theme.radius
            color: Theme.c.sunken
            clip: true

            readonly property var skin: S.byId[root.sel] ?? S.byId.house
            readonly property var t: S.tierOf[skin.tier]
            readonly property bool won: Wardrobe.has(skin.id)

            Rectangle { // the shelf it sits on
                x: big.x - 24
                width: parent.width - x - 12
                y: big.y + 16 * big.scale
                height: 2
                radius: Theme.r(1)
                color: Theme.c.raised
            }
            CafeCat {
                id: big
                x: parent.width - 30 * scale - 22
                y: parent.height - 16 * scale - 22
                scale: 3.2
                transformOrigin: Item.TopLeft
                alive: false
                room: 50
                skinId: stage.skin.id
                silhouette: stage.won ? "" : root.shadowInk.toString()
            }
            onSkinChanged: if (stage.won) root.trick(big, skin.id)
            Tap {
                x: big.x - 30
                y: 0
                width: parent.width - x
                height: parent.height
                tint: false
                onClicked: root.trick(big, stage.skin.id)
            }

            Column {
                x: Theme.pad
                y: Theme.pad
                width: 190
                spacing: 4

                Rectangle { // the tier chip
                    width: chipTxt.implicitWidth + 14
                    height: 18
                    radius: Theme.r(9)
                    color: stage.t.c
                    Txt {
                        id: chipTxt
                        anchors.centerIn: parent
                        text: stage.t.name.toUpperCase()
                        color: "#fffaf2"
                        font.pixelSize: 10
                        font.weight: Font.DemiBold
                        font.letterSpacing: 1
                    }
                }
                Txt {
                    width: parent.width
                    display: true
                    text: stage.skin.name
                    font.pixelSize: Theme.size.large
                    font.weight: Font.Medium
                    wrapMode: Text.WordWrap
                    maximumLineCount: 2
                }
                Txt {
                    text: S.odds(stage.skin.id) + ((Wardrobe.owned[stage.skin.id] ?? 0) > 1 ? ` · drawn ${Wardrobe.owned[stage.skin.id]}×` : "")
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                    font.features: { "tnum": 1 }
                }
                Item { width: 1; height: 2 }
                Tap {
                    readonly property bool wearing: Wardrobe.equipped === stage.skin.id
                    width: wearTxt.implicitWidth + 24
                    height: 28
                    enabled: stage.won && !wearing
                    opacity: 1
                    onClicked: Wardrobe.equip(stage.skin.id)
                    Rectangle {
                        anchors.fill: parent
                        z: -2
                        radius: Theme.radius
                        color: parent.enabled ? Theme.c.raised : "transparent"
                        border.width: parent.enabled ? 0 : 1
                        border.color: Theme.c.raised
                    }
                    Txt {
                        id: wearTxt
                        anchors.centerIn: parent
                        text: !stage.won ? "Not won yet" : parent.wearing ? "Wearing" : "Wear"
                        color: parent.enabled ? Theme.c.ink : Theme.c.inkSoft
                        font.weight: Font.Medium
                    }
                }
            }
        }

        // ---- tins and beans ----
        RowLayout {
            Layout.fillWidth: true
            spacing: Theme.gap

            Tap {
                Layout.fillWidth: true
                implicitHeight: 44
                enabled: Wardrobe.tins > 0
                onClicked: root.open()
                Rectangle {
                    anchors.fill: parent
                    z: -2
                    radius: Theme.radius
                    color: Theme.c.accent
                }
                Txt {
                    anchors.centerIn: parent
                    text: Wardrobe.tins > 0 ? `Open a tin · ${Wardrobe.tins}` : "No tins yet"
                    color: Theme.c.accentInk
                    font.pixelSize: Theme.size.label
                    font.weight: Font.DemiBold
                    font.features: { "tnum": 1 }
                }
            }
            Tap {
                implicitWidth: buyRow.implicitWidth + 24
                implicitHeight: 44
                enabled: Wardrobe.beans >= S.TIN
                onClicked: Wardrobe.buy(1)
                Rectangle {
                    anchors.fill: parent
                    z: -2
                    radius: Theme.radius
                    color: Theme.c.raised
                }
                Row {
                    id: buyRow
                    anchors.centerIn: parent
                    spacing: 6
                    CoffeeIcon {
                        anchors.verticalCenter: parent.verticalCenter
                        name: "bean"
                        size: 16
                        color: Theme.c.inkSoft
                        cutColor: Theme.c.raised
                    }
                    Column {
                        anchors.verticalCenter: parent.verticalCenter
                        Txt {
                            text: `${Wardrobe.beans} ${Theme.moneyMany}`
                            font.weight: Font.Medium
                            font.features: { "tnum": 1 }
                        }
                        Txt {
                            text: `${S.TIN} for a tin`
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                        }
                    }
                }
            }
        }
        Txt {
            Layout.fillWidth: true
            text: (S.dry(Wardrobe.dry) ? `Legendary or better ${Math.round(S.dry(Wardrobe.dry) * 100)}% likelier after ${Wardrobe.dry} tins without` : `Every ${S.DRY} tins without a Legendary make one 1% likelier`) + ` · the next tin comes in ${Wardrobe.nextIn} min at the desk`
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
            wrapMode: Text.WordWrap
        }

        // ---- the tiers ----
        Flow {
            Layout.fillWidth: true
            spacing: 6

            Repeater {
                model: [{ id: "", name: "All", c: "" }].concat(S.tiers)

                Tap {
                    id: chip
                    required property var modelData
                    readonly property bool on: root.tier === modelData.id
                    width: chipRow.implicitWidth + 18
                    height: 26
                    radius: Theme.r(13)
                    onClicked: root.tier = modelData.id
                    Rectangle {
                        anchors.fill: parent
                        z: -2
                        radius: Theme.r(13)
                        color: chip.on ? Theme.c.raised : "transparent"
                        border.width: 1
                        border.color: chip.on ? Theme.c.inkFaint : Theme.c.raised
                    }
                    Row {
                        id: chipRow
                        anchors.centerIn: parent
                        spacing: 5
                        Rectangle {
                            visible: chip.modelData.c !== ""
                            anchors.verticalCenter: parent.verticalCenter
                            width: 7
                            height: 7
                            radius: Theme.r(3.5)
                            color: chip.modelData.c || "transparent"
                        }
                        Item { // as wide as the bold name, so picking a tier never shifts the ones after it
                            width: bold.implicitWidth
                            height: bold.implicitHeight
                            Txt {
                                id: bold
                                visible: false
                                text: chip.modelData.name
                                font.pixelSize: Theme.size.small
                                font.weight: Font.DemiBold
                            }
                            Txt {
                                anchors.centerIn: parent
                                text: chip.modelData.name
                                font.pixelSize: Theme.size.small
                                font.weight: chip.on ? Font.DemiBold : Font.Normal
                            }
                        }
                        Txt {
                            text: `${root.ownedIn(chip.modelData.id)}/${chip.modelData.id ? S.pools.main[chip.modelData.id].skins.length : root.mains.length}`
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                            font.features: { "tnum": 1 }
                        }
                    }
                }
            }
        }

        // ---- the shelves ----
        GridView {
            id: grid
            Layout.fillWidth: true
            implicitHeight: 4 * cellHeight
            cellWidth: Math.floor(width / 6)
            cellHeight: 56
            clip: true
            boundsBehavior: Flickable.StopAtBounds
            model: root.ids
            cacheBuffer: 120

            delegate: Tap {
                id: cell
                required property string modelData
                readonly property var skin: S.byId[modelData]
                readonly property bool won: Wardrobe.has(modelData)
                width: grid.cellWidth
                height: grid.cellHeight
                onClicked: root.sel = modelData

                Rectangle { // the one on the stage
                    anchors.fill: parent
                    anchors.margins: 2
                    z: -2
                    radius: Theme.radius
                    color: root.sel === cell.modelData ? Theme.c.raised : "transparent"
                    border.width: Wardrobe.equipped === cell.modelData ? 1.5 : 0
                    border.color: Theme.c.accent
                }
                Rectangle { // its tier
                    x: 7
                    y: 7
                    width: 6
                    height: 6
                    radius: Theme.r(3)
                    color: S.tierOf[cell.skin.tier].c
                    opacity: cell.won ? 1 : 0.45
                }
                CafeCat {
                    x: (cell.width - 30 * scale) / 2
                    y: cell.height - 16 * scale - 9
                    scale: 1.7
                    transformOrigin: Item.TopLeft
                    alive: false
                    fx: false
                    skinId: cell.modelData
                    silhouette: cell.won ? "" : root.shadowInk.toString()
                }
            }

            Rectangle { // how far down the shelves
                visible: grid.visibleArea.heightRatio < 1
                x: grid.width - width
                y: grid.visibleArea.yPosition * grid.height
                width: 3
                height: grid.visibleArea.heightRatio * grid.height
                radius: Theme.r(1.5)
                color: Theme.c.inkFaint
                opacity: 0.6
            }
        }
    }

    // ---- a tin, opened ----
    Item {
        id: show

        property var got: null
        readonly property var t: got ? S.tierOf[got.tier] : S.tiers[0]

        anchors.fill: parent
        visible: backdrop.opacity > 0
        z: 10

        function run(): void {
            const again = visible && result.opacity > 0;
            out.stop();
            centre.opacity = 1;
            reveal.stop();
            reel.shown = true;
            burst.visible = false;
            prize.opacity = 0;
            prize.y = 40;
            seal.opacity = 0;
            result.opacity = 0;
            dim.restart();
            pop.start(again);
        }
        function skip(): void {
            pop.end(); // the lid off starts the reel
            reel.skip();
        }
        function close(): void {
            reveal.stop();
            out.start();
        }

        Rectangle {
            id: backdrop
            anchors.fill: parent
            radius: Theme.radius
            color: Theme.c.surface
            opacity: 0
        }
        MouseArea { // a click away puts it back
            anchors.fill: parent
            enabled: show.visible
            onClicked: reel.shown && !reveal.running ? show.skip() : !reveal.running && show.close()
        }

        Item {
            id: centre
            width: parent.width
            height: 260
            y: Math.max(40, parent.height / 2 - 190)

            TierBurst { // the tier's light and what flies off with it, round the skin's middle
                id: burst
                x: parent.width / 2
                y: 100
                scale: 0.75 // the page is narrow: the light ends about where the text starts
                tier: show.t
            }

            // the reel comes up out of the tin's mouth once the lid is off
            TinReel {
                id: reel
                property bool shown: false
                readonly property real up: Math.max(0, Math.min(1, (pop.v - 90) / 300))
                x: Theme.pad
                y: 22 + 80 * (1 - up) * (1 - up)
                width: parent.width - 2 * Theme.pad
                scale: 0.55 + 0.45 * (1 - (1 - up) * (1 - up))
                opacity: shown ? up : 0
                visible: opacity > 0
                got: show.got
                onLanded: reveal.start()
            }
            TinPop {
                id: pop
                anchors.horizontalCenter: parent.horizontalCenter
                y: 150
                width: 108
                visible: reel.shown
                kind: show.got?.kind ?? "main"
                rank: show.t.rank
                light: reveal.running ? show.t.c : "#ffdf9a" // the reel has stopped: the tin glows in the find's colour
                Behavior on light { ColorAnimation { duration: Theme.anim.normal } }
                onPopped: reel.spin()
            }

            // what came out
            CafeCat {
                id: prize
                x: (parent.width - 30 * scale) / 2
                y: 40
                scale: 3.6
                transformOrigin: Item.TopLeft
                alive: false
                opacity: 0
                skinId: show.got?.id ?? "house"
            }

            TierSeal { // struck on under the skin, clear of where its tricks take it (the portal's rim is at y 117)
                id: seal
                anchors.horizontalCenter: parent.horizontalCenter
                y: 146
                width: 64
                t: show.t
                opacity: 0
            }
        }

        Rectangle { // the light stops above the words: they sit on the page itself
            y: result.y - 12 // starts under the seal
            width: parent.width
            height: result.height + 12
            opacity: backdrop.opacity * result.opacity
            gradient: Gradient {
                GradientStop { position: 0; color: Qt.alpha(backdrop.color, 0) }
                GradientStop { position: 12 / (result.height + 12); color: backdrop.color }
            }
        }
        Column {
            id: result
            anchors.horizontalCenter: parent.horizontalCenter
            y: centre.y + 222
            width: parent.width - 2 * Theme.pad
            spacing: 6
            opacity: 0

            Txt {
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                text: show.t.name
                font.weight: Font.Bold
            }
            Txt {
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap // a long name on two lines, not cut short
                maximumLineCount: 2
                display: true
                text: S.byId[show.got?.id]?.name ?? ""
                font.pixelSize: Theme.size.large
                font.weight: Font.Medium
            }
            Txt {
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                text: !show.got ? "" : show.got.isNew ? `New in the wardrobe · ${S.odds(show.got.id)}` : `Already on the shelf · +${show.got.beans} ${show.got.beans === 1 ? "bean" : "beans"}`
                color: Theme.c.inkSoft
                font.features: { "tnum": 1 }
            }
            Item { width: 1; height: 6 }
            Row {
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: Theme.gap
                Tap {
                    visible: !!show.got && Wardrobe.equipped !== show.got.id
                    width: 112
                    height: 36
                    onClicked: {
                        Wardrobe.equip(show.got.id);
                        show.close();
                    }
                    Rectangle { anchors.fill: parent; z: -2; radius: Theme.radius; color: Theme.c.accent }
                    Txt {
                        anchors.centerIn: parent
                        text: "Wear it"
                        color: Theme.c.accentInk
                        font.weight: Font.DemiBold
                    }
                }
                Tap {
                    width: 132
                    height: 36
                    enabled: Wardrobe.tins > 0
                    onClicked: root.open()
                    Rectangle { anchors.fill: parent; z: -2; radius: Theme.radius; color: Theme.c.raised }
                    Txt {
                        anchors.centerIn: parent
                        text: `Open another · ${Wardrobe.tins}`
                        font.weight: Font.Medium
                        font.features: { "tnum": 1 }
                    }
                }
            }
        }

        NumberAnimation { id: dim; target: backdrop; property: "opacity"; to: 0.97; duration: Theme.anim.normal; easing.type: Easing.OutCubic }
        // the reel has stopped: a beat on the winner, then it climbs out in its tier's light and the seal comes down
        SequentialAnimation {
            id: reveal
            PauseAnimation { duration: 400 }
            ScriptAction {
                script: {
                    reel.shown = false;
                    burst.visible = true;
                    burst.start();
                }
            }
            ParallelAnimation {
                NumberAnimation { target: prize; property: "opacity"; to: 1; duration: Theme.anim.normal }
                NumberAnimation { target: prize; property: "y"; to: 62; duration: Theme.anim.slow; easing.type: Easing.OutBack }
            }
            ScriptAction { script: root.trick(prize, show.got.id, true) }
            ParallelAnimation {
                NumberAnimation { target: seal; property: "opacity"; to: 1; duration: Theme.anim.tap }
                NumberAnimation { target: seal; property: "scale"; from: 2.2; to: 0.88; duration: Theme.pace * 150; easing.type: Easing.InCubic }
                NumberAnimation { target: seal; property: "rotation"; from: 24; to: -5; duration: Theme.pace * 150; easing.type: Easing.InCubic }
            }
            ParallelAnimation {
                NumberAnimation { target: seal; property: "scale"; to: 1; duration: Theme.anim.slow; easing.type: Easing.OutBack; easing.overshoot: 3 }
                NumberAnimation { target: seal; property: "rotation"; to: 0; duration: Theme.anim.slow; easing.type: Easing.OutBack; easing.overshoot: 3 }
                NumberAnimation { target: result; property: "opacity"; to: 1; duration: Theme.anim.normal }
            }
        }
        ParallelAnimation {
            id: out
            NumberAnimation { target: backdrop; property: "opacity"; to: 0; duration: Theme.anim.normal; easing.type: Easing.InCubic }
            NumberAnimation { target: centre; property: "opacity"; to: 0; duration: Theme.anim.fast }
            NumberAnimation { target: result; property: "opacity"; to: 0; duration: Theme.anim.fast }
            onFinished: centre.opacity = 1
        }
    }
}
