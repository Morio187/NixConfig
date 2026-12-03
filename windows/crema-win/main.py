"""crema-win: the crema shell on Windows: the bar, launcher, control centre and OSD. The crema QML
(theme, components, most control-centre parts) runs unchanged under PySide6; this file stands in for
the Quickshell services they read: the app theme, GlazeWM workspaces and windows, the battery and the
network. hw.py adds sound, brightness and power, apps.py the launcher's menu, shell.py icons and keys,
radio.py Wi-Fi and Bluetooth, sound.py the sound page's devices and apps, media.py what is playing.

    pythonw windows/crema-win/main.py     # windows/install.ps1 -Part bar sets up the venv and autostart
"""
import ctypes, json, os, subprocess, sys, time, winreg
from ctypes import wintypes
from xml.sax.saxutils import escape

import psutil

from PySide6.QtCore import Property, QObject, QTimer, QUrl, Signal, Slot
from PySide6.QtGui import QDesktopServices, QGuiApplication
from PySide6.QtNetwork import QNetworkInformation
from PySide6.QtQml import QQmlApplicationEngine, qmlRegisterSingletonInstance, qmlRegisterType, qmlRegisterUncreatableType
from PySide6.QtWebSockets import QWebSocket
from winrt.windows.data.xml.dom import XmlDocument
from winrt.windows.ui.notifications import ToastNotification, ToastNotificationManager

from apps import NO_WINDOW, Apps
from capture import Capture, Frozen
from desk import Desk, logical, restore_taskbar
from hw import Hw
from media import Mpris, MprisPlayer
from models import ListValues
from radio import ENUMS, Blue, BtDevice, WifiNetwork, Wlan, Worker, enum_object
from shell import Icons, Keys, Shots
from sound import PwNode, PwNodeAudio, PwObjectTracker, Sound

HERE = os.path.dirname(os.path.abspath(__file__))
GLAZE = "ws://localhost:6123"  # GlazeWM's IPC server
PERSONALIZE = r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"
# a toast needs a registered app id: PowerShell's is on every Windows
TOAST_APP = r"{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe"


class SYSTEM_POWER_STATUS(ctypes.Structure):
    _fields_ = [("ACLineStatus", ctypes.c_ubyte), ("BatteryFlag", ctypes.c_ubyte), ("BatteryLifePercent", ctypes.c_ubyte),
                ("SystemStatusFlag", ctypes.c_ubyte), ("BatteryLifeTime", wintypes.DWORD), ("BatteryFullLifeTime", wintypes.DWORD)]


class ACCENT_POLICY(ctypes.Structure):
    _fields_ = [("AccentState", ctypes.c_int), ("AccentFlags", ctypes.c_int), ("GradientColor", ctypes.c_uint), ("AnimationId", ctypes.c_int)]


class WINCOMPATTRDATA(ctypes.Structure):
    _fields_ = [("Attribute", ctypes.c_int), ("Data", ctypes.c_void_p), ("SizeOfData", ctypes.c_size_t)]


def focused_title(node):
    """The title of the focused window under a GlazeWM container, or None."""
    for child in node.get("children", []):
        if child.get("type") == "window" and child.get("hasFocus"):
            return child.get("title", "")
        found = focused_title(child)
        if found is not None:
            return found
    return None


def has_windows(node):
    return any(c.get("type") == "window" or has_windows(c) for c in node.get("children", []))


def windows_in(node):
    for child in node.get("children", []):
        if child.get("type") == "window":
            yield child
        yield from windows_in(child)


EXES = {}  # window handle -> its program's path, for the launcher's icons


def exe_of(handle):
    if handle not in EXES:
        pid = wintypes.DWORD()
        ctypes.windll.user32.GetWindowThreadProcessId(wintypes.HWND(handle), ctypes.byref(pid))
        try:
            EXES[handle] = psutil.Process(pid.value).exe()
        except (psutil.Error, ValueError):
            EXES[handle] = ""
    return EXES[handle]


class Sys(QObject):
    changed = Signal()
    poured = Signal(dict)   # a window opened where it can be seen: where to pour, in Qt's coordinates
    drained = Signal(dict)  # a window closed: where it was

    def __init__(self):
        super().__init__()
        self._dark = False
        self._spaces, self._title, self._windows = [], "", []
        self._battery, self._charging, self._has_battery = 1.0, False, False
        self._online, self._wired = True, False
        self._rects = {}  # window id -> where it was last seen, if in sight: the drain needs it once the window is gone
        self._new = {}    # window id -> when it opened, until a query shows where it landed
        self._orders = []  # when an app was ordered from the launcher, until its window pours
        self._poured = set()  # windows that poured: only they drain

        # Windows' app theme: Auto Dark Mode flips it, the registry is the signal
        self._poll = QTimer(self, interval=1000, timeout=self._read_system)
        self._poll.start()

        if QNetworkInformation.loadDefaultBackend():
            self._net = QNetworkInformation.instance()
            self._net.reachabilityChanged.connect(self._read_network)
            self._net.transportMediumChanged.connect(self._read_network)
        self._read_system()

        # GlazeWM: subscribe to its events and re-read the workspaces on each; reconnect if it restarts
        self._ws = QWebSocket()
        self._ws.connected.connect(self._on_glaze)
        self._ws.textMessageReceived.connect(self._on_message)
        self._ws.disconnected.connect(lambda: QTimer.singleShot(2000, self._connect))
        self._connect()
        # titles change without an event (a browser tab, a terminal's cwd): look again every second
        self._titles = QTimer(self, interval=1000, timeout=self._query)
        self._titles.start()

    # ---- system ----
    def _read_system(self):
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, PERSONALIZE) as k:
            dark = winreg.QueryValueEx(k, "AppsUseLightTheme")[0] == 0
        s = SYSTEM_POWER_STATUS()
        ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(s))
        has = s.BatteryFlag not in (128, 255)  # no system battery / unknown
        level = min(s.BatteryLifePercent, 100) / 100 if s.BatteryLifePercent != 255 else 1.0
        state = (dark, has, level, s.ACLineStatus == 1 and has)
        if state != (self._dark, self._has_battery, self._battery, self._charging):
            self._dark, self._has_battery, self._battery, self._charging = state
            self.changed.emit()
        self._read_network()

    def _read_network(self, *_):
        net = QNetworkInformation.instance()
        if net is None:
            return
        online = net.reachability() == QNetworkInformation.Reachability.Online
        wired = net.transportMedium() == QNetworkInformation.TransportMedium.Ethernet
        if (online, wired) != (self._online, self._wired):
            self._online, self._wired = online, wired
            self.changed.emit()

    # ---- GlazeWM ----
    def _connect(self):
        self._ws.open(QUrl(GLAZE))

    def _on_glaze(self):
        self._ws.sendTextMessage("sub -e focus_changed focused_container_moved workspace_activated "
                                 "workspace_deactivated workspace_updated window_managed window_unmanaged")
        self._query()

    def _query(self):
        if self._ws.isValid():
            self._ws.sendTextMessage("query monitors")

    def _on_message(self, text):
        msg = json.loads(text)
        if msg.get("messageType") == "event_subscription":
            ev = msg.get("data") or {}
            if ev.get("eventType") == "window_managed":
                self._new[ev["managedWindow"]["id"]] = time.monotonic()
            elif ev.get("eventType") == "window_unmanaged" and ev.get("unmanagedId") in self._poured:
                self._poured.discard(ev["unmanagedId"])
                if ev["unmanagedId"] in self._rects:
                    self.drained.emit(self._rects.pop(ev["unmanagedId"]))
            self._query()
            return
        if msg.get("clientMessage") != "query monitors" or not msg.get("success"):
            return
        spaces, title, wins, rects = [], "", [], {}
        for mon, w in ((m, w) for m in msg["data"]["monitors"] for w in m.get("children", [])):
            # the pour and drain skip windows out of sight: on a workspace not showing, minimized, fullscreen or behind one
            full = any(win.get("state", {}).get("type") == "fullscreen" for win in windows_in(w))
            for win in windows_in(w):
                exe = exe_of(win.get("handle", 0))
                kind = win.get("state", {}).get("type")
                wins.append({"id": win["id"], "title": win.get("title", ""), "app": win.get("processName", ""),
                             "icon": "image://icon/" + QUrl.toPercentEncoding(exe).data().decode() if exe else "",
                             # the rail and the café floor: whose workspace, focused, and where on its screen (0..1)
                             "space": w["name"], "focused": win.get("hasFocus", False), "handle": win.get("handle", 0),
                             "floating": kind != "tiling", "minimized": kind == "minimized",
                             # the brass pins: a floating window in sight
                             "up": kind == "floating" and bool(w.get("isDisplayed")) and not full
                                   and win.get("displayState") == "shown",
                             "fx": (win["x"] - mon["x"]) / mon["width"], "fy": (win["y"] - mon["y"]) / mon["height"],
                             "fw": win["width"] / mon["width"], "fh": win["height"] / mon["height"],
                             "mon": {k: v for k, v in logical(mon["x"], mon["y"], mon["width"], mon["height"]).items() if k != "sy"}})
                if (w.get("isDisplayed") and not full and win.get("displayState") == "shown"
                        and win.get("state", {}).get("type") in ("tiling", "floating")):
                    r = logical(win["x"], win["y"], win["width"], win["height"])
                    if r["gw"] >= 240 and r["gh"] >= 160:  # not a small dialog
                        rects[win["id"]] = dict(r, space=w["name"])
            if not w["name"].isdigit():
                continue
            spaces.append({"id": int(w["name"]), "focused": w.get("hasFocus", False), "occupied": has_windows(w),
                           "displayed": w.get("isDisplayed", False)})
            if w.get("hasFocus"):
                title = focused_title(w) or ""
        self._rects = rects
        # GlazeWM sends no event while a window is dragged: with a pin up, look four times a second
        self._titles.setInterval(250 if any(w["up"] for w in wins) else 1000)
        # A new window pours once a query shows it in sight, if an app was ordered from the launcher in the last
        # 10 s: one window per order, so pop-ups, Steam's games and windows opened any other way stay plain.
        self._orders = [t for t in self._orders if time.monotonic() - t < 10]
        for wid, at in list(self._new.items()):
            if wid in rects and self._orders:
                self._orders.pop(0)
                self._poured.add(wid)
                self.poured.emit(rects[wid])
            if wid in rects or time.monotonic() - at > 0.5:
                del self._new[wid]
        if (spaces, title, wins) != (self._spaces, self._title, self._windows):
            self._spaces, self._title, self._windows = spaces, title, wins
            self.changed.emit()

    def order(self):
        """An app ordered from the launcher: the next window to open pours."""
        self._orders.append(time.monotonic())

    # ---- what QML reads ----
    dark = Property(bool, lambda s: s._dark, notify=changed)
    workspaces = Property(list, lambda s: s._spaces, notify=changed)
    title = Property(str, lambda s: s._title, notify=changed)
    windows = Property(list, lambda s: s._windows, notify=changed)
    battery = Property(float, lambda s: s._battery, notify=changed)
    charging = Property(bool, lambda s: s._charging, notify=changed)
    hasBattery = Property(bool, lambda s: s._has_battery, notify=changed)
    online = Property(bool, lambda s: s._online, notify=changed)
    wired = Property(bool, lambda s: s._wired, notify=changed)

    @Slot(result=int)
    def idle(self):
        """Seconds since the last key or mouse input; 0 while an app keeps the display on (a playing video)."""
        state = ctypes.c_ulong()
        ctypes.windll.powrprof.CallNtPowerInformation(16, None, 0, ctypes.byref(state), 4)  # SystemExecutionState
        if state.value & 0x2:  # ES_DISPLAY_REQUIRED
            return 0
        last = (ctypes.c_uint * 2)(8, 0)  # LASTINPUTINFO: cbSize, dwTime
        ctypes.windll.user32.GetLastInputInfo(last)
        return ((ctypes.windll.kernel32.GetTickCount() - last[1]) & 0xFFFFFFFF) // 1000

    @Slot(int)
    def go(self, n):
        if self._ws.isValid():
            self._ws.sendTextMessage(f"command focus --workspace {n}")

    @Slot(int)
    def cycle(self, step):
        """Alt+Tab: focus the next (or previous) window on this workspace, in the order the rail shows them.
        A quick run of steps walks on from the last one sent, not from a focus GlazeWM has yet to report."""
        if not step:
            self._cursor = None
            return
        here = next((s["id"] for s in self._spaces if s["focused"]), None)
        ids = [w["id"] for w in self._windows if w["space"] == str(here)]
        if not ids:
            return
        cur = getattr(self, "_cursor", None)
        if cur not in ids:
            cur = next((w["id"] for w in self._windows if w["focused"]), ids[0])
        self._cursor = ids[((ids.index(cur) if cur in ids else 0) + step) % len(ids)]
        self.focusWindow(self._cursor)

    @Slot(str, int)
    def moveWindow(self, container, n):
        """The café floor: a window carried to another table, without going there."""
        if self._ws.isValid():
            self._ws.sendTextMessage(f"command --id {container} move --workspace {n}")

    @Slot(str)
    def focusWindow(self, container):
        if self._ws.isValid():
            self._ws.sendTextMessage(f"command focus --container-id {container}")

    @Slot(str)
    def open(self, uri):
        QDesktopServices.openUrl(QUrl(uri))

    @Slot(str)
    def power(self, action):
        """The power menu's actions: lock, suspend, logout, reboot, shutdown, and nixos: the next boot into NixOS,
        then a restart, by the "Reboot to Linux" script (it asks for admin rights, so UAC confirms it)."""
        if action == "nixos":
            subprocess.Popen(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden",
                              "-File", os.path.join(os.environ["USERPROFILE"], "Reboot to Linux.ps1")], creationflags=NO_WINDOW)
        elif action == "lock":
            ctypes.windll.user32.LockWorkStation()
        elif action == "suspend":
            ctypes.windll.powrprof.SetSuspendState(False, False, False)  # sleep, not hibernate
        else:
            flag = {"logout": "/l", "reboot": "/r", "shutdown": "/s"}[action]
            subprocess.Popen(["shutdown", flag] + ([] if flag == "/l" else ["/t", "0"]), creationflags=NO_WINDOW)

    @Slot(str, str)
    def notify(self, summary, body):
        """A Windows toast: Windows keeps the notifications, so crema's own tickets go there too."""
        doc = XmlDocument()
        doc.load_xml("<toast><visual><binding template='ToastGeneric'>"
                     f"<text>{escape(summary)}</text><text>{escape(body)}</text></binding></visual></toast>")
        ToastNotificationManager.create_toast_notifier(TOAST_APP).show(ToastNotification(doc))

    @Slot(bool)
    def setDark(self, dark):
        """The control centre's latte/espresso switch: Windows' app and system theme, then the rest of crema."""
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, PERSONALIZE, 0, winreg.KEY_SET_VALUE) as k:
            for name in ("AppsUseLightTheme", "SystemUsesLightTheme"):
                winreg.SetValueEx(k, name, 0, winreg.REG_DWORD, 0 if dark else 1)
        # tell running apps, as Settings does (SMTO_ABORTIFHUNG, 200 ms)
        ctypes.windll.user32.SendMessageTimeoutW(0xFFFF, 0x1A, 0, "ImmersiveColorSet", 2, 200, None)
        subprocess.Popen(["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
                          os.path.join(HERE, "..", "theme", "apply.ps1"), "-Mode", "espresso" if dark else "latte"],
                         creationflags=NO_WINDOW)
        self._read_system()

    @Slot(QObject)
    def activate(self, window):
        """Bring a panel to the front with the keyboard; Qt's requestActivate alone loses to the foreground lock.
        Opened from a hotkey rather than a click, crema-win has no right to the foreground, so it borrows the
        foreground window's input thread for the moment of the switch."""
        user32 = ctypes.windll.user32
        hwnd = wintypes.HWND(int(window.winId()))
        theirs = user32.GetWindowThreadProcessId(user32.GetForegroundWindow(), None)
        mine = ctypes.windll.kernel32.GetCurrentThreadId()
        joined = theirs and theirs != mine and user32.AttachThreadInput(mine, theirs, True)
        user32.SetForegroundWindow(hwnd)
        user32.BringWindowToTop(hwnd)
        if joined:
            user32.AttachThreadInput(mine, theirs, False)

    @Slot(QObject)
    def decorate(self, window):
        """Blur behind the island, small rounded corners, no Windows 11 border line."""
        hwnd = int(window.winId())
        dwm = ctypes.windll.dwmapi
        for attr, value in ((33, 3),            # DWMWA_WINDOW_CORNER_PREFERENCE: DWMWCP_ROUNDSMALL
                            (34, 0xFFFFFFFE)):  # DWMWA_BORDER_COLOR: DWMWA_COLOR_NONE
            v = ctypes.c_uint(value)
            dwm.DwmSetWindowAttribute(hwnd, attr, ctypes.byref(v), ctypes.sizeof(v))
        accent = ACCENT_POLICY(3, 0, 0, 0)  # ACCENT_ENABLE_BLURBEHIND: stays on while the island is inactive
        data = WINCOMPATTRDATA(19, ctypes.cast(ctypes.byref(accent), ctypes.c_void_p), ctypes.sizeof(accent))
        ctypes.windll.user32.SetWindowCompositionAttribute(hwnd, ctypes.byref(data))


def main():
    if "--restore-taskbar" in sys.argv:  # after crema-win was killed rather than quit
        restore_taskbar()
        return
    app = QGuiApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    system, hw, apps, keys, desk, capture = Sys(), Hw(), Apps(), Keys(), Desk(), Capture()
    keys.click.connect(desk.click)  # from the hook's thread to the GUI thread, queued
    keys.rail.connect(system.cycle)  # Alt+Tab; QML shows the rail from the same signal
    keys.snip.connect(capture.snip)
    keys.taste.connect(capture.taste)
    keys.nix.connect(lambda: system.power("nixos"))
    apps.ordered.connect(system.order)
    keys.volume.connect(hw.step)  # the volume keys, without Windows' flyout: crema's OSD shows instead
    app.aboutToQuit.connect(desk.restore)
    for name, obj in (("Sys", system), ("Hw", hw), ("Apps", apps), ("Hotkeys", keys), ("Desk", desk), ("Capture", capture)):
        qmlRegisterSingletonInstance(type(obj), "CremaWin", 1, 0, name, obj)
    # crema's Wi-Fi, Bluetooth and sound pages import Quickshell's modules by name: the same names, from Windows
    worker = Worker()
    wlan, blue, sound = Wlan(worker), Blue(worker), Sound()
    qmlRegisterSingletonInstance(Wlan, "CremaWin", 1, 0, "Wlan", wlan)
    qmlRegisterSingletonInstance(Blue, "CremaWin", 1, 0, "Blue", blue)
    qmlRegisterType(ListValues, "CremaWin", 1, 0, "ListValues")
    qmlRegisterUncreatableType(WifiNetwork, "Quickshell.Networking", 1, 0, "WifiNetwork", "read from Wlan")
    qmlRegisterUncreatableType(BtDevice, "Quickshell.Bluetooth", 1, 0, "BluetoothDevice", "read from Blue")
    enums = []  # kept alive: QML holds singleton instances without owning them
    for uri, kinds in ENUMS.items():
        for name, values in kinds.items():
            enums.append(enum_object(name, values))
            qmlRegisterSingletonInstance(type(enums[-1]), uri, 1, 0, name, enums[-1])
    pw = "Quickshell.Services.Pipewire"
    qmlRegisterUncreatableType(PwNode, pw, 1, 0, "PwNode", "read from Pipewire")
    qmlRegisterUncreatableType(PwNodeAudio, pw, 1, 0, "PwNodeAudio", "read from a node")
    qmlRegisterType(PwObjectTracker, pw, 1, 0, "PwObjectTracker")
    qmlRegisterSingletonInstance(Sound, pw, 1, 0, "Pipewire", sound)
    mpris = Mpris(worker)
    qmlRegisterUncreatableType(MprisPlayer, "Quickshell.Services.Mpris", 1, 0, "MprisPlayer", "read from Mpris")
    qmlRegisterSingletonInstance(Mpris, "Quickshell.Services.Mpris", 1, 0, "Mpris", mpris)
    engine = QQmlApplicationEngine()
    engine.addImageProvider("icon", Icons())
    engine.addImageProvider("shot", Shots())
    engine.addImageProvider("freeze", Frozen(capture))
    engine.addImportPath(os.path.join(HERE, "qml"))
    engine.loadFromModule("CremaBar", "Bar")
    if not engine.rootObjects():
        sys.exit(1)
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
