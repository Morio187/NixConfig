"""The launcher's menu on Windows: the Start menu's apps (Get-StartApps, the list Start itself shows),
ordering one through the shell's AppsFolder, running a command, a web search, and crema's own small
state files (regulars.json, napkin.txt) in %LOCALAPPDATA%\\crema.
"""
import json, os, subprocess, winreg
from urllib.parse import quote

import psutil

from PySide6.QtCore import Property, QObject, QProcess, QUrl, Signal, Slot
from PySide6.QtGui import QDesktopServices

STATE = os.path.join(os.environ["LOCALAPPDATA"], "crema")
NO_WINDOW = 0x08000000  # CREATE_NO_WINDOW
LIST = ("[Console]::OutputEncoding = [Text.Encoding]::UTF8; "
        "Get-StartApps | Select-Object Name, AppID | ConvertTo-Json -Compress")


def app_path(exe):
    """Where an App Paths program lives (firefox.exe is not on PATH), or None."""
    for root in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
        try:
            with winreg.OpenKey(root, rf"Software\Microsoft\Windows\CurrentVersion\App Paths\{exe}") as k:
                return winreg.QueryValue(k, None)
        except OSError:
            pass
    return None


class Apps(QObject):
    changed = Signal()
    ordered = Signal()  # an app ordered from the launcher: its first window gets the pour

    def __init__(self):
        super().__init__()
        self._apps = []
        self._proc = None
        self.refresh()

    @Slot()
    def refresh(self):
        """Read the list again in the background; the launcher shows the last one meanwhile."""
        if self._proc is not None:
            return
        self._proc = QProcess(self)
        self._proc.finished.connect(self._read)
        self._proc.start("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", LIST])

    def _read(self):
        out = bytes(self._proc.readAllStandardOutput()).decode("utf-8-sig", "replace")
        self._proc.deleteLater()
        self._proc = None
        try:
            rows = json.loads(out or "[]")
        except ValueError:
            return
        apps = []
        for r in rows if isinstance(rows, list) else [rows]:
            name, aid = r.get("Name") or "", r.get("AppID") or ""
            # web links and uninstallers sit in the Start menu too; they are not apps to order
            if not name or not aid or aid.startswith(("http:", "https:")) or "uninstall" in name.lower():
                continue
            apps.append({"id": aid, "name": name, "genericName": "", "comment": "", "keywords": [],
                         "icon": "image://icon/" + quote("shell:AppsFolder\\" + aid, safe="")})
        apps.sort(key=lambda a: a["name"].lower())
        if apps != self._apps:
            self._apps = apps
            self.changed.emit()

    apps = Property(list, lambda s: s._apps, notify=changed)

    @Slot(str)
    def launch(self, aid):
        QProcess.startDetached("explorer.exe", ["shell:AppsFolder\\" + aid])
        if "://" not in aid:  # a steam://rungameid shortcut is a game: no pour
            self.ordered.emit()

    @Slot(str)
    def run(self, command):
        shell = "pwsh.exe" if app_path("pwsh.exe") or os.path.exists(
            os.path.join(os.environ["LOCALAPPDATA"], r"Microsoft\WindowsApps\pwsh.exe")) else "powershell.exe"
        subprocess.Popen([shell, "-NoProfile", "-Command", command], creationflags=NO_WINDOW,
                         cwd=os.path.expanduser("~"))

    @Slot(str)
    def search(self, term):
        firefox = app_path("firefox.exe")
        if firefox:
            subprocess.Popen([firefox, "--search", term])
        else:
            QDesktopServices.openUrl(QUrl("https://www.bing.com/search?q=" + quote(term)))

    # ---- crema's state files: Quickshell.statePath and FileView stand-ins ----
    @Slot(str, result=str)
    def statePath(self, name):
        return os.path.join(STATE, name)

    @Slot(str, result="QVariant")
    def readFile(self, path):
        """The file's text, or None when it is not there yet."""
        if path == "/proc/net/dev":  # the bar's pour rate reads Linux's counters: write Windows' in that shape
            return "Inter-|\n face |\n" + "".join(
                f"{name}: {c.bytes_recv} 0 0 0 0 0 0 0 {c.bytes_sent} 0 0 0 0 0 0 0\n"
                for name, c in psutil.net_io_counters(pernic=True).items()
                if not name.startswith(("Loopback", "vEthernet")))
        try:
            with open(path, encoding="utf-8") as f:
                return f.read()
        except OSError:
            return None

    @Slot(str, str)
    def writeFile(self, path, text):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text)
        os.replace(tmp, path)
