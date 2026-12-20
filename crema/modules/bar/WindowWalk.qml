import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import "CatMoves.js" as M

// Now and then (every 20–40 min) the cat hops down off the bar and walks along the tops of the windows
// on the workspace showing, leaping from one to the next, sits at the last to peer down, then runs back.
// With a second screen, one trip in three goes there: it runs along the bar off this screen's end, in over
// the other's, round the window tops there, and back the same way.
// A second cat in a click-through overlay does it while the bar's own is hidden; both rest at the same
// spot, so the swap is unseen. Only the cat itself takes clicks: stroke it out there and its pets count.
// It only reads where the windows are, never moves one; any change to them sends it straight home.
// Never while locked, in game mode or over a fullscreen window. CREMA_WALK=30 sends it every 30 s, for testing
// (over to the other screen each time, if there is one).
Scope {
    id: root

    required property var screen
    required property Item barCat
    property bool out: false
    property bool cut: false // already sent home
    property point origin // where the bar's cat has its 0, 0: the trip starts and ends there
    // a trip to the other screen: that screen, where the cat stands in over there, and the bx just past this
    // screen's left end and that one's right end
    property var there: null
    property real entry: 0
    property real off: 0
    property real edge: 0

    function start(): void {
        if (barCat.busy || barCat.petting || !barCat.alive) {
            walk.interval = 30000;
            return;
        }
        Hyprland.refreshToplevels(); // geometry lands in lastIpcObject ~2 ms later
        planner.restart();
    }
    // the window tops on a monitor's workspace showing, in the cat's own bx/by from o (drawn k times bigger, like
    // the bar's cat): in from the rounded corners, its rim at the window's top edge
    function tops(mon: var, o: point): var {
        const ws = mon?.activeWorkspace;
        if (!ws || ws.hasFullscreen)
            return [];
        const rects = Hyprland.toplevels.values.filter(t => t.workspace?.id === ws.id && t.lastIpcObject?.at !== undefined)
            .map(t => t.lastIpcObject).filter(i => !i.hidden && !(i.fullscreen > 0))
            .map(i => ({ x: i.at[0] - mon.x, y: i.at[1] - mon.y, w: i.size[0], h: i.size[1] }));
        // shortcut: a top whose middle lies inside another window counts as covered; z-order is not checked
        const under = (x, y, r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
        const k = cat.k;
        return rects.filter(r => r.w >= 120 && !rects.some(o => o !== r && under(r.x + r.w / 2, r.y + 2, o)))
            .map(r => ({ a: (r.x - o.x + 18) / k, b: (r.x + r.w - o.x - 18) / k - cat.width, y: (r.y - o.y) / k - 11 }))
            .filter(g => g.b - g.a >= 40);
    }
    function plan(): void {
        const mon = Hyprland.monitorFor(screen), ws = mon?.activeWorkspace;
        if (!ws || ws.hasFullscreen || barCat.busy || barCat.petting)
            return;
        origin = barCat.mapToItem(null, 0, 0);
        // shortcut: takes the other screen to sit left of this one (hyprland.lua puts it there); mirror the ends if one ever sits right
        const other = Quickshell.screens.find(s => s !== screen);
        let steps = [];
        if (other && Math.random() < (walk.test ? 1 : 1 / 3)) {
            entry = other.width - cat.width * cat.k - 14;
            off = -origin.x / cat.k - cat.width - 2;
            edge = (other.width - entry) / cat.k + 2;
            there = other;
            steps = M.visit(tops(Hyprland.monitorFor(other), Qt.point(entry, origin.y)), off, edge);
        }
        if (!steps.length)
            steps = M.roam(tops(mon, origin));
        if (!steps.length)
            return;
        cat.over = false;
        cut = false;
        out = true;
        cat.play({ s: steps });
    }
    function home(): void {
        if (!out || cut)
            return;
        cut = true;
        const s = M.roamHome(cat.bx, cat.by).concat(cat.over ? M.leave(off, edge) : []);
        if (cat.petting)
            cat.paused = s;
        else
            cat.play({ s });
    }

    Timer {
        id: walk
        readonly property int test: parseInt(Quickshell.env("CREMA_WALK") ?? "") || 0
        running: root.barCat.club && !root.out && !Svc.State.locked && Live.mode !== "game"
        interval: test ? test * 1000 : (20 + Math.random() * 20) * 60000
        onTriggered: {
            interval = test ? test * 1000 : (20 + Math.random() * 20) * 60000;
            root.start();
        }
    }
    Timer {
        id: planner
        interval: 300
        onTriggered: root.plan()
    }
    Connections {
        target: Hyprland
        enabled: root.out
        function onRawEvent(event: HyprlandEvent): void {
            if (["openwindow", "closewindow", "movewindow", "movewindowv2", "changefloatingmode", "fullscreen", "workspace", "workspacev2"].includes(event.name))
                root.home();
        }
    }
    Connections {
        target: Live
        function onModeChanged(): void {
            if (Live.mode === "game")
                root.home();
        }
    }

    PanelWindow {
        screen: cat.over ? root.there : root.screen
        visible: root.out
        anchors { top: true; bottom: true; left: true; right: true }
        exclusionMode: ExclusionMode.Ignore
        color: "transparent"
        WlrLayershell.namespace: "crema-walk"
        WlrLayershell.layer: WlrLayer.Overlay
        // only the cat itself, wherever it is, takes the pointer
        mask: Region {
            x: cat.x + cat.bx * cat.k
            y: cat.y + cat.by * cat.k
            width: cat.width * cat.k
            height: cat.height * cat.k
        }

        CafeCat {
            id: cat
            readonly property real k: root.barCat.k
            property bool over: false // on the other screen (M.visit)
            x: over ? root.entry : root.origin.x
            y: root.origin.y
            scale: k
            transformOrigin: Item.TopLeft // home is where the bar's cat has its 0, 0
            club: true
            alive: root.out
            fx: root.out // its window is unmapped between walks, but its loops would still run
            roaming: root.out
            onBusyChanged: if (!busy && root.out) root.out = false
        }
    }
}
