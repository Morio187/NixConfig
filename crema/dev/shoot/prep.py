# dev-only: fresh /tmp/crema-dev with a probe in each window that saves its content every 1.5 s
import os, re, shutil
DEV = os.environ.get("DEV", "/tmp/crema-dev")  # shoot.sh runs the shell from here
shutil.rmtree(DEV, ignore_errors=True)
shutil.copytree(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), DEV)
files = {"bar": "modules/bar/Bar.qml", "launcher": "modules/launcher/Launcher.qml", "office": "modules/control/ControlCentre.qml",
         "club": "modules/club/CafeClub.qml", "notif": "modules/notifs/Notifications.qml", "rail": "modules/rail/Rail.qml",
         "settings": "modules/settings/Settings.qml", "guide": "modules/guide/HouseGuide.qml", "session": "modules/session/Session.qml#2",
         "cheat": "modules/control/CheatCard.qml", "dash": "modules/desktop/Dashboard.qml", "tables": "modules/tables/Tables.qml",
         "barista": "modules/barista/AskPanel.qml", "house": "modules/barista/HousePanel.qml", "pad": "modules/desktop/OrderPad.qml",
         "catplace": "modules/catplace/CatPlace.qml", "counter": "modules/counter/CounterPlace.qml", "lock": "modules/lock/Lock.qml",
         "osd": "modules/osd/Osd.qml", "selector": "modules/selector/ThemeSelector.qml"}
T = open(__file__.rsplit("/", 1)[0] + "/" + os.environ.get("PROBE", "probe.qml")).read().strip()  # PROBE=filmprobe.qml: frames every 33 ms
for name, f in files.items():
    f, _, nth = f.partition("#")  # "#2": the file's second window gets the probe (Session's first is the closing veil)
    p = DEV + "/" + f; s = open(p).read()
    m = list(re.finditer(r"^(\s*)(PanelWindow|FloatingWindow) \{\n", s, re.M))[int(nth or 1) - 1]
    extra = ("\n" + m.group(1) + "    " + open(__file__.rsplit("/", 1)[0] + "/overflow.qml").read().strip().replace("NAME", name)) if os.environ.get("SPILL") else ""
    s = s[:m.end()] + m.group(1) + "    " + T.replace("NAME", name) + extra + "\n" + s[m.end():]  # SPILL=1: log what runs past the window
    open(p, "w").write(s)

# FAKE_RAIL=1: the Alt+Tab rail gets four made-up windows (no Hyprland in the headless copy) and opens 6 s in
if os.environ.get("FAKE_RAIL"):
    p = DEV + "/modules/rail/Rail.qml"; s = open(p).read()
    fake = "[" + ", ".join("{ title: %r, activated: %s, wayland: null, lastIpcObject: { class: %r, title: %r, size: [1600, 1000], focusHistoryID: %d } }"
                          % (t, "true" if i == 0 else "false", c, t, i) for i, (c, t) in enumerate(
        [("firefox", "Mozilla Firefox"), ("org.kde.dolphin", "Home — Dolphin"), ("com.anthropic.Claude", "Claude"), ("kitty", "~ — kitty")])) + "]"
    s = s.replace("readonly property var windows: Hyprland.toplevels.values.filter(t => t.workspace && t.workspace === Hyprland.focusedWorkspace)",
                  "readonly property var windows: " + fake.replace("'", '"'))
    s = s.replace("interval: root.touch ? 6000 : 4000", "interval: 600000")
    s = s.replace("    function show(on: bool): void {", "    Timer { interval: 6000; running: true; onTriggered: root.show(true) }\n    function show(on: bool): void {", 1)
    open(p, "w").write(s)

