import QtQuick
import Quickshell
import Quickshell.Io
import qs.services

// Hyprland's live values for some options, read once when a pane opens. value() prefers what Settings
// saved (Prefs.hypr), so a change shows at once without reading Hyprland again.
Scope { // not an Item, so a layout leaves no gap for it
    id: root

    required property var paths // dotted, as in Prefs.hypr: "input.touchpad.tap_to_click"
    property var live: ({})

    function value(path: string): var {
        return Prefs.hypr[path] ?? live[path];
    }

    Process {
        running: true
        // one JSON object a line: { option, int | float | bool | str, set }
        command: ["sh", "-c", root.paths.map(p => `hyprctl getoption ${p.replace(/\./g, ":")} -j | tr -d '\\n'; echo`).join("; ")]
        stdout: StdioCollector {
            onStreamFinished: {
                const out = {};
                text.trim().split("\n").forEach((line, i) => {
                    try {
                        const o = JSON.parse(line);
                        out[root.paths[i]] = o.str ?? o.bool ?? o.float ?? o.int;
                    } catch (e) {}
                });
                root.live = out;
            }
        }
    }
}
