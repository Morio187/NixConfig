import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.bar
import qs.modules.control
import "../bar/Skins.js" as S

// Every skin of every tin, by tin and tier, the ones not yet won as shadows. The one picked stands on the
// counter at the top with its odds and how many came out, plain and shiny, to wear either way. Up to three
// not yet won can be wished for: twice as likely within their tier, shelved under the Wishlist chip.
ColumnLayout {
    id: root

    property real room: 600 // the window's height for the tab: the shelves take what the rest leaves
    property string pool: "main"
    readonly property bool secret: pool === "secret"
    readonly property bool wishes: pool === "wish" // the wishlist shelf, across every tin
    property string tier: ""
    property bool shinyOnly: false
    property string query: "" // a name to find across every tin, secrets only once won
    property string sort: "" // "" tin order, "rarity", "new", "name" or "most"
    property string sel: Svc.Wardrobe.equipped
    readonly property var ids: {
        const q = query.trim().toLowerCase(), o = Svc.Wardrobe.owned, g = Svc.Wardrobe.gotOn;
        let l = q ? S.list.filter(s => s.name.toLowerCase().includes(q) && (!S.secretOf[s.id] || Svc.Wardrobe.has(s.id)))
            : wishes ? Svc.Wardrobe.wish.map(id => S.byId[id]) : S.list.filter(s => s.pool === pool);
        if (!wishes || q)
            l = l.filter(s => (!tier || s.tier === tier) && (!shinyOnly || Svc.Wardrobe.hasShiny(s.id)));
        l = l.filter(s => which.matches(Svc.Wardrobe.has(s.id)));
        const cmp = sort === "rarity" ? (a, b) => S.tierOf[b.tier].rank - S.tierOf[a.tier].rank
            : sort === "new" ? (a, b) => (g[b.id] ?? "").localeCompare(g[a.id] ?? "")
            : sort === "name" ? (a, b) => a.name.localeCompare(b.name)
            : sort === "most" ? (a, b) => (o[b.id] ?? 0) - (o[a.id] ?? 0) : null;
        if (cmp) // ties keep tin order
            l = l.map((s, i) => [s, i]).sort((x, y) => cmp(x[0], y[0]) || x[1] - y[1]).map(x => x[0]);
        return l.map(s => s.id);
    }
    readonly property color shadowInk: Qt.tint(Theme.c.raised, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.22))
    readonly property var skin: S.byId[sel] ?? S.byId.house
    readonly property bool won: Svc.Wardrobe.has(skin.id)
    readonly property var riddle: S.secretOf[skin.id] // the picked skin is a secret (it can be while another shelf shows: the worn skin)
    readonly property bool shinyWon: Svc.Wardrobe.hasShiny(skin.id)
    readonly property bool wished: Svc.Wardrobe.wish.includes(skin.id)
    property bool showShiny: false

    height: room
    spacing: Theme.gap
    onSelChanged: showShiny = Svc.Wardrobe.equipped === sel && Svc.Wardrobe.equippedShiny

    PageHeader {
        title: "Collection"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: root.said || `${Svc.Wardrobe.count} / ${S.list.length} · ${Object.keys(Svc.Wardrobe.shinies).length}\u00a0shiny`
            // the buttons beside it never shrink: in a wide world face the count takes a second line so they stay inside
            width: Math.min(implicitWidth, Math.max(40, root.width - 240 - roastAll.width - clearWishes.width))
            wrapMode: Text.WordWrap
            maximumLineCount: 2
            horizontalAlignment: Text.AlignRight
            color: root.said ? Theme.c.ink : Theme.c.inkSoft
            font.features: { "tnum": 1 }
        }
        Item { width: 8; height: 1 }
        ClubButton { // "Roast all": the first press says what goes, the second roasts
            id: roastAll
            anchors.verticalCenter: parent.verticalCenter
            text: root.sure === "roast" ? `Roast ${root.roasts.n} for ${root.roasts.beans} ${Theme.moneyMany}?` : root.roasts.n ? `Roast all · ${root.roasts.n}` : "Nothing to roast"
            primary: root.sure === "roast"
            enabled: root.roasts.n > 0
            onClicked: {
                if (root.sure !== "roast") {
                    root.sure = "roast";
                    return;
                }
                const r = Svc.Wardrobe.roastAll();
                root.sure = "";
                root.tell(`Roasted ${r.n}× for ${r.beans} ${Theme.moneyMany}`);
            }
        }
        ClubButton { // "Clear wishlist": asks again first, a wish takes a while to pick
            id: clearWishes
            readonly property int n: Svc.Wardrobe.wish.length
            anchors.verticalCenter: parent.verticalCenter
            text: root.sure === "wish" ? `Clear ${n} ${n === 1 ? "wish" : "wishes"}?` : n ? "Clear wishlist" : "Wishlist empty"
            primary: root.sure === "wish"
            enabled: n > 0
            onClicked: {
                if (root.sure !== "wish") {
                    root.sure = "wish";
                    return;
                }
                root.sure = "";
                root.tell(`Cleared ${n} ${n === 1 ? "wish" : "wishes"}`);
                Svc.Wardrobe.clearWish();
            }
        }
    }
    // the header's bulk buttons: which one waits for its second press, and the line that says what happened
    readonly property var roasts: S.roastAll(Svc.Wardrobe.owned, Svc.Wardrobe.shinies)
    property string sure: ""
    property string said: ""
    onRoastsChanged: if (sure === "roast") sure = ""
    onSureChanged: sure ? confirm.restart() : confirm.stop() // restart: roast and wish share it
    function tell(s: string): void {
        said = s;
        forget.restart();
    }
    Timer {
        id: confirm
        interval: 4000
        onTriggered: root.sure = ""
    }
    Timer {
        id: forget
        interval: 4000
        onTriggered: root.said = ""
    }

    // ---- the counter ----
    Rectangle {
        Layout.fillWidth: true
        implicitHeight: Math.max(120, info.implicitHeight + 28) // a secret's deed or a wrapped button row grows it
        radius: Theme.radius
        color: Theme.c.raised

        CafeCat {
            id: booth
            x: 20
            y: parent.height - 16 * scale - 14
            scale: 3
            transformOrigin: Item.TopLeft
            alive: false
            room: 30
            skinId: root.skin.id
            shiny: root.showShiny && root.shinyWon
            silhouette: root.won ? "" : root.shadowInk.toString()
        }
        ColumnLayout {
            id: info
            x: 140
            y: 14
            width: parent.width - x - 14
            spacing: 2
            Txt {
                display: true
                text: root.won ? root.skin.name : root.riddle ? "A secret" : "Not yet"
                font.pixelSize: Theme.size.title
                font.weight: Font.Medium
            }
            Row {
                spacing: 6
                Rectangle {
                    anchors.verticalCenter: parent.verticalCenter
                    width: 8
                    height: 8
                    radius: Theme.r(4)
                    color: S.tierOf[root.skin.tier].c
                }
                Txt {
                    text: `${S.tierOf[root.skin.tier].name} · ` + (root.riddle ? "Secret · no tin drops it" : `${S.poolName(root.skin.pool)} · ${S.odds(root.skin.id, Svc.Wardrobe.wish)}` + (root.wished ? ` · wished, ${S.WISHED}×` : ""))
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                }
            }
            Txt { // a found secret: how it was earned, and when
                visible: !!root.riddle && root.won
                text: root.riddle ? root.riddle.deed + (Svc.Club.found[root.skin.id] ? ` · unlocked ${Qt.formatDate(new Date(Svc.Club.found[root.skin.id] + "T12:00"), "d MMM yyyy")}` : "") : ""
                color: Theme.c.ink
                font.pixelSize: Theme.size.small
            }
            Txt {
                text: root.riddle ? `“${root.riddle.riddle}”` : root.won ? `Drawn ${Svc.Wardrobe.owned[root.skin.id]}×` + (root.shinyWon ? ` · shiny ${Svc.Wardrobe.shinies[root.skin.id]}×` : "") + ` · ${root.skin.tags.join(", ")}` : `${root.skin.tags.join(", ")}`
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
            Flow {
                Layout.topMargin: 6
                Layout.fillWidth: true
                spacing: 6
                readonly property bool wearing: Svc.Wardrobe.equipped === root.skin.id && Svc.Wardrobe.equippedShiny === (root.showShiny && root.shinyWon)
                ClubButton {
                    text: parent.wearing ? "Wearing" : "Wear"
                    primary: !parent.wearing
                    enabled: root.won && !parent.wearing
                    onClicked: Svc.Wardrobe.equip(root.skin.id, root.showShiny && root.shinyWon)
                }
                ClubButton { // the wishlist: a skin not won yet that a tin can drop
                    readonly property bool full: Svc.Wardrobe.wish.length >= S.WISH
                    visible: !root.won && !root.riddle
                    text: root.wished ? "Unwish" : full ? `Wishlist full · ${S.WISH}` : `Wish · ${S.WISHED}× odds`
                    enabled: root.wished || !full
                    onClicked: Svc.Wardrobe.wishFor(root.skin.id)
                }
                ClubButton { // the roastery
                    visible: root.won && !root.riddle
                    text: `Roast ${S.ROAST} → ${S.roastBeans(root.skin.id)} ${Theme.moneyMany}`
                    enabled: !!S.roast(Svc.Wardrobe.owned, Svc.Wardrobe.shinies, root.skin.id)
                    onClicked: Svc.Wardrobe.roast(root.skin.id)
                }
                ClubButton { // the shinies past the first, for 10x a plain duplicate's beans
                    readonly property var spare: S.sellShinies(Svc.Wardrobe.owned, Svc.Wardrobe.shinies, [Svc.Wardrobe.equipped].concat(Svc.Wardrobe.wish), root.skin.id)
                    visible: root.won && spare.n > 0
                    text: `Sell ${S.fmt(spare.n)} shiny → ${S.fmt(spare.beans)} ${Theme.moneyMany}`
                    onClicked: Svc.Wardrobe.sellShinies(root.skin.id)
                }
                ClubButton { // the photo booth: the cat alone, into the screenshots folder
                    visible: root.won
                    text: "Photo"
                    onClicked: {
                        const f = `${Svc.Capture.dir}/crema-${root.skin.id}-${Date.now()}.png`;
                        booth.grabToImage(r => Svc.Notifs.fake(r.saveToFile(f) ? "Photo saved" : "Photo not saved", f, "Café club", null));
                    }
                }
                ClubButton { // the second cat, napping on the bar
                    visible: root.won && Svc.Club.catLevel >= 10
                    text: Svc.Club.second === root.skin.id ? "Off the bar" : "Second cat"
                    onClicked: Svc.Club.setSecond(root.skin.id)
                }
                ClubButton {
                    visible: root.shinyWon
                    text: root.showShiny ? "Plain" : "Shiny"
                    onClicked: root.showShiny = !root.showShiny
                }
            }
        }
    }

    // ---- the filters ----
    Flow {
        Layout.fillWidth: true
        spacing: 4
        Repeater {
            model: S.tins.concat(S.weathers, [S.secretPool])
            Chip {
                required property var modelData
                text: modelData.name.replace(/ tin$/, "")
                dot: modelData.c
                on: root.pool === modelData.id
                count: `${S.list.filter(s => s.pool === modelData.id && Svc.Wardrobe.has(s.id)).length}`
                onClicked: {
                    root.pool = modelData.id;
                    if (root.secret) {
                        root.tier = "";
                        root.shinyOnly = false;
                    }
                }
            }
        }
        Chip {
            text: "Wishlist"
            dot: ""
            on: root.wishes
            count: `${Svc.Wardrobe.wish.length}/${S.WISH}`
            onClicked: {
                root.pool = "wish";
                root.tier = "";
                root.shinyOnly = false;
            }
        }
    }
    Flow {
        Layout.fillWidth: true
        // the secrets are Legendary (Miro Unique) and come plain; wishes are few. Dimmed, not hidden, so the shelves never jump
        enabled: !root.secret && !root.wishes
        opacity: enabled ? 1 : 0.35
        spacing: 4
        Repeater {
            model: [{ id: "", name: "All", c: "" }].concat(S.tiers)
            Chip {
                required property var modelData
                text: modelData.name
                dot: modelData.c
                on: root.tier === modelData.id
                count: `${S.list.filter(s => s.pool === root.pool && (!modelData.id || s.tier === modelData.id) && Svc.Wardrobe.has(s.id)).length}/${S.list.filter(s => s.pool === root.pool && (!modelData.id || s.tier === modelData.id)).length}`
                onClicked: root.tier = modelData.id
            }
        }
        Chip {
            text: "Shiny only"
            dot: ""
            on: root.shinyOnly
            count: ""
            onClicked: root.shinyOnly = !root.shinyOnly
        }
    }

    // ---- find and sort ----
    RowLayout {
        Layout.fillWidth: true
        spacing: 4
        Rectangle { // the search field (the cat's name field, chip height); it gives way before the chips push the page wide
            Layout.fillWidth: true
            Layout.minimumWidth: 90
            Layout.maximumWidth: 200
            implicitHeight: 26
            radius: Theme.r(height / 2)
            color: Theme.c.sunken
            border.width: Theme.border
            border.color: find.activeFocus ? Theme.c.accent : Theme.c.brass
            MouseArea {
                anchors.fill: parent
                cursorShape: Qt.IBeamCursor
                onClicked: find.forceActiveFocus()
            }
            MIcon {
                x: 8
                anchors.verticalCenter: parent.verticalCenter
                icon: "search"
                size: 14
                color: Theme.c.inkSoft
            }
            TextInput {
                activeFocusOnTab: true
                id: find
                anchors.fill: parent
                anchors.leftMargin: 26
                anchors.rightMargin: 10
                verticalAlignment: TextInput.AlignVCenter
                clip: true
                maximumLength: 40
                color: Theme.c.ink
                selectionColor: Theme.c.accentSoft
                selectedTextColor: Theme.c.ink
                font.family: Theme.ui
                font.pixelSize: Theme.size.small
                onTextChanged: root.query = text
                Keys.onEscapePressed: event => { // the first Esc clears the search, the next one closes
                    event.accepted = !!text;
                    text = "";
                }
                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: !find.text && !find.activeFocus
                    text: "Find a skin…"
                    color: Theme.c.inkFaint
                    font.pixelSize: Theme.size.small
                }
            }
        }
        OwnedFilter {
            id: which
            tab: "collection"
            labels: ["All", "Won", "Not won"]
        }
        Item { Layout.fillWidth: true }
        Repeater {
            model: [{ id: "", name: "Tin order" }, { id: "rarity", name: "Rarest" }, { id: "new", name: "Newest" }, { id: "name", name: "A–Z" }, { id: "most", name: "Most drawn" }]
            Chip {
                required property var modelData
                text: modelData.name
                dot: ""
                count: ""
                on: root.sort === modelData.id
                onClicked: root.sort = modelData.id
            }
        }
    }

    // ---- the shelves ----
    GridView {
        id: grid
        Layout.fillWidth: true
        Layout.fillHeight: true
        cellWidth: Math.floor(width / 8)
        cellHeight: 56
        clip: true
        layer.enabled: true // drawn into its own texture, cut at its edges: the clip alone let cats' ears run on over the filters
        boundsBehavior: Flickable.StopAtBounds
        model: root.ids
        cacheBuffer: 120

        delegate: Tap {
            id: cell
            required property string modelData
            readonly property var skin: S.byId[modelData]
            readonly property bool won: Svc.Wardrobe.has(modelData)
            width: grid.cellWidth
            height: grid.cellHeight
            onClicked: root.sel = modelData

            Rectangle {
                anchors.fill: parent
                anchors.margins: 2
                z: -2
                radius: Theme.radius
                color: root.sel === cell.modelData ? Theme.c.raised : "transparent"
                border.width: Svc.Wardrobe.equipped === cell.modelData ? 1.5 : 0
                border.color: Theme.c.accent
            }
            Rectangle {
                x: 7
                y: 7
                width: 6
                height: 6
                radius: Theme.r(3)
                color: S.tierOf[cell.skin.tier].c
                opacity: cell.won ? 1 : 0.45
            }
            MIcon { // on the wishlist (never won, so never with the shiny mark)
                x: cell.width - 16
                y: 4
                visible: Svc.Wardrobe.wish.includes(cell.modelData)
                icon: "star"
                size: 12
                fill: 1
                color: Theme.c.accent
            }
            MIcon { // a shiny one is in the collection
                x: cell.width - 16
                y: 4
                visible: Svc.Wardrobe.hasShiny(cell.modelData)
                icon: "auto_awesome"
                size: 12
                fill: 1
                color: Theme.c.accent
            }
            Txt { // drawn more than once, by the tier dot
                x: 17
                y: 10 - height / 2
                visible: (Svc.Wardrobe.owned[cell.modelData] ?? 0) > 1
                text: `×${Svc.Wardrobe.owned[cell.modelData] ?? 0}`
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                font.features: { "tnum": 1 }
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
        Txt {
            anchors.centerIn: parent
            visible: grid.count === 0
            text: root.query.trim() ? `No skin called “${root.query.trim()}” yet` : root.wishes ? `No wishes yet · pick a skin you don't have and press Wish` : root.shinyOnly ? "No shiny ones here yet · one in 256 tins" : "Nothing here"
            color: Theme.c.inkSoft
        }
    }
}
