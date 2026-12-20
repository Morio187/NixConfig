import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.theme
import qs.components
import qs.modules.control

// A brass pin pushed through the top edge of every floating or pinned window. Hyprland sends no event
// while a window is dragged, so the pins look again four times a second while any are up; a pin whose
// window moved is pulled out, and pushed back in once the window rests. Click a pin for the cup sizes.
// The focused window also wears a deli label on its top edge with its app's name.
Scope {
    id: root

    readonly property bool any: Hyprland.toplevels.values.some(t => (t.lastIpcObject?.floating || t.lastIpcObject?.pinned) && t.workspace?.active)

    // cup sizes as parts of the screen's free area; Fill leaves only the outer gap
    readonly property var sizes: [
        { name: "Small", w: 0.4, h: 0.45, cup: 14 },
        { name: "Medium", w: 0.55, h: 0.62, cup: 17 },
        { name: "Large", w: 0.7, h: 0.78, cup: 20 },
        { name: "Fill", w: 1, h: 1, cup: 20 }
    ]

    // Resize a floating window to a cup size and set it in the middle of its screen's free area.
    function pour(t: var, size: var): void {
        const m = t.monitor?.lastIpcObject;
        if (!m)
            return;
        const r = m.reserved ?? [0, 0, 0, 0]; // left, top, right, bottom
        const gap = 20;
        const fw = m.width / m.scale - r[0] - r[2] - 2 * gap;
        const fh = m.height / m.scale - r[1] - r[3] - 2 * gap;
        const w = Math.round(fw * size.w), h = Math.round(fh * size.h);
        const x = Math.round(m.x + r[0] + gap + (fw - w) / 2), y = Math.round(m.y + r[1] + gap + (fh - h) / 2);
        const sel = `address:0x${t.address}`;
        Hyprland.dispatch(`hl.dsp.window.resize({ x = ${w}, y = ${h}, window = "${sel}" })`);
        Hyprland.dispatch(`hl.dsp.window.move({ x = ${x}, y = ${y}, window = "${sel}" })`);
        again.restart();
    }

    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            if (["openwindow", "closewindow", "movewindowv2", "changefloatingmode", "pin", "workspacev2", "fullscreen", "activespecial", "activewindowv2"].includes(ev.name)
                    || (ev.name === "custom" && ev.data.startsWith("crema-drain "))) { // a window starts draining
                Hyprland.refreshToplevels();
                again.restart();
            }
        }
    }
    Timer {
        running: root.any
        interval: 250
        repeat: true
        onTriggered: Hyprland.refreshToplevels()
    }
    Component.onCompleted: Hyprland.refreshToplevels()
    // the tiles settle a moment after the event that moved them: look once more
    Timer {
        id: again
        interval: 250
        onTriggered: Hyprland.refreshToplevels()
    }

    Variants {
        model: Quickshell.screens

        PanelWindow {
            id: win

            required property ShellScreen modelData
            property var sizing: null // the window whose pin was clicked: the cup sizes are open
            property point menuAt

            screen: modelData
            anchors {
                top: true
                bottom: true
                left: true
                right: true
            }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            // only the pins take the pointer, or the whole screen while the sizes are open (a click away closes them)
            mask: Region {
                item: win.sizing ? menu : null
                regions: {
                    const out = [];
                    for (let i = 0; i < pinRep.count; i++) {
                        const p = pinRep.itemAt(i);
                        if (p)
                            out.push(p.hit);
                    }
                    return out;
                }
            }
            WlrLayershell.namespace: "crema-pins"
            WlrLayershell.layer: WlrLayer.Top
            WlrLayershell.keyboardFocus: sizing ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

            Repeater {
                id: pinRep
                model: Hyprland.toplevels

                Item {
                    id: pin

                    required property HyprlandToplevel modelData
                    readonly property var o: modelData.lastIpcObject ?? ({})
                    readonly property real wx: (o.at?.[0] ?? 0) - (modelData.monitor?.x ?? 0)
                    readonly property real wy: (o.at?.[1] ?? 0) - (modelData.monitor?.y ?? 0)
                    readonly property real ww: o.size?.[0] ?? 0
                    readonly property bool up: !!(o.floating || o.pinned) && modelData.workspace?.active === true
                        && !(o.fullscreen > 0) && ww >= 120 && (o.size?.[1] ?? 0) >= 80
                        && modelData.monitor?.name === win.modelData.name
                        && !(o.tags ?? []).includes("crema-drain") // its window is being drained (keybinds.lua)
                    property bool resting: true
                    readonly property Region hit: Region { item: pin.up && pin.resting ? pin : null }

                    function moved(): void {
                        resting = false;
                        settle.restart();
                    }
                    onWxChanged: moved()
                    onWyChanged: moved()

                    Timer {
                        id: settle
                        interval: 400
                        onTriggered: pin.resting = true
                    }

                    x: wx + ww / 2 - width / 2
                    y: wy - 8
                    width: 18
                    height: 18
                    opacity: up && resting ? 1 : 0
                    scale: resting ? 1 : 1.35 // lifted off the window, then pressed back in
                    Behavior on opacity { Anim { duration: Theme.anim.fast } }
                    Behavior on scale { Anim { easing.bezierCurve: Theme.anim.overshoot } }

                    MouseArea {
                        anchors.fill: parent
                        enabled: pin.up
                        acceptedButtons: Qt.LeftButton | Qt.RightButton
                        cursorShape: Qt.PointingHandCursor
                        onClicked: {
                            win.menuAt = Qt.point(pin.x + pin.width / 2, pin.y + pin.height);
                            win.sizing = win.sizing === pin.modelData ? null : pin.modelData;
                        }
                    }

                    Shape {
                        id: head
                        anchors.fill: parent
                        preferredRendererType: Shape.CurveRenderer

                        readonly property color brass: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)

                        // its shadow on the window
                        ShapePath {
                            strokeColor: "transparent"
                            fillColor: Theme.c.shadow
                            PathAngleArc { centerX: 10.5; centerY: 11; radiusX: 5.5; radiusY: 4.5; startAngle: 0; sweepAngle: 360 }
                        }
                        // the domed head
                        ShapePath {
                            strokeColor: Qt.darker(head.brass, 1.5)
                            strokeWidth: 1
                            fillGradient: RadialGradient {
                                centerX: 7.5
                                centerY: 6.5
                                centerRadius: 6
                                focalX: 7
                                focalY: 6
                                GradientStop { position: 0; color: Qt.lighter(head.brass, 1.45) }
                                GradientStop { position: 1; color: head.brass }
                            }
                            PathAngleArc { centerX: 9; centerY: 8.5; radiusX: 5; radiusY: 5; startAngle: 0; sweepAngle: 360 }
                        }
                    }
                }
            }

            // The deli label: a slip of paper stuck over the focused window's top edge, its app's name
            // written on it. Paper and ink, so it keeps its colours day and night.
            Item {
                id: label

                readonly property var t: Hyprland.toplevels.values.find(w => w.wayland?.activated) ?? null // Hyprland's own flag stays empty until focus moves
                readonly property var o: t?.lastIpcObject ?? ({})
                readonly property real wx: (o.at?.[0] ?? 0) - (t?.monitor?.x ?? 0)
                readonly property real wy: (o.at?.[1] ?? 0) - (t?.monitor?.y ?? 0)
                readonly property bool up: !!t && t.workspace?.active === true && t.monitor?.name === win.modelData.name
                    && !(o.fullscreen > 0) && (o.size?.[0] ?? 0) >= 240 && (o.size?.[1] ?? 0) >= 160
                    && !(o.tags ?? []).includes("crema-drain")
                readonly property string name: {
                    const id = t?.wayland?.appId ?? o.class ?? "";
                    if (/quickshell/i.test(id)) return t?.title ?? ""; // the shell's own windows (Settings) go by their title
                    return DesktopEntries.heuristicLookup(id)?.name || id || (t?.title ?? "");
                }
                property bool resting: true

                // a newly focused window gets a fresh label pressed on; a moving one has it lifted until it rests
                onTChanged: stick.restart()
                onWxChanged: { resting = false; labelSettle.restart(); }
                onWyChanged: { resting = false; labelSettle.restart(); }
                Timer { id: labelSettle; interval: 400; onTriggered: { label.resting = true; stick.restart(); } }

                x: wx + 18
                y: wy - 10
                width: Math.min(tag.implicitWidth + 16, (o.size?.[0] ?? 0) / 2 - 30)
                height: 19
                rotation: -2
                transformOrigin: Item.Left
                opacity: up && resting && name ? 1 : 0
                Behavior on opacity { Anim { duration: Theme.anim.fast } }

                NumberAnimation on scale { id: stick; from: 1.14; to: 1; duration: Theme.anim.normal; easing.type: Easing.OutBack }

                Rectangle { // its shadow on the window
                    x: 1
                    y: 1.5
                    width: parent.width
                    height: parent.height
                    radius: Theme.r(2)
                    color: Qt.rgba(0.17, 0.1, 0.05, 0.28)
                }
                Rectangle {
                    anchors.fill: parent
                    radius: Theme.r(2)
                    color: "#f5ede1"
                    border.width: 1
                    border.color: "#e2d5c2"
                }
                Txt {
                    id: tag
                    x: 8
                    width: parent.width - 16
                    anchors.verticalCenter: parent.verticalCenter
                    display: true
                    text: label.name
                    color: "#3b2a1e"
                    font.pixelSize: 12
                    font.weight: Font.DemiBold
                    font.letterSpacing: 0.3
                }
            }

            // The cup sizes, on a paper card under the pin. Anywhere else, or Esc, puts them away.
            Item {
                id: menu

                anchors.fill: parent
                visible: win.sizing !== null
                focus: visible
                Keys.onEscapePressed: win.sizing = null

                MouseArea {
                    anchors.fill: parent
                    acceptedButtons: Qt.AllButtons
                    onClicked: win.sizing = null
                }

                Paper {
                    id: card

                    x: Math.max(8, Math.min(win.width - width - 8, win.menuAt.x - width / 2))
                    y: win.menuAt.y + 6
                    width: 160
                    height: sizeCol.height + 20

                    MouseArea { anchors.fill: parent } // the card keeps its own clicks

                    Column {
                        id: sizeCol
                        x: 10
                        y: 10
                        width: parent.width - 20

                        Repeater {
                            model: root.sizes

                            Tap {
                                id: row
                                required property var modelData
                                width: parent.width
                                height: 34
                                onClicked: {
                                    root.pour(win.sizing, modelData);
                                    win.sizing = null;
                                }

                                Item { // the cups stand on one line, growing left to right
                                    id: cupBox
                                    x: 8
                                    width: 24
                                    height: parent.height
                                    CoffeeIcon {
                                        anchors.horizontalCenter: parent.horizontalCenter
                                        anchors.bottom: parent.bottom
                                        anchors.bottomMargin: 8
                                        name: "cup"
                                        size: row.modelData.cup
                                        filled: row.modelData.name === "Fill" // filled to the brim
                                        color: row.containsMouse ? Theme.c.accent : Theme.c.inkSoft
                                    }
                                }
                                Txt {
                                    x: cupBox.x + cupBox.width + 10
                                    anchors.verticalCenter: parent.verticalCenter
                                    text: row.modelData.name
                                    font.pixelSize: Theme.size.label
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
