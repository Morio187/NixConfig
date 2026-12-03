"""The desktop around crema-win's islands: Windows' taskbar, hidden while crema runs (the islands and the
launcher take its place), and the monitors a fullscreen window covers, where the islands step aside.

The taskbar goes with documented calls only: auto-hide through SHAppBarMessage, so windows get its space,
then ShowWindow(SW_HIDE). Explorer brings it back when it restarts; the next look hides it again.
Quitting crema-win, or `main.py --restore-taskbar` after it was killed, puts it back as it was.

The islands keep a strip at the top of every monitor to themselves: an app bar on the top edge, the way the
taskbar keeps its own, so desktop icons and maximized windows stay below them. Quitting gives it back.
"""
import ctypes, json, os
from ctypes import wintypes

from PySide6.QtCore import Property, QObject, Qt, QTimer, Signal, Slot
from PySide6.QtGui import QGuiApplication, QWindow

user32, shell32 = ctypes.windll.user32, ctypes.windll.shell32
user32.FindWindowExW.argtypes = [wintypes.HWND, wintypes.HWND, wintypes.LPCWSTR, wintypes.LPCWSTR]
user32.FindWindowExW.restype = wintypes.HWND
user32.GetForegroundWindow.restype = wintypes.HWND
user32.MonitorFromWindow.argtypes = [wintypes.HWND, wintypes.DWORD]
user32.MonitorFromWindow.restype = ctypes.c_void_p
user32.MonitorFromPoint.argtypes = [wintypes.POINT, wintypes.DWORD]
user32.MonitorFromPoint.restype = ctypes.c_void_p

ABM_NEW, ABM_REMOVE, ABM_QUERYPOS, ABM_SETPOS, ABM_GETSTATE, ABM_SETSTATE, ABS_AUTOHIDE, ABE_TOP = 0, 1, 2, 3, 4, 10, 1, 1
STRIP = 10 + 38  # the islands' top margin and height (Theme.barHeight), in Qt's pixels
SW_HIDE, SW_SHOWNA = 0, 8
MONITOR_DEFAULTTONEAREST = 2
SHELL = {"Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd"}  # the desktop is never "fullscreen"
SAVED = os.path.join(os.environ["LOCALAPPDATA"], "crema", "taskbar.json")  # the state to put back


class APPBARDATA(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.DWORD), ("hWnd", wintypes.HWND), ("uCallbackMessage", wintypes.UINT),
                ("uEdge", wintypes.UINT), ("rc", wintypes.RECT), ("lParam", wintypes.LPARAM)]


class MONITORINFO(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT), ("rcWork", wintypes.RECT),
                ("dwFlags", wintypes.DWORD)]


def taskbars():
    """The main taskbar and one per other monitor."""
    bars, h = [user32.FindWindowExW(None, None, "Shell_TrayWnd", None)], None
    while h := user32.FindWindowExW(None, h, "Shell_SecondaryTrayWnd", None):
        bars.append(h)
    return [b for b in bars if b]


def appbar(msg, state=0):
    bar = user32.FindWindowExW(None, None, "Shell_TrayWnd", None)
    abd = APPBARDATA(cbSize=ctypes.sizeof(APPBARDATA), hWnd=bar, lParam=state)
    return shell32.SHAppBarMessage(msg, ctypes.byref(abd))


def restore_taskbar():
    """Auto-hide as it was before crema, and the taskbars shown."""
    if os.path.exists(SAVED):
        with open(SAVED) as f:
            appbar(ABM_SETSTATE, json.load(f)["state"])
        os.remove(SAVED)
    for bar in taskbars():
        user32.ShowWindow(bar, SW_SHOWNA)


def logical(x, y, w=0, h=0):
    """A rectangle in physical pixels (GlazeWM, the mouse hook) in Qt's coordinates: a screen keeps its
    native origin and scales from there. Also its screen's top edge, as sy."""
    cx, cy = x + w / 2, y + h / 2
    for s in QGuiApplication.screens():
        g, r = s.geometry(), s.devicePixelRatio()
        if g.x() <= cx < g.x() + g.width() * r and g.y() <= cy < g.y() + g.height() * r:
            return {"gx": g.x() + (x - g.x()) / r, "gy": g.y() + (y - g.y()) / r, "gw": w / r, "gh": h / r, "sy": g.y()}
    return {"gx": x, "gy": y, "gw": w, "gh": h, "sy": y}


def class_of(hwnd):
    buf = ctypes.create_unicode_buffer(64)
    user32.GetClassNameW(hwnd, buf, 64)
    return buf.value


def cloaked(hwnd):
    """Kept off screen by DWM: a suspended app's frame can stay the foreground window, invisible."""
    c = ctypes.c_int()
    ctypes.windll.dwmapi.DwmGetWindowAttribute(hwnd, 14, ctypes.byref(c), ctypes.sizeof(c))  # DWMWA_CLOAKED
    return c.value != 0


class Desk(QObject):
    changed = Signal()
    clicked = Signal(float, float)  # a left click to ring, in Qt's coordinates

    def __init__(self):
        super().__init__()
        self._fullscreen = []  # monitors (as text: a handle can pass 2^31) a fullscreen window covers
        if not os.path.exists(SAVED):  # a killed crema left its own state behind: keep the user's
            os.makedirs(os.path.dirname(SAVED), exist_ok=True)
            with open(SAVED, "w") as f:
                json.dump({"state": appbar(ABM_GETSTATE)}, f)
        appbar(ABM_SETSTATE, ABS_AUTOHIDE)  # the work area takes the taskbar's strip
        self._strips = []  # one hidden window per monitor, each registered as a top app bar
        self._reserve()
        QGuiApplication.instance().screenAdded.connect(self._reserve)
        QGuiApplication.instance().screenRemoved.connect(self._reserve)
        self._look = QTimer(self, interval=500, timeout=self._watch)
        self._look.start()
        self._watch()

    def _reserve(self, *_):
        """The strip under the islands, on every monitor, taken out of the work area."""
        self._release()
        for screen in QGuiApplication.screens():
            g, mi = screen.geometry(), MONITORINFO(cbSize=ctypes.sizeof(MONITORINFO))
            mon = user32.MonitorFromPoint(wintypes.POINT(g.x() + 1, g.y() + 1), MONITOR_DEFAULTTONEAREST)
            user32.GetMonitorInfoW(ctypes.c_void_p(mon), ctypes.byref(mi))
            m = mi.rcMonitor
            strip = QWindow()
            strip.setTitle("crema-strip")
            strip.setFlags(Qt.Tool | Qt.FramelessWindowHint)
            abd = APPBARDATA(cbSize=ctypes.sizeof(APPBARDATA), hWnd=int(strip.winId()), uEdge=ABE_TOP,
                             rc=wintypes.RECT(m.left, m.top, m.right, m.top + round(STRIP * screen.devicePixelRatio())))
            shell32.SHAppBarMessage(ABM_NEW, ctypes.byref(abd))
            height = abd.rc.bottom - abd.rc.top
            shell32.SHAppBarMessage(ABM_QUERYPOS, ctypes.byref(abd))  # the shell may move it below another bar
            abd.rc.bottom = abd.rc.top + height
            shell32.SHAppBarMessage(ABM_SETPOS, ctypes.byref(abd))
            self._strips.append(strip)

    def _release(self):
        for strip in self._strips:
            abd = APPBARDATA(cbSize=ctypes.sizeof(APPBARDATA), hWnd=int(strip.winId()))
            shell32.SHAppBarMessage(ABM_REMOVE, ctypes.byref(abd))
            strip.destroy()
        self._strips = []

    def _watch(self):
        for bar in taskbars():  # Explorer shows it again on restart, Start, or a hover at the edge
            if user32.IsWindowVisible(bar):
                user32.ShowWindow(bar, SW_HIDE)
        covered = []
        fg = user32.GetForegroundWindow()
        if fg and class_of(fg) not in SHELL and not self._mine(fg) and not cloaked(fg):
            r, mi = wintypes.RECT(), MONITORINFO(cbSize=ctypes.sizeof(MONITORINFO))
            user32.GetWindowRect(fg, ctypes.byref(r))
            mon = user32.MonitorFromWindow(fg, MONITOR_DEFAULTTONEAREST)
            user32.GetMonitorInfoW(ctypes.c_void_p(mon), ctypes.byref(mi))
            m = mi.rcMonitor
            if r.left <= m.left and r.top <= m.top and r.right >= m.right and r.bottom >= m.bottom:
                covered.append(str(mon))
        if covered != self._fullscreen:
            self._fullscreen = covered
            self.changed.emit()

    @staticmethod
    def _mine(hwnd):
        pid = wintypes.DWORD()
        user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        return pid.value == os.getpid()  # crema's own overlays cover the screen on purpose

    fullscreen = Property(list, lambda s: s._fullscreen, notify=changed)

    @Slot(QObject, result=str)
    def monitorOf(self, window):
        return str(user32.MonitorFromWindow(wintypes.HWND(int(window.winId())), MONITOR_DEFAULTTONEAREST))

    @Slot(int, int)
    def click(self, x, y):
        """A left click from the mouse hook: a ring, never over a fullscreen window."""
        if str(user32.MonitorFromPoint(wintypes.POINT(x, y), MONITOR_DEFAULTTONEAREST)) not in self._fullscreen:
            r = logical(x, y)
            self.clicked.emit(r["gx"], r["gy"])

    @Slot()
    def restore(self):
        self._look.stop()
        self._release()
        restore_taskbar()
