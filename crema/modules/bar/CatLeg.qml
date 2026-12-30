import QtQuick
import QtQuick.Shapes
import "CatMoves.js" as M

// One leg of a café cat (CafeCat.qml), by the joints its pose gives (CatMoves.js legJ): the upper leg on the flank, or
// (lower) from the elbow or knee down to the paw. i: 0 far front, 1 far hind, 2 near front, 3 near hind.
// raised: the front paw it lifts to swipe, lick and wash.
Shape {
    id: leg

    required property var cat
    required property int i
    property bool lower: false
    property bool raised: false

    readonly property bool far: i < 2
    readonly property var j: raised ? M.raisedJ(cat.trunk, cat.paw, cat.pawX, cat.pawY, cat.reach, cat.pawUp) : i === 3 && cat.scratch > 0 ? M.scratchJ(cat.legs[3], cat.onHead(11, 6.5), cat.scratch) : cat.legs[i]
    readonly property var d: M.legD(cat.trunk, i, j)
    // a build with its own trunk (CatMoves.js shapes) has its legs inside it: only the foot shows, unless the paw is raised or the hind leg scratches
    readonly property bool feetOnly: cat.shaped && !raised && !(i === 3 && cat.scratch > 0)
    readonly property bool shins: feetOnly && cat.shins // or, a build whose legs show below it (shapes shins), from the elbow or knee down
    readonly property color sleeve: cat.tint(cat.lk.legs[far ? 0 : 1])
    readonly property color skin: far ? cat.shade : cat.fur
    // sleeves (a panda's): the front legs dark up over the shoulder; the hind ones from the knee down (the skin marks the thigh), the rump stays pale
    readonly property color coat: cat.lk.sleeves && (i % 2 === 0 || lower) ? sleeve : skin
    // a dark leg on a pale coat (a panda's, a fox's stockings) has its own dark edge, not the coat's pale shade round it
    readonly property bool toes: !/hoof|talon/.test(M.footOf(cat.plan, i)) // a hoof or a bird's foot has no toe lines
    readonly property bool farRim: far && !!cat.rimC && sleeve.hslLightness < 0.3 // a rimmed dark coat's far leg keeps its rim too: on espresso it would sink into the ground, its paw left floating
    readonly property color rimC: cat.rimC && sleeve.hslLightness < 0.3 ? cat.rimC : sleeve.hslLightness < 0.3 && !Qt.colorEqual(sleeve, skin) ? Qt.darker(sleeve, 1.35) : cat.edge.a > 0 ? cat.edge : cat.shade

    anchors.fill: parent
    preferredRendererType: Shape.CurveRenderer
    visible: opacity > 0 && (i === 2 || cat.plan.legs.foot !== "flipper") && !(i === 1 && cat.shins && !M.shapes[cat.plan.body.shape].hoofed && M.shapes[cat.plan.body.shape].legs !== 2) && M.legShows(cat.plan, i) // a seal's hind flippers are its tail's (CatMoves.js tailD), its far fore flipper behind it; a build whose legs show hides its far hind one behind the near (a hoofed one shows all four, a bird both of its two); a fish has none

    ShapePath {
        strokeWidth: -1
        fillColor: leg.rimC
        fillRule: ShapePath.WindingFill
        PathSvg { path: (leg.lower && (!leg.far || leg.farRim) || leg.raised) && (!leg.feetOnly || leg.shins) ? leg.d.edges : "M0 0" }
    }
    ShapePath {
        strokeWidth: -1
        fillColor: leg.cat.lk.sleeves && leg.i % 2 === 0 ? leg.rimC : leg.cat.edge.a > 0 && leg.cat.fur.hslLightness > 0.78 ? leg.cat.edge : Qt.darker(leg.cat.shade, 1 + 0.3 * leg.cat.sit) // a pale coat's haunch keeps its edge; sitting, a darker line round the haunch and the shoulder keeps them apart from the body and each other
        fillRule: ShapePath.WindingFill
        PathSvg { path: leg.far || leg.lower || leg.feetOnly ? "M0 0" : leg.d.rim }
    }
    ShapePath {
        strokeWidth: -1
        fillColor: leg.coat
        fillRule: ShapePath.WindingFill
        PathSvg { path: leg.lower || leg.feetOnly ? "M0 0" : leg.d.upper }
    }
    ShapePath { // a sea otter's raised forearm (shapes arch), dark on its dark chest: its edges again over the shoulder, a soft line from elbow to paw
        strokeWidth: -1
        fillColor: leg.raised && leg.cat.plan.body.shape === "arch" ? Qt.rgba(leg.rimC.r, leg.rimC.g, leg.rimC.b, 0.75) : "transparent"
        fillRule: ShapePath.WindingFill
        PathSvg { path: leg.raised && leg.cat.plan.body.shape === "arch" ? leg.d.edges : "M0 0" }
    }
    ShapePath { // from the fur of the flank into the leg's own colour
        strokeWidth: -1
        fillRule: ShapePath.WindingFill
        fillGradient: LinearGradient {
            x1: leg.j[1][0]; y1: leg.j[1][1]
            x2: leg.j[2][0]; y2: leg.j[2][1]
            GradientStop { position: 0; color: leg.coat }
            GradientStop { position: 0.75; color: leg.sleeve }
        }
        PathSvg { path: (leg.lower || leg.raised) && (!leg.feetOnly || leg.shins) ? leg.d.lower : "M0 0" }
    }
    ShapePath { // raised, the paw a size up: wider than the wrist, not a tube's end
        strokeWidth: 0.3
        strokeColor: leg.lower || leg.raised ? leg.rimC : "transparent"
        fillColor: leg.far ? Qt.darker(leg.cat.pawC, 1.12) : leg.cat.pawC
        PathSvg { path: leg.raised ? M.pawD(leg.j[3], leg.j[4], 1.25 * leg.cat.plan.legs.paw, M.footOf(leg.cat.plan, 2)) : leg.lower ? leg.d.paw : "M0 0" }
    }
    ShapePath { // the raised paw turned open: a palm pad and four toe beans, toward you
        strokeWidth: -1
        fillColor: Qt.tint(leg.cat.pawC, "#a0d98a8a")
        PathSvg { path: leg.raised && leg.cat.pads > 0.05 ? M.padsD(leg.j[2], leg.j[3], leg.cat.pads) : "M0 0" }
    }
    ShapePath {
        strokeWidth: 0.22
        strokeColor: leg.lower && !leg.far && leg.toes ? leg.rimC : "transparent"
        fillColor: "transparent"
        PathSvg { path: leg.lower && !leg.far && leg.toes ? M.toesD(leg.j[3], leg.j[4]) : "M0 0" }
    }
    // the coat's marks on this part of it (Skins.js leg): up on the upper leg, the rest below; hind: only on the hind legs, or (false) the front; near: only on this side
    Repeater {
        model: leg.feetOnly && !(leg.shins && leg.lower) ? [] : leg.cat.lk.marks.leg.filter(m => (m.up ? !leg.lower : leg.lower || leg.raised) && (m.hind === undefined || m.hind === (leg.i % 2 === 1)) && !(m.near && leg.far))
        CatMark { limb: leg }
    }
}
