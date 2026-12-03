"""crema/services/Capture.qml on Windows: the screen tools' results, as the same two signals.

Screenshots stay Windows' own (Win+Shift+S and PrtSc open the Snipping Tool): the keyboard hook arms
snip(), and the next image the Snipping Tool copies within a minute becomes a polaroid. The tool saves it
to Pictures\\Screenshots itself when its autosave is on; otherwise crema-win saves the copy there.
The colour picker is crema-win's (Win+Shift+C): every screen is frozen as it was, the CremaBar Picker
shows the stills, and the pixel clicked is copied as #RRGGBB."""
import os
import time

from PySide6.QtCore import Property, QObject, QProcess, QStandardPaths, QTimer, Signal, Slot
from PySide6.QtGui import QGuiApplication, QImage
from PySide6.QtQuick import QQuickImageProvider


class Capture(QObject):
    shot = Signal(str)    # a screenshot's path, "/C:/…", so QML's "file://" + path is a file URL
    tasted = Signal(str)  # a picked colour, "#C08552"
    changed = Signal()

    def __init__(self):
        super().__init__()
        self.frames = []  # the frozen screens, in QGuiApplication.screens() order
        self._picking = False
        self._frame = 0   # a new number per freeze, so the stills are not served from Qt's cache
        self._since = 0.0
        self.dir = os.path.join(QStandardPaths.writableLocation(QStandardPaths.PicturesLocation), "Screenshots")
        self._armed = QTimer(self, singleShot=True, interval=60000)
        self._settle = QTimer(self, singleShot=True, interval=1000)
        self._settle.timeout.connect(self._land)
        QGuiApplication.clipboard().dataChanged.connect(self._copied)

    # ---- screenshots ----
    @Slot()
    def snip(self):
        self._since = time.time()
        self._armed.start()

    def _copied(self):
        if self._armed.isActive() and QGuiApplication.clipboard().mimeData().hasImage():
            self._armed.stop()
            self._settle.start()  # the Snipping Tool writes its file a moment after it copies

    def _land(self):
        try:
            names = os.listdir(self.dir)
        except OSError:
            names = []
        saved = [p for p in (os.path.join(self.dir, n) for n in names if n.lower().endswith(".png"))
                 if os.path.getmtime(p) >= self._since]
        if saved:
            path = max(saved, key=os.path.getmtime)
        else:
            img = QGuiApplication.clipboard().image()
            if img.isNull():
                return
            os.makedirs(self.dir, exist_ok=True)
            path = os.path.join(self.dir, time.strftime("%Y-%m-%d_%H-%M-%S.png"))
            img.save(path)
        self.shot.emit("/" + path.replace("\\", "/"))

    @Slot(str)
    def edit(self, file):
        """The polaroid's click: crema opens swappy; Windows has Paint."""
        QProcess.startDetached("mspaint.exe", [os.path.normpath(file.lstrip("/"))])

    # ---- colour picker ----
    @Property(bool, notify=changed)
    def picking(self):
        return self._picking

    @Property(int, notify=changed)
    def frame(self):
        return self._frame

    @Slot()
    def taste(self):
        if self._picking:
            return
        self.frames = [s.grabWindow(0).toImage() for s in QGuiApplication.screens()]
        self._frame += 1
        self._picking = True
        self.changed.emit()

    @Slot()
    def cancel(self):
        self.frames, self._picking = [], False
        self.changed.emit()

    @Slot(int, float, float, result=str)
    def hexAt(self, screen, x, y):
        """The colour under a point of a screen, in Qt's (logical) coordinates on that screen."""
        if screen >= len(self.frames):
            return ""
        img = self.frames[screen]
        s = img.width() / QGuiApplication.screens()[screen].geometry().width()
        px = min(max(int(x * s), 0), img.width() - 1)
        py = min(max(int(y * s), 0), img.height() - 1)
        return img.pixelColor(px, py).name().upper()

    @Slot(int, float, float)
    def pick(self, screen, x, y):
        hex = self.hexAt(screen, x, y)
        self.cancel()
        if hex:
            QGuiApplication.clipboard().setText(hex)
            self.tasted.emit(hex)


class Frozen(QQuickImageProvider):
    """image://freeze/<screen>?<frame>: a screen as it was when the picker opened."""

    def __init__(self, capture):
        super().__init__(QQuickImageProvider.Image)
        self.capture = capture

    def requestImage(self, ident, size, requested):
        i = int(ident.split("?")[0])
        frames = self.capture.frames
        img = frames[i] if i < len(frames) else QImage()
        if size is not None:
            size.setWidth(img.width()); size.setHeight(img.height())
        return img
