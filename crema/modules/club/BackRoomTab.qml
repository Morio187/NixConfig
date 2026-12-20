import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import "../../services/Club.js" as C

// The back room: fishing off the counter once an hour, the visitors who keep coming back, props for the
// bar beside the cat, and a star for starting over from level 30.
ColumnLayout {
    id: root

    property real now: Date.now()
    property string fish: "idle" // idle, wait (line out), bite (press now), then the line's result text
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
        sub: root.fish === "bite" ? "Reel in, quick" : root.wait ? `The next cast in ${root.wait} min` : "A cast an hour · 5 to 40 beans, now and then a tin"
        cursorShape: Qt.ArrowCursor
        ClubButton {
            text: root.fish === "bite" ? "Reel in" : "Cast"
            primary: true
            enabled: root.fish === "bite" || (root.fish !== "wait" && !root.wait)
            onClicked: {
                if (root.fish === "bite") {
                    away.stop();
                    const r = Svc.Club.reel();
                    root.fish = r.tin ? "A café tin, on the line" : `${r.beans} beans`;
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
            sub: `${n} visits · ` + (C.hearts(n) < 5 ? `a heart and ${50 * (C.hearts(n) + 1)} beans at ${10 * (C.hearts(n) + 1)}` : "a regular through and through")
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
    Repeater {
        model: C.furniture.filter(f => which.matches(Svc.Club.furniture.includes(f.id)))
        PageRow {
            id: row
            required property var modelData
            readonly property bool own: Svc.Club.furniture.includes(modelData.id)
            readonly property bool out: Svc.Club.shelf.includes(modelData.id)
            readonly property bool room: out || Svc.Club.fits(modelData.id)
            icon: "chair"
            title: modelData.name
            sub: (own ? (out ? "Beside the cat" : room ? "In the back" : "In the back · no room on the rim") : `${modelData.price} beans`) + (modelData.m ? ` · cat move “${modelData.m}”` : "")
            cursorShape: Qt.ArrowCursor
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
        sub: Svc.Club.level >= C.PRESTIGE ? "Back to level 1 for a star and 1,000 beans · skins and beans stay" : `From level ${C.PRESTIGE} · you're on ${Svc.Club.level}`
        cursorShape: Qt.ArrowCursor
        ClubButton {
            text: "Start over"
            enabled: Svc.Club.level >= C.PRESTIGE
            onClicked: Svc.Club.prestigeUp()
        }
    }
}
