# dev-only: fresh /tmp/crema-dev with a probe in each window that saves its content every 1.5 s
import re, shutil
shutil.rmtree("/tmp/crema-dev", ignore_errors=True)
shutil.copytree("/home/lk/NixConfig/crema", "/tmp/crema-dev")
files = {"bar": "modules/bar/Bar.qml", "launcher": "modules/launcher/Launcher.qml", "office": "modules/control/ControlCentre.qml",
         "club": "modules/club/CafeClub.qml", "notif": "modules/notifs/Notifications.qml", "rail": "modules/rail/Rail.qml",
         "settings": "modules/settings/Settings.qml", "guide": "modules/guide/HouseGuide.qml", "session": "modules/session/Session.qml",
         "cheat": "modules/control/CheatCard.qml", "dash": "modules/desktop/Dashboard.qml", "tables": "modules/tables/Tables.qml",
         "barista": "modules/barista/AskPanel.qml", "house": "modules/barista/HousePanel.qml", "pad": "modules/desktop/OrderPad.qml",
         "catplace": "modules/catplace/CatPlace.qml", "counter": "modules/counter/CounterPlace.qml", "lock": "modules/lock/Lock.qml",
         "osd": "modules/osd/Osd.qml"}
T = open(__file__.rsplit("/", 1)[0] + "/probe.qml").read().strip()
for name, f in files.items():
    p = "/tmp/crema-dev/" + f; s = open(p).read()
    m = re.search(r"^(\s*)(PanelWindow|FloatingWindow) \{\n", s, re.M)
    s = s[:m.end()] + m.group(1) + "    " + T.replace("NAME", name) + "\n" + s[m.end():]
    open(p, "w").write(s)
