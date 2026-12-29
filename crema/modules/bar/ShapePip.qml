import QtQuick
import QtQuick.Shapes
import qs.theme

// A shaped look's workspace mark (Theme.world.pip), drawn, not a prop: each state its own shape, so it reads without
// colour. "route" a dashed route through every workspace, a ring (empty), a dot (windows), an X (here); "fin" a wave,
// doubled where there are windows, the fin itself gliding along over the active one (Workspaces.qml); "label" a luggage
// label on its string, outlined (empty), whole (windows), written on (here); "keys" room keys hanging from a board,
// an outline (empty) or solid (windows), the hook left empty where the guest is in (here); "window" a booth window, its
// shutter down as faint slats (empty) or shut solid (windows), rolled up and open (here). `span` is the workspace's width:
// the route and the key board run through all of them.
Shape {
    id: root

    property string kind: Theme.world.pip
    property bool focused: false
    property bool occupied: false
    property real span: 26
    readonly property color ink: focused ? (Theme.dark ? Theme.c.accent : Theme.c.ink)
        : occupied ? (Theme.dark ? Theme.c.inkSoft : Theme.c.accent) : Theme.c.inkSoft
    readonly property real faint: focused || occupied ? 1 : 0.55

    implicitWidth: 20
    implicitHeight: 20
    preferredRendererType: Shape.CurveRenderer

    ShapePath { // the line through every workspace: the route, the key board
        strokeColor: root.kind === "route" || root.kind === "keys" ? Qt.rgba(Theme.c.inkSoft.r, Theme.c.inkSoft.g, Theme.c.inkSoft.b, 0.6) : "transparent"
        strokeWidth: root.kind === "keys" ? 2 : 1.5
        strokeStyle: root.kind === "route" ? ShapePath.DashLine : ShapePath.SolidLine
        dashPattern: [2, 2]
        fillColor: "transparent"
        PathSvg { path: root.kind === "route" ? `M-3 10H${root.span - 3}` : root.kind === "keys" ? `M-3 2H${root.span - 3}` : "" }
    }
    ShapePath { // the outlines
        strokeColor: Qt.rgba(root.ink.r, root.ink.g, root.ink.b, root.faint)
        strokeWidth: root.kind === "route" && root.focused ? 2.5 : 1.5
        fillColor: "transparent"
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg {
            path: {
                const k = root.kind, f = root.focused, o = root.occupied;
                if (k === "route") return f ? "M5 5L15 15M15 5L5 15" : o ? "" : "M7 10A3 3 0 1 0 13 10A3 3 0 1 0 7 10Z";
                if (k === "fin") return "M0 14Q2.5 11 5 14T10 14T15 14T20 14" + (o || f ? "M0 18Q2.5 15 5 18T10 18T15 18T20 18" : "");
                if (k === "label") return "M10 2Q6 4 7 9" + (f ? "" : "M2 9H14L18 13.5L14 18H2Z");
                if (k === "keys") return "M10 2V5" + (f ? "M8 5A2 2 0 1 0 12 5" : o ? "" : "M8 8A2 2 0 1 0 12 8A2 2 0 1 0 8 8ZM10 10V18M10 15H13M10 17.5H12.5");
                if (k === "window") return "M3 3H17V18H3Z" + (f || o ? "" : "M3 7H17M3 10.5H17M3 14H17");
                return "";
            }
        }
    }
    ShapePath { // the solid parts
        fillColor: root.ink
        strokeColor: "transparent"
        PathSvg {
            path: {
                const k = root.kind, f = root.focused, o = root.occupied;
                if (k === "route") return o && !f ? "M6.5 10A3.5 3.5 0 1 0 13.5 10A3.5 3.5 0 1 0 6.5 10Z" : "";
                if (k === "label") return f || o ? "M2 9H14L18 13.5L14 18H2ZM11.5 13.5A1.5 1.5 0 1 0 14.5 13.5A1.5 1.5 0 1 0 11.5 13.5Z" : "";
                if (k === "keys") return o && !f ? "M7 8A3 3 0 1 0 13 8A3 3 0 1 0 7 8ZM9 10H11V18H9ZM11 14.5H13.5V16H11ZM11 17H13V18.5H11Z" : "";
                if (k === "window") return f ? "M3 3H17V6.5H3Z" : o ? "M3 3H17V18H3Z" : "";
                return "";
            }
        }
    }
    ShapePath { // what is cut into a solid part: the label's writing, the key's bow hole
        fillColor: "transparent"
        strokeColor: root.kind === "label" && root.focused ? Theme.c.surface : "transparent"
        strokeWidth: 1.5
        capStyle: ShapePath.RoundCap
        PathSvg { path: root.kind === "label" && root.focused ? "M4 14.5Q5 12 6 14T8 13.5T10 14" : "" }
    }
}
