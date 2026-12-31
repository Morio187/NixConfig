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
// crystal, a strawberry; "tower" a stump, a pine, a lookout on its legs; "cobble" a stone, a wet one, a lit lantern;
// "button" a bolt, a keycard, the red button under its lid; "pod" a bubble, a seed pod, a dome with its light on; "wagon" a tumbleweed, a horseshoe,
// a wheel; "crate" a boot sole, a crate, an open box with a slot; "sundown" a pebble, a shell, a palm on the sun; "cannon" a brick, a critter, a cannon; "moth" a cracked tile, a fern, a moth;
// "riddle" a match, a magnifying glass, a top hat; "maple" a stalk, a plume of grass, a maple leaf; "galleon" a cork, a tankard, a ship. `span` is the workspace's width:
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
                if (k === "button") return f ? "M2.5 13Q0.5 5 6.5 1.2L12.5 2.6" : o ? "" : "M10 5L14.3 7.5V12.5L10 15L5.7 12.5V7.5ZM8 11.5L12 8.5";
                if (k === "pod") return f ? "M2.5 14A7.5 10 0 0 1 17.5 14" : o ? "" : "M10 6A4 4 0 1 1 9.99 6ZM8.4 9.4Q8.8 8.3 9.9 8.1";
                if (k === "wagon") return f ? "M10 1.5A8.5 8.5 0 1 1 9.99 1.5ZM10 2V18M2 10H18M4.3 4.3L15.7 15.7M15.7 4.3L4.3 15.7" : o ? "" : "M10 4.5A5.5 5.5 0 1 1 9.99 4.5ZM5 12Q8 5 15 9M6 7Q12 8 12.5 15M7.5 14.5Q9 8 13.5 6";
                if (k === "crate") return f || o ? "" : "M8 3Q11.8 2 12.4 6Q12.6 9.5 11.4 11.2H7.8Q6.4 6 8 3ZM8 13.4H11.6V15.6Q9.8 17.8 8 15.6Z";
                if (k === "sundown") return f || o ? "" : "M4.5 12.5Q5 8.5 9.5 8.5Q15.5 8.5 15.5 12Q15.5 15 10 15Q4.5 15 4.5 12.5Z";
                if (k === "cannon") return f ? "" : o ? "" : "M6 7H14V13H6ZM10 7V10M8 10V13";
                if (k === "moth") return f ? "M9.6 5.5Q8.5 2.5 6.5 1.5M10.4 5.5Q11.5 2.5 13.5 1.5" : o ? "" : "M4 4.5H16V15.5H4ZM9 4.5L11.2 8.5L8.4 11.5L10.5 15.5";
                if (k === "riddle") return f ? "" : o ? "" : "M4 16L13 7M13.2 6.8Q12.6 4.4 15.6 3.2Q17 6.4 14.6 7.2Z";
                if (k === "maple") return f ? "M10 13L11 19.4" : o ? "M7.6 19.2Q7.4 14.5 9.8 10.5" : "M9.5 18.5Q8.5 10.5 12.5 3M9.3 11Q8 8.5 5.5 7.5";
                if (k === "galleon") return f ? "M10 0.8V13M10 0.8L13.4 1.9L10 3" : o ? "" : "M6.2 4.6Q10 3 13.8 4.6L12.8 15.4Q10 16.8 7.2 15.4ZM8.8 7.6V7.8M11.4 9.8V10M9.2 12.4V12.6";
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
                if (k === "button") return f ? "M1.5 14.5H18.5V18.5H1.5Z" : o ? "M2.5 4H17.5V16.5H2.5ZM2.5 6.5V8.7H17.5V6.5ZM5 11V13.8H9V11Z" : "";
                if (k === "pod") return f ? "M1 14.5H19V18H1ZM10 8L11.8 11.2L10 14L8.2 11.2Z" : o ? "M10 1Q16.5 6.5 14.8 12.5Q13.4 17 10 19Q6.6 17 5.2 12.5Q3.5 6.5 10 1Z" : "";
                if (k === "wagon") return f ? "M10 7A3 3 0 1 1 9.99 7Z" : o ? "M3.5 2.5H7.2V10A2.8 3.6 0 0 0 12.8 10V2.5H16.5V10.5A6.5 7.5 0 0 1 3.5 10.5Z" : "";
                if (k === "crate") return f ? "M2.5 7H17.5V19H2.5ZM5 10.5V14H15V10.5ZM2.5 6L0.5 1.5L8.5 3.2L9.6 6ZM17.5 6L19.5 1.5L11.5 3.2L10.4 6Z" : o ? "M2.5 3H17.5V18H2.5Z" : "";
                if (k === "sundown") return f ? "M10 0.8A9.2 9.2 0 1 1 9.99 0.8Z" : o ? "M7.5 18L8 15.6L1.8 9.5Q2.6 2.5 10 2.5Q17.4 2.5 18.2 9.5L12 15.6L12.5 18Z" : "";
                if (k === "cannon") return f ? "M8.6 2H11.4V8H13.5V11H18.5V18H1.5V11H6.5V8H8.6Z" : o ? "M6.4 10.2h1.8v-1.8h-1.8zM6.4 4.8h1.8v1.8h3.6v-1.8h1.8v-1.8h1.8v3.6h1.8v5.4h1.8v3.6h-1.8v-1.8h-1.8v3.6h-1.8v-1.8h-1.8v1.8h-3.6v-1.8h-1.8v1.8h-1.8v-3.6h-1.8v1.8h-1.8v-3.6h1.8v-5.4h1.8v-3.6h1.8zM11.8 12h-3.6v1.8h3.6zM13.6 8.4h-1.8v1.8h1.8z" : "";
                if (k === "moth") return f ? "M10 5.5L10.8 8Q14.5 3.5 19.5 4.5Q19.6 10.4 13.4 11.4Q17 12.6 15.6 17.8Q12 17.6 10 13.5Q8 17.6 4.4 17.8Q3 12.6 6.6 11.4Q0.4 10.4 0.5 4.5Q5.5 3.5 9.2 8Z" : o ? "M9.4 19Q8.6 10 12.4 1.5Q12.2 10 10.8 19ZM9.3 16.5L2.5 13.8Q6.5 11.6 9.3 14.2ZM9.6 11.8L4 8.6Q8 7 10 9.8ZM10.6 7.4L6.8 4.2Q10 3.4 11.3 5.8ZM11.1 16.5L17.6 12.6Q13.6 11.2 11.2 14.2ZM11.6 11.8L17.4 7.4Q13.4 6.6 11.9 9.6Z" : "";
                if (k === "riddle") return f ? "M5.2 2.5Q10 1.2 14.8 2.5L14.2 13H5.8ZM0.5 12.6L5 13.4Q10 16.4 15 13.4L19.5 12.6Q18 17.8 10 17.8Q2 17.8 0.5 12.6Z" : o ? "M8.2 1.5A6.7 6.7 0 1 1 8.19 1.5ZM8.2 4.2A4 4 0 1 0 8.21 4.2ZM12.2 14L14 12.2L19 17.2L17.2 19Z" : "";
                if (k === "maple") return f ? "M10.0 12.6L8.8 12.4L7.0 13.4L7.6 11.5L6.7 11.6L5.4 11.7L2.0 10.8L5.0 9.1L6.4 8.7L5.0 7.4L3.3 3.9L6.9 5.2L8.4 6.4L8.5 4.2L10.0 0.4L11.5 4.2L11.6 6.4L13.1 5.2L16.7 3.9L15.0 7.4L13.6 8.7L15.0 9.1L18.0 10.8L14.6 11.7L13.3 11.6L12.4 11.5L13.0 13.4L11.2 12.4Z" : o ? "M9 12.4Q6.4 5.6 10.4 1.6L11 3.6L13.2 0.8L13.4 3.2L16.4 1.6L15.6 4.2L18.6 4L16.6 6.2L18.8 7.8L15.4 8.2L16 10.6L13 9.6L12.6 12L10.8 10.8Z" : "";
                if (k === "galleon") return f ? "M0.8 12.5L5 13.8H15L19.2 11.5Q18.6 18.8 14.5 18.8H5.5Q1.6 18.8 0.8 12.5ZM3.6 4Q10 5.4 16.4 4Q19 8.4 16.4 12Q10 10.4 3.6 12Q6 8 3.6 4Z" : o ? "M2.5 7.5H13.5V18.5H2.5ZM2.2 6.5Q1.6 3.4 4.6 3.4Q5.8 1.2 8.2 2.2Q11 1 11.8 3.4Q14.6 3.4 13.8 6.5ZM14.5 9H16Q18.8 9 18.8 13Q18.8 17 16 17H14.5V15H15.6Q16.8 15 16.8 13Q16.8 11 15.6 11H14.5Z" : "";
                if (k === "rooms") return f ? "M6.5 6.5H13.5V13.5H6.5Z" : o ? "M5.5 5.5H14.5V14.5H5.5Z" : "";
                if (k === "heart") return f ? "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z" : o ? "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z" : "";
                return "";
            }
        }
    }
    ShapePath { // the red button, the only red one in its look
        fillColor: root.kind === "button" && root.focused ? Theme.c.cherry : "transparent"
        strokeColor: "transparent"
        PathSvg { path: root.kind === "button" && root.focused ? "M4.5 13.5Q4.5 7.5 10 7.5Q15.5 7.5 15.5 13.5Z" : "" }
    }
    ShapePath { // what is cut into a solid part: the label's writing, the key's bow hole
        fillColor: "transparent"
        strokeColor: ["label", "cap", "print", "berry", "sundown", "moth", "riddle"].includes(root.kind) && root.focused || root.kind === "galleon" && root.occupied && !root.focused || ["pod", "crate", "sundown", "wagon"].includes(root.kind) && root.occupied && !root.focused || root.kind === "cobble" && root.occupied && !root.focused ? Theme.c.surface : "transparent"
        strokeWidth: 1.5
        capStyle: ShapePath.RoundCap
        PathSvg { path: root.kind === "galleon" ? "M6 10.5V15.5M10 10.5V15.5" : root.kind === "moth" ? "M4.5 7.4V7.6M15.5 7.4V7.6" : root.kind === "riddle" ? "M6.6 10.4Q10 11.6 13.4 10.4" : root.kind === "sundown" && root.focused ? "M9.4 18Q9.6 13 10.4 9.5M10.4 9.5Q7 7 3.8 11.5M10.4 9.5Q7.6 4.4 4.6 6M10.4 9.5Q12.6 4 15.8 5.6M10.4 9.5Q14.2 7 16.4 11.5" : root.focused && ["pod", "crate", "wagon"].includes(root.kind) ? "" : root.kind === "sundown" ? "M10 15V5M8.5 15L5.2 6.6M11.5 15L14.8 6.6" : root.kind === "pod" ? "M10 4.5V15.5M7.6 7.5Q7 11 8.4 14M12.4 7.5Q13 11 11.6 14" : root.kind === "crate" ? "M4.5 5.2L15.5 15.8M15.5 5.2L4.5 15.8" : root.kind === "wagon" ? "M5.3 5V5.4M5.4 9.6V10M14.7 5V5.4M14.6 9.6V10M10 15.6V15.9" : root.kind === "berry" && root.focused ? "M7 8.5V9M13 8.5V9M10 11V11.5M7.5 13V13.5M12.5 13V13.5" : root.kind === "cobble" && root.occupied && !root.focused ? "M5.5 12.5Q6.5 10.5 9 10.5" : root.kind === "print" && root.focused ? "M10 15.5V5M8.9 13L4 7M11.1 13L16 7" : root.kind === "label" && root.focused ? "M4 14.5Q5 12 6 14T8 13.5T10 14" : root.kind === "cap" && root.focused ? "M6 10A4 4 0 1 0 14 10A4 4 0 1 0 6 10Z" : "" }
    }
}
