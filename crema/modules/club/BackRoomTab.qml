import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.bar
import qs.modules.control
import "../../services/Club.js" as C
import "../bar/ToyArt.js" as A

// The back room: fishing off the counter once an hour, the visitors who keep coming back, props for the
// bar beside the cat, and a star for starting over from level 30.
ColumnLayout {
    id: root

    property real now: Date.now()
    property string fish: "idle" // idle, wait (line out), bite (press now), then the line's result text
    property string said: "" // the last Put out all / Put away all, for 4 s
    function tell(s: string): void {
        said = s;
        forget.restart();
    }
    Timer {
        id: forget
        interval: 4000
        onTriggered: root.said = ""
    }
    readonly property int wait: Math.max(0, Math.ceil((Svc.Club.fishAt + 3600000 - now) / 60000)) // minutes to the next cast

    spacing: Theme.gap

    Timer {
        running: true
        interval: 1000
        repeat: true
        onTriggered: root.now = Date.now()
    }
    Timer { // the bite, 3 to 8 s after the cast
        id: bite
        onTriggered: {
            root.fish = "bite";
            away.start();
        }
    }
    Timer { // 1.5 s to reel it in
        id: away
        interval: 1500
        onTriggered: root.fish = "It got away"
    }

    PageHeader {
        title: "Back room"
        backable: false
    }

    Heading { text: "FISHING" }
    PageRow {
        icon: "phishing"
        title: root.fish === "wait" ? "Line out…" : root.fish === "bite" ? "A bite!" : root.fish === "idle" ? "Fishing" : root.fish
        sub: root.fish === "bite" ? "Reel in, quick" : root.wait ? `The next cast in ${root.wait} min` : `A cast an hour · 5 to 40 ${Theme.moneyMany}, now and then a tin`
        cursorShape: Qt.ArrowCursor
        ClubButton {
            text: root.fish === "bite" ? "Reel in" : "Cast"
            primary: true
            enabled: root.fish === "bite" || (root.fish !== "wait" && !root.wait)
            onClicked: {
                if (root.fish === "bite") {
                    away.stop();
                    const r = Svc.Club.reel();
                    root.fish = r.tin ? "A café tin, on the line" : `${r.beans} ${Theme.moneyMany}`;
                } else if (Svc.Club.cast()) {
                    root.fish = "wait";
                    bite.interval = 3000 + Math.random() * 5000;
                    bite.start();
                }
            }
        }
    }

    Heading { text: "REGULARS" }
    Repeater {
        model: C.visitors
        PageRow {
            required property var modelData
            readonly property int n: Svc.Club.regulars[modelData.id] ?? 0
            icon: modelData.icon
            title: modelData.name[0].toUpperCase() + modelData.name.slice(1)
            sub: `${n} visits · ` + (C.hearts(n) < 5 ? `a heart and ${50 * (C.hearts(n) + 1)} ${Theme.moneyMany} at ${10 * (C.hearts(n) + 1)}` : "a regular through and through")
            cursorShape: Qt.ArrowCursor
            Txt {
                text: "♥".repeat(C.hearts(n)) + "♡".repeat(5 - C.hearts(n))
                color: Theme.c.cherry
            }
        }
    }

    Heading { text: "BAR FURNITURE" }
    OwnedFilter {
        id: which
        tab: "backroom"
    }
    PageRow {
        id: batch
        readonly property int more: C.placeAll(Svc.Club.shelf, Svc.Club.furniture).ids.length - Svc.Club.shelf.length
        readonly property int back: Svc.Club.furniture.length - Svc.Club.shelf.length
        icon: "shelves"
        title: `${Svc.Club.shelf.length} of ${C.spots} out`
        sub: root.said || (more ? `${more} more fit${more === 1 ? "s" : ""} on the rim` : !Svc.Club.furniture.length ? "Nothing bought yet" : !back ? "Everything you own is out" : "Nothing in the back fits on the rim")
            + (!root.said && !Svc.Club.shelf.length ? " · nothing out to put away" : "")
        cursorShape: Qt.ArrowCursor
        ClubButton {
            text: "Put out all"
            enabled: batch.more > 0
            onClicked: {
                const skipped = Svc.Club.placeAll();
                root.tell(skipped ? `${skipped} did not fit on the rim` : "All out");
            }
        }
        ClubButton {
            text: "Put away all"
            enabled: Svc.Club.shelf.length > 0
            onClicked: {
                Svc.Club.putAwayAll();
                root.tell("All in the back");
            }
        }
    }
    Repeater {
        model: C.furniture.filter(f => which.matches(Svc.Club.furniture.includes(f.id)))
        PageRow {
            id: row
            required property var modelData
            readonly property bool own: Svc.Club.furniture.includes(modelData.id)
            readonly property bool out: Svc.Club.shelf.includes(modelData.id)
            readonly property bool room: out || Svc.Club.fits(modelData.id)
            icon: ""
            title: modelData.name
            sub: (own ? (out ? "Beside the cat" : room ? "In the back" : "In the back · no room on the rim") : `${modelData.price} ${Theme.moneyMany}`) + (modelData.m ? ` · cat move “${modelData.m}”` : "")
            cursorShape: Qt.ArrowCursor
            PropShape { // the piece itself in the row's icon slot
                readonly property var icon: A.art(kind).icon // a wide piece's own cut for the slot
                readonly property var b: icon?.box ?? A.art(kind).box
                parent: row
                kind: row.modelData.id
                pose: icon?.pose ?? null
                scale: 26 / Math.max(b[2] - b[0], b[3] - b[1])
                transformOrigin: Item.TopLeft
                x: 17 - (b[0] + b[2]) / 2 * scale
                y: row.height / 2 - (b[1] + b[3]) / 2 * scale
            }
            ClubButton {
                text: !row.own ? "Buy" : row.out ? "Put away" : "Put out"
                primary: !row.own
                enabled: row.own ? row.room : Svc.Wardrobe.beans >= row.modelData.price
                onClicked: row.own ? Svc.Club.place(row.modelData.id) : Svc.Club.buyFurniture(row.modelData.id)
            }
        }
    }

    Heading { text: "PRESTIGE" }
    PageRow {
        icon: "star"
        title: Svc.Club.stars ? "★".repeat(Svc.Club.stars) : "No stars yet"
        sub: Svc.Club.level >= C.PRESTIGE ? `Back to level 1 for a star and 1,000 ${Theme.moneyMany} · skins and ${Theme.moneyMany} stay` : `From level ${C.PRESTIGE} · you're on ${Svc.Club.level}`
        cursorShape: Qt.ArrowCursor
        ClubButton {
            text: "Start over"
            enabled: Svc.Club.level >= C.PRESTIGE
            onClicked: Svc.Club.prestigeUp()
        }
    }
}
