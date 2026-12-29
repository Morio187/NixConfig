import QtQuick
import QtQuick.Shapes
import qs.theme
import "CatMoves.js" as M

// One mark of a cat skin (Skins.js), drawn in its parent's coordinates: { f: fill, s: stroke, w: stroke width, d: SVG path, o: opacity }
// trunk: laid on the body in this pose; limb: on that leg (CatLeg), in shade on a far one
Shape {
    id: mark
    required property var modelData
    property var trunk: null
    property var limb: null
    readonly property real dk: limb && limb.far ? 1.18 : 1
    property real yaw: 0 // on the head: turned with the face (M.yawD)
    property real snout: 0 // and drawn out with its muzzle (M.snoutD, the body plan's head.muzzle)
    property real pouch: 0 // and worn round full cheek pouches (M.pouchD, the plan's head.pouch): what is worn under the jaw sits under them
    property var eyes: null // and glasses on a plan's eyes where it sets them (M.eyesOn, the plan's head)
    property bool edge: false // only a thin warm edge round it (CafeCat: under what is worn, a dark hat's on a dark ground)
    property bool worn: false // worn on a dark ground: a dark fill (M.edgedWorn) lifted a little toward the warm edge, so it reads as a solid thing, not a wire outline
    readonly property string d: limb ? M.legMarkD(limb.cat.trunk, limb.i, limb.j, modelData.d, !!modelData.up, !!modelData.uv) : trunk ? M.markD(modelData.d, trunk, modelData.s ? modelData.w : 0, modelData.uv, !!modelData.low) : yaw || snout || pouch || eyes ? M.yawD(M.snoutD(M.pouchD(eyes ? M.eyesOn(modelData.d, eyes) : modelData.d, pouch), snout), yaw) : modelData.d

    anchors.fill: parent
    preferredRendererType: Shape.CurveRenderer
    opacity: (modelData.o ?? 1) * (modelData.night && !Theme.dark ? 0 : 1) * (limb && modelData.sit ? limb.cat.sit : 1) // night: only on a dark ground; sit: on a leg only sitting (a honey badger's mantle over its haunch)

    ShapePath {
        fillColor: modelData.f && !mark.edge ? (mark.worn && M.edgedWorn(modelData) ? Qt.tint(modelData.f, "#38b08c64") : Qt.darker(modelData.f, dk)) : "transparent"
        strokeColor: mark.edge ? "#b08c64" : modelData.s ? Qt.darker(modelData.s, dk) : "transparent"
        strokeWidth: mark.edge ? 0.5 : modelData.w || -1
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: mark.d }
    }
}
