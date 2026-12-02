pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// Screen tools: a region screenshot (saved and copied), a picked colour (copied), and the text in a
// dragged area (OCR, copied). Results go out as signals; modules/capture shows them as prints.
// wl-copy forks to serve the clipboard, so its output goes to /dev/null or the collector never finishes.
Singleton {
    id: root

    readonly property string dir: Quickshell.env("HOME") + "/Pictures/Screenshots"
    // An area is being picked: click rings stay off, so they neither cover slurp mid-drag nor land in the shot.
    readonly property bool busy: shooter.running || picker.running || reader.running

    signal shot(file: string)
    signal tasted(hex: string)

    function screenshot(): void {
        shooter.running = true;
    }
    function pick(): void {
        picker.running = true;
    }
    function read(): void {
        reader.running = true;
    }

    // slurp's own veil is a faint white that vanishes on latte: a roast veil with a crema edge instead.
    // slurp reads preset boxes from a stdin that is not a terminal, and Process's stdin pipe never closes: /dev/null.
    Process {
        id: shooter
        command: ["sh", "-c", 'g=$(slurp -b \'#1c14104d\' -c \'#d9a877ff\' -w 2 < /dev/null) || exit 0; mkdir -p "$1" && f="$1/$(date +%Y-%m-%d_%H-%M-%S).png" && grim -g "$g" "$f" || exit 1; wl-copy -t image/png < "$f" > /dev/null 2>&1; echo "$f"', "sh", root.dir]
        stdout: StdioCollector {
            onStreamFinished: if (text.trim()) root.shot(text.trim())
        }
    }

    Process {
        id: picker
        command: ["sh", "-c", 'c=$(hyprpicker -f hex) && [ -n "$c" ] && printf %s "$c" | wl-copy > /dev/null 2>&1; echo "$c"']
        stdout: StdioCollector {
            onStreamFinished: if (/^#[0-9a-f]{6}$/i.test(text.trim())) root.tasted(text.trim().toUpperCase())
        }
    }

    // Prints "read" once an area was dragged, then the text; nothing at all when the drag is cancelled.
    Process {
        id: reader
        command: ["sh", "-c", 'g=$(slurp -b \'#1c14104d\' -c \'#d9a877ff\' -w 2 < /dev/null) || exit 0; t=$(grim -g "$g" - | tesseract stdin stdout -l eng+deu 2> /dev/null | sed "s/[[:space:]]*$//"); echo read; if [ -n "$(printf %s "$t" | tr -d "[:space:]")" ]; then printf %s "$t" | wl-copy > /dev/null 2>&1; printf %s "$t"; fi']
        stdout: StdioCollector {
            onStreamFinished: {
                if (!text.startsWith("read"))
                    return;
                const t = text.slice(5).trim();
                if (!t) {
                    Notifs.fake("No text found", "Nothing readable in that area.", "Reader");
                    return;
                }
                const words = t.split(/\s+/).length;
                const excerpt = t.length > 160 ? t.slice(0, 160) + "…" : t;
                Notifs.fake(`Copied ${words} ${words === 1 ? "word" : "words"}`, excerpt.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), "Reader");
            }
        }
    }
}
