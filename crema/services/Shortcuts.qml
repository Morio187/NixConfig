import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import qs.theme
// Qualified: the implicit same-folder State loses to QtQuick's State type.
import qs.services as Svc

// Hyprland keybinds call `global caelestia:<name>`; keep those names so binds keep working.
// Under CREMA_DEV=1 the appid is "crema-dev" so a test instance does not steal them.
Scope {
    id: root

    readonly property string appid: Quickshell.env("CREMA_DEV") ? "crema-dev" : "caelestia"
    property bool launcherInterrupted: false

    component Key: GlobalShortcut {
        appid: root.appid
    }

    Key {
        name: "launcher"
        description: "Toggle launcher (on release)"
        onPressed: root.launcherInterrupted = false
        onReleased: {
            if (!root.launcherInterrupted)
                Svc.State.toggle("launcher");
            root.launcherInterrupted = false;
        }
    }
    Key {
        name: "launcherInterrupt"
        description: "Cancel the launcher toggle"
        onPressed: root.launcherInterrupted = true
    }
    Key { name: "session"; description: "Power menu"; onPressed: Svc.State.toggle("session") }
    Key { name: "sidebar"; description: "Control centre"; onPressed: Svc.State.toggle("control") }
    Key { name: "showall"; description: "Control centre"; onPressed: Svc.State.toggle("control") }
    Key { name: "clearNotifs"; description: "Clear notifications"; onPressed: Notifs.clear() }
    Key { name: "lock"; description: "Lock"; onPressed: Svc.State.lock() }
    Key { name: "cheat"; description: "Keyboard shortcuts card"; onPressed: Svc.State.toggle("cheat") }
    Key { name: "brightnessUp"; description: "Brightness up"; onPressed: Brightness.adjust(0.05) }
    Key { name: "brightnessDown"; description: "Brightness down"; onPressed: Brightness.adjust(-0.05) }
    Key { name: "mediaToggle"; description: "Play/pause"; onPressed: Players.toggle() }
    Key { name: "mediaNext"; description: "Next track"; onPressed: Players.next() }
    Key { name: "mediaPrev"; description: "Previous track"; onPressed: Players.previous() }
    Key { name: "mediaStop"; description: "Stop"; onPressed: Players.stop() }
    Key { name: "capsLock"; description: "Caps Lock was pressed (OSD)"; onPressed: Keyboard.lockPressed("caps") }
    Key { name: "numLock"; description: "Num Lock was pressed (OSD)"; onPressed: Keyboard.lockPressed("num") }
    Key { name: "screenshot"; description: "Region screenshot"; onPressed: Capture.screenshot() }
    Key { name: "screenshotFreeze"; description: "Region screenshot"; onPressed: Capture.screenshot() }
    Key { name: "taste"; description: "Pick a colour"; onPressed: Capture.pick() }
    Key { name: "read"; description: "Copy text or a QR code from an area"; onPressed: Capture.read() }
    Key { name: "scrollshot"; description: "Scrolling screenshot (again to finish)"; onPressed: Capture.scrollshot() }
    Key { name: "rail"; description: "Show the window rail (Alt+Tab)"; onPressed: Svc.State.rail(true) }
    Key { name: "railEnd"; description: "Hide the window rail (Alt released)"; onPressed: Svc.State.rail(false) }
    Key { name: "barista"; description: "Ask the barista (Claude)"; onPressed: Svc.State.toggle("barista") }
    Key { name: "house"; description: "Chat with the house blend (local model, Copilot key)"; onPressed: Svc.State.toggle("house") }
    Key { name: "explain"; description: "Explain the selected text"; onPressed: Svc.Barista.explain() }
    Key { name: "show"; description: "Show the barista an area of the screen"; onPressed: Svc.Barista.show() }
    Key { name: "remix"; description: "Rewrite the selected text"; onPressed: Svc.Barista.remix() }
    Key { name: "bigger"; description: "Big order: everything bigger"; onPressed: Svc.Prefs.stepScale(true) }
    Key { name: "smaller"; description: "Big order: everything smaller"; onPressed: Svc.Prefs.stepScale(false) }
    Key { name: "tabletOn"; description: "The 2-in-1 folded into a tablet"; onPressed: Svc.Tablet.set(true) }
    Key { name: "tabletOff"; description: "The 2-in-1 unfolded"; onPressed: Svc.Tablet.set(false) }
    Key { name: "pad"; description: "Order pad (the pen's button, in tablet mode)"; onPressed: if (Svc.Tablet.on) Svc.State.toggle("pad") }
    Key { name: "tables"; description: "Workspace overview (café floor)"; onPressed: Svc.State.toggle("tables") }
    Key { name: "ruler"; description: "Screen ruler"; onPressed: Svc.State.toggle("ruler") }
    Key { name: "dictate"; description: "Dictate: press, speak, press again to type it"; onPressed: Svc.Whisper.dictate() }
    Key { name: "captions"; description: "Live captions"; onPressed: Svc.Whisper.captionsToggle() }
    Key { name: "dash"; description: "Dashboard"; onPressed: Svc.State.toggle("dash") }
    Key { name: "cat"; description: "The cat's place (play with the cat)"; onPressed: Svc.State.catPlace = !Svc.State.catPlace }
    Key { name: "guide"; description: "House guide (every feature)"; onPressed: Svc.State.guide ? Svc.State.guide = false : Svc.State.showGuide("") }
    Key { name: "club"; description: "Café club"; onPressed: Svc.State.club ? Svc.State.club = false : Svc.State.showClub("") }
    Key { name: "themes"; description: "Theme selector"; onPressed: Svc.State.toggle("selector") }
    Key { name: "settings"; description: "Settings"; onPressed: Svc.State.settings ? Svc.State.settings = false : Svc.State.showSettings("") }

    // The launcher opened on one of its menus
    Key { name: "clips"; description: "Clipboard history"; onPressed: root.sign(";") }
    Key { name: "files"; description: "Find a file"; onPressed: root.sign("/") }
    Key { name: "walls"; description: "Wallpapers"; onPressed: root.sign("#") }
    Key { name: "nixShelf"; description: "Search nixpkgs"; onPressed: root.sign("+") }
    Key { name: "tickets"; description: "Search the tickets"; onPressed: root.sign("@") }
    // The control centre opened on one of its pages
    Key { name: "wifi"; description: "Wi-Fi networks"; onPressed: Svc.State.show("control", "wifi") }
    Key { name: "bt"; description: "Bluetooth devices"; onPressed: Svc.State.show("control", "bt") }
    Key { name: "sound"; description: "Sound settings"; onPressed: Svc.State.show("control", "sound") }
    Key { name: "calendar"; description: "Calendar"; onPressed: Svc.State.show("control", "calendar") }
    Key { name: "programs"; description: "Programs and memory"; onPressed: Svc.State.show("control", "orders") }
    Key { name: "grounds"; description: "Disk space and generations"; onPressed: Svc.State.show("control", "grounds") }
    Key { name: "battery"; description: "Battery"; onPressed: Svc.State.show("control", "battery") }
    Key { name: "office"; description: "Back office (settings)"; onPressed: Svc.State.show("control", "office") }
    // Switches
    Key { name: "dnd"; description: "Do not disturb"; onPressed: Notifs.dnd = !Notifs.dnd }
    Key { name: "caffeine"; description: "Keep awake (Double shot)"; onPressed: Svc.State.caffeine = !Svc.State.caffeine }
    Key { name: "theme"; description: "Latte or espresso"; onPressed: Theme.toggle() }
    Key { name: "work"; description: "Work mode"; onPressed: Live.setMode(Live.mode === "work" ? "" : "work") }
    Key { name: "game"; description: "Game mode"; onPressed: Live.setMode(Live.mode === "game" ? "" : "game") }

    // Open the launcher with a menu sign typed; asked again while it is open, it closes.
    function sign(s: string): void {
        if (Svc.State.open === "launcher")
            return Svc.State.close();
        Svc.State.sign = s;
        Svc.State.open = "launcher";
    }

    // `qs -p <crema> ipc call crema <fn> [args]` for scripts and testing.
    IpcHandler {
        target: "crema"

        function toggle(name: string): void {
            Svc.State.toggle(name);
        }
        // the launcher opened on a menu sign ("> " windows, "; " clips, "/ " files …), as typing it would
        function sign(s: string): void {
            root.sign(s);
        }
        // the theme selector's pick moves by n (± 1), trying that look on, as the arrow keys do
        function themeStep(n: int): void {
            Svc.State.themeStep(n);
        }
        function page(name: string, pg: string): void {
            Svc.State.show(name, pg);
        }
        function close(): void {
            Svc.State.close();
        }
        function settings(pane: string): void {
            Svc.State.showSettings(pane);
        }
        function club(tab: string): void {
            Svc.State.showClub(tab);
        }
        function guide(section: string): void {
            Svc.State.showGuide(section);
        }
        function cat(): void {
            Svc.State.catPlace = !Svc.State.catPlace;
        }
        function lock(): void {
            Svc.State.lock();
        }
        // a setting from a script: `pref lockAfter 900` (the value is JSON)
        function pref(key: string, value: string): void {
            Svc.Prefs.set(key, JSON.parse(value));
        }
        function theme(): void {
            Theme.toggle();
        }
        function scale(up: bool): void {
            Svc.Prefs.stepScale(up);
        }
        function remix(): void {
            Svc.Barista.remix();
        }
        function notify(summary: string, body: string): void {
            Notifs.fake(summary, body, "crema");
        }
    }
}
