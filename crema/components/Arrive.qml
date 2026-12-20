import QtQuick
import qs.theme

// How a panel arrives in this theme world (Theme.world.enter), added to the panel's own fade and rise.
// p: open progress 0..1 (the panel's own, already eased); w, h: the panel's size. The house is no transform.
//   pop     grows out of its middle (a bouncy world overshoots it)
//   crt     a bright line that opens into a picture, like a tube warming up
//   slide   in from the left
//   unfurl  unrolls down from its top edge, a scroll or a menu card
//   warp    squeezed tall and thin, then lands: a jump out of hyperspace
//   dash    leans in fast from the left, speed lines in its slant
//   drop    falls in from above
//   rez     builds up out of the floor, its foot first
//   portal  opens out of a narrow upright slit
//   door    parts from its middle like a blast door, top and bottom at once
//   sweep   in from the right
//   flip    turns over top to bottom: it shows its other side first, upside down, then rights itself
Matrix4x4 {
    property real p: 1
    property real w: 0
    property real h: 0
    readonly property string kind: Theme.world.enter
    readonly property real q: 1 - Math.min(1, Math.max(0, p)) // 0 when settled
    readonly property real o: Math.max(0, p) // overshoot kept for the scaling moves

    // x' = sx·x + k·y + tx, y' = sy·y + ty, scaling about the centre (or the top edge)
    readonly property real sx: kind === "pop" ? 0.84 + 0.16 * o : kind === "crt" ? Math.min(1, 0.04 + o / 0.45) : kind === "warp" ? 1 - 0.5 * q
        : kind === "portal" ? Math.max(0.04, Math.min(1, o)) : 1
    readonly property real sy: kind === "pop" ? 0.84 + 0.16 * o : kind === "crt" ? Math.max(0.015, Math.min(1, (o - 0.35) / 0.65))
        : kind === "flip" ? Math.min(1, -1 + 2 * o) : kind === "unfurl" || kind === "rez" || kind === "door" ? Math.max(0.02, Math.min(1, o)) : kind === "warp" ? 1 + 0.35 * q : kind === "portal" ? 0.7 + 0.3 * Math.min(1, o) : 1
    readonly property real k: kind === "dash" ? -0.3 * q : 0
    readonly property real oy: kind === "unfurl" ? 0 : kind === "rez" ? h : h / 2
    readonly property real tx: w / 2 * (1 - sx) - k * h / 2 + (kind === "slide" ? -48 * q : kind === "sweep" ? 48 * q : kind === "dash" ? -64 * q : 0)
    readonly property real ty: oy * (1 - sy) + (kind === "drop" ? -40 * q : 0)

    matrix: kind === "" ? Qt.matrix4x4() : Qt.matrix4x4(sx, k, 0, tx, 0, sy, 0, ty, 0, 0, 1, 0, 0, 0, 0, 1)
}
