import QtQuick
import QtQuick.Shapes
import qs.theme

// A shaped look's switch (Theme.world.switch): the toggle's state as a shape beside its words, so it reads without
// colour. "plate" a stone plate standing clear above its base (off) or pressed flush into the base's pit (on); "float" a barrel riding low in
// the water (off) or bobbing up out of it (on); "lid" a ridged jar lid whose mark points up (off) or a quarter turn to
// the right (on); "bell" a desk bell, its plunger up (off) or pressed down with a ding (on); "stamps" two rubber stamps,
// the right one down on the paper (off) or the left one (on). It moves only when the state changes.
Item {
    id: root

    property string kind: Theme.world.switch
    property bool on: false
    property color color: Theme.c.ink
    property color ground: Theme.c.raised // the tile under it: the water over the float's lower part

    // drawn on a 22-unit grid, shown half as large again (33 px) so the thing reads at a glance
    readonly property real k: 1.5
    implicitWidth: 22 * k
    implicitHeight: 22 * k
    visible: kind !== ""

    // the lid turns a quarter (Less motion: at once, Anim follows Theme.pace)
    rotation: kind === "lid" && on ? 90 : 0
    Behavior on rotation { Anim { duration: Theme.anim.fast } }

    // in an Item of the drawn size: a Shape sets its own implicit size from its paths (22), and the tile laid that out
    // while 33 was drawn, down and to the right over its edge
    Shape {
        width: 22
        height: 22
        scale: root.k
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath { // solid parts
            fillColor: root.color
            strokeColor: "transparent"
            PathSvg {
                path: {
                    const k = root.kind, on = root.on;
                    if (k === "plate") // the base, wider than the plate, its pit open; the plate standing clear above it (off) or pressed flush into it (on)
                        return "M1 13H5V19H17V13H21V21H1Z" + (on ? "M6 13H16V18H6Z" : "M6 3H16V8H6Z");
                    if (k === "float") { // the barrel, high or low; the water covers its lower part below
                        const t = on ? 2 : 9;
                        return `M6 ${t + 2}Q6 ${t} 8 ${t}H14Q16 ${t} 16 ${t + 2}V${t + 9}Q16 ${t + 11} 14 ${t + 11}H8Q6 ${t + 11} 6 ${t + 9}Z`;
                    }
                    if (k === "lid") // the mark on the lid's face, pointing up before it turns
                        return "M10 3H12V11H10Z";
                    if (k === "bell") // the base, the dome, the plunger's knob (high, or pressed onto the dome)
                        return "M2 18H20V21H2ZM3 18Q3 9 11 9Q19 9 19 18Z" + (on ? "M9 6H13V9H9Z" : "M9 1H13V4H9ZM10 4H12V9H10Z");
                    if (k === "stamps") { // each a knob, a stem and a block; the one that is down sits on its ink mark
                        const s = (x, down) => { const y = down ? 6 : 0;
                            return `M${x + 2} ${y + 1}H${x + 7}V${y + 5}H${x + 2}ZM${x + 3.5} ${y + 5}H${x + 5.5}V${y + 9}H${x + 3.5}ZM${x} ${y + 9}H${x + 9}V${y + 14}H${x}Z`; };
                        return s(1, on) + s(12, !on) + (on ? "M0 21H11V22H0Z" : "M11 21H22V22H11Z");
                    }
                    return "";
                }
            }
        }
        ShapePath { // lines: the pit's rim, the water and its wave, the lid's rim and ridges, the bell's ding
            fillColor: root.kind === "float" ? Qt.rgba(root.ground.r, root.ground.g, root.ground.b, 0.75) : "transparent"
            strokeColor: root.color
            strokeWidth: 1.5
            capStyle: ShapePath.RoundCap
            PathSvg {
                path: {
                    const k = root.kind, on = root.on;
                    if (k === "float") return "M0 14Q3 12 5.5 14T11 14T16.5 14T22 14V22H0Z";
                    if (k === "lid") {
                        let d = "M11 2A9 9 0 1 1 10.99 2Z";
                        for (let a = 0; a < 360; a += 30) {
                            const r = a * Math.PI / 180;
                            d += `M${11 + 9 * Math.sin(r)} ${11 - 9 * Math.cos(r)}L${11 + 11 * Math.sin(r)} ${11 - 11 * Math.cos(r)}`;
                        }
                        return d;
                    }
                    if (k === "bell") return on ? "M2 5L5 7M20 5L17 7" : "";
                    return "";
                }
            }
        }
    }
}
