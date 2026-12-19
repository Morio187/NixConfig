pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// Screen tools: a region screenshot (saved and copied), a picked colour (copied), and the text in a
// dragged area (a QR or bar code if there is one, else OCR; copied). Results go out as signals; modules/capture shows them as prints.
// A scrolling screenshot grabs one area again and again while the user scrolls; services/scrollshot.py stitches it.
// wl-copy forks to serve the clipboard, so its output goes to /dev/null or the collector never finishes.
Singleton {
    id: root

    readonly property string dir: Quickshell.env("HOME") + "/Pictures/Screenshots"
    // An area is being picked: click rings stay off, so they neither cover slurp mid-drag nor land in the shot.
    readonly property bool busy: shooter.running || picker.running || reader.running || glancer.running || scroller.running
    // The area being scrolled, in layout pixels ({x, y, w, h}), once it is picked; null otherwise.
    property var scrollArea: null

    signal shot(file: string)
    signal tasted(hex: string)
    signal glanced(file: string) // an area to show the barista, in $XDG_RUNTIME_DIR (gone at logout)

    function screenshot(): void {
        shooter.running = true;
    }
    function pick(): void {
        picker.running = true;
    }
    function read(): void {
        reader.running = true;
    }
    function glance(): void {
        glancer.running = true;
    }
    // Pick an area and start grabbing; the same key again finishes and saves.
    function scrollshot(): void {
        if (!scroller.running)
            scroller.running = true;
        else if (scrollArea)
            scroller.signal(15);
    }

    // slurp's own veil is a faint white that vanishes on latte: a roast veil with a crema edge instead.
    // slurp reads preset boxes from a stdin that is not a terminal, and Process's stdin pipe never closes: /dev/null.
    Process {
        id: shooter
        command: ["sh", "-c", 'g=$(slurp -b \'#1c14104d\' -c \'#d9a877ff\' -w 2 < /dev/null) || exit 0; mkdir -p "$1" && f="$1/$(date +%Y-%m-%d_%H-%M-%S).png" && grim -g "$g" "$f" || exit 1; wl-copy -t image/png < "$f" > /dev/null 2>&1; echo "$f"', "sh", root.dir]
        stdout: StdioCollector {
            onStreamFinished: if (text.trim()) {
                Sounds.play("shot");
                root.shot(text.trim());
            }
        }
    }

    Process {
        id: scroller
        command: ["sh", "-c", 'g=$(slurp -b \'#1c14104d\' -c \'#d9a877ff\' -w 2 < /dev/null) || exit 0; echo "area $g"; exec python3 "$2" "$g" "$1"', "sh", root.dir, Quickshell.shellPath("services/scrollshot.py")]
        onRunningChanged: if (!running) root.scrollArea = null
        stdout: SplitParser {
            onRead: line => {
                const m = /^area (-?\d+),(-?\d+) (\d+)x(\d+)$/.exec(line);
                if (m) {
                    root.scrollArea = { x: +m[1], y: +m[2], w: +m[3], h: +m[4] };
                } else if (line.endsWith(".png")) {
                    Quickshell.execDetached(["sh", "-c", 'wl-copy -t image/png < "$1" > /dev/null 2>&1', "sh", line]);
                    Sounds.play("shot");
                    root.shot(line);
                }
            }
        }
    }

    Process {
        id: glancer
        command: ["sh", "-c", 'g=$(slurp -b \'#1c14104d\' -c \'#d9a877ff\' -w 2 < /dev/null) || exit 0; f=$(mktemp -p "$XDG_RUNTIME_DIR" --suffix .png crema-show-XXXXXX) && grim -g "$g" "$f" && echo "$f"']
        stdout: StdioCollector {
            onStreamFinished: if (text.trim()) root.glanced(text.trim())
        }
    }

    Process {
        id: picker
        command: ["sh", "-c", 'c=$(hyprpicker -f hex) && [ -n "$c" ] && printf %s "$c" | wl-copy > /dev/null 2>&1; echo "$c"']
        stdout: StdioCollector {
            onStreamFinished: if (/^#[0-9a-f]{6}$/i.test(text.trim())) root.tasted(text.trim().toUpperCase())
        }
    }

    // Prints "qr" or "read" once an area was dragged, then the code or text; nothing at all when the drag is cancelled.
    Process {
        id: reader
        command: ["sh", "-c", 'g=$(slurp -b \'#1c14104d\' -c \'#d9a877ff\' -w 2 < /dev/null) || exit 0; f=$(mktemp --suffix .png); grim -g "$g" "$f"; t=$(zbarimg -q --raw "$f" 2> /dev/null | sed "s/[[:space:]]*$//"); if [ -n "$t" ]; then echo qr; else echo read; t=$(tesseract "$f" stdout -l eng+deu 2> /dev/null | sed "s/[[:space:]]*$//"); fi; rm -f "$f"; if [ -n "$(printf %s "$t" | tr -d "[:space:]")" ]; then printf %s "$t" | wl-copy > /dev/null 2>&1; printf %s "$t"; fi']
        stdout: StdioCollector {
            onStreamFinished: {
                const qr = text.startsWith("qr\n");
                if (!qr && !text.startsWith("read"))
                    return;
                const t = text.slice(qr ? 3 : 5).trim();
                const excerpt = (t.length > 160 ? t.slice(0, 160) + "…" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
                if (qr) {
                    const link = /^[a-z][\w+.-]*:\/\/\S+$/i.test(t);
                    Notifs.fake("Copied the code", excerpt, "Reader", link ? { actions: [{ identifier: "open", text: "Open link", invoke: () => Qt.openUrlExternally(t) }] } : {});
                    return;
                }
                if (!t) {
                    Notifs.fake("No text found", "Nothing readable in that area.", "Reader");
                    return;
                }
                const words = t.split(/\s+/).length;
                Notifs.fake(`Copied ${words} ${words === 1 ? "word" : "words"}`, excerpt, "Reader");
            }
        }
    }
}
