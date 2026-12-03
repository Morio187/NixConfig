import QtQuick
import QtQuick.Shapes
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components

// crema/modules/desktop/Pins.qml on Windows: GlazeWM's windows (Sys.windows, `up` for a floating window in sight)
// instead of Hyprland's toplevels. A brass pin pushed through the top edge of every floating window. GlazeWM sends
// no event while a window is dragged, so Sys looks again four times a second while any pin is up; a pin whose
// window moved is pulled out, and pushed back in once the window rests. A click-through window per screen.
QtObject {
    id: root

    readonly property bool any: Sys.windows.some(w => w.up)

    // Hyprland's toplevels live as long as their windows; Sys.windows is a new list on every look. The pins keep a
    // row per window, so a pin stays the same pin and sees its window move.
    property ListModel wins: ListModel {}

    function sync(): void {
        const now = Sys.windows;
        const ids = now.map(w => w.id);
        for (let i = wins.count - 1; i >= 0; i--)
            if (!ids.includes(wins.get(i).wid))
                wins.remove(i);
        for (const w of now) {
            const row = { wid: w.id, up: w.up, sx: w.mon.gx, sy: w.mon.gy,
                          wx: w.fx * w.mon.gw, wy: w.fy * w.mon.gh, ww: w.fw * w.mon.gw, wh: w.fh * w.mon.gh };
            let i = 0;
            while (i < wins.count && wins.get(i).wid !== w.id)
                i++;
            if (i < wins.count)
                wins.set(i, row);
            else
                wins.append(row);
        }
    }

    property Connections events: Connections {
        target: Sys
        function onChanged() { root.sync(); }
    }
    Component.onCompleted: sync()

    property Instantiator screens: Instantiator {
        model: Qt.application.screens

        delegate: Window {
            id: win

            required property var modelData

            title: "crema-pins"
            screen: modelData
            x: modelData.virtualX
            y: modelData.virtualY
            width: modelData.width
            height: modelData.height
            visible: root.any
            color: "transparent"
            flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput

            Repeater {
                model: root.wins

                Item {
                    id: pin

                    required property bool up
                    required property real sx
                    required property real sy
                    required property real wx
                    required property real wy
                    required property real ww
                    required property real wh
                    readonly property bool shown: up && ww >= 120 && wh >= 80
                        && sx === win.modelData.virtualX && sy === win.modelData.virtualY
                    property bool resting: true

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
                    opacity: shown && resting ? 1 : 0
                    scale: resting ? 1 : 1.35 // lifted off the window, then pressed back in
                    Behavior on opacity { Anim { duration: Theme.anim.fast } }
                    Behavior on scale { Anim { easing.bezierCurve: Theme.anim.overshoot } }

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
        }
    }
}
