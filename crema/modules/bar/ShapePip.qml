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
// "riddle" a match, a magnifying glass, a top hat; "maple" a stalk, a plume of grass, a maple leaf; "galleon" a cork, a tankard, a ship;
// "pinion" a brick, a watchtower, a feather; "facetgem" a dot, a sword, a crystal; "haunch" claw marks, a tent, meat on its bone; "prybar" a vent,
// a crate, a crowbar; "raincoat" a keyhole, a suitcase, a small raincoat;
// "knot" a board, a split board, a tied headband; "handset" a road sign, a folded map, a pocket radio; "pickaxe" a rock, an ore cart, a pickaxe; "cravat" a
// bottle, a note, a necktie; "lash" a gravestone, a goblet, a coiled whip;
// "heattower" a tent in the snow, a coal scuttle, a stove; "glowfruit" a steel drum, a spear in the ground, a fruit that glows; "ashsword" a kettle hat, a
// round shield, a sword in ash; "skystone" a cloud, an airship, a stone on a cord; "planttray" a roll of tape, a rover, a plant in a tray;
// "longhall" a fir, a rowing boat, a round hall; "lanebowl" a shoe, a tumbler with ice, a ball; "hallbike" a car in snow, a typewriter, a lift with its dial; "longloaf" a
// feather, a wall clock, a long loaf; "dumpling" a peach, a fan, a dumpling;
// "ironbars" a bedroll, stacked bars, a horned helmet; "spacebook" a corn cob, an open book, a disc in its ring; "casefile" a cassette, a wallet, a fir in a beam; "tubestop" a parcel, a
// hover scooter, a tube stop; "fencebrush" a sponge, a brush, an open car; "fries" a fried egg, a burger, a carton of fries; "onyx" a cut stone, a bow tie, a pocket watch. Two café looks' own sign (Theme.world.sign) in the cup's
// place: "roadsign" an arrow with bulbs on a post, "coupe" a wide glass, filled. `span` is the workspace's width:
// the route and the key board run through all of them.
Shape {
    id: root

    property string kind: Theme.world.pip
    property bool focused: false
    property bool occupied: false
    property real span: 26
    property color ink: focused ? (Theme.dark ? Theme.c.accent : Theme.c.ink)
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
                if (k === "pinion") return f ? "" : o ? "" : "M2 8.6L5.6 5H18V11.4L14.4 15H2ZM2 8.6H14.4V15M14.4 8.6L18 5";
                if (k === "facetgem") return f ? "" : o ? "" : "M12.6 10A2.6 2.6 0 1 1 7.4 10A2.6 2.6 0 1 1 12.6 10Z";
                if (k === "haunch") return f ? "" : o ? "M10 3.8L8.4 1.2M10 3.8L11.6 1.2" : "";
                if (k === "prybar") return f ? "" : o ? "" : "M4 4H16A2 2 0 0 1 18 6V14A2 2 0 0 1 16 16H4A2 2 0 0 1 2 14V6A2 2 0 0 1 4 4ZM5.4 13L7.4 7M9 13L11 7M12.6 13L14.6 7";
                if (k === "raincoat") return f ? "" : o ? "M7 5.4V2.6H13V5.4" : "M10 3.2A3.7 3.7 0 0 1 12.2 9.9L13.8 16.8H6.2L7.8 9.9A3.7 3.7 0 0 1 10 3.2Z";
                if (k === "knot") return f ? "M.8 5.2Q2.4 2.2 7.8 2.2Q12.4 2.2 14 5.2" : o ? "" : "M2.4 5H17.6V15H2.4ZM5 8.2Q10 7 15 8.2M5 11.8H12";
                if (k === "handset") return f ? "M5 6L9 .8" : o ? "" : "M2.4 3.4H17.6V10.4H2.4ZM10 10.4V18M6.8 18H13.2";
                if (k === "pickaxe") return f ? "" : o ? "" : "M3 14.6L5 8.4L9.4 5.6L14.8 7L17.4 12.2L15.6 15.6H5ZM9.4 5.6L10.6 10L17.4 12.2";
                if (k === "cravat") return f ? "" : o ? "" : "M8.4 2.4H11.6V7L14 9.8V17.6H6V9.8L8.4 7ZM6 12H14";
                if (k === "lash") return f ? "" : o ? "" : "M5 17V7Q5 3 10 3Q15 3 15 7V17ZM3 17H17M10 6.4V12.4M7.6 8.6H12.4";
                if (k === "heattower") return f ? "M11.6 2.2Q14 -.4 16 1.8" : o ? "M4.4 7.6Q6.6 .8 13.6 3.4" : "M1.4 17.4L10 4.4L18.6 17.4ZM7.4 17.4L10 11L12.6 17.4M5.4 7L7.8 4.2";
                if (k === "glowfruit") return f ? "M2.4 .8Q9.4 .4 10 6.6" : o ? "" : "M4.6 3.4H15.4V18.4H4.6ZM3 8.2H17M3 13.6H17M10.6 3.4V1.4H13.6V3.4";
                if (k === "ashsword") return f ? "" : o ? "" : "M1.4 13.6Q10 9.2 18.6 13.6Q10 17.8 1.4 13.6ZM4.8 12.2Q5 5 10 4Q15 5 15.2 12.2M10 4V11.4";
                if (k === "skystone") return f ? "M10 8.2Q3.4 5.4 5 2.6Q6.6 .9 10 .9Q13.4 .9 15 2.6Q16.6 5.4 10 8.2Z" : o ? "M6.4 11.6V14M11.4 11.6V14" : "M5 15.6A3.8 3.8 0 0 1 4.8 8A5.2 5.2 0 0 1 14.6 7A4.3 4.3 0 0 1 15.4 15.6Z";
                if (k === "planttray") return f ? "M10 13V5.4" : o ? "M15.4 5.4V9.4M4 16L7 12H13L16 16" : "M15 9A6.4 6.4 0 1 1 2.2 9A6.4 6.4 0 1 1 15 9ZM11.4 9A2.8 2.8 0 1 1 5.8 9A2.8 2.8 0 1 1 11.4 9ZM8.6 15.4H18.4V12.6";
                if (k === "longhall") return f ? "M10 4.6Q8.4 3.2 10 1.8Q11.6 .6 10.6 -.6" : o ? "M7.4 10.6L16.6 1.6M1 17.8Q3.2 15.8 5.4 17.8T9.8 17.8T14.2 17.8T18.6 17.8" : "M10 1.6L14 7H12.2L16 12.2H13.6L17.4 17H2.6L6.4 12.2H4L7.8 7H6ZM10 17V19.4";
                if (k === "lanebowl") return f ? "" : o ? "" : "M2 12.6L2.6 6.6H6.8Q8.4 10.2 12.6 11Q18 11.8 18 15.4H2ZM2 15.4V17.6H5.6V15.4M8.4 9.4L10.2 7.6M11 10.6L12.6 8.8";
                if (k === "hallbike") return f ? "" : o ? "M5.6 7V2H14.4V7" : "M1.6 15.4V11.8L4.4 11L6.4 7.4H13.6L16 11L18.4 11.8V15.4ZM7.4 15.4A2 2 0 0 1 3.4 15.4M16.6 15.4A2 2 0 0 1 12.6 15.4M5.4 7Q6.6 3.4 10 4.2Q13.6 3 14.6 7";
                if (k === "longloaf") return f ? "" : o ? "" : "M2.6 18.2L6 14.4Q5.2 7.6 15.6 1.8Q19 8.6 11.4 13.4L9.2 13.8L6 14.4M6 14.4L13.2 6";
                if (k === "dumpling") return f ? "" : o ? "" : "M10 5.4Q2.8 3.6 2.6 10.4Q3 16.2 10 18.6Q17 16.2 17.4 10.4Q17.2 3.6 10 5.4ZM10 5.4Q8.6 9.6 10.8 13M10 5.4Q11.4 1.4 16.4 1.2Q15 4.8 10 5.4";
                if (k === "ironbars") return f ? "" : o ? "" : "M3 7.4H15.4M3 15.8H15.4M15.4 7.4A4.2 4.2 0 1 1 15.4 15.8A4.2 4.2 0 1 1 15.4 7.4ZM15.4 9.8A1.8 1.8 0 1 1 15.2 13.4M3 7.4Q.6 11.6 3 15.8M6.4 7.4V15.8M9.6 7.4V15.8";
                if (k === "spacebook") return f ? "M4.6 12.8Q-1 17.4 1 18.6Q4 19.8 11.4 12.6T19 1.4Q17.6 .2 13 4.2" : o ? "" : "M10 1.6Q13.6 4 13.4 10.6Q13.2 16 10 18.4Q6.8 16 6.6 10.6Q6.4 4 10 1.6ZM8.6 5V15M11.4 5V15M7 8H13M7 11.6H13M7.4 15H12.6M6.8 9.4Q3 10.4 2.6 16.4Q5.4 18.6 8.2 17.2M13.2 9.4Q17 10.4 17.4 16.4Q14.6 18.6 11.8 17.2";
                if (k === "casefile") return f ? "M6.4 1.6L1 18.4M13.6 1.6L19 18.4" : o ? "M4 7.4V5Q4 3.4 5.6 3.4H9.4" : "M1.4 4H18.6V16.4H1.4ZM5 16.4L6.2 13.2H13.8L15 16.4M4 6.6H16V10.8H4ZM6.8 8.7H6.9M13.1 8.7H13.2";
                if (k === "tubestop") return f ? "M6 -1.4V3M14 -1.4V3M5.6 9V17.4M14.4 9V17.4" : o ? "" : "M2 5.6H18V18H2ZM6.4 5.6V18M13.6 5.6V18M8.4 9.4H11.6V12.6H8.4Z";
                if (k === "fencebrush") return f ? "" : o ? "" : "M2 7.6Q2 5.4 4.4 5.4H15.6Q18 5.4 18 7.6V13Q18 15.6 15.6 15.6H4.4Q2 15.6 2 13ZM7.2 9A1 1 0 1 1 5.2 9A1 1 0 1 1 7.2 9ZM11.9 8.4A0.9 0.9 0 1 1 10.1 8.4A0.9 0.9 0 1 1 11.9 8.4ZM15.8 10.6A1 1 0 1 1 13.8 10.6A1 1 0 1 1 15.8 10.6ZM9.5 12.6A0.9 0.9 0 1 1 7.7 12.6A0.9 0.9 0 1 1 9.5 12.6ZM12.9 12.8A0.5 0.5 0 1 1 11.9 12.8A0.5 0.5 0 1 1 12.9 12.8Z";
                if (k === "fries") return f ? "" : o ? "" : "M9 3.6Q13 2 15.4 5.4Q19 8.4 16.8 12.2Q15.6 16.8 10.6 16.2Q6 18.4 3.8 14.2Q1 10.4 4.2 7.4Q5.4 4.4 9 3.6ZM12.6 9.8A2.8 2.8 0 1 1 7 9.8A2.8 2.8 0 1 1 12.6 9.8Z";
                if (k === "onyx") return f ? "M12 2.4A2 2 0 1 1 8 2.4A2 2 0 1 1 12 2.4Z" : o ? "" : "M6.6 4.2H13.4L16 6.8V13.2L13.4 15.8H6.6L4 13.2V6.8ZM7.4 7.6H12.6V12.4H7.4ZM5.5 5.7L7.4 7.6M14.5 5.7L12.6 7.6M5.5 14.3L7.4 12.4M14.5 14.3L12.6 12.4";
                if (k === "rooms") return f ? "M3 3H17V17H3Z" : o ? "" : "M6 6H14V14H6Z";
                if (k === "heart") return f ? "M1 1H19V19H1Z" : o ? "" : "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z";
                return "";
            }
        }
    }
    ShapePath { // the solid parts
        fillRule: ["heattower", "glowfruit", "ashsword", "skystone", "planttray", "longhall", "lanebowl", "hallbike", "longloaf", "dumpling", "ironbars", "spacebook", "casefile", "tubestop", "fencebrush", "fries", "onyx"].includes(root.kind) ? ShapePath.WindingFill : ShapePath.OddEvenFill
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
                if (k === "cannon") return f ? "M8.6 2H11.4V8H13.5V11H18.5V18H1.5V11H6.5V8H8.6Z" : o ? "M7.3 2h5.4v1.8h3.6v1.8h1.8v3.6h1.8v5.4h-1.8v-3.6h-1.8v7.2h-1.8v-3.6h-3.6v3.6h-1.8v-3.6h-3.6v3.6h-1.8v-7.2h-1.8v3.6h-1.8v-5.4h1.8v-3.6h1.8v-1.8h3.6zM7.3 9.2v3.6h5.4v-5.4h-5.4zM9.1 9.2h1.8v1.8h-1.8z" : "";
                if (k === "moth") return f ? "M10 5.5L10.8 8Q14.5 3.5 19.5 4.5Q19.6 10.4 13.4 11.4Q17 12.6 15.6 17.8Q12 17.6 10 13.5Q8 17.6 4.4 17.8Q3 12.6 6.6 11.4Q0.4 10.4 0.5 4.5Q5.5 3.5 9.2 8Z" : o ? "M9.4 19Q8.6 10 12.4 1.5Q12.2 10 10.8 19ZM9.3 16.5L2.5 13.8Q6.5 11.6 9.3 14.2ZM9.6 11.8L4 8.6Q8 7 10 9.8ZM10.6 7.4L6.8 4.2Q10 3.4 11.3 5.8ZM11.1 16.5L17.6 12.6Q13.6 11.2 11.2 14.2ZM11.6 11.8L17.4 7.4Q13.4 6.6 11.9 9.6Z" : "";
                if (k === "riddle") return f ? "M5.2 2.5Q10 1.2 14.8 2.5L14.2 13H5.8ZM0.5 12.6L5 13.4Q10 16.4 15 13.4L19.5 12.6Q18 17.8 10 17.8Q2 17.8 0.5 12.6Z" : o ? "M8.2 1.5A6.7 6.7 0 1 1 8.19 1.5ZM8.2 4.2A4 4 0 1 0 8.21 4.2ZM12.2 14L14 12.2L19 17.2L17.2 19Z" : "";
                if (k === "maple") return f ? "M10.0 12.8L11.9 12.3L13.6 12.5L16.4 11.9L14.8 9.5L14.4 8.9L15.6 8.0L16.9 4.8L13.5 4.7L12.1 5.4L12.2 3.3L10.0 0.1L7.8 3.3L7.9 5.4L6.5 4.7L3.1 4.8L4.4 8.0L5.6 8.9L5.2 9.5L3.6 11.9L6.4 12.5L8.1 12.3Z" : o ? "M9 12.4Q6.4 5.6 10.4 1.6L11 3.6L13.2 0.8L13.4 3.2L16.4 1.6L15.6 4.2L18.6 4L16.6 6.2L18.8 7.8L15.4 8.2L16 10.6L13 9.6L12.6 12L10.8 10.8Z" : "";
                if (k === "galleon") return f ? "M0.8 12.5L5 13.8H15L19.2 11.5Q18.6 18.8 14.5 18.8H5.5Q1.6 18.8 0.8 12.5ZM3.6 4Q10 5.4 16.4 4Q19 8.4 16.4 12Q10 10.4 3.6 12Q6 8 3.6 4Z" : o ? "M2.5 7.5H13.5V18.5H2.5ZM2.2 6.5Q1.6 3.4 4.6 3.4Q5.8 1.2 8.2 2.2Q11 1 11.8 3.4Q14.6 3.4 13.8 6.5ZM14.5 9H16Q18.8 9 18.8 13Q18.8 17 16 17H14.5V15H15.6Q16.8 15 16.8 13Q16.8 11 15.6 11H14.5Z" : "";
                if (k === "pinion") return f ? "M1.4 18.8L4 14.8Q2.6 8.6 7.6 4.6Q12 1.2 18.8 .8Q19 6 16.6 9.4L12.8 10L15 11.4Q11.6 15.8 6 15.8L2.4 19.4Z" : o ? "M4 1.2H6.6V3.4H8.7V1.2H11.3V3.4H13.4V1.2H16V7L14 9V18.8H6V9L4 7Z" : "";
                if (k === "facetgem") return f ? "M8 .8L13 5.2V14.6L8 19.2L3 14.6V5.2ZM16.4 8.6L18.8 11V16.2L16.4 18.8L14.2 16.6V10.8Z" : o ? "M5.97 15.86A1.63 1.63 0 1 1 2.7 15.86A1.63 1.63 0 1 1 5.97 15.86ZM4.94 14.04L7.01 11.97L8.23 13.19L6.16 15.26ZM4.82 9.78L6.28 8.81L11.39 13.92L10.42 15.38ZM8.17 9.72L13.76 4.13L16.5 3.7L16.07 6.44L10.48 12.03Z" : "";
                if (k === "haunch") return f ? "M13.48 5.91L13.95 5.65L14.58 5.28L14.93 4.9L14.72 4.55L14.24 4.2L13.93 3.82L13.93 3.36L14.1 2.87L14.39 2.48L14.84 2.24L15.41 2.11L15.94 2.16L16.4 2.47L16.83 2.97L17.12 3.49L17.17 4.01L17.09 4.55L17.16 4.99L17.54 5.2L18.08 5.31L18.55 5.53L18.94 5.99L19.26 6.56L19.4 7.1L19.26 7.62L18.95 8.11L18.56 8.45L18.11 8.59L17.59 8.58L17.15 8.42L16.9 7.99L16.74 7.42L16.48 7.11L15.98 7.25L15.38 7.64L15.04 8.12L15.21 8.64L15.63 9.25L15.83 9.98L15.66 10.93L15.27 12L14.63 12.98L13.61 13.86L12.34 14.65L11.1 15.2L9.91 15.41L8.75 15.37L7.81 15.21L7.24 14.85L6.89 14.35L6.52 14.09L5.95 14.27L5.37 14.68L5.07 15.1L5.28 15.45L5.76 15.8L6.07 16.18L6.07 16.64L5.9 17.13L5.61 17.52L5.16 17.76L4.59 17.89L4.06 17.84L3.6 17.53L3.17 17.03L2.88 16.51L2.83 15.99L2.91 15.45L2.84 15.01L2.46 14.8L1.92 14.69L1.45 14.47L1.06 14.01L0.74 13.44L0.6 12.9L0.74 12.38L1.05 11.89L1.44 11.55L1.89 11.41L2.41 11.42L2.85 11.58L3.1 12.01L3.26 12.58L3.52 12.89L4.03 12.77L4.62 12.4L4.96 11.88L4.74 11.24L4.26 10.45L4.1 9.56L4.5 8.48L5.21 7.29L6.11 6.25L7.27 5.41L8.62 4.72L9.81 4.29L10.72 4.22L11.48 4.42L12.13 4.7L12.7 5.09L13.17 5.57Z" : o ? "M10 3.6L19.4 17.6H13L10 9.4L7 17.6H.6Z" : "M7.6 2.2Q6.6 9.6 1.8 15.8Q3 8 7.6 2.2ZM12.6 1.8Q11.4 11.4 6.2 18.6Q7.4 9 12.6 1.8ZM17.6 3.4Q16.4 11.4 11.8 17.6Q13 9.4 17.6 3.4Z";
                if (k === "prybar") return f ? "M-0.56 18.38L1.97 19.45L4.68 18.6L6.34 16.77L6.87 16.07L7.58 15.14L8.38 14.09L9.13 13.08L9.83 12.13L10.54 11.17L11.22 10.24L11.87 9.36L12.5 8.53L13.1 7.73L13.66 7.01L14.19 6.37L14.66 5.8L15.04 5.35L15.3 5.08L15.44 5L15.59 4.96L15.81 4.95L15.96 4.98L15.96 4.97L15.96 5L16.07 5.25L16.18 5.7L16.27 6.24L15.98 6.96L15.63 7.85L15.46 8.72L15.37 9.35L17.64 6.48L19.9 9.49L19.85 8.86L19.74 7.93L19.41 6.87L19 5.93L18.86 5.14L18.67 4.38L18.33 3.61L17.74 2.89L16.92 2.41L16.06 2.22L15.2 2.24L14.35 2.48L13.6 2.93L13.03 3.48L12.55 4.04L12.07 4.63L11.52 5.3L10.92 6.06L10.31 6.87L9.68 7.72L9.01 8.61L8.32 9.55L7.62 10.51L6.93 11.44L6.19 12.43L5.4 13.48L4.69 14.41L4.24 15L3.15 16.31L2.73 16.25L1.73 14.96Z" : o ? "M1.6 2.6H18.4V17.4H1.6Z" : "";
                if (k === "raincoat") return f ? "M5.6 .8Q9.4 .2 12.4 1.6Q15.8 3.4 15.6 7.2Q15.4 8.8 14.6 9.8L17.4 15.8H12.9V19.2H10.6V15.8H9V19.2H6.7V15.8H2.6L6.4 9.8Q4.6 7.4 5.8 4Q6.4 2.2 5.6 .8ZM11.2 4.2Q8.6 4.2 8.4 6.8Q8.6 9.2 11.2 9.2Q13.8 9.2 14 6.8Q13.8 4.2 11.2 4.2Z" : o ? "M1.4 5.4H18.6V17H1.4Z" : "";
                if (k === "knot") return f ? "M.6 5.2Q3 8.4 7.8 8.4Q12 8.4 13.8 6.4V11Q11.8 13.2 7.8 13.2Q2.8 13.2 .6 10ZM14.4 5L17.6 4.4L18.2 8.4L14.8 9.8ZM18 9.2L19.8 17.6L17.4 16.4L15.8 18.4L15.2 10.4ZM14.4 10.8L14.6 19.2L12.4 17.6L10 18.8L13 12Z" : o ? "M2.4 3H17.6V8.4L13 9.6L10.4 7.4L7 10L2.4 8.6ZM2.4 11.2L7.2 12.6L10.4 10L13.2 12.2L17.6 11V17H2.4Z" : "";
                if (k === "handset") return f ? "M2 6H18V18H2ZM16 8.4H11.6V10H16ZM6.8 9.4A2.9 2.9 0 1 0 6.81 9.4Z" : o ? "M1.4 4.4L7.2 2.4L12.8 4.4L18.6 2.4V15.8L12.8 17.8L7.2 15.8L1.4 17.8Z" : "";
                if (k === "pickaxe") return f ? "M10.92 6.95L12.91 8.62L5.58 17.36L3.59 15.68ZM1.76 3.71L2.7 3.47L4.05 3.1L5.59 2.71L7.13 2.4L8.45 2.27L9.61 2.39L10.74 2.7L11.77 3.09L12.64 3.45L13.26 3.69L14.42 2.32L16.87 4.37L15.71 5.75L16.06 6.32L16.56 7.11L17.13 8.06L17.63 9.12L17.95 10.24L18.05 11.57L18.02 13.13L17.9 14.72L17.77 16.11L17.7 17.08L17.46 16.31L17.14 15.21L16.75 13.95L16.3 12.68L15.79 11.56L15.24 10.59L14.63 9.64L13.96 8.74L13.22 7.92L12.43 7.17L11.56 6.52L10.62 5.94L9.62 5.44L8.58 5L7.52 4.62L6.33 4.32L5 4.09L3.69 3.93L2.56 3.81Z" : o ? "M1.4 8.4H18.6L16.4 14.4H3.6ZM4 7.2L5.6 4.4L8.4 5L10.4 2.2L13.6 3.4L16.2 7.2ZM8.5 16.8A1.9 1.9 0 1 1 4.7 16.8A1.9 1.9 0 1 1 8.5 16.8ZM15.3 16.8A1.9 1.9 0 1 1 11.5 16.8A1.9 1.9 0 1 1 15.3 16.8Z" : "";
                if (k === "cravat") return f ? "M6.8 1H13.2L11.8 5.4L15 14.6L10 19.6L5 14.6L8.2 5.4Z" : o ? "M3 2H12.6L17 6.4V18H3Z" : "";
                if (k === "lash") return f ? "M17.8 8.2A8.4 6.8 0 1 1 1 8.2A8.4 6.8 0 1 1 17.8 8.2ZM14 8.2A4.6 3.2 0 1 1 4.8 8.2A4.6 3.2 0 1 1 14 8.2ZM9.6 15.8L19.35 16.82L19.01 20.01L9.27 18.98ZM8.35 14.8L7.64 14.85L6.6 14.92L5.44 15.03L4.4 15.23L3.52 15.52L2.83 16.07L2.15 16.5L1.56 17L1.12 17.63L1.06 18.37L0.91 18.93L0.81 19.3L1.59 19.5L1.69 19.13L1.82 18.61L2.19 18.18L2.44 17.8L2.85 17.47L3.4 17.13L4.12 17.01L4.8 16.77L5.67 16.61L6.73 16.51L7.74 16.45L8.45 16.4Z" : o ? "M4.6 2H15.4Q15.8 9.4 11.2 10.8V15.4L14.8 17V18.4H5.2V17L8.8 15.4V10.8Q4.2 9.4 4.6 2Z" : "";
                if (k === "heattower") return f ? "M8 1.2L12 1.2L12 7.6L8 7.6ZM1.8 18.8V13.6Q1.8 6.4 10 6.4Q18.2 6.4 18.2 13.6V18.8Z" : o ? "M1.6 8.2L12.6 8.2L19 4.6L15.6 17.8L5 17.8ZM3.8 7.2L5 4.6L7.4 4.2L9.2 6.2L8.2 8.4L5.2 8.6ZM8 6.8L9.2 4.2L11.6 3.8L13.4 5.8L12.4 8L9.4 8.2Z" : "";
                if (k === "glowfruit") return f ? "M10 6.2Q14.8 10 14.4 14Q14 18.8 10 18.8Q6 18.8 5.6 14Q5.2 10 10 6.2ZM10 4.4Q11.6 .4 18 1.6Q16 6 10 4.4Z" : o ? "M6.42 17.88L13.42 5.88L11.78 4.92L4.78 16.92ZM15.9 0.35L15.27 6.45L12.5 6.24L10.93 3.95ZM.8 18.6Q4 15.4 8.4 15.8Q12 16.2 13.4 18.6Z" : "";
                if (k === "ashsword") return f ? "M9.49 5.69L12.61 6.41L10.07 16.09L7.53 15.5ZM6.63 5.65L7.51 3.59L15.31 5.39L15.2 7.63L13.97 6.73L8.13 5.38ZM11.49 0.61L13.04 0.97L12.14 4.87L10.59 4.51ZM13.8 0.95A1.45 1.45 0 1 1 10.9 0.95A1.45 1.45 0 1 1 13.8 0.95ZM.8 19Q3.6 14.8 8 14.4Q15.4 13.8 19.2 19Z" : o ? "M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10Z" : "";
                if (k === "skystone") return f ? "M8.2 6.4L11.8 6.4L11.8 9L8.2 9ZM10 8.8L13.2 10.2L14.6 13.8L13.2 17.4L10 18.8L6.8 17.4L5.4 13.8L6.8 10.2Z" : o ? "M16 7.6A7.4 4.2 0 1 1 1.2 7.6A7.4 4.2 0 1 1 16 7.6ZM14 5.4L19.2 2.6L19.2 12.6L14 9.8ZM4.6 13.8L13.2 13.8L12 17L5.8 17Z" : "";
                if (k === "planttray") return f ? "M1.8 13.2L18.2 13.2L16.4 19L3.6 19ZM9.1 9.87L8.7 10.45L7.96 10.85L6.94 11.04L5.76 10.98L4.52 10.69L3.35 10.2L2.36 9.55L1.65 8.8L1.28 8.04L1.3 7.33L1.7 6.75L2.44 6.35L3.46 6.16L4.64 6.22L5.88 6.51L7.05 7L8.04 7.65L8.75 8.4L9.12 9.16ZM18.7 7.33L18.72 8.04L18.35 8.8L17.64 9.55L16.65 10.2L15.48 10.69L14.24 10.98L13.06 11.04L12.04 10.85L11.3 10.45L10.9 9.87L10.88 9.16L11.25 8.4L11.96 7.65L12.95 7L14.12 6.51L15.36 6.22L16.54 6.16L17.56 6.35L18.3 6.75ZM12.3 3.9L12.19 4.95L11.86 5.9L11.35 6.65L10.71 7.13L10 7.3L9.29 7.13L8.65 6.65L8.14 5.9L7.81 4.95L7.7 3.9L7.81 2.85L8.14 1.9L8.65 1.15L9.29 0.67L10 0.5L10.71 0.67L11.35 1.15L11.86 1.9L12.19 2.85Z" : o ? "M2 7.6L13 7.6L13 12.4L2 12.4ZM13.2 2.6L18.2 2.6L18.2 5.6L13.2 5.6ZM6.1 16A2.3 2.3 0 1 1 1.5 16A2.3 2.3 0 1 1 6.1 16ZM12.3 16A2.3 2.3 0 1 1 7.7 16A2.3 2.3 0 1 1 12.3 16ZM18.5 16A2.3 2.3 0 1 1 13.9 16A2.3 2.3 0 1 1 18.5 16Z" : "";
                if (k === "longhall") return f ? "M10 4.2Q17.6 6.4 19.4 13H.6Q2.4 6.4 10 4.2ZM2.6 13H17.4V18.8H2.6Z" : o ? "M.8 6Q3.4 9 7 9H13.4Q17 9 19.2 6.4Q18.8 12.6 15.4 14.6H5Q1.4 12.4 .8 6Z" : "";
                if (k === "lanebowl") return f ? "M18.6 10.4A8.6 8.6 0 1 1 1.4 10.4A8.6 8.6 0 1 1 18.6 10.4Z" : o ? "M2.8 3.4H17.2L15.6 18.4H4.4Z" : "";
                if (k === "hallbike") return f ? "M1.4 19.2V6.4H18.6V19.2ZM4.2 5.2A5.8 5 0 0 1 15.8 5.2Z" : o ? "M3 7.6H17V11H19V18H1V11H3Z" : "";
                if (k === "longloaf") return f ? "M1.1 16.47L1.08 15.68L1.11 14.54L1.52 13.3L2.5 12.02L3.86 10.64L5.39 9.27L7.07 7.91L8.92 6.57L10.73 5.39L12.5 4.36L14.24 3.49L15.76 2.96L17.08 2.83L18.19 3.04L18.9 3.53L19.15 4.36L19 5.48L18.48 6.7L17.5 7.98L16.14 9.36L14.61 10.73L12.93 12.09L11.08 13.43L9.27 14.61L7.5 15.64L5.76 16.51L4.24 17.04L2.94 17.05L1.84 16.73Z" : o ? "M18.8 10A8.8 8.8 0 1 1 1.2 10A8.8 8.8 0 1 1 18.8 10Z" : "";
                if (k === "dumpling") return f ? "M.8 14.2Q1.6 9.8 4 9.2Q4.8 6.4 7 7.2Q8.4 4.4 10.4 6.4Q12.8 4.6 13.8 7.2Q16.2 6.6 16.6 9.4Q18.8 10.2 19.2 14.2Q17 17.8 10 17.8Q3 17.8 .8 14.2Z" : o ? "M10 18.6L.8 8.2Q4.6 3 10 3Q15.4 3 19.2 8.2Z" : "";
                if (k === "ironbars") return f ? "M3.4 13.4Q3.4 4.6 10 4.6Q16.6 4.6 16.6 13.4V15.8H3.4ZM8.9 15.8H11.1V19.4H8.9ZM3.6 9.4Q-.4 8 .2 2.4Q2 5 5.6 5.6ZM16.4 9.4Q20.4 8 19.8 2.4Q18 5 14.4 5.6Z" : o ? "M4 2.6H16L18 7H2ZM1 8H9L10 12.6H-.6ZM11 8H19L20.6 12.6H11.4ZM-.6 13.6H9L10 18.6H-1.6ZM11 13.6H20.4L21.6 18.6H11.4Z" : "";
                if (k === "spacebook") return f ? "M16 10A6 6 0 1 1 4 10A6 6 0 1 1 16 10Z" : o ? "M9.2 5Q5.6 2.6 .6 3.6V16Q5.6 15 9.2 17.6ZM10.8 5Q14.4 2.6 19.4 3.6V16Q14.4 15 10.8 17.6Z" : "";
                if (k === "casefile") return f ? "M10 4.4L12.8 8.8H11.6L14 12.8H12.4L15 17H5L7.6 12.8H6L8.4 8.8H7.2ZM9 17H11V19.2H9ZM5 -.4H15V1.6H5Z" : o ? "M1 2.6H9.4V17.4H1ZM10.6 2.6H19V17.4H10.6Z" : "";
                if (k === "tubestop") return f ? "M.4 8.4V6.6Q3 2.4 10 2.4Q17 2.4 19.6 6.6V8.4ZM1.6 17.6H18.4V19.8H1.6ZM7.8 11.4Q7.8 9.6 10 9.6Q12.2 9.6 12.2 11.4V15.6H7.8Z" : o ? "M14 1.4H18.4V3.4H16.2L16.8 9.4Q19.4 9.6 19.4 12V14H.8Q.6 9.2 4.4 9H10L12 11.8H14.8ZM2.4 6.4H9Q9.6 8 8.6 8.2H2.8Q1.8 7.8 2.4 6.4ZM3.4 15.4H7.4V17.2H3.4ZM12.6 15.4H16.6V17.2H12.6Z" : "";
                if (k === "fencebrush") return f ? "M.6 15V11.4Q1 9.8 4 9.4L7.6 9H8L9.6 5.2H10.8L10 9H14.6Q18.8 9 19.4 11.2V15ZM12.2 9Q12.4 7 15 7H17V9ZM7.4 15.2A2.6 2.6 0 1 1 2.2 15.2A2.6 2.6 0 1 1 7.4 15.2ZM17.8 15.2A2.6 2.6 0 1 1 12.6 15.2A2.6 2.6 0 1 1 17.8 15.2Z" : o ? "M2 8.4H18V12H2ZM2.6 12.8H17.4L16.4 19H3.6ZM8.6 1H11.4L10.9 7.6H9.1Z" : "";
                if (k === "fries") return f ? "M3.4 9.6Q10 13 16.6 9.6L15 19.4H5ZM4.4 8.2V3.6H6.6V9ZM7.5 9.4V1H9.7V9.7ZM10.6 9.7V2.4H12.8V9.4ZM13.6 9V4.2H15.8V8.2Z" : o ? "M2.2 9.4Q2.2 3.2 10 3.2Q17.8 3.2 17.8 9.4ZM1.6 11H18.4V13.4H1.6ZM2.4 15H17.6V16Q17.6 18 15.6 18H4.4Q2.4 18 2.4 16Z" : "";
                if (k === "onyx") return f ? "M16.5 13A6.5 6.5 0 1 1 3.5 13A6.5 6.5 0 1 1 16.5 13ZM7.9 4.5H12.1V6.2H7.9Z" : o ? "M1.4 4.6L7.6 7.8V12.2L1.4 15.4ZM18.6 4.6L12.4 7.8V12.2L18.6 15.4ZM8.4 7.4H11.6V12.6H8.4Z" : "";
                if (k === "roadsign") return "M1 2.4H13.8L19.2 7L13.8 11.6H1ZM8.2 12.8H10.8V19.4H8.2Z";
                if (k === "coupe") return "M2.2 3.2H17.8Q17.4 9.2 11.2 10.4V16.4H15.4V18.8H4.6V16.4H8.8V10.4Q2.6 9.2 2.2 3.2Z";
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
        strokeColor: ["heattower", "glowfruit", "ashsword", "skystone", "planttray", "longhall", "lanebowl", "hallbike", "longloaf", "dumpling", "ironbars", "spacebook", "casefile", "tubestop", "fencebrush", "fries", "onyx", "roadsign", "coupe"].includes(root.kind) && (root.focused || root.occupied) || ["label", "cap", "print", "berry", "sundown", "moth", "riddle", "pinion", "facetgem", "haunch", "raincoat", "handset", "cravat", "lash"].includes(root.kind) && root.focused || ["pinion", "prybar", "raincoat", "handset", "cravat", "lash"].includes(root.kind) && root.occupied && !root.focused || root.kind === "galleon" && root.occupied && !root.focused || ["pod", "crate", "sundown", "wagon"].includes(root.kind) && root.occupied && !root.focused || root.kind === "cobble" && root.occupied && !root.focused ? Theme.c.surface : "transparent"
        strokeWidth: 1.5
        capStyle: ShapePath.RoundCap
        PathSvg { path: root.kind === "roadsign" ? "M4 7H4.1M7.4 7H7.5M10.8 7H10.9M14.2 7H14.3" : root.kind === "coupe" ? "M5.4 6H14.6" : root.kind === "fries" ? (root.focused ? "" : root.occupied ? "M7 6.9H7.1M10.6 5.9H10.7M13.6 7.3H13.7" : "") : root.kind === "onyx" ? (root.focused ? "M10 9.4V13L12.5 14.4" : root.occupied ? "" : "") : root.kind === "ironbars" ? (root.focused ? "M3.4 12.4H16.6M10 5V12" : root.occupied ? "M6 4.8H14M3 10.3H6.6M13.4 10.3H17" : "") : root.kind === "spacebook" ? (root.focused ? "" : root.occupied ? "M3 7Q5 6.8 6.8 7.6M3 10.4Q5 10.2 6.8 11M17 7Q15 6.8 13.2 7.6M17 10.4Q15 10.2 13.2 11" : "") : root.kind === "casefile" ? (root.focused ? "" : root.occupied ? "M3.2 7H7.4V11.4H3.2ZM12.8 6.4H16.8M12.8 9.2H16.8M12.8 12H15.4" : "") : root.kind === "tubestop" ? (root.focused ? "" : root.occupied ? "" : "") : root.kind === "fencebrush" ? (root.focused ? "M7.8 11.8H12.4" : root.occupied ? "M6.2 14.4V19M10 14.4V19M13.8 14.4V19" : "") : root.kind === "longhall" ? (root.focused ? "M8 18.8V15Q8 13.6 10 13.6Q12 13.6 12 15V18.8M4 10.9H16" : root.occupied ? "M3.6 11.8H16" : "") : root.kind === "lanebowl" ? (root.focused ? "M6.9 5.4V5.6M10.4 4.2V4.4M9.9 7.8V8" : root.occupied ? "M6.4 11H10V14.6H6.4ZM12.4 6.6L15 8.6L13 11.2L10.4 9.2Z" : "") : root.kind === "hallbike" ? (root.focused ? "M4.6 19.2V9.2H15.4V19.2M10 9.2V19.2M10 4.6L12.6 2.2" : root.occupied ? "M4.4 12.2H4.6M8.2 12.2H8.4M12 12.2H12.2M15.8 12.2H16M6 15.2H14" : "") : root.kind === "longloaf" ? (root.focused ? "M4 12.4L6.8 14.2M7.2 9.8L10.2 11.8M10.6 7.2L13.6 9.2M14 4.8L16.6 6.6" : root.occupied ? "M10 4.6V10L13.6 12.4" : "") : root.kind === "dumpling" ? (root.focused ? "M5 10.4L5.8 12.6M8.2 8.6L8.4 11.4M11.8 8.6L11.4 11.4M15 10.4L14.2 12.6" : root.occupied ? "M10 16L4.2 7.4M10 16V5.8M10 16L15.8 7.4" : "") : root.kind === "heattower" ? (root.focused ? "M7 18.8V15.6Q7 12.8 10 12.8Q13 12.8 13 15.6V18.8M4.2 11.4Q10 7.6 15.8 11.4" : root.occupied ? "M4.2 14.4H16" : "") : root.kind === "glowfruit" ? (root.focused ? "M8.4 11V15.2M11.6 11V15.2" : root.occupied ? "" : "") : root.kind === "ashsword" ? (root.focused ? "M4.8 17.2V17.4M8.6 16.6V16.8M13.8 17.2V17.4" : root.occupied ? "M14.8 10A4.8 4.8 0 1 1 5.2 10A4.8 4.8 0 1 1 14.8 10ZM10 9.8V10.2" : "") : root.kind === "skystone" ? (root.focused ? "M7.4 14A2.8 2.8 0 0 1 9.6 11.2" : root.occupied ? "M2.4 7.6H14.6" : "") : root.kind === "planttray" ? (root.focused ? "M12.8 16A2.8 1.5 0 1 1 7.2 16A2.8 1.5 0 1 1 12.8 16Z" : root.occupied ? "M4.4 10H10.8" : "") : root.kind === "handset" ? (root.focused ? "M11.6 12.6H16M11.6 15.2H16" : root.occupied ? "M7.2 3V15.4M12.8 5V17M9 12L11 8.4" : "") : root.kind === "cravat" ? (root.focused ? "M7.2 5.2H12.8M6.6 10.2L11.4 7.2M5.4 14L13.6 9M8.4 17.4L14.6 13.4" : root.occupied ? "M12.2 2.4V6.8H16.6M5.8 9.4H14.2M5.8 12.2H14.2M5.8 15H10.6" : "") : root.kind === "lash" ? (root.focused ? "M15.9 8.2A6.5 5 0 1 1 2.9 8.2A6.5 5 0 1 1 15.9 8.2Z" : root.occupied ? "M6.4 5H13.6" : "") : root.kind === "pinion" ? (root.focused ? "M5 15Q8.6 9.4 15.4 4.2" : "M10 10.4V13") : root.kind === "facetgem" ? (root.focused ? "M3 5.2L8 7.6L13 5.2M8 7.6V19" : "") : root.kind === "haunch" ? (root.focused ? "M6.6 8.8Q8 5.8 11.4 5.6M12.8 13.6Q14.8 11.6 14.4 8.6" : "") : root.kind === "prybar" ? (root.focused ? "" : "M4.2 5.2H15.8V14.8H4.2ZM4.2 7.8L12.6 14.8M7.4 5.2L15.8 12.2") : root.kind === "raincoat" ? (root.focused ? "M11 10.8V15M13 12.6V12.8" : "M5.4 5.4V17M14.6 5.4V17M8.4 9.4H11.6") : root.kind === "galleon" ? "M6 10.5V15.5M10 10.5V15.5" : root.kind === "moth" ? "M4.5 7.4V7.6M15.5 7.4V7.6" : root.kind === "riddle" ? "M6.6 10.4Q10 11.6 13.4 10.4" : root.kind === "sundown" && root.focused ? "M9.4 18Q9.6 13 10.4 9.5M10.4 9.5Q7 7 3.8 11.5M10.4 9.5Q7.6 4.4 4.6 6M10.4 9.5Q12.6 4 15.8 5.6M10.4 9.5Q14.2 7 16.4 11.5" : root.focused && ["pod", "crate", "wagon"].includes(root.kind) ? "" : root.kind === "sundown" ? "M10 15V5M8.5 15L5.2 6.6M11.5 15L14.8 6.6" : root.kind === "pod" ? "M10 4.5V15.5M7.6 7.5Q7 11 8.4 14M12.4 7.5Q13 11 11.6 14" : root.kind === "crate" ? "M4.5 5.2L15.5 15.8M15.5 5.2L4.5 15.8" : root.kind === "wagon" ? "M5.3 5V5.4M5.4 9.6V10M14.7 5V5.4M14.6 9.6V10M10 15.6V15.9" : root.kind === "berry" && root.focused ? "M7 8.5V9M13 8.5V9M10 11V11.5M7.5 13V13.5M12.5 13V13.5" : root.kind === "cobble" && root.occupied && !root.focused ? "M5.5 12.5Q6.5 10.5 9 10.5" : root.kind === "print" && root.focused ? "M10 15.5V5M8.9 13L4 7M11.1 13L16 7" : root.kind === "label" && root.focused ? "M4 14.5Q5 12 6 14T8 13.5T10 14" : root.kind === "cap" && root.focused ? "M6 10A4 4 0 1 0 14 10A4 4 0 1 0 6 10Z" : "" }
    }
}
