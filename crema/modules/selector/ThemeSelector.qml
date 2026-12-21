import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import "../../theme/Themes.js" as Themes
import "../../theme/glyphs/Glyphs.js" as Glyphs

// The theme selector (Super+Y, "Café themes" in the launcher): a shelf of looks slides up from the bottom of the screen,
// one card each with its wallpaper, its emblem, its name and its colours. Resting on a card (pointer or arrow keys)
// tries the look on: the whole shell wears it (Theme.preview) while the saved theme, the wallpaper and the cursor wait.
// Enter or a click keeps it (the wallpaper follows then); Esc or a click outside puts the old look back. Looks not
// bought yet stand at the end with their price, as on the club's Themes page, and can only be looked at there.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "selector"
    property real p: 0
    property string was: "" // the look worn when the shelf opened, put back on Esc
    property var previews: ({}) // Workshop id -> its preview file (jpg, gif or png), listed once per opening
    Process {
        id: list_previews
        command: ["sh", "-c", 'cd "$1" 2>/dev/null && ls -1 */preview.*', "sh", Svc.Wall.workshop]
        stdout: StdioCollector {
            onStreamFinished: {
                const m = {};
                for (const l of text.split("\n")) {
                    const [id, f] = l.split("/");
                    if (id && f && !(id in m))
                        m[id] = Svc.Wall.workshop + "/" + l;
                }
                root.previews = m;
            }
        }
    }
    readonly property var house: ({ id: "", name: "House roast", price: 0 })
    readonly property var looks: [house].concat(Themes.list).map(t => Object.assign({ owned: t.id === "" || Svc.Club.themes.includes(t.id) }, t))
        .sort((a, b) => (b.owned - a.owned))

    property string note: "" // why Enter didn't wear the card, for a few seconds
    Timer { id: noteTimer; interval: 3500; onTriggered: root.note = "" }
    function say(s: string): void {
        note = s;
        noteTimer.restart();
    }
    function keep(i: int): void {
        const t = looks[i];
        if (!t)
            return;
        if (!t.owned) { // Enter buys it (the user), then wears it
            const short = t.price - Svc.Wardrobe.beans;
            if (t.renown)
                return say(`${t.name} is earned in the club, not sold`);
            if (short > 0)
                return say(`${t.name}: ${Math.ceil(short)} ${Theme.moneyMany} short`);
            Svc.Club.buyTheme(t.id); // pays and wears it
            Svc.State.close();
            return;
        }
        Theme.preview = null;
        if (Svc.Prefs.cafeTheme !== t.id)
            Svc.Prefs.set("cafeTheme", t.id);
        Svc.State.close();
    }
    function back(): void {
        Theme.preview = null;
        if (open)
            Svc.State.close();
    }
    onOpenChanged: {
        if (open) {
            list_previews.running = true;
            was = Svc.Prefs.cafeTheme;
            const i = Math.max(0, looks.findIndex(t => t.id === was));
            list.currentIndex = i;
            Qt.callLater(() => list.positionViewAtIndex(i, ListView.Center)); // after the shelf has laid its cards out
        } else {
            Theme.preview = null; // closed some other way (another panel, a shortcut): nothing is kept by accident
        }
        slide.to = open ? 1 : 0;
        slide.restart();
    }
    Anim { id: slide; target: root; property: "p"; duration: Theme.anim.normal }
    Connections {
        target: Svc.State
        function onThemeStep(n: int): void {
            if (root.open)
                list.currentIndex = Math.max(0, Math.min(root.looks.length - 1, list.currentIndex + n));
        }
    }

    PanelWindow {
        visible: root.open || root.p > 0
        anchors { top: true; bottom: true; left: true; right: true }
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.namespace: "crema-selector"
        WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
        color: "transparent"

        MouseArea { // a click outside the shelf puts the old look back
            anchors.fill: parent
            onClicked: root.back()
        }

        Glass {
            id: shelf
            strong: true
            x: 16
            width: parent.width - 32
            height: Math.round(parent.height * 0.3)
            y: parent.height - (height + 16) * root.p
            opacity: root.p
            transform: Arrive { p: root.p; w: shelf.width; h: shelf.height }

            MouseArea { anchors.fill: parent } // clicks on the shelf stay on it

            Txt {
                x: Theme.pad + 4
                y: Theme.pad
                display: true
                text: "Café themes"
                font.pixelSize: Theme.size.title
            }
            Txt {
                anchors.right: parent.right
                anchors.rightMargin: Theme.pad + 4
                y: Theme.pad + 4
                text: root.note || "← → choose · Enter wears it (buys it first if needed) · Esc closes"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }

            ListView {
                id: list
                x: Theme.pad
                y: Theme.pad + 34
                width: parent.width - 2 * Theme.pad
                height: parent.height - y - Theme.pad
                orientation: ListView.Horizontal
                interactive: false // keys only (the user): ← → move, Enter keeps, Esc puts it back
                keyNavigationEnabled: true // it follows `interactive` unless set, and would turn the arrows off too
                spacing: Theme.gap
                clip: true
                focus: root.open
                highlightMoveDuration: Theme.anim.fast
                preferredHighlightBegin: width / 2 - 100
                preferredHighlightEnd: width / 2 + 100
                highlightRangeMode: ListView.StrictlyEnforceRange // the worn card sits centred over the marker even at the shelf's ends (ApplyRange left the first card at the left border)
                model: root.looks
                // no try-on while browsing (the user): the look changes only on Enter
                Keys.onReturnPressed: root.keep(currentIndex)
                Keys.onEnterPressed: root.keep(currentIndex)
                Keys.onEscapePressed: root.back()

                delegate: SelectorCard {
                    required property var modelData
                    required property int index
                    look: modelData
                    previews: root.previews
                    height: list.height
                    current: ListView.isCurrentItem
                    worn: (root.was || "") === modelData.id
                    hoverEnabled: false // the mouse does nothing here; the cards are not buttons
                    acceptedButtons: Qt.NoButton
                    onChosen: root.keep(index) // Enter on the focused card (Tap turns Return into a click); no mouse buttons reach it
                    cursorShape: Qt.ArrowCursor
                }
            }
        }
    }
}
