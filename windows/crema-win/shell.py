"""What crema-win needs from the Windows shell: app icons, and the keys the launcher, control centre
and OSD answer to.

Icons come from IShellItemImageFactory, so Store apps and classic programs both get their own.
Keys come from a low-level keyboard hook, because Windows keeps the ones crema uses for itself:
a tap of the Windows key opens the launcher (Start stays on Ctrl+Esc), Win+N the control centre,
Win+Esc the power menu, Win+/ the shortcuts card, Win+Tab the café floor, Alt+Tab the window rail, and the volume keys move the volume without Windows' own flyout, so crema's OSD shows instead.
"""
import ctypes, os, re, threading
from ctypes import wintypes
from urllib.parse import unquote

from PySide6.QtCore import QObject, Qt, Signal, Slot
from PySide6.QtGui import QImage
from PySide6.QtQuick import QQuickImageProvider

user32, gdi32, ole32, shell32 = ctypes.windll.user32, ctypes.windll.gdi32, ctypes.windll.ole32, ctypes.windll.shell32


# ---- icons ----
class GUID(ctypes.Structure):
    _fields_ = [("a", ctypes.c_uint32), ("b", ctypes.c_uint16), ("c", ctypes.c_uint16), ("d", ctypes.c_ubyte * 8)]

    def __init__(self, text):
        super().__init__()
        ole32.CLSIDFromString(ctypes.c_wchar_p(text), ctypes.byref(self))


IID_IShellItemImageFactory = GUID("{bcc18b79-ba16-442f-80c4-8a59c30c463b}")


class BITMAP(ctypes.Structure):
    _fields_ = [("bmType", wintypes.LONG), ("bmWidth", wintypes.LONG), ("bmHeight", wintypes.LONG),
                ("bmWidthBytes", wintypes.LONG), ("bmPlanes", wintypes.WORD), ("bmBitsPixel", wintypes.WORD),
                ("bmBits", ctypes.c_void_p)]


def shell_icon(path, size):
    """A shell item's icon (a file, or shell:AppsFolder\\<AppID>) as a QImage, or None."""
    ole32.CoInitializeEx(None, 2)  # Image loads icons off the GUI thread; COM, apartment-threaded, per thread
    factory = ctypes.c_void_p()
    if shell32.SHCreateItemFromParsingName(ctypes.c_wchar_p(path), None, ctypes.byref(IID_IShellItemImageFactory),
                                           ctypes.byref(factory)) != 0:
        return None
    vtbl = ctypes.cast(factory, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p))).contents
    get_image = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, wintypes.SIZE, ctypes.c_int,
                                   ctypes.POINTER(wintypes.HBITMAP))(vtbl[3])
    release = ctypes.WINFUNCTYPE(ctypes.c_ulong, ctypes.c_void_p)(vtbl[2])
    hbm = wintypes.HBITMAP()
    try:
        # SIIGBF_ICONONLY | SIIGBF_BIGGERSIZEOK: the icon, never a thumbnail of the file
        if get_image(factory, wintypes.SIZE(size, size), 0x4 | 0x1, ctypes.byref(hbm)) != 0:
            return None
    finally:
        release(factory)
    try:
        bm = BITMAP()
        gdi32.GetObjectW(hbm, ctypes.sizeof(bm), ctypes.byref(bm))
        if bm.bmBitsPixel != 32 or not bm.bmBits:
            return None
        # a DIB section, bottom-up, premultiplied BGRA
        data = ctypes.string_at(bm.bmBits, bm.bmWidthBytes * bm.bmHeight)
        img = QImage(data, bm.bmWidth, bm.bmHeight, bm.bmWidthBytes, QImage.Format_ARGB32_Premultiplied)
        return img.mirrored(False, True)  # copies, so the bitmap can go
    finally:
        gdi32.DeleteObject(hbm)


class Icons(QQuickImageProvider):
    """image://icon/<shell path>, cached; Image falls back to its MIcon glyph when there is none."""

    def __init__(self):
        super().__init__(QQuickImageProvider.Image)
        self._cache = {}

    def requestImage(self, ident, size, requested):
        px = max(requested.width(), requested.height(), 32)
        key = (ident, px)
        if key not in self._cache:
            self._cache[key] = shell_icon(unquote(ident), px) or QImage()
        img = self._cache[key]
        if size is not None and not img.isNull():
            size.setWidth(img.width()); size.setHeight(img.height())
        return img


class Shots(QQuickImageProvider):
    """image://shot/<window handle>?<n>: what a window shows, for the café floor's plates. Windows has no
    live copy of another window to draw in Qt, so this is a snapshot (PrintWindow, which also reaches
    windows GlazeWM has cloaked on another workspace). None when it comes back blank: the plate shows
    the app's icon instead."""

    def __init__(self):
        super().__init__(QQuickImageProvider.Image)

    def requestImage(self, ident, size, requested):
        img = window_shot(int(ident.split("?")[0]))
        if img is None:
            return QImage()
        if requested.width() > 0:
            img = img.scaledToWidth(requested.width(), Qt.SmoothTransformation)
        if size is not None:
            size.setWidth(img.width()); size.setHeight(img.height())
        return img


class BITMAPINFOHEADER(ctypes.Structure):
    _fields_ = [("biSize", wintypes.DWORD), ("biWidth", wintypes.LONG), ("biHeight", wintypes.LONG),
                ("biPlanes", wintypes.WORD), ("biBitCount", wintypes.WORD), ("biCompression", wintypes.DWORD),
                ("biSizeImage", wintypes.DWORD), ("biXPelsPerMeter", wintypes.LONG), ("biYPelsPerMeter", wintypes.LONG),
                ("biClrUsed", wintypes.DWORD), ("biClrImportant", wintypes.DWORD)]


user32.GetWindowDC.restype = ctypes.c_void_p
user32.ReleaseDC.argtypes = [wintypes.HWND, ctypes.c_void_p]
user32.PrintWindow.argtypes = [wintypes.HWND, ctypes.c_void_p, wintypes.UINT]
gdi32.CreateCompatibleDC.argtypes = [ctypes.c_void_p]
gdi32.CreateCompatibleDC.restype = ctypes.c_void_p
gdi32.CreateDIBSection.argtypes = [ctypes.c_void_p, ctypes.c_void_p, wintypes.UINT, ctypes.POINTER(ctypes.c_void_p), ctypes.c_void_p, wintypes.DWORD]
gdi32.CreateDIBSection.restype = ctypes.c_void_p
gdi32.SelectObject.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
gdi32.SelectObject.restype = ctypes.c_void_p
gdi32.DeleteObject.argtypes = [ctypes.c_void_p]
gdi32.DeleteDC.argtypes = [ctypes.c_void_p]


def window_shot(hwnd):
    """A window's content as a QImage, or None."""
    r = wintypes.RECT()
    if not user32.GetWindowRect(wintypes.HWND(hwnd), ctypes.byref(r)):
        return None
    w, h = r.right - r.left, r.bottom - r.top
    if w <= 0 or h <= 0:
        return None
    hdc = user32.GetWindowDC(wintypes.HWND(hwnd))
    mem = gdi32.CreateCompatibleDC(hdc)
    bits = ctypes.c_void_p()
    bi = BITMAPINFOHEADER(ctypes.sizeof(BITMAPINFOHEADER), w, -h, 1, 32, 0)  # top-down BGRA
    bmp = gdi32.CreateDIBSection(hdc, ctypes.byref(bi), 0, ctypes.byref(bits), None, 0)
    old = gdi32.SelectObject(mem, bmp)
    try:
        if not user32.PrintWindow(wintypes.HWND(hwnd), mem, 2):  # PW_RENDERFULLCONTENT: GPU-drawn apps too
            return None
        img = QImage(ctypes.string_at(bits, w * h * 4), w, h, w * 4, QImage.Format_RGB32).copy()
    finally:
        gdi32.SelectObject(mem, old)
        gdi32.DeleteObject(bmp)
        gdi32.DeleteDC(mem)
        user32.ReleaseDC(wintypes.HWND(hwnd), hdc)
    f = wintypes.RECT()  # DWMWA_EXTENDED_FRAME_BOUNDS: the window as seen, without its invisible resize border
    if ctypes.windll.dwmapi.DwmGetWindowAttribute(wintypes.HWND(hwnd), 9, ctypes.byref(f), ctypes.sizeof(f)) == 0:
        img = img.copy(f.left - r.left, f.top - r.top, f.right - f.left, f.bottom - f.top)
    tiny = img.scaled(8, 8)
    if all(tiny.pixel(x, y) & 0xFFFFFF == 0 for x in range(8) for y in range(8)):
        return None  # nothing drawn
    return img


# ---- keys ----
WH_MOUSE_LL, WM_LBUTTONDOWN = 14, 0x201
WH_KEYBOARD_LL, WM_KEYDOWN, WM_KEYUP, WM_SYSKEYDOWN, WM_SYSKEYUP = 13, 0x100, 0x101, 0x104, 0x105
VK_LWIN, VK_RWIN = 0x5B, 0x5C
# Win + a key opens a crema panel: N the control centre, Esc the power menu, ß the shortcuts card (VK_OEM_4 on the
# German layout), Tab the café floor
PANELS = {0x4E: "control", 0x1B: "session", 0xDB: "cheat", 0x09: "tables"}
VK_TAB, VK_SHIFT, VK_ALTS, LLKHF_ALTDOWN = 0x09, 0x10, (0x12, 0xA4, 0xA5), 0x20
VK_VOLUME_MUTE, VK_VOLUME_DOWN, VK_VOLUME_UP = 0xAD, 0xAE, 0xAF
VK_S, VK_C, VK_SNAPSHOT = 0x53, 0x43, 0x2C  # Win+Shift+S and PrtSc stay the Snipping Tool's; Win+Shift+C picks
VK_N = 0x4E  # Win+Shift+N: restart into NixOS (Win+N alone is the control centre)
VK_MASK = 0xE8   # unassigned: tapped before Win comes up so Start does not open
MINE = 0xC0FFEE  # dwExtraInfo on the keys crema sends, so the hook knows them

# The shortcuts card reads binds the way crema reads `hyprctl binds -j`: GlazeWM's that carry a
# "# Group: Label" comment, and crema-win's own (Win+L is Windows', listed so the card is complete).
GLAZE_CONFIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "glazewm", "config.yaml")
MODS = {"lwin": 64, "rwin": 64, "ctrl": 4, "alt": 8, "shift": 1}  # Hyprland's modmask bits
GLAZE_KEYS = {"oem_minus": "minus", "oem_plus": "equal", "oem_comma": "comma", "oem_period": "period"}
OWN = [(64, "super_l", "Shell: Launcher"), (64, "n", "Shell: Control centre"), (64, "escape", "Shell: Power menu"),
       (64, "ssharp", "Shell: Keyboard shortcuts"), (64, "l", "Shell: Lock"), (65, "n", "Shell: Restart into NixOS"),
       (64, "tab", "Workspaces: Café floor (overview)"), (8, "tab", "Workspaces: Next window (rail)"),
       (65, "s", "Capture: Screenshot (polaroid)"), (65, "c", "Capture: Pick a colour")]


def binds():
    out = [(m, k, d) for m, k, d in OWN]
    desc = None
    with open(GLAZE_CONFIG, encoding="utf-8") as f:
        for line in f:
            s = line.strip()
            if s.startswith("- commands:"):
                desc = s.rsplit("  # ", 1)[1] if "  # " in s else None
            elif s.startswith("bindings:") and desc:
                for combo in re.findall(r"'([^']+)'", s):
                    *mods, key = combo.split("+")
                    out.append((sum(MODS[m] for m in mods), GLAZE_KEYS.get(key, key), desc))
    return [{"modmask": m, "key": k, "keycode": 0, "has_description": True, "description": d} for m, k, d in out]


class KBDLLHOOKSTRUCT(ctypes.Structure):
    _fields_ = [("vkCode", wintypes.DWORD), ("scanCode", wintypes.DWORD), ("flags", wintypes.DWORD),
                ("time", wintypes.DWORD), ("dwExtraInfo", ctypes.c_size_t)]


HOOKPROC = ctypes.WINFUNCTYPE(ctypes.c_ssize_t, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM)
user32.CallNextHookEx.argtypes = [ctypes.c_void_p, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM]
user32.CallNextHookEx.restype = ctypes.c_ssize_t
user32.SetWindowsHookExW.argtypes = [ctypes.c_int, HOOKPROC, ctypes.c_void_p, wintypes.DWORD]
user32.SetWindowsHookExW.restype = ctypes.c_void_p


class Keys(QObject):
    """The hook runs on the GUI thread (Qt pumps its messages); it only flips flags and emits."""
    launcher = Signal()
    panel = Signal(str)  # Win + a key of PANELS
    volume = Signal(int)  # +1 up, -1 down, 0 mute
    click = Signal(int, int)  # a left click, in physical pixels: Desk turns it into a click ring
    rail = Signal(int)  # Alt+Tab: +1 a step on, -1 back (Shift), 0 Alt let go
    snip = Signal()  # Windows' Snipping Tool was asked for a screenshot
    taste = Signal()  # Win+Shift+C: the colour picker
    nix = Signal()  # Win+Shift+N: restart into NixOS

    def __init__(self):
        super().__init__()
        self._win = False      # a Windows key is down
        self._chord = False    # another key went down with it, so it is not a tap
        self._railing = False  # Alt+Tab is walking the rail; letting go of Alt ends it
        self._proc = HOOKPROC(self._hook)  # kept: the hook must outlive this call
        self._handle = user32.SetWindowsHookExW(WH_KEYBOARD_LL, self._proc, None, 0)
        threading.Thread(target=self._mouse, daemon=True).start()

    def _mouse(self):
        """Left clicks, from a hook on a thread of its own: every mouse move passes through it, and the
        cursor must never wait on the GUI thread. The signal crosses to the GUI thread queued."""
        def hook(code, wparam, lparam):
            if code == 0 and wparam == WM_LBUTTONDOWN:
                pt = wintypes.POINT.from_address(lparam)
                self.click.emit(pt.x, pt.y)
            return user32.CallNextHookEx(None, code, wparam, lparam)
        proc = HOOKPROC(hook)  # kept for the thread's life
        user32.SetWindowsHookExW(WH_MOUSE_LL, proc, None, 0)
        msg = wintypes.MSG()
        while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:  # a hook thread must pump messages
            pass

    @staticmethod
    def _send(vk):
        user32.keybd_event(vk, 0, 0, MINE)
        user32.keybd_event(vk, 0, 2, MINE)

    def _hook(self, code, wparam, lparam):
        if code == 0:
            k = KBDLLHOOKSTRUCT.from_address(lparam)
            down = wparam in (WM_KEYDOWN, WM_SYSKEYDOWN)
            if k.dwExtraInfo != MINE:
                if k.vkCode == VK_SNAPSHOT and not down:
                    self.snip.emit()  # passed on: the Snipping Tool takes it
                # Alt+Tab: crema's rail instead of Windows' switcher (Win+Tab is a panel key, below)
                if k.vkCode == VK_TAB and not self._win and (k.flags & LLKHF_ALTDOWN or self._railing):
                    if down:
                        self._railing = True
                        self.rail.emit(-1 if user32.GetAsyncKeyState(VK_SHIFT) & 0x8000 else 1)
                    return 1
                if k.vkCode in VK_ALTS and not down and self._railing:
                    self._railing = False
                    self._send(VK_MASK)  # Alt alone would open the app's menu bar
                    self.rail.emit(0)
                if k.vkCode in (VK_LWIN, VK_RWIN):
                    if down and not self._win:
                        self._win, self._chord = True, False
                    elif not down:
                        tap = self._win and not self._chord
                        self._win = False
                        if tap:
                            self._send(VK_MASK)  # Start opens only on a lone Win
                            self.launcher.emit()
                elif down:
                    if self._win:
                        self._chord = True
                        shift = user32.GetAsyncKeyState(VK_SHIFT) & 0x8000
                        if k.vkCode == VK_S and shift:
                            self.snip.emit()  # passed on: the Snipping Tool takes it
                        if k.vkCode == VK_C and shift:
                            self._send(VK_MASK)
                            self.taste.emit()
                            return 1
                        if k.vkCode == VK_N and shift:  # its key-up is swallowed with the panel keys'
                            self._send(VK_MASK)
                            self.nix.emit()
                            return 1
                        if k.vkCode in PANELS:
                            self._send(VK_MASK)
                            self.panel.emit(PANELS[k.vkCode])
                            return 1
                    if k.vkCode in (VK_VOLUME_UP, VK_VOLUME_DOWN, VK_VOLUME_MUTE):
                        self.volume.emit({VK_VOLUME_UP: 1, VK_VOLUME_DOWN: -1, VK_VOLUME_MUTE: 0}[k.vkCode])
                        return 1
                elif k.vkCode in (VK_VOLUME_UP, VK_VOLUME_DOWN, VK_VOLUME_MUTE, VK_C, *PANELS) and self._swallowed_up(k):
                    return 1
        return user32.CallNextHookEx(None, code, wparam, lparam)

    @Slot(result=list)
    def binds(self):
        return binds()

    def _swallowed_up(self, k):
        # the key-up of a key whose key-down was taken: volume keys always, a panel key only with Win held,
        # C only with Win and Shift held
        if k.vkCode == VK_C:
            return self._win and user32.GetAsyncKeyState(VK_SHIFT) & 0x8000
        return k.vkCode not in PANELS or self._win
