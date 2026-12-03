"""Wi-Fi and Bluetooth for the control centre's pages and the bar's network slot, through WinRT (pywinrt):
the radios' switches, the networks in range and the saved ones, joining with a password, the Bluetooth
devices paired and nearby, and pairing a new one.

WinRT's calls are all async, so they run on an asyncio loop on a thread of their own; what they find
comes back to the GUI thread through a queued signal. The objects QML sees (Wlan, Blue and their
networks and devices) keep the names crema's pages read from Quickshell.Networking and .Bluetooth.

Windows has no public call to connect or disconnect a paired Bluetooth device, so those open
Bluetooth settings; pairing does go through here.
"""
import asyncio, ctypes, sys, threading, time, traceback

from PySide6.QtCore import Property, QObject, QTimer, QUrl, Signal, Slot
from PySide6.QtGui import QDesktopServices

from winrt.system import unbox_boolean, unbox_uint32
from winrt.windows.devices.enumeration import (DeviceInformation, DeviceInformationKind, DevicePairingResultStatus,
                                               DeviceWatcherStatus)
from winrt.windows.devices.radios import Radio, RadioKind, RadioState
from winrt.windows.devices.wifi import WiFiAccessStatus, WiFiAdapter, WiFiConnectionStatus, WiFiReconnectionKind
from winrt.windows.networking.connectivity import ConnectionProfileFilter, NetworkAuthenticationType as Auth, NetworkInformation
from winrt.windows.security.credentials import PasswordCredential

# Quickshell's enums, as the pages compare them (the numbers are crema-win's own)
SECURITY = dict(Unknown=0, Open=1, Owe=2, WpaPsk=3, Wpa2Psk=4, Sae=5, Wep=6, Enterprise=7)
CONNECTION = dict(Unknown=0, Connecting=1, Connected=2, Disconnecting=3, Disconnected=4)
FAIL = dict(Unknown=0, NoSecrets=1, WifiAuthTimeout=2, WifiNetworkLost=3)
BT_STATE = dict(Disconnected=0, Connected=1, Disconnecting=2, Connecting=3)

AUTH = {Auth.NONE: "Open", Auth.OPEN80211: "Open", Auth.OWE: "Owe", Auth.WPA_PSK: "WpaPsk", Auth.RSNA_PSK: "Wpa2Psk",
        Auth.WPA3_SAE: "Sae", Auth.SHARED_KEY80211: "Wep", Auth.WPA: "Enterprise", Auth.RSNA: "Enterprise",
        Auth.WPA3: "Enterprise", Auth.WPA3_ENTERPRISE: "Enterprise"}
WHY = {WiFiConnectionStatus.INVALID_CREDENTIAL: "NoSecrets", WiFiConnectionStatus.TIMEOUT: "WifiAuthTimeout",
       WiFiConnectionStatus.NETWORK_NOT_AVAILABLE: "WifiNetworkLost"}

CLASSIC, LE = "{e0cbf06c-cd8b-4647-bb8a-263b43f0f974}", "{bb7bb05e-5972-42b5-94fc-76eaa7084d49}"
AEP = "System.Devices.Aep."
BT_PROPS = [AEP + "IsPaired", AEP + "IsConnected", AEP + "Bluetooth.Cod.Major", AEP + "Bluetooth.Cod.Minor"]
BT_AQS = f'({AEP}ProtocolId:="{CLASSIC}" OR {AEP}ProtocolId:="{LE}")'
TRUE, FALSE = "System.StructuredQueryType.Boolean#True", "System.StructuredQueryType.Boolean#False"


def enum_object(name, values):
    """A QML singleton whose constant properties are the enum's values: WifiSecurityType.Open and so on."""
    attrs = {k: Property(int, (lambda v: lambda s: v)(v), constant=True) for k, v in values.items()}
    return type(name, (QObject,), attrs)()


ENUMS = {"Quickshell.Networking": dict(WifiSecurityType=SECURITY, ConnectionState=CONNECTION, ConnectionFailReason=FAIL),
         "Quickshell.Bluetooth": dict(BluetoothDeviceState=BT_STATE)}


class Worker(QObject):
    """The asyncio loop on its thread, and the way back: post(fn) runs fn on the GUI thread."""
    _posted = Signal(object)

    def __init__(self):
        super().__init__()
        self._posted.connect(self._run_posted)
        self.loop = asyncio.new_event_loop()
        threading.Thread(target=self._thread, daemon=True, name="winrt").start()

    def _thread(self):
        ctypes.windll.ole32.CoInitializeEx(None, 0)  # the multithreaded apartment WinRT expects
        asyncio.set_event_loop(self.loop)
        self.loop.run_forever()

    def run(self, coro):
        fut = asyncio.run_coroutine_threadsafe(coro, self.loop)
        fut.add_done_callback(lambda f: f.exception() and traceback.print_exception(f.exception(), file=sys.stderr))
        return fut

    def post(self, fn):
        self._posted.emit(fn)

    @Slot(object)
    def _run_posted(self, fn):
        fn()


async def radio(kind):
    for r in await Radio.get_radios_async():
        if r.kind == kind:
            return r
    return None


def prop(props, key, unbox):
    try:
        return unbox(props.lookup(key)) if props.has_key(key) else None
    except Exception:
        return None


# ---- Wi-Fi ----

class WifiNetwork(QObject):
    changed = Signal()
    connectedChanged = Signal()
    connectionFailed = Signal(int)

    def __init__(self, wlan, ssid):
        super().__init__()
        self._wlan, self._name = wlan, ssid
        self._known = self._connected = False
        self._strength, self._security, self._state = 0.0, 0, CONNECTION["Disconnected"]
        self.net = None  # the WiFiAvailableNetwork to join

    def update(self, known, connected, strength, security, net):
        if net is not None:
            self.net = net
        if self._state == CONNECTION["Connecting"] and not connected:
            connected_state = self._state  # still joining: keep showing it
        else:
            connected_state = CONNECTION["Connected" if connected else "Disconnected"]
        new = (known, strength, security, connected_state)
        if new != (self._known, self._strength, self._security, self._state):
            self._known, self._strength, self._security, self._state = new
            self.changed.emit()
        if connected != self._connected:
            self._connected = connected
            self.connectedChanged.emit()

    def joining(self, on):
        self._state = CONNECTION["Connecting" if on else ("Connected" if self._connected else "Disconnected")]
        self.changed.emit()

    name = Property(str, lambda s: s._name, constant=True)
    known = Property(bool, lambda s: s._known, notify=changed)
    connected = Property(bool, lambda s: s._connected, notify=connectedChanged)
    signalStrength = Property(float, lambda s: s._strength, notify=changed)  # 0..1
    security = Property(int, lambda s: s._security, notify=changed)
    state = Property(int, lambda s: s._state, notify=changed)

    @Slot()
    def connect(self):
        self._wlan.join(self, None)

    @Slot(str)
    def connectWithPsk(self, psk):
        self._wlan.join(self, psk)


class Wlan(QObject):
    changed = Signal()
    wifiOnChanged = Signal()

    def __init__(self, worker):
        super().__init__()
        self._w = worker
        self._present = self._on = False
        self._nets = {}  # ssid -> WifiNetwork, kept so the pages' rows stay put between scans
        self._list = []
        self._adapter = None
        self._scanning = False
        self._busy = False
        self._known, self._known_at = set(), 0.0
        self._last_scan = 0.0
        QTimer(self, interval=4000, timeout=self._poll).start()
        self._poll()

    def _poll(self):
        if not self._busy:
            self._busy = True
            self._w.run(self._refresh()).add_done_callback(lambda f: setattr(self, "_busy", False))

    async def _refresh(self):
        r = await radio(RadioKind.WI_FI)
        if self._adapter is None and r is not None:
            if await WiFiAdapter.request_access_async() == WiFiAccessStatus.ALLOWED:
                found = await WiFiAdapter.find_all_adapters_async()
                self._adapter = found[0] if len(found) else None
        on = r is not None and r.state == RadioState.ON
        seen, ssid, bars = {}, "", None
        if self._adapter is not None and on:
            if self._scanning and time.monotonic() - self._last_scan > 10:
                self._last_scan = time.monotonic()
                await self._adapter.scan_async()
            for n in self._adapter.network_report.available_networks:
                strength = n.signal_bars / 4
                if n.ssid not in seen or strength > seen[n.ssid][0]:  # one row per name, its strongest radio
                    seen[n.ssid] = (strength, SECURITY[AUTH.get(n.security_settings.network_authentication_type, "Unknown")], n)
            prof = await self._adapter.network_adapter.get_connected_profile_async()
            if prof is not None and prof.is_wlan_connection_profile:
                ssid = prof.wlan_connection_profile_details.get_connected_ssid()
                bars = prof.get_signal_bars()
        if time.monotonic() - self._known_at > 30:
            f = ConnectionProfileFilter()
            f.is_wlan_connection_profile = True
            self._known = {p.profile_name for p in await NetworkInformation.find_connection_profiles_async(f)}
            self._known_at = time.monotonic()
        known = set(self._known)
        self._w.post(lambda: self._apply(r is not None, on, seen, ssid, bars, known))

    def _apply(self, present, on, seen, ssid, bars, known):
        if ssid and ssid not in seen:  # joined but not in the last report: show it anyway
            seen[ssid] = ((bars or 0) / 5, SECURITY["Unknown"], None)
        for name, (strength, security, net) in seen.items():
            n = self._nets.get(name) or self._nets.setdefault(name, WifiNetwork(self, name))
            n.update(name in known, name == ssid, strength, security, net)
        for name in [k for k in self._nets if k not in seen]:
            self._nets.pop(name)
        fresh = [self._nets[k] for k in seen]
        flip = on != self._on
        if (present, on) != (self._present, self._on) or fresh != self._list:
            self._present, self._on, self._list = present, on, fresh
            self.changed.emit()
        if flip:
            self.wifiOnChanged.emit()

    def join(self, network, psk):
        if network.net is None or self._adapter is None:
            network.connectionFailed.emit(FAIL["WifiNetworkLost"])
            return
        network.joining(True)

        async def go():
            kind = WiFiReconnectionKind.AUTOMATIC
            if psk is None:
                res = await self._adapter.connect_async(network.net, kind)
            else:
                cred = PasswordCredential()
                cred.password = psk
                res = await self._adapter.connect_with_password_credential_async(network.net, kind, cred)
            status = res.connection_status
            self._known_at = 0  # a password that worked is a saved network now

            def done():
                network.joining(False)
                if status != WiFiConnectionStatus.SUCCESS:
                    network.connectionFailed.emit(FAIL[WHY.get(status, "Unknown")])
                self._poll()
            self._w.post(done)
        self._w.run(go())

    present = Property(bool, lambda s: s._present, notify=changed)
    wifiOn = Property(bool, lambda s: s._on, notify=wifiOnChanged)
    networks = Property(list, lambda s: s._list, notify=changed)

    @Slot()
    def toggleWifi(self):
        async def go():
            r = await radio(RadioKind.WI_FI)
            if r is not None:
                await Radio.request_access_async()
                await r.set_state_async(RadioState.OFF if r.state == RadioState.ON else RadioState.ON)
            self._w.post(self._poll)
        self._w.run(go())

    @Slot(bool)
    def scan(self, on):
        self._scanning = on
        if on:
            self._last_scan = 0
            self._poll()


# ---- Bluetooth ----

def bt_icon(major, minor):
    """The freedesktop icon name crema's page turns into a glyph, from the device's class."""
    if major == 1:
        return "computer"
    if major == 2:
        return "phone"
    if major == 4:
        return "audio-headphones" if minor in (1, 2, 6) else "audio-card"
    if major == 5:
        kind = (minor or 0) >> 4
        return "input-keyboard" if kind & 1 else "input-mouse" if kind & 2 else "input-gaming"
    return ""


class BtDevice(QObject):
    changed = Signal()
    pairedChanged = Signal()

    def __init__(self, blue, info):
        super().__init__()
        self._blue, self.info = blue, info
        self._name, self._icon = info.name, ""
        self._paired = self._connected = self._pairing = False
        self._just_paired = False

    def update(self, info, paired, connected, icon):
        self.info = info
        new = (info.name, connected, icon or self._icon)
        if new != (self._name, self._connected, self._icon):
            self._name, self._connected, self._icon = new
            self.changed.emit()
        if paired != self._paired:
            self._paired = paired
            self.pairedChanged.emit()

    name = Property(str, lambda s: s._name, notify=changed)
    deviceName = Property(str, lambda s: s._name, notify=changed)
    icon = Property(str, lambda s: s._icon, notify=changed)
    paired = Property(bool, lambda s: s._paired, notify=pairedChanged)
    bonded = Property(bool, lambda s: s._paired, notify=pairedChanged)
    connected = Property(bool, lambda s: s._connected, notify=changed)
    pairing = Property(bool, lambda s: s._pairing, notify=changed)
    state = Property(int, lambda s: BT_STATE["Connected" if s._connected else "Disconnected"], notify=changed)
    battery = Property(float, lambda s: 0.0, constant=True)
    batteryAvailable = Property(bool, lambda s: False, constant=True)
    # Windows reconnects paired devices on its own: trust is implied
    trusted = Property(bool, lambda s: s._paired, lambda s, v: None, notify=pairedChanged)

    @Slot()
    def connect(self):
        if self._just_paired:  # crema connects right after pairing; Windows already does
            self._just_paired = False
            return
        self._blue.settings()

    @Slot()
    def disconnect(self):
        self._blue.settings()

    @Slot()
    def pair(self):
        self._pairing = True
        self.changed.emit()

        async def go():
            res = await self.info.pairing.pair_async()
            ok = res.status in (DevicePairingResultStatus.PAIRED, DevicePairingResultStatus.ALREADY_PAIRED)

            def done():
                self._pairing = False
                self._just_paired = ok
                self.changed.emit()
                if ok and not self._paired:
                    self._paired = True
                    self.pairedChanged.emit()
                self._blue._poll()
            self._blue._w.post(done)
        self._blue._w.run(go())


class Blue(QObject):
    changed = Signal()
    onChanged = Signal()

    def __init__(self, worker):
        super().__init__()
        self._w = worker
        self._present = self._on = self._discovering = False
        self._devs, self._list = {}, []
        self._near = {}  # id -> DeviceInformation, found by the search while it runs
        self._watcher = None
        self._busy = False
        QTimer(self, interval=5000, timeout=self._poll).start()
        self._poll()

    def _poll(self):
        if not self._busy:
            self._busy = True
            self._w.run(self._refresh()).add_done_callback(lambda f: setattr(self, "_busy", False))

    async def _refresh(self):
        r = await radio(RadioKind.BLUETOOTH)
        on = r is not None and r.state == RadioState.ON
        found = []
        if on:  # the paired devices Windows keeps: answers at once, where a search would take ~30 s
            for d in await DeviceInformation.find_all_async_with_kind_aqs_filter_and_additional_properties(
                    f"{BT_AQS} AND {AEP}IsPaired:={TRUE} AND {AEP}Bluetooth.IssueInquiry:={FALSE}",
                    BT_PROPS, DeviceInformationKind.ASSOCIATION_ENDPOINT):
                found.append(d)
        self._w.post(lambda: self._apply(r is not None, on, found))

    def _apply(self, present, on, found):
        ids = []
        paired_ids = {i.id for i in found}
        for info in found + [i for k, i in self._near.items() if k not in paired_ids]:
            p = info.properties
            d = self._devs.get(info.id) or self._devs.setdefault(info.id, BtDevice(self, info))
            d.update(info, bool(prop(p, BT_PROPS[0], unbox_boolean)), bool(prop(p, BT_PROPS[1], unbox_boolean)),
                     bt_icon(prop(p, BT_PROPS[2], unbox_uint32), prop(p, BT_PROPS[3], unbox_uint32)))
            ids.append(info.id)
        for k in [k for k in self._devs if k not in ids and not self._devs[k]._pairing]:
            self._devs.pop(k)
        fresh = list(self._devs.values())
        flip = on != self._on
        if (present, on) != (self._present, self._on) or fresh != self._list:
            self._present, self._on, self._list = present, on, fresh
            self.changed.emit()
        if flip:
            self.onChanged.emit()
            if not on:
                self._set_discovering(False)

    # ---- the search: a watcher reports devices as they answer (classic inquiry and LE adverts) ----
    def _search(self, on):
        if on and self._watcher is None:
            w = self._watcher = DeviceInformation.create_watcher_with_kind_aqs_filter_and_additional_properties(
                f"{BT_AQS} AND {AEP}Bluetooth.IssueInquiry:={TRUE}", BT_PROPS, DeviceInformationKind.ASSOCIATION_ENDPOINT)
            w.add_added(lambda _, info: self._w.post(lambda: self._found(w, info)))
            w.add_updated(lambda _, upd: self._w.post(lambda: self._changed(w, upd)))
            w.add_removed(lambda _, upd: self._w.post(lambda: self._gone(w, upd.id)))
            w.start()
        elif not on and self._watcher is not None:
            w, self._watcher = self._watcher, None
            if w.status in (DeviceWatcherStatus.STARTED, DeviceWatcherStatus.ENUMERATION_COMPLETED):
                w.stop()
            self._near.clear()
            self._poll()

    def _found(self, w, info):
        if w is self._watcher and info.name:  # nameless adverts are beacons, not devices to pair
            self._near[info.id] = info
            self._apply(self._present, self._on, [d.info for d in self._list if d.paired])

    def _changed(self, w, upd):
        if w is self._watcher and upd.id in self._near:
            self._near[upd.id].update(upd)
            self._apply(self._present, self._on, [d.info for d in self._list if d.paired])

    def _gone(self, w, id):
        if w is self._watcher and self._near.pop(id, None) is not None:
            self._apply(self._present, self._on, [d.info for d in self._list if d.paired])

    def settings(self):
        QDesktopServices.openUrl(QUrl("ms-settings:bluetooth"))

    def _set_discovering(self, on):
        if on != self._discovering:
            self._discovering = on
            self.changed.emit()
            self._search(on)

    present = Property(bool, lambda s: s._present, notify=changed)
    on = Property(bool, lambda s: s._on, notify=onChanged)
    enabled = Property(bool, lambda s: s._on, notify=onChanged)
    discovering = Property(bool, lambda s: s._discovering, _set_discovering, notify=changed)
    devices = Property(list, lambda s: s._list, notify=changed)

    @Slot()
    def toggle(self):
        async def go():
            r = await radio(RadioKind.BLUETOOTH)
            if r is not None:
                await Radio.request_access_async()
                await r.set_state_async(RadioState.OFF if r.state == RadioState.ON else RadioState.ON)
            self._w.post(self._poll)
        self._w.run(go())
