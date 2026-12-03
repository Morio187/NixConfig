"""Where sound goes and comes from, for the control centre's sound page and the bar's listening bean:
the output and input devices (Core Audio, via pycaw), the apps playing sound with their volumes, and
the apps that have a microphone open. The objects QML sees keep the names crema's page reads from
Quickshell.Services.Pipewire: PwNode, PwNodeAudio and the Pipewire singleton.

Reading the devices takes ~100 ms, so a thread of its own does the reading and hands plain values back;
the few writes (the default device, an app's volume) happen on the GUI thread.
"""
import threading, time

import comtypes
import psutil
from pycaw.constants import DEVICE_STATE, EDataFlow, ERole
from pycaw.pycaw import AudioUtilities, IAudioSessionControl2, ISimpleAudioVolume
from PySide6.QtCore import Property, QObject, QUrl, Signal, Slot

NAME, SHORT, BUS = "{A45C254E-DF1C-4EFD-8020-67D146A850E0} 14", "{A45C254E-DF1C-4EFD-8020-67D146A850E0} 2", "{A45C254E-DF1C-4EFD-8020-67D146A850E0} 24"
FORM = "{1DA5D803-D492-4EDD-8C23-E0C0FFEE7F0E} 0"
# the endpoint's form factor, as Pipewire names it; 9 is a display's speakers
FORMS = {1: "speaker", 3: "headphone", 4: "microphone", 5: "headset", 9: "tv"}
EXES = {}  # pid -> program path


def exe(pid):
    if pid not in EXES:
        try:
            EXES[pid] = psutil.Process(pid).exe()
        except (psutil.Error, ValueError):
            EXES[pid] = ""
    return EXES[pid]


def sessions(manager):
    """Each audio session of a device: (pid, control)."""
    found = []
    enum = manager.GetSessionEnumerator()
    for i in range(enum.GetCount()):
        ctl = enum.GetSession(i)
        if ctl is not None:
            ctl2 = ctl.QueryInterface(IAudioSessionControl2)
            found.append((ctl2.GetProcessId(), ctl2))
    return found


def read_devices():
    """The active outputs and inputs: (id, is_sink, properties) and the devices themselves, for their sessions."""
    out = []
    for flow, is_sink in ((EDataFlow.eRender.value, True), (EDataFlow.eCapture.value, False)):
        devs = AudioUtilities.GetAllDevices(flow, DEVICE_STATE.ACTIVE.value)
        shorts = [d.properties.get(SHORT, "") for d in devs]
        for d, short in zip(devs, shorts):
            name = d.properties.get(NAME, "") or d.FriendlyName or ""
            # "Speakers", not "Speakers (Realtek(R) Audio)", unless two devices share the short name
            props = {"device.description": name, "device.form-factor": FORMS.get(d.properties.get(FORM), ""),
                     "device.api": "bluez5" if d.properties.get(BUS) == "BTHENUM" else "wasapi"}
            if short and shorts.count(short) == 1:
                props["device.profile.description"] = short
            out.append((d.id, is_sink, props, d))
    return out


class PwNodeAudio(QObject):
    changed = Signal()

    def __init__(self, sound, pid):
        super().__init__()
        self._sound, self._pid = sound, pid
        self._volume, self._muted = 1.0, False

    def update(self, volume, muted):
        if (volume, muted) != (self._volume, self._muted):
            self._volume, self._muted = volume, muted
            self.changed.emit()

    def _set_volume(self, v):
        self.update(max(0.0, min(1.0, v)), self._muted)
        self._sound.set_app(self._pid, volume=self._volume)

    def _set_muted(self, m):
        self.update(self._volume, bool(m))
        self._sound.set_app(self._pid, muted=self._muted)

    volume = Property(float, lambda s: s._volume, _set_volume, notify=changed)
    muted = Property(bool, lambda s: s._muted, _set_muted, notify=changed)


class PwNode(QObject):
    changed = Signal()

    def __init__(self, key, is_sink, is_stream, audio=None):
        super().__init__()
        self.key = key
        self._sink, self._stream, self._audio = is_sink, is_stream, audio
        self._props = {}

    def update(self, props):
        if props != self._props:
            self._props = props
            self.changed.emit()

    id = Property(str, lambda s: s.key, constant=True)
    isSink = Property(bool, lambda s: s._sink, constant=True)
    isStream = Property(bool, lambda s: s._stream, constant=True)
    ready = Property(bool, lambda s: True, constant=True)
    name = Property(str, lambda s: s._props.get("device.description") or s._props.get("application.name", ""), notify=changed)
    description = Property(str, lambda s: s._props.get("device.description", ""), notify=changed)
    properties = Property("QVariantMap", lambda s: s._props, notify=changed)
    audio = Property(QObject, lambda s: s._audio, constant=True)


class PwObjectTracker(QObject):
    """Pipewire fills in nodes only while something tracks them; here everything is always read."""
    objectsChanged = Signal()

    def __init__(self, parent=None):
        super().__init__(parent)
        self._objects = []

    def _set(self, v):
        self._objects = v
        self.objectsChanged.emit()

    objects = Property(list, lambda s: s._objects, _set, notify=objectsChanged)


class Sound(QObject):
    changed = Signal()
    _read = Signal(object)

    def __init__(self):
        super().__init__()
        self._nodes = {}  # key -> PwNode, kept so the page's rows stay put
        self._sinks, self._sources, self._apps, self._recorders = [], [], [], []
        self._sink = self._source = None
        self._read.connect(self._apply)
        threading.Thread(target=self._thread, daemon=True, name="sound").start()

    # ---- the reading thread ----
    def _thread(self):
        comtypes.CoInitializeEx(comtypes.COINIT_MULTITHREADED)
        devices, tick = [], 0
        while True:
            try:
                if tick % 4 == 0:  # devices come and go rarely: every 6 s
                    devices = read_devices()
                enum = AudioUtilities.GetDeviceEnumerator()
                default = {f: enum.GetDefaultAudioEndpoint(f, ERole.eMultimedia.value).GetId()
                           for f in (EDataFlow.eRender.value, EDataFlow.eCapture.value)}
                apps, recorders = [], []
                for pid, ctl in sessions(AudioUtilities.GetAudioSessionManager()):
                    if pid and ctl.GetState() == 1:  # playing now
                        v = ctl.QueryInterface(ISimpleAudioVolume)
                        apps.append((pid, exe(pid), ctl.GetDisplayName(), round(v.GetMasterVolume(), 3), bool(v.GetMute())))
                for _, is_sink, _, d in devices:
                    if not is_sink:
                        recorders += [(pid, exe(pid), ctl.GetDisplayName()) for pid, ctl in sessions(d.AudioSessionManager)
                                      if pid and ctl.GetState() == 1]
                self._read.emit(([(i, s, p) for i, s, p, _ in devices], default, apps, recorders))
            except Exception:
                devices = []  # a device went away mid-read: read them all again
            tick += 1
            time.sleep(1.5)

    # ---- on the GUI thread ----
    def _node(self, key, is_sink, is_stream, pid=None):
        n = self._nodes.get(key)
        if n is None:
            n = self._nodes[key] = PwNode(key, is_sink, is_stream, PwNodeAudio(self, pid) if is_stream and is_sink else None)
        return n

    def _app(self, key, is_sink, pid, path, display):
        n = self._node(key, is_sink, True, pid)
        stem = path.rsplit("\\", 1)[-1].rsplit(".", 1)[0]
        name = display if display and not display.startswith("@") else stem[:1].upper() + stem[1:]
        n.update({"application.name": name, "application.process.id": pid,
                  "application.icon-name": "image://icon/" + QUrl.toPercentEncoding(path).data().decode() if path else ""})
        return n

    @Slot(object)
    def _apply(self, read):
        devices, default, apps, recorders = read
        sinks, sources = [], []
        for key, is_sink, props in devices:
            n = self._node(key, is_sink, False)
            n.update(props)
            (sinks if is_sink else sources).append(n)
        app_nodes = []
        for pid, path, display, volume, muted in apps:
            n = self._app(f"app:{pid}", True, pid, path, display)
            n.audio.update(volume, muted)
            app_nodes.append(n)
        rec_nodes = [self._app(f"rec:{pid}", False, pid, path, display) for pid, path, display in
                     {r[0]: r for r in recorders}.values()]
        sink = self._nodes.get(default[EDataFlow.eRender.value])
        source = self._nodes.get(default[EDataFlow.eCapture.value])
        live = {n.key for n in sinks + sources + app_nodes + rec_nodes}
        for k in [k for k in self._nodes if k not in live]:
            del self._nodes[k]
        new = (sinks, sources, app_nodes, rec_nodes, sink, source)
        if new != (self._sinks, self._sources, self._apps, self._recorders, self._sink, self._source):
            self._sinks, self._sources, self._apps, self._recorders, self._sink, self._source = new
            self.changed.emit()

    def set_app(self, pid, volume=None, muted=None):
        for s in AudioUtilities.GetAllSessions():
            if s.ProcessId == pid:
                if volume is not None:
                    s.SimpleAudioVolume.SetMasterVolume(volume, None)
                if muted is not None:
                    s.SimpleAudioVolume.SetMute(muted, None)

    def _prefer(self, node):
        if node is None or node.isStream:
            return
        AudioUtilities.SetDefaultDevice(node.key, roles=[ERole.eConsole, ERole.eMultimedia, ERole.eCommunications])
        if node.isSink:
            self._sink = node
        else:
            self._source = node
        self.changed.emit()

    sinks = Property(list, lambda s: s._sinks, notify=changed)
    sources = Property(list, lambda s: s._sources, notify=changed)
    apps = Property(list, lambda s: s._apps, notify=changed)
    recorders = Property(list, lambda s: s._recorders, notify=changed)
    defaultAudioSink = Property(QObject, lambda s: s._sink, notify=changed)
    defaultAudioSource = Property(QObject, lambda s: s._source, notify=changed)
    preferredDefaultAudioSink = Property(QObject, lambda s: s._sink, _prefer, notify=changed)
    preferredDefaultAudioSource = Property(QObject, lambda s: s._source, _prefer, notify=changed)
