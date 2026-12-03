"""Windows' media sessions (the transport controls every player reports to: Spotify, a browser tab, Media
Player) as Quickshell's Mpris: Mpris.players lists them, each an MprisPlayer with the fields crema's
Players, MediaBoard and MediaCard read. Cover art is written to %LOCALAPPDATA%\\crema\\art for the Image.
"""
import hashlib, os, time

from PySide6.QtCore import Property, QObject, QUrl, Signal, Slot
from winrt.windows.media.control import (
    GlobalSystemMediaTransportControlsSessionManager as Manager,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status)
from winrt.windows.storage.streams import DataReader

from apps import STATE
from models import ListValues

ART = os.path.join(STATE, "art")


async def art_of(thumb):
    """The cover as a file URL, or "" when the player gives none."""
    if thumb is None:
        return ""
    stream = await thumb.open_read_async()
    reader = DataReader(stream)
    n = await reader.load_async(stream.size)
    data = bytearray(n)
    reader.read_bytes(data)
    path = os.path.join(ART, hashlib.sha1(data).hexdigest()[:16])
    if not os.path.exists(path):
        os.makedirs(ART, exist_ok=True)
        with open(path, "wb") as f:
            f.write(data)
    return QUrl.fromLocalFile(path).toString()


class MprisPlayer(QObject):
    changed = Signal()
    isPlayingChanged = Signal()
    trackTitleChanged = Signal()
    positionChanged = Signal()  # crema emits it every second to move the progress line

    def __init__(self, worker, session):
        super().__init__()
        self._w, self._s = worker, session
        self._title = self._artist = self._art = ""
        self._playing = self._next = self._prev = self._toggle = False
        self._length = self._pos = 0.0
        self._at = time.monotonic()  # when _pos was read
        session.add_media_properties_changed(lambda *_: worker.run(self._read_track()))
        session.add_playback_info_changed(lambda *_: worker.run(self._read_state()))
        session.add_timeline_properties_changed(lambda *_: worker.run(self._read_state()))
        worker.run(self._read_track())
        worker.run(self._read_state())

    async def _read_track(self):
        p = await self._s.try_get_media_properties_async()
        if p is None:
            return
        art = await art_of(p.thumbnail)
        self._w.post(lambda: self._set_track(p.title or "", p.artist or "", art))

    async def _read_state(self):
        info, tl = self._s.get_playback_info(), self._s.get_timeline_properties()
        c = info.controls
        state = (info.playback_status == Status.PLAYING, c.is_next_enabled, c.is_previous_enabled,
                 c.is_play_pause_toggle_enabled, tl.end_time.total_seconds(), tl.position.total_seconds())
        self._w.post(lambda: self._set_state(*state))

    def _set_track(self, title, artist, art):
        title_changed = title != self._title
        self._title, self._artist, self._art = title, artist, art
        self.changed.emit()
        if title_changed:
            self.trackTitleChanged.emit()

    def _set_state(self, playing, nxt, prev, toggle, length, pos):
        was = self._playing
        self._playing, self._next, self._prev, self._toggle = playing, nxt, prev, toggle
        self._length, self._pos, self._at = length, pos, time.monotonic()
        self.changed.emit()
        self.positionChanged.emit()
        if playing != was:
            self.isPlayingChanged.emit()

    def _position(self):
        moved = time.monotonic() - self._at if self._playing else 0.0
        return min(self._pos + moved, self._length) if self._length > 0 else 0.0

    trackTitle = Property(str, lambda s: s._title, notify=trackTitleChanged)
    trackArtist = Property(str, lambda s: s._artist, notify=changed)
    trackArtUrl = Property(str, lambda s: s._art, notify=changed)
    isPlaying = Property(bool, lambda s: s._playing, notify=isPlayingChanged)
    canGoNext = Property(bool, lambda s: s._next, notify=changed)
    canGoPrevious = Property(bool, lambda s: s._prev, notify=changed)
    canTogglePlaying = Property(bool, lambda s: s._toggle, notify=changed)
    length = Property(float, lambda s: s._length, notify=changed)
    position = Property(float, _position, notify=positionChanged)

    def _do(self, op):
        async def go():
            await getattr(self._s, op)()
        self._w.run(go())

    @Slot()
    def togglePlaying(self):
        self._do("try_toggle_play_pause_async")

    @Slot()
    def next(self):
        self._do("try_skip_next_async")

    @Slot()
    def previous(self):
        self._do("try_skip_previous_async")

    @Slot()
    def stop(self):
        self._do("try_stop_async")


class Mpris(QObject):
    def __init__(self, worker):
        super().__init__()
        self._w = worker
        self._players = ListValues(self)
        self._by_id = {}
        worker.run(self._start())

    async def _start(self):
        mgr = await Manager.request_async()
        mgr.add_sessions_changed(lambda m, _: self._w.post(lambda: self._update(m.get_sessions())))
        sessions = mgr.get_sessions()
        self._w.post(lambda: self._update(sessions))

    def _update(self, sessions):
        """Keep the player of a session that stays, so what QML holds (Players.last) stays valid."""
        by_id, seen = {}, {}
        for s in sessions:
            app = s.source_app_user_model_id
            seen[app] = seen.get(app, 0) + 1
            key = f"{app}#{seen[app]}"  # a browser can hold more than one session
            by_id[key] = self._by_id.get(key) or MprisPlayer(self._w, s)
        self._by_id = by_id
        self._players.values = list(by_id.values())

    players = Property(QObject, lambda s: s._players, constant=True)
