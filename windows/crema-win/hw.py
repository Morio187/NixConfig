"""The machine as the control centre and OSD see it: speakers and microphone (Core Audio, via pycaw),
the panel backlight (WMI), Caps and Num Lock, the keyboard layout, Windows' power mode, Double shot (stay awake) and
the gauges' readings (psutil). Polled, because Windows has no single change signal for all of them.
"""
import ctypes, os, time, uuid

import comtypes.client
import psutil
from pycaw.pycaw import AudioUtilities
from PySide6.QtCore import Property, QObject, QTimer, Signal, Slot

kernel32, user32, powrprof = ctypes.windll.kernel32, ctypes.windll.user32, ctypes.windll.powrprof
kernel32.GetTickCount64.restype = ctypes.c_uint64
user32.GetKeyboardLayout.restype = ctypes.c_void_p
user32.PostMessageW.argtypes = [ctypes.c_void_p, ctypes.c_uint, ctypes.c_void_p, ctypes.c_void_p]

# Windows' power mode overlays, in RoastLevel's order: power saver, balanced, performance
OVERLAYS = [uuid.UUID("961cc777-2547-4f9d-8174-7d86181b8a7a"), uuid.UUID(int=0),
            uuid.UUID("ded574b5-45a0-4f42-8737-46345c09c238")]


class GUID(ctypes.Structure):
    _fields_ = [("bytes", ctypes.c_ubyte * 16)]


powrprof.PowerSetActiveOverlayScheme.argtypes = [GUID]  # by value


def region(lcid):
    name = ctypes.create_unicode_buffer(85)
    kernel32.LCIDToLocaleName(lcid, name, 85, 0)
    return name.value.split("-")[-1].lower()


def layouts():
    n = user32.GetKeyboardLayoutList(0, None)
    hkls = (ctypes.c_void_p * n)()
    user32.GetKeyboardLayoutList(n, hkls)
    return [h or 0 for h in hkls]


def layout_of(hkl, all_hkls):
    """A layout as the price tag shows it, "us" or "de": the keyboard's region (a layout's high word, 0x0407 is
    German, unless it is a variant, 0xFxxx) when that tells the layouts apart, else the language's, as Windows does."""
    def board(h):
        return region(h >> 16 & 0xFFFF if h >> 28 & 0xF != 0xF else h & 0xFFFF)
    boards = [board(h) for h in all_hkls]
    return board(hkl) if len(set(boards)) == len(boards) else region(hkl & 0xFFFF)


def foreground_layout():
    """The focused window's keyboard layout: Windows keeps one per thread."""
    hwnd = user32.GetForegroundWindow()
    return hwnd, user32.GetKeyboardLayout(user32.GetWindowThreadProcessId(hwnd, None))


def endpoint(device):
    try:
        return device.EndpointVolume if device else None
    except Exception:
        return None


class Hw(QObject):
    changed = Signal()
    lockToggled = Signal(str)  # "caps" or "num"

    def __init__(self):
        super().__init__()
        self._s = dict(volume=0.0, muted=False, mic=0.0, micMuted=False, audio=False, hasMic=False,
                       bright=0.0, hasBright=False, caps=False, num=False, power=1, caffeine=False, layout="")
        self._spk = self._mic = None
        self._wmi = None
        try:
            self._wmi = comtypes.client.CoGetObject(r"winmgmts:root\wmi")
        except Exception:
            pass
        self._devices()
        self._fast()
        self._slow()
        # the default devices can change (headphones in): look them up again now and then
        QTimer(self, interval=3000, timeout=self._devices).start()
        QTimer(self, interval=150, timeout=self._fast).start()
        QTimer(self, interval=500, timeout=self._slow).start()
        psutil.cpu_percent()  # the first reading starts the interval

    def _set(self, **kw):
        if any(self._s[k] != v for k, v in kw.items()):
            self._s.update(kw)
            self.changed.emit()

    def _devices(self):
        try:
            self._spk = endpoint(AudioUtilities.GetSpeakers())
        except Exception:
            self._spk = None
        try:
            mic = AudioUtilities.GetMicrophone()
            self._mic = endpoint(AudioUtilities.CreateDevice(mic)) if mic else None
        except Exception:
            self._mic = None

    def _fast(self):
        s = {}
        try:
            s.update(volume=round(self._spk.GetMasterVolumeLevelScalar(), 3), muted=bool(self._spk.GetMute()), audio=True)
        except Exception:
            s.update(audio=False)
        try:
            s.update(mic=round(self._mic.GetMasterVolumeLevelScalar(), 3), micMuted=bool(self._mic.GetMute()), hasMic=True)
        except Exception:
            s.update(hasMic=False)
        caps, num = bool(user32.GetKeyState(0x14) & 1), bool(user32.GetKeyState(0x90) & 1)
        flipped = [k for k, v in (("caps", caps), ("num", num)) if v != self._s[k]]
        self._set(caps=caps, num=num, **s)
        for k in flipped:
            self.lockToggled.emit(k)

    def _slow(self):
        s = {}
        try:
            row = next(iter(self._wmi.ExecQuery("SELECT CurrentBrightness FROM WmiMonitorBrightness")))
            s.update(bright=row.Properties_["CurrentBrightness"].Value / 100, hasBright=True)
        except Exception:
            s.update(hasBright=False)
        g = GUID()
        if powrprof.PowerGetEffectiveOverlayScheme(ctypes.byref(g)) == 0:
            u = uuid.UUID(bytes_le=bytes(g.bytes))
            s.update(power=OVERLAYS.index(u) if u in OVERLAYS else 1)
        # only worth a tag when there is more than one to switch between
        hkls = layouts()
        s.update(layout=layout_of(foreground_layout()[1] or 0, hkls) if len(hkls) > 1 else "")
        self._set(**s)

    # ---- what QML reads ----
    volume = Property(float, lambda s: s._s["volume"], notify=changed)
    muted = Property(bool, lambda s: s._s["muted"], notify=changed)
    audioReady = Property(bool, lambda s: s._s["audio"], notify=changed)
    micVolume = Property(float, lambda s: s._s["mic"], notify=changed)
    micMuted = Property(bool, lambda s: s._s["micMuted"], notify=changed)
    hasMic = Property(bool, lambda s: s._s["hasMic"], notify=changed)
    brightness = Property(float, lambda s: s._s["bright"], notify=changed)
    hasBrightness = Property(bool, lambda s: s._s["hasBright"], notify=changed)
    caps = Property(bool, lambda s: s._s["caps"], notify=changed)
    num = Property(bool, lambda s: s._s["num"], notify=changed)
    power = Property(int, lambda s: s._s["power"], notify=changed)
    layout = Property(str, lambda s: s._s["layout"], notify=changed)
    bootTime = Property(float, lambda s: time.time() * 1000 - kernel32.GetTickCount64(), constant=True)

    # ---- what QML does ----
    @Slot(float)
    def setVolume(self, v):
        if self._spk:
            self._spk.SetMute(0, None)
            self._spk.SetMasterVolumeLevelScalar(max(0.0, min(1.0, v)), None)
            self._fast()

    @Slot(int)
    def step(self, d):
        """A volume key: +1 / -1 move 10%, 0 mutes or unmutes."""
        if not self._spk:
            return
        if d == 0:
            self._spk.SetMute(0 if self._s["muted"] else 1, None)
            self._fast()
        else:
            self.setVolume(round(self._s["volume"] * 10 + d) / 10)

    @Slot()
    def toggleMute(self):
        self.step(0)

    @Slot()
    def toggleMic(self):
        if self._mic:
            self._mic.SetMute(0 if self._s["micMuted"] else 1, None)
            self._fast()

    @Slot(float)
    def setBrightness(self, v):
        pct = round(max(0.01, min(1.0, v)) * 100)
        try:
            for m in self._wmi.ExecQuery("SELECT * FROM WmiMonitorBrightnessMethods"):
                p = m.Methods_["WmiSetBrightness"].InParameters.SpawnInstance_()
                p.Properties_["Timeout"].Value = 1
                p.Properties_["Brightness"].Value = pct
                m.ExecMethod_("WmiSetBrightness", p)
        except Exception:
            return
        self._set(bright=pct / 100)

    @Slot()
    def nextLayout(self):
        """The focused window's next layout, as Win+Space would pick it, without the flyout."""
        hwnd, now = foreground_layout()
        order = layouts()
        if hwnd and order:
            nxt = order[(order.index(now) + 1) % len(order)] if now in order else order[0]
            user32.PostMessageW(hwnd, 0x50, None, nxt)  # WM_INPUTLANGCHANGEREQUEST
            QTimer.singleShot(150, self._slow)

    @Slot(int)
    def setPower(self, level):
        g = GUID()
        ctypes.memmove(g.bytes, OVERLAYS[level].bytes_le, 16)
        if powrprof.PowerSetActiveOverlayScheme(g) == 0:
            self._set(power=level)

    @Slot(bool)
    def setCaffeine(self, on):
        # ES_CONTINUOUS, plus ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED while on; held by this (the GUI) thread
        kernel32.SetThreadExecutionState(0x80000003 if on else 0x80000000)

    @Slot(result=list)
    def gauges(self):
        """CPU since the last call, memory in use, the system drive's fill; each 0..1."""
        return [psutil.cpu_percent() / 100, psutil.virtual_memory().percent / 100,
                psutil.disk_usage(os.environ.get("SystemDrive", "C:") + "\\").percent / 100]
