import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.services as Svc // bare State would be QtQuick's State type

// Edge swipes, in tablet mode only: a finger (or pen) drawn in from the right edge opens the control centre,
// from the top its tickets, from the left the window rail. Thin strips on the edges catch the start of the
// swipe; they are gone while a panel is open, so its own edge stays tappable.
Scope {
    id: root

    readonly property bool armed: Svc.Tablet.on && Svc.State.open === ""
    readonly property int thick: 6 // what it takes from the window under it at that edge
    readonly property int reach: 48 // how far in the finger must come

    component Strip: PanelWindow {
        id: strip
        required property string edge // "left", "right" or "top"
        signal swiped

        visible: root.armed
        anchors { top: true; bottom: edge !== "top"; left: edge !== "right"; right: edge !== "left" }
        implicitWidth: root.thick
        implicitHeight: root.thick
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.namespace: "crema-edge"
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.keyboardFocus: WlrKeyboardFocus.None
        color: "transparent"

        // The press stays with this strip as the finger moves out over the windows (Wayland's implicit grab).
        MouseArea {
            property point from
            property bool done
            anchors.fill: parent
            onPressed: m => {
                from = Qt.point(m.x, m.y);
                done = false;
            }
            onPositionChanged: m => {
                const d = strip.edge === "left" ? m.x - from.x : strip.edge === "right" ? from.x - m.x : m.y - from.y;
                if (!done && d > root.reach) {
                    done = true;
                    strip.swiped();
                }
            }
        }
    }

    Strip { edge: "right"; onSwiped: Svc.State.show("control", "main") }
    Strip { edge: "top"; onSwiped: Svc.State.show("control", "main") } // the tickets hang on the control centre
    Strip { edge: "left"; onSwiped: Svc.State.railTouch() }
}
