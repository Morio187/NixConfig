import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc

// The menu: every keybind that has a description ("Group: Label", set in keybinds.lua), read from Hyprland
// each time the card opens and printed like a café menu, dotted leaders running from each dish to its keys.
// Keys held with the same modifiers fold into one line (Super + 1 … 0); media keys (XF86) stay off the card.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "cheat"
    readonly property var order: ["Shell", "Workspaces", "Windows", "Apps", "Capture", "Media"]
    readonly property int cols: 4 // three ran off a 1200 px screen once Workspaces and Windows shared one
    readonly property int colW: 330
    readonly property int colGap: 40
    readonly property int pad: 40
    readonly property int rowH: 23

    property var sections: [] // [{ name, rows: [{ label, combos: [["Super", "Q"], …] }] }]
    property bool loaded: false

    readonly property var names: ({
        left: "←", right: "→", up: "↑", down: "↓", minus: "-", equal: "=", period: ".", comma: ",",
        backslash: "\\", slash: "/", grave: "`", space: "Space", page_up: "PgUp", page_down: "PgDn",
        escape: "Esc", backspace: "Backspace", tab: "Tab", delete: "Del", return: "Enter", print: "Print",
        super_l: "Super", super_r: "Super", mouse_up: "scroll ↑", mouse_down: "scroll ↓",
        "mouse:272": "left drag", "mouse:273": "right drag"
    })
    // shortcut: binds made by key code are named for the German layout this machine uses; read the keymap if that changes
    readonly property var codes: ({ 20: "ß", 49: "^" })

    // Card presence 0..1. Opening eases out over 200ms, closing leaves in 120ms.
    property real p: open ? 1 : 0
    Behavior on p {
        Anim {
            duration: root.open ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: root.open ? Theme.anim.curve : Theme.anim.exit
        }
    }

    onOpenChanged: if (open) {
        binds.running = true;
        keys.forceActiveFocus();
    }

    Process {
        id: binds
        command: ["hyprctl", "binds", "-j"]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    root.read(JSON.parse(text));
                } catch (e) {
                    root.sections = [];
                }
                root.loaded = true;
            }
        }
    }

    function keyName(b: var): string {
        if (!b.key)
            return codes[b.keycode] ?? "key " + b.keycode;
        return names[b.key.toLowerCase()] ?? (b.key.length === 1 ? b.key.toUpperCase() : b.key[0].toUpperCase() + b.key.slice(1).toLowerCase());
    }

    // one modifier set's keys as chip lists: ten digits become "1 … 0", four arrows one chip, others one line each
    function combos(mask: int, keys: var): var {
        const mods = [[64, "Super"], [4, "Ctrl"], [8, "Alt"], [1, "Shift"]].filter(m => mask & m[0]).map(m => m[1]);
        const k = keys.filter(x => !mods.includes(x));
        if (k.length === 0)
            return [mods];
        if (k.length > 4)
            return [[...mods, k[0] + " … " + k[k.length - 1]]];
        if (k.length === 4 && k.every(x => "←→↑↓".includes(x)))
            return [[...mods, "arrows"]]; // four arrow glyphs are too small to tell apart on one cap
        if (k.length > 2 && k.every(x => x.length === 1))
            return [[...mods, k.join(" ")]];
        return k.map(x => [...mods, x]);
    }

    // the width KeyCap and the chip row below will take, so a row can be planned before it is drawn
    TextMetrics { id: labelM; font.family: Theme.ui; font.pixelSize: Theme.size.body }
    TextMetrics { id: capM; font.family: Theme.ui; font.pixelSize: Theme.size.small; font.weight: Font.Medium }
    function measure(m: var, t: string): real {
        m.text = t;
        return m.advanceWidth;
    }
    function chipsWidth(cs: var): real {
        const one = c => c.reduce((w, k) => w + Math.max(20, measure(capM, k) + 10) + 3, -3);
        return cs.reduce((w, c) => w + one(c) + 28, -28); // 28: "or" and the gaps around it
    }

    function read(list: var): void {
        const rows = {};
        for (const b of list) {
            if (!b.has_description || b.key.startsWith("XF86"))
                continue;
            const r = rows[b.description] ?? (rows[b.description] = { keys: {}, masks: [] });
            if (!r.keys[b.modmask]) {
                r.keys[b.modmask] = [];
                r.masks.push(b.modmask);
            }
            const k = keyName(b);
            if (!r.keys[b.modmask].includes(k))
                r.keys[b.modmask].push(k);
        }
        const groups = {};
        for (const d of Object.keys(rows)) {
            const i = d.indexOf(": ");
            const g = i > 0 ? d.slice(0, i) : "More";
            const r = rows[d];
            if (!groups[g])
                groups[g] = [];
            // two ways to press it are plenty for a card, and the second goes when it would crowd out the label
            const label = i > 0 ? d.slice(i + 2) : d;
            let cs = [].concat(...r.masks.map(m => combos(m, r.keys[m]))).slice(0, 2);
            if (cs.length > 1 && measure(labelM, label) + 24 + chipsWidth(cs) > colW)
                cs = cs.slice(0, 1);
            groups[g].push({ label, combos: cs });
        }
        const rank = g => order.includes(g) ? order.indexOf(g) : order.length;
        sections = Object.keys(groups).sort((a, b) => rank(a) - rank(b)).map(g => ({ name: g, rows: groups[g] }));
    }

    // Sections in `cols` columns: each goes to the column its middle falls in, so the columns come out about even.
    readonly property var columns: {
        const weight = s => s.rows.length + 2;
        const total = sections.reduce((n, s) => n + weight(s), 0);
        const cols = Array.from({ length: root.cols }, () => []);
        let at = 0;
        for (const s of sections) {
            cols[Math.min(root.cols - 1, Math.floor((at + weight(s) / 2) / (total / root.cols)))].push(s);
            at += weight(s);
        }
        return cols.filter(c => c.length);
    }

    PanelWindow {
        visible: root.open || root.p > 0
        color: "transparent"
        anchors { top: true; bottom: true; left: true; right: true }
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.namespace: "crema-cheat"
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

        // Roasted-brown scrim, the same as closing time's
        Rectangle {
            anchors.fill: parent
            color: Theme.dark ? Qt.alpha(Theme.c.sunken, 0.62) : Qt.alpha(Theme.c.ink, 0.5)
            opacity: root.p
            Behavior on color { CAnim {} }
        }
        MouseArea {
            anchors.fill: parent
            onClicked: Svc.State.close()
        }
        Item {
            id: keys
            focus: true
            Keys.onEscapePressed: Svc.State.close()
        }

        Paper {
            id: card

            anchors.centerIn: parent
            width: Math.max(1, root.columns.length) * (root.colW + root.colGap) - root.colGap + 2 * root.pad
            height: body.y + body.height + foot.height + 22 + root.pad
            opacity: root.p
            scale: 0.97 + 0.03 * root.p
            transform: [
                Translate { y: (1 - root.p) * 8 },
                Arrive { p: root.p; w: card.width; h: card.height }
            ]

            MouseArea { anchors.fill: parent }

            Column {
                id: head
                anchors.horizontalCenter: parent.horizontalCenter
                y: root.pad - 6
                spacing: 2

                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    display: true
                    text: "Menu"
                    font.pixelSize: 34
                    font.weight: Font.Medium
                    font.letterSpacing: 1
                }
                // the rule under a menu's title, a bean at its middle
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter
                    spacing: 8
                    Rectangle { anchors.verticalCenter: parent.verticalCenter; width: 64; height: 1; color: Theme.c.inkFaint }
                    CoffeeIcon { name: "bean"; size: 14; filled: true; color: Theme.c.accent; cutColor: Theme.c.surface; rotation: -24 }
                    Rectangle { anchors.verticalCenter: parent.verticalCenter; width: 64; height: 1; color: Theme.c.inkFaint }
                }
                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    topPadding: 2
                    text: "Keyboard shortcuts"
                    color: Theme.c.inkSoft
                    font.italic: true
                }
            }

            Txt {
                anchors.horizontalCenter: parent.horizontalCenter
                y: body.y + 8
                visible: root.loaded && root.sections.length === 0
                text: "No bind has a description yet."
                color: Theme.c.inkSoft
            }

            Row {
                id: body
                x: root.pad
                y: head.y + head.height + 26
                spacing: root.colGap

                Repeater {
                    model: root.columns

                    Column {
                        required property var modelData
                        width: root.colW
                        spacing: 18

                        Repeater {
                            model: parent.modelData

                            Column {
                                id: section
                                required property var modelData
                                width: root.colW

                                Txt {
                                    display: true
                                    bottomPadding: 4
                                    text: section.modelData.name
                                    color: Theme.c.accent
                                    font.pixelSize: Theme.size.title
                                    font.weight: Font.DemiBold
                                    font.capitalization: Font.SmallCaps
                                    font.letterSpacing: 1.2
                                }

                                Repeater {
                                    model: section.modelData.rows

                                    Item {
                                        id: row
                                        required property var modelData
                                        width: root.colW
                                        height: root.rowH

                                        Txt {
                                            id: label
                                            anchors.verticalCenter: parent.verticalCenter
                                            width: Math.min(implicitWidth, row.width - chips.width - 20)
                                            text: row.modelData.label
                                        }
                                        // the dotted leader from the dish to its price
                                        Shape {
                                            id: leader
                                            x: label.width + 6
                                            y: row.height / 2 + 4
                                            width: Math.max(0, chips.x - 6 - x)
                                            height: 2
                                            preferredRendererType: Shape.CurveRenderer
                                            ShapePath {
                                                strokeColor: Theme.c.inkFaint
                                                strokeWidth: 1.2
                                                strokeStyle: ShapePath.DashLine
                                                dashPattern: [0.01, 3]
                                                capStyle: ShapePath.RoundCap
                                                startX: 0
                                                startY: 1
                                                PathLine { x: leader.width; y: 1 }
                                            }
                                        }
                                        Row {
                                            id: chips
                                            anchors.right: parent.right
                                            anchors.verticalCenter: parent.verticalCenter
                                            spacing: 3

                                            Repeater {
                                                model: row.modelData.combos.length * 2 - 1

                                                Row {
                                                    id: part
                                                    required property int index
                                                    readonly property bool between: index % 2 === 1
                                                    anchors.verticalCenter: parent.verticalCenter
                                                    spacing: 3

                                                    Txt {
                                                        visible: part.between
                                                        anchors.verticalCenter: parent.verticalCenter
                                                        leftPadding: 2
                                                        rightPadding: 2
                                                        text: "or"
                                                        color: Theme.c.inkFaint
                                                        font.pixelSize: Theme.size.small
                                                        font.italic: true
                                                    }
                                                    Repeater {
                                                        model: part.between ? [] : row.modelData.combos[part.index / 2]
                                                        KeyCap {}
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            Txt {
                id: foot
                anchors.horizontalCenter: parent.horizontalCenter
                y: body.y + body.height + 22
                text: "Give a bind a description in keybinds.lua and it joins the menu."
                width: Math.min(implicitWidth, parent.width - 48) // a wide world face wraps it inside the card
                wrapMode: Text.WordWrap
                horizontalAlignment: Text.AlignHCenter
                color: Theme.c.inkFaint
                font.pixelSize: Theme.size.small
            }
        }
    }

    // a key on the card: a small raised cap with a darker lip under it
    component KeyCap: Rectangle {
        id: keyCap
        required property string modelData
        anchors.verticalCenter: parent?.verticalCenter
        width: Math.max(20, cap.implicitWidth + 10)
        height: 19
        radius: Theme.r(4)
        color: Qt.darker(Theme.c.raised, 1.12)

        Rectangle {
            width: parent.width
            height: 17
            radius: Theme.r(4)
            color: Theme.c.raised
            border.width: 1
            border.color: Qt.alpha(Theme.c.ink, 0.12)

            Txt {
                id: cap
                anchors.centerIn: parent
                text: keyCap.modelData
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                font.weight: Font.Medium
            }
        }
    }
}
