"""crema cursors for Windows: the same drawings as cursors-crema/build.py, written as .cur and .ani.

    python windows/cursors/build.py <out dir>     # needs PySide6 (QtSvg renders the SVG)

Writes <out>/crema-latte/*.cur|.ani and <out>/crema-espresso/..., one file per Windows cursor role.
windows/install.ps1 -Part cursors builds into %LOCALAPPDATA%\\crema\\cursors and registers both as
cursor schemes, which Auto Dark Mode switches between.
"""
import importlib.util, os, re, struct, sys

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
from PySide6.QtCore import QByteArray, QRectF, Qt
from PySide6.QtGui import QGuiApplication, QImage, QPainter
from PySide6.QtSvg import QSvgRenderer

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("crema_cursors", os.path.join(HERE, "..", "..", "cursors-crema", "build.py"))
cc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cc)

SIZES = [32, 48, 64, 96]  # Windows picks the nearest to cursor size x display scale
JIFFY = 1000 / 60

# Windows role -> (draw, hotspot on the 32 grid, frames). Roles left out keep the Windows default.
ROLES = {
    "Arrow": (cc.stirrer, (5, 3), 1),
    "Hand": (cc.hand, (12.7, 3), 1),
    "IBeam": (cc.sugar, (16, 16), 1),
    "Wait": (cc.cup, (16, 16), cc.WAIT_FRAMES),
    "AppStarting": (cc.progress, (5, 3), cc.WAIT_FRAMES),
    "SizeWE": (cc.tongs, (16, 16), 1),
    "SizeNS": (lambda c: cc.tongs(c, 90), (16, 16), 1),
    "SizeNWSE": (lambda c: cc.tongs(c, 45, 0.85), (16, 16), 1),
    "SizeNESW": (lambda c: cc.tongs(c, -45, 0.85), (16, 16), 1),
    "SizeAll": (cc.tray_top, (16, 16), 1),
}


def qt_svg(body):
    """cc.svg(body), rewritten into features QtSvg renders: clipPath -> mask, feDropShadow -> primitives."""
    s = cc.svg(body)
    clips = re.findall(r'<clipPath id="(\w+)">(.*?)</clipPath>', s)
    s = re.sub(r"<clipPath.*?</clipPath>", "", s)
    s = re.sub(r'clip-path="url\(#(\w+)\)"', r'mask="url(#\1)"', s)
    masks = "".join(f'<mask id="{i}" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">'
                    f'<g fill="#fff">{d}</g></mask>' for i, d in clips)
    shadow = re.search(r"<feDropShadow([^>]*)/>", s)
    a = dict(re.findall(r'([\w-]+)="([^"]*)"', shadow.group(1)))
    s = s.replace(shadow.group(0),
                  f'<feGaussianBlur in="SourceAlpha" stdDeviation="{a["stdDeviation"]}"/>'
                  f'<feOffset dx="{a["dx"]}" dy="{a["dy"]}" result="o"/>'
                  f'<feFlood flood-color="{a["flood-color"]}" flood-opacity="{a["flood-opacity"]}"/>'
                  '<feComposite in2="o" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>')
    return s.replace("<defs>", "<defs>" + masks, 1)


def render(svg_text, size):
    """SVG -> BGRA bytes, top row first, straight (not premultiplied) alpha."""
    img = QImage(size, size, QImage.Format_ARGB32)
    img.fill(Qt.transparent)
    p = QPainter(img)
    p.setRenderHint(QPainter.Antialiasing)
    QSvgRenderer(QByteArray(svg_text.encode())).render(p, QRectF(0, 0, size, size))
    p.end()
    return bytes(img.constBits())  # Format_ARGB32 is BGRA in memory on little-endian


def dib(size, bgra):
    """One .cur image: BITMAPINFOHEADER, bottom-up 32-bit colour, then an all-clear AND mask."""
    stride = size * 4
    rows = b"".join(bgra[y * stride:(y + 1) * stride] for y in reversed(range(size)))
    mask = bytes(((size + 31) // 32) * 4 * size)
    head = struct.pack("<IiiHHIIiiII", 40, size, size * 2, 1, 32, 0, len(rows) + len(mask), 0, 0, 0, 0)
    return head + rows + mask


def cur(images):
    """images: (size, xhot, yhot, dib bytes) -> .cur file."""
    out = struct.pack("<HHH", 0, 2, len(images))
    pos = 6 + 16 * len(images)
    entries, data = b"", b""
    for size, xh, yh, d in images:
        entries += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, xh, yh, len(d), pos)
        data += d
        pos += len(d)
    return out + entries + data


def ani(frames, delay_ms):
    """frames: .cur files -> RIFF ACON animated cursor."""
    def chunk(tag, body):
        return tag + struct.pack("<I", len(body)) + body + (b"\0" if len(body) % 2 else b"")
    n = len(frames)
    anih = struct.pack("<9I", 36, n, n, 0, 0, 0, 0, max(1, round(delay_ms / JIFFY)), 1)  # flags: AF_ICON
    fram = b"fram" + b"".join(chunk(b"icon", f) for f in frames)
    body = b"ACON" + chunk(b"anih", anih) + chunk(b"LIST", fram)
    return b"RIFF" + struct.pack("<I", len(body)) + body


def build(out):
    for theme, c in cc.THEMES.items():
        d = os.path.join(out, theme)
        os.makedirs(d, exist_ok=True)
        for role, (draw, (hx, hy), frames) in ROLES.items():
            files = []
            for fr in range(frames):
                body = draw(c, fr, frames) if frames > 1 else draw(c)
                files.append(cur([(s, round(hx * s / 32), round(hy * s / 32), dib(s, render(qt_svg(body), s)))
                                  for s in SIZES]))
            name, data = (f"{role}.ani", ani(files, cc.WAIT_DELAY)) if frames > 1 else (f"{role}.cur", files[0])
            with open(os.path.join(d, name), "wb") as f:
                f.write(data)
        print(f"crema: {theme} -> {d}")


if __name__ == "__main__":
    app = QGuiApplication(sys.argv[:1])
    build(sys.argv[1])
