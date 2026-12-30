import QtQuick
import QtQuick.Shapes
import qs.theme

// A shaped look's workspace mark (Theme.world.pip), drawn, not a prop: each state its own shape, so it reads without
// colour. "route" a dashed route through every workspace, a ring (empty), a dot (windows), an X (here); "fin" a wave,
// doubled where there are windows, the fin itself gliding along over the active one (Workspaces.qml); "label" a luggage
// label on its string, outlined (empty), whole (windows), written on (here); "keys" room keys hanging from a board,
// an outline (empty) or solid (windows), the hook left empty where the guest is in (here); "window" a booth window, its
// shutter down as faint slats (empty) or shut solid (windows), rolled up and open (here); "leaf" a leaf on its stem, then
// a sprout of three; "seeds" a pomegranate, cut open where the guest is; "cap" a crimped cap, its ring showing; "rooms" a
// map's rooms on one corridor, the marked one larger; "heart" a pixel heart, in a box; "splash" a drop, a blot,
// a splat with its spatter; "blossom" five petals, on a branch where the guest is; "cube" a tile, a cube, a domed one;
// "print" a webbed foot, a large one with its toes cut in; "porthole" a ring, a lit pane, one with bolts;
// "dish" a plate, food on it, steam over it; "lump" a knob, a ball, a big one with things stuck to it; "berry" a chip of ice, a
// crystal, a strawberry; "tower" a stump, a pine, a lookout on its legs; "cobble" a stone, a wet one, a lit lantern. `span` is the workspace's width:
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
        strokeColor: root.kind === "route" || root.kind === "keys" || root.kind === "rooms" ? Qt.rgba(Theme.c.inkSoft.r, Theme.c.inkSoft.g, Theme.c.inkSoft.b, 0.6) : "transparent"
        strokeWidth: root.kind === "keys" ? 2 : 1.5
        strokeStyle: root.kind === "route" ? ShapePath.DashLine : ShapePath.SolidLine
        dashPattern: [2, 2]
        fillColor: "transparent"
        PathSvg { path: root.kind === "route" ? `M-3 10H${root.span - 3}` : root.kind === "keys" ? `M-3 2H${root.span - 3}` : root.kind === "rooms" ? `M-3 10H3M17 10H${root.span - 3}` : "" }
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
                if (k === "leaf") return f ? "M10 19V12" : o ? "M10 18V11" : "M10 18V11M10 12Q4 8 10 2Q16 8 10 12Z";
                if (k === "seeds") return "M3.5 11.5A6.5 6.5 0 1 0 16.5 11.5A6.5 6.5 0 1 0 3.5 11.5ZM7.5 5V2L10 3.5L12.5 2V5";
                if (k === "cap") return f ? "" : o ? "" : "M9.04 3.37l0.22 -1.54l1.47 0l0.23 1.54l1.05 0.24l0.87 -1.29l1.32 0.64l-0.46 1.48l0.85 0.68l1.34 -0.79l0.91 1.15l-1.06 1.14l0.47 0.97l1.55 -0.12l0.32 1.43l-1.44 0.56l-0 1.08l1.44 0.56l-0.32 1.43l-1.55 -0.12l-0.47 0.98l1.06 1.13l-0.91 1.15l-1.34 -0.78l-0.85 0.67l0.46 1.48l-1.32 0.64l-0.87 -1.29l-1.05 0.24l-0.23 1.54l-1.47 -0l-0.22 -1.54l-1.05 -0.24l-0.87 1.29l-1.33 -0.64l0.47 -1.48l-0.85 -0.67l-1.34 0.78l-0.91 -1.15l1.06 -1.13l-0.47 -0.98l-1.55 0.12l-0.33 -1.43l1.45 -0.56l0 -1.08l-1.45 -0.56l0.33 -1.43l1.55 0.12l0.47 -0.97l-1.06 -1.14l0.91 -1.15l1.34 0.79l0.85 -0.68l-0.47 -1.48l1.33 -0.64l0.87 1.29z";
                if (k === "splash") return f || o ? "" : "M10 3Q5 10 5 13A5 5 0 0 0 15 13Q15 10 10 3Z";
                if (k === "blossom") return f ? "M1 19Q8 18 12 13M6 17.5Q5 14 2.5 13" : o ? "" : "M10 9Q6.5 6 10 2Q13.5 6 10 9ZM11 9.7Q12.8 5.4 17.6 7.5Q15.8 12 11 9.7ZM10.6 10.8Q15.2 11.4 14.7 16.5Q10 15.8 10.6 10.8ZM9.4 10.8Q10 15.8 5.3 16.5Q4.8 11.4 9.4 10.8ZM9 9.7Q4.2 12 2.4 7.5Q7.2 5.4 9 9.7Z";
                if (k === "cube") return f || o ? "" : "M10 9L18 13L10 17L2 13Z";
                if (k === "print") return f || o ? "" : "M10 17.04Q9.14 14.88 8.13 12.79L3.52 7.32Q3.09 5.81 4.67 5.95Q7.12 7.03 8.85 6.31L9.28 4.22Q10 2.86 10.72 4.22L11.15 6.31Q12.88 7.03 15.33 5.95Q16.91 5.81 16.48 7.32L11.87 12.79Q10.86 14.88 10 17.04Z";
                if (k === "porthole") return f ? "M10 1.5A8.5 8.5 0 1 1 9.99 1.5Z" : "M10 2.5A7.5 7.5 0 1 1 9.99 2.5Z" + (o ? "" : "M10 5.5A4.5 4.5 0 1 1 9.99 5.5Z");
                if (k === "dish") return "M1.5 14.5A8.5 3.6 0 1 1 18.5 14.5A8.5 3.6 0 1 1 1.5 14.5Z" + (o || f ? "" : "M4.8 14.3A5.2 1.8 0 1 1 15.2 14.3A5.2 1.8 0 1 1 4.8 14.3Z") + (f ? "M6 5Q4.8 3.8 6 2.5T6 0.5M10 5Q8.8 3.8 10 2.5T10 0.5M14 5Q12.8 3.8 14 2.5T14 0.5" : "");
                if (k === "lump") return f || o ? "" : "M10 8.5A3.5 3.5 0 1 1 9.99 8.5Z";
                if (k === "berry") return f || o ? "" : "M10 8L13.5 12L10 16L6.5 12Z";
                if (k === "tower") return f ? "M5.5 11L3.5 19M14.5 11L16.5 19M5 13L16 18M15 13L4 18" : o ? "" : "M7 12.5V17.5H13V12.5M7 12.5A3 1.4 0 1 0 13 12.5A3 1.4 0 1 0 7 12.5Z";
                if (k === "cobble") return f ? "M5.5 7L7 17M14.5 7L13 17M10 2.5V0.8" : o ? "" : "M3 14Q3 8.5 9 8.5Q17 8.5 17 14Q17 17 13 17H7Q3 17 3 14Z";
                if (k === "rooms") return f ? "M3 3H17V17H3Z" : o ? "" : "M6 6H14V14H6Z";
                if (k === "heart") return f ? "M1 1H19V19H1Z" : o ? "" : "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z";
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
                if (k === "leaf") return f ? "M10 13Q6 7 10 1Q14 7 10 13ZM10 15Q3 14 1 7Q8 8 10 15ZM10 15Q17 14 19 7Q12 8 10 15Z" : o ? "M10 13Q3 8 10 1Q17 8 10 13Z" : "";
                if (k === "seeds") return f ? "M8.6 8.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM5.6 11a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM11.6 11a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM7.1 14.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM10.1 14.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0Z" : o ? "M3.5 11.5A6.5 6.5 0 1 0 16.5 11.5A6.5 6.5 0 1 0 3.5 11.5ZM7.5 5.5V2L10 3.5L12.5 2V5.5Z" : "";
                if (k === "cap") return f ? "M9.04 3.37l0.22 -1.54l1.47 0l0.23 1.54l1.05 0.24l0.87 -1.29l1.32 0.64l-0.46 1.48l0.85 0.68l1.34 -0.79l0.91 1.15l-1.06 1.14l0.47 0.97l1.55 -0.12l0.32 1.43l-1.44 0.56l-0 1.08l1.44 0.56l-0.32 1.43l-1.55 -0.12l-0.47 0.98l1.06 1.13l-0.91 1.15l-1.34 -0.78l-0.85 0.67l0.46 1.48l-1.32 0.64l-0.87 -1.29l-1.05 0.24l-0.23 1.54l-1.47 -0l-0.22 -1.54l-1.05 -0.24l-0.87 1.29l-1.33 -0.64l0.47 -1.48l-0.85 -0.67l-1.34 0.78l-0.91 -1.15l1.06 -1.13l-0.47 -0.98l-1.55 0.12l-0.33 -1.43l1.45 -0.56l0 -1.08l-1.45 -0.56l0.33 -1.43l1.55 0.12l0.47 -0.97l-1.06 -1.14l0.91 -1.15l1.34 0.79l0.85 -0.68l-0.47 -1.48l1.33 -0.64l0.87 1.29z" : o ? "M9.04 3.37l0.22 -1.54l1.47 0l0.23 1.54l1.05 0.24l0.87 -1.29l1.32 0.64l-0.46 1.48l0.85 0.68l1.34 -0.79l0.91 1.15l-1.06 1.14l0.47 0.97l1.55 -0.12l0.32 1.43l-1.44 0.56l-0 1.08l1.44 0.56l-0.32 1.43l-1.55 -0.12l-0.47 0.98l1.06 1.13l-0.91 1.15l-1.34 -0.78l-0.85 0.67l0.46 1.48l-1.32 0.64l-0.87 -1.29l-1.05 0.24l-0.23 1.54l-1.47 -0l-0.22 -1.54l-1.05 -0.24l-0.87 1.29l-1.33 -0.64l0.47 -1.48l-0.85 -0.67l-1.34 0.78l-0.91 -1.15l1.06 -1.13l-0.47 -0.98l-1.55 0.12l-0.33 -1.43l1.45 -0.56l0 -1.08l-1.45 -0.56l0.33 -1.43l1.55 0.12l0.47 -0.97l-1.06 -1.14l0.91 -1.15l1.34 0.79l0.85 -0.68l-0.47 -1.48l1.33 -0.64l0.87 1.29z" : "";
                if (k === "splash") return f ? "M10 3.5Q12 1 13.2 4.2Q17.5 2.5 16 7Q20 9 16.2 11Q18.5 15.5 13.8 14.6Q12.5 19.5 9.8 15.6Q5 18.5 5.6 13.4Q0.8 12.4 4.4 9.4Q1.8 4.6 6.8 5.4Q8 1.6 10 3.5ZM17 17a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM0.5 17.5a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0ZM17.6 2a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z" : o ? "M10 5Q14.5 4.5 15 9.5T10.5 15T5 10.5T10 5Z" : "";
                if (k === "blossom") return f ? "M12 8Q8.5 5 12 1Q15.5 5 12 8ZM13 8.7Q14.8 4.4 19.6 6.5Q17.8 11 13 8.7ZM12.6 9.8Q17.2 10.4 16.7 15.5Q12 14.8 12.6 9.8ZM11.4 9.8Q12 14.8 7.3 15.5Q6.8 10.4 11.4 9.8ZM11 8.7Q6.2 11 4.4 6.5Q9.2 4.4 11 8.7Z" : o ? "M10 9Q6.5 6 10 2Q13.5 6 10 9ZM11 9.7Q12.8 5.4 17.6 7.5Q15.8 12 11 9.7ZM10.6 10.8Q15.2 11.4 14.7 16.5Q10 15.8 10.6 10.8ZM9.4 10.8Q10 15.8 5.3 16.5Q4.8 11.4 9.4 10.8ZM9 9.7Q4.2 12 2.4 7.5Q7.2 5.4 9 9.7Z" : "";
                if (k === "cube") return f ? "M2.5 11L9.5 14.5V20L2.5 16.5ZM17.5 11L10.5 14.5V20L17.5 16.5ZM10 6.5L17 10L10 13.5L3 10ZM6 8.2Q6 2 10 1Q14 2 14 8.2Q10 10.5 6 8.2Z" : o ? "M2.5 8L9.5 11.5V18.5L2.5 15ZM17.5 8L10.5 11.5V18.5L17.5 15ZM10 3L17 6.5L10 10L3 6.5Z" : "";
                if (k === "print") return f ? "M10 19.5Q8.8 16.5 7.4 13.6L1 6Q0.4 3.9 2.6 4.1Q6 5.6 8.4 4.6L9 1.7Q10 -0.2 11 1.7L11.6 4.6Q14 5.6 17.4 4.1Q19.6 3.9 19 6L12.6 13.6Q11.2 16.5 10 19.5Z" : o ? "M10 17.04Q9.14 14.88 8.13 12.79L3.52 7.32Q3.09 5.81 4.67 5.95Q7.12 7.03 8.85 6.31L9.28 4.22Q10 2.86 10.72 4.22L11.15 6.31Q12.88 7.03 15.33 5.95Q16.91 5.81 16.48 7.32L11.87 12.79Q10.86 14.88 10 17.04Z" : "";
                if (k === "porthole") return f ? "M10 5.5A4.5 4.5 0 1 1 9.99 5.5ZM9 2.4h2v1.6h-2ZM9 16h2v1.6h-2ZM2.4 9h1.6v2h-1.6ZM16 9h1.6v2h-1.6Z" : o ? "M10 5.5A4.5 4.5 0 1 1 9.99 5.5Z" : "";
                if (k === "dish") return o || f ? "M5 14.2Q5 7 10 7Q15 7 15 14.2Q10 16.6 5 14.2Z" : "";
                if (k === "lump") return f ? "M2.8 11.5A7.2 7.2 0 1 1 17.2 11.5A7.2 7.2 0 1 1 2.8 11.5ZM5.1 14.1L6.4 16.3L7.9 14.4L8.3 7.4L5.7 7.2ZM10.6 7.6L10.2 10.8L13.4 11.2L13.8 8ZM10.2 14.9A1.8 1.8 0 1 0 13.8 14.9A1.8 1.8 0 1 0 10.2 14.9ZM8.6 4.4L8.6 2.9L11 1.1L13.4 2.9L13.2 4.9L11 4.2ZM16.7 8.6L18.6 8L19 10.1L17.1 10.5Z" : o ? "M10 6A5.5 5.5 0 1 1 9.99 6Z" : "";
                if (k === "berry") return f ? "M10 5Q18 2.5 17 9Q15.5 15.5 10 19.5Q4.5 15.5 3 9Q2 2.5 10 5ZM10 4L4.5 0.8L9 1.2L10 0L11 1.2L15.5 0.8Z" : o ? "M10 2L14.5 7.5V13L10 18.5L5.5 13V7.5Z" : "";
                if (k === "tower") return f ? "M2.5 5L10 0.5L17.5 5ZM5 6H15V11.5H5Z" : o ? "M10 1L14.5 7.5H12.5L16 13H11.2V18.5H8.8V13H4L7.5 7.5H5.5Z" : "";
                if (k === "cobble") return f ? "M10 2L16 7H4ZM6.5 17H13.5V19H6.5ZM10.2 8Q13 11.5 11.8 14.2Q11.3 15.5 10 15.5Q7.8 15.5 8 13Q9.8 11.5 10.2 8Z" : o ? "M2.5 14Q2.5 8 9 8Q17.5 8 17.5 14Q17.5 17.5 13 17.5H7Q2.5 17.5 2.5 14Z" : "";
                if (k === "rooms") return f ? "M6.5 6.5H13.5V13.5H6.5Z" : o ? "M5.5 5.5H14.5V14.5H5.5Z" : "";
                if (k === "heart") return f ? "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z" : o ? "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z" : "";
                return "";
            }
        }
    }
    ShapePath { // what is cut into a solid part: the label's writing, the key's bow hole
        fillColor: "transparent"
        strokeColor: ["label", "cap", "print", "berry"].includes(root.kind) && root.focused || root.kind === "cobble" && root.occupied && !root.focused ? Theme.c.surface : "transparent"
        strokeWidth: 1.5
        capStyle: ShapePath.RoundCap
        PathSvg { path: root.kind === "berry" && root.focused ? "M7 8.5V9M13 8.5V9M10 11V11.5M7.5 13V13.5M12.5 13V13.5" : root.kind === "cobble" && root.occupied && !root.focused ? "M5.5 12.5Q6.5 10.5 9 10.5" : root.kind === "print" && root.focused ? "M10 15.5V5M8.9 13L4 7M11.1 13L16 7" : root.kind === "label" && root.focused ? "M4 14.5Q5 12 6 14T8 13.5T10 14" : root.kind === "cap" && root.focused ? "M6 10A4 4 0 1 0 14 10A4 4 0 1 0 6 10Z" : "" }
    }
}
