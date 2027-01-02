package dev.crema.launcher

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.math.tan
import org.json.JSONObject

// The cat's per-frame geometry, a copy of CatMoves.js's drawing (ell, eyeLayers, tongueD, fangsD, the body: trunk, legs,
// tail, marks laid on it, the head's yaw), as it runs every frame, too often for the JS isolate. CatGeometryTest checks it
// against fixtures the export writes from the JS itself. A point is a DoubleArray [x, y].
object CatGeometry {
    const val NONE = "M0 0"

    private fun n(v: Double): String = if (v == Math.floor(v) && !v.isInfinite()) v.toLong().toString() else v.toString()
    private fun n2(x: Double): Double = Math.round(x * 100) / 100.0 // JS Math.round: halves go up, as Java's
    private fun f(x: Double): String = n(n2(x))
    private fun pt(x: Double, y: Double) = doubleArrayOf(x, y)
    private fun len(x: Double, y: Double): Double = hypot(x, y).let { if (it == 0.0) 1.0 else it } // JS: Math.hypot(..) || 1
    fun mixP(a: DoubleArray, b: DoubleArray, k: Double) = pt(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
    private fun unit(x: Double) = max(0.0, min(1.0, x))
    private fun rad(d: Double) = d * PI / 180

    fun ell(cx: Double, cy: Double, rx: Double, ry: Double): String =
        "M${n(cx - rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx + rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx - rx)} ${n(cy)}Z"

    // a puddle (a puddle skin's, CatView): an uneven edge round (cx, cy), radii rx ry, smooth through the midpoints (CatMoves.js puddleD)
    private val PUDDLE = arrayOf(pt(1.0, 0.1), pt(0.82, 0.7), pt(0.4, 0.95), pt(-0.05, 0.8), pt(-0.5, 1.05), pt(-0.92, 0.55), pt(-1.05, -0.05), pt(-0.72, -0.72), pt(-0.2, -0.9), pt(0.18, -1.1), pt(0.66, -0.8))
    fun puddleD(cx: Double, cy: Double, rx: Double, ry: Double): String {
        val p = PUDDLE.map { pt(cx + it[0] * rx, cy + it[1] * ry) }
        fun m(a: DoubleArray, b: DoubleArray) = "${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}"
        return "M${m(p.last(), p[0])}" + p.indices.joinToString("") { i -> "Q${f(p[i][0])} ${f(p[i][1])} ${m(p[i], p[(i + 1) % p.size])}" } + "Z"
    }

    fun tongueD(t: Double, k: Double): String {
        val l = 0.5 + 1.7 * t
        val y = 10.4 + l
        val c = k * t
        return "M5.9 10.4C6 ${n(y - 0.6)} 5.6 ${n(y)} ${n(4.9 - c)} ${n(y - 0.8 * c)}C${n(4.2 - 1.2 * c)} ${n(y - 0.2 - 1.4 * c)} 3.9 ${n(y - l / 2)} 4 10.4Z"
    }

    fun fangsD(m: Double): String {
        if (m < 0.9) return NONE
        val y = 10.2 + 0.5 * m - 1.05 * m + 0.15
        return "M4.3 ${n(y)}L4.55 ${n(y + 0.75)}L4.8 ${n(y)}ZM5.2 ${n(y)}L5.45 ${n(y + 0.75)}L5.7 ${n(y)}Z"
    }

    data class Eyes(val line: String = NONE, val iris: String = NONE, val pupil: String = NONE, val shine: String = NONE)

    fun eyeLayers(state: String, look: Double, lookY: Double): Eyes {
        val dx = look * 0.6
        val dy = lookY * 0.5
        val l = 4.3
        val rx = 8.1
        val y = 6.6
        fun dots(a: Double, b: Double) = ell(l + dx, y + dy, a, b) + ell(rx + dx, y + dy, a, b)
        val shutL = "M3.4 6.6Q4.3 7.5 5.2 6.6"
        val shutR = "M7.2 6.6Q8.1 7.5 9 6.6"
        // an eye: an almond, its outer corner higher; m mirrors it
        fun lid(x: Double, m: Double, k: Double) = "M${n(x - 1.25 * m)} ${n(y + 0.15 * k)}Q${n(x - 1.1 * m)} ${n(y - 1.15 * k)} ${n(x)} ${n(y - 1.12 * k)}" +
            "Q${n(x + 0.95 * m)} ${n(y - 1.05 * k)} ${n(x + 1.2 * m)} ${n(y + 0.3 * k)}Q${n(x + 0.7 * m)} ${n(y + 1.05 * k)} ${n(x - 0.15 * m)} ${n(y + 0.98 * k)}" +
            "Q${n(x - 0.95 * m)} ${n(y + 0.85 * k)} ${n(x - 1.25 * m)} ${n(y + 0.15 * k)}Z"
        fun both(k: Double) = lid(l, 1.0, k) + lid(rx, -1.0, k)
        fun shines(o: Double, r: Double) = ell(l - o + dx, y - 0.45 + dy, r, r) + ell(rx - o + dx, y - 0.45 + dy, r, r)
        return when (state) {
            "shut" -> Eyes(line = shutL + shutR)
            "happy" -> Eyes(line = "M3.4 7.1Q4.3 6 5.2 7.1M7.2 7.1Q8.1 6 9 7.1")
            "open" -> Eyes(iris = both(1.0), pupil = dots(0.5, 0.85), shine = shines(0.3, 0.27))
            "wide" -> Eyes(iris = both(1.2), pupil = dots(0.8, 1.0), shine = shines(0.35, 0.35))
            "half" -> Eyes(line = "M3 6.6Q4.2 6 5.4 6.5M7 6.5Q8.2 6 9.4 6.6",
                iris = "M3 6.6Q4.2 6 5.4 6.5Q4.9 7.6 4.2 7.5Q3.3 7.4 3 6.6ZM9.4 6.6Q8.2 6 7 6.5Q7.5 7.6 8.2 7.5Q9.1 7.4 9.4 6.6Z",
                pupil = ell(l + dx, 6.85, 0.4, 0.5) + ell(rx + dx, 6.85, 0.4, 0.5))
            "squint" -> Eyes(line = "M3.4 5.9L5 6.6L3.4 7.3M9 5.9L7.4 6.6L9 7.3")
            "dizzy" -> Eyes(line = "M3.6 5.9L5 7.3M5 5.9L3.6 7.3M7.4 5.9L8.8 7.3M8.8 5.9L7.4 7.3")
            "winkL" -> Eyes(line = shutL, iris = lid(rx, -1.0, 1.0), pupil = ell(rx + dx, y + dy, 0.5, 0.85))
            "winkR" -> Eyes(line = shutR, iris = lid(l, 1.0, 1.0), pupil = ell(l + dx, y + dy, 0.5, 0.85))
            "slit" -> Eyes(iris = both(1.0), pupil = ell(l + dx * 0.5, y, 0.22, 0.85) + ell(rx + dx * 0.5, y, 0.22, 0.85))
            else -> Eyes()
        }
    }

    // ---- the body plan (CatMoves.js CAT, planOf; Skins.js plans): what kind of animal it is drawn as, read from a look's
    // plan. Every default is the house cat, so a look without one draws as it always has ----
    data class Plan(val size: Double = 1.0, val depth: Double = 1.0, val legLen: Double = 1.0, val thick: Double = 1.0, val paw: Double = 1.0,
                    val headK: Double = 0.8, val muzzle: Double = 0.0, val slant: Double = 0.0, val nose: String = "cat", val whiskers: Double = 1.0,
                    val ear: Double = 1.0, val tailLen: Double = 1.0, val fluff: Double = 0.0, val carry: String = "cat",
                    val spread: Double = 11.0, val vary: Double = 0.0, val lag: Double = 0.0,
                    // a bear's hump, a rabbit's high rump; paw | plant | hare feet; eye size, cat | round eyes, the head carried lower;
                    // walk | amble | hop; a hedgehog's spines
                    val hump: Double = 0.0, val back: Double = 0.0, val foot: String = "paw", val eyeK: Double = 1.0, val eye: String = "cat",
                    val drop: Double = 0.0, val gait: String = "walk", val spines: Double = 0.0,
                    // a lion's tassel, an otter's tapered tail, an axolotl's fin; a varied fan turned back by so many degrees
                    val tuft: Double = 0.0, val taper: Double = 0.0, val fin: Double = 0.0, val sweep: Double = 0.0,
                    // sitting, the chest held up higher (a rabbit sat up tall); a seal's hind flippers
                    val rear: Double = 0.0, val flipper: Double = 0.0,
                    // the eyes set further back and up (a capybara's); a build's own trunk (shapes); cheek pouches (pouchD); shorter whiskers (whiskersD)
                    val eyeX: Double = 0.0, val eyeY: Double = 0.0, val shape: String = "", val pouch: Double = 0.0, val whiskerLen: Double = 1.0,
                    // its own head (skulls); the eyes set further apart; the front legs' own foot, if not foot (a griffin's talons)
                    val skull: String = "", val eyeGap: Double = 0.0, val fore: String = "",
                    // a pointed brush of a tuft (a griffin's, a kirin's); a head in profile shows its near eye only (eyes 1)
                    val brush: Double = 0.0, val eyes: Int = 2,
                    // lying, a long tail's root bones as long as the cat's, its extra length along the floor (a cheetah's)
                    val lieRoot: Double = 0.0,
                    // a brush drawn out to a longer, finer point from nearer its root (a sky griffin's, a kirin's)
                    val point: Double = 0.0,
                    // sitting, it beds down on its folded legs, its head up (a deer's; CatMoves.js legs.fold, foldShape)
                    val fold: Double = 0.0,
                    // a robot's tail of metal links: pinched at each joint, thin joint lines, a cap on its end (CatMoves.js tail.links)
                    val links: Double = 0.0,
                    // sitting, it sits up straight on its haunches (a badger's; CatMoves.js body.upright, uprightShape); sitting, the head that much lower (head.low)
                    val upright: Double = 0.0, val low: Double = 0.0,
                    // a ghost's hem: its coat hanging on under the belly in a row of rounded points (CatMoves.js body.hem, hemD)
                    val hem: Double = 0.0) {
        companion object {
            val CAT = Plan()
            private val read = HashMap<String, Plan>()
            fun of(o: JSONObject?): Plan {
                if (o == null || o.length() == 0) return CAT
                return synchronized(read) { read.getOrPut(o.toString()) {
                    fun g(k: String) = o.optJSONObject(k) ?: JSONObject()
                    val b = g("body"); val l = g("legs"); val h = g("head"); val e = g("ear"); val t = g("tail")
                    Plan(o.optDouble("size", 1.0), b.optDouble("depth", 1.0), l.optDouble("len", 1.0), l.optDouble("thick", 1.0), l.optDouble("paw", 1.0),
                        h.optDouble("k", 0.8), h.optDouble("muzzle", 0.0), h.optDouble("slant", 0.0), h.optString("nose", "cat"), h.optDouble("whiskers", 1.0),
                        e.optDouble("scale", 1.0), t.optDouble("len", 1.0), t.optDouble("fluff", 0.0), t.optString("carry", "cat"),
                        t.optDouble("spread", 11.0), t.optDouble("vary", 0.0), t.optDouble("lag", 0.0),
                        b.optDouble("hump", 0.0), b.optDouble("back", 0.0), l.optString("foot", "paw"), h.optDouble("eyeK", 1.0), h.optString("eye", "cat"),
                        h.optDouble("drop", 0.0), o.optString("gait", "walk"), g("coat").optDouble("spines", 0.0),
                        t.optDouble("tuft", 0.0), t.optDouble("taper", 0.0), t.optDouble("fin", 0.0), t.optDouble("sweep", 0.0),
                        b.optDouble("rear", 0.0), t.optDouble("flipper", 0.0),
                        h.optDouble("eyeX", 0.0), h.optDouble("eyeY", 0.0), b.optString("shape", ""), h.optDouble("pouch", 0.0), h.optDouble("whiskerLen", 1.0),
                        h.optString("skull", ""), h.optDouble("eyeGap", 0.0), l.optString("fore", ""), t.optDouble("brush", 0.0), h.optInt("eyes", 2), t.optDouble("lieRoot", 0.0), t.optDouble("point", 0.0), l.optDouble("fold", 0.0), t.optDouble("links", 0.0), b.optDouble("upright", 0.0), h.optDouble("low", 0.0), b.optDouble("hem", 0.0))
                } }
            }
        }
    }
    // how much higher longer legs hold the body (6.6: shoulder or hip to the floor, standing)
    private fun legLift(p: Plan) = (p.legLen - 1) * 6.6

    // ---- the body: six columns through the trunk, chest (0) to rump (5), a point on the back (t) and one on the belly (b) ----
    private fun pts(vararg v: Double) = List(v.size / 2) { pt(v[2 * it], v[2 * it + 1]) }
    private val lieT = pts(7.6, 10.6, 11.6, 8.5, 15.0, 7.6, 18.8, 7.1, 22.6, 7.6, 26.2, 10.4)
    private val lieB = pts(7.0, 13.0, 8.4, 15.5, 13.4, 15.9, 18.0, 15.9, 22.6, 15.9, 26.8, 14.2)
    private val upT = pts(8.4, 7.2, 11.6, 5.4, 15.0, 6.1, 18.6, 6.1, 22.2, 5.4, 25.4, 7.4)
    private val upB = pts(7.9, 9.4, 10.4, 12.0, 14.2, 11.9, 18.0, 10.9, 21.2, 10.3, 24.5, 10.2)
    private val curlT = pts(9.8, 12.6, 11.8, 8.6, 15.2, 6.4, 19.0, 6.2, 22.6, 7.8, 25.0, 11.6)
    private val curlB = pts(9.4, 14.8, 10.8, 15.9, 14.4, 15.95, 18.4, 15.95, 22.0, 15.95, 25.2, 14.8)
    private val sideT = pts(7.0, 12.4, 11.0, 10.8, 15.0, 10.3, 19.0, 10.1, 23.0, 10.3, 27.0, 12.2)
    private val sideB = pts(6.6, 14.6, 8.4, 15.9, 13.4, 15.95, 18.0, 15.95, 22.6, 15.95, 27.4, 15.0)
    private val sitT = pts(8.6, 8.9, 12.2, 7.7, 15.7, 8.4, 18.9, 10.1, 21.8, 12.4, 23.2, 14.5)
    private val sitB = pts(8.1, 10.6, 8.7, 13.0, 10.8, 14.6, 13.8, 15.6, 17.6, 15.95, 22.6, 15.95)
    private val hump = doubleArrayOf(0.0, 0.35, 0.9, 1.0, 0.55, 0.1)
    // a build's own trunk (CatMoves.js shapes, a plan's shape): its columns lying, standing and sitting, where its head sits in each,
    // where it holds its front paws up sitting (chest), and whether its legs show below it from the elbow and knee down (shins;
    // a plan's rear then only stands its front legs up sitting); shoulder, hip: where its legs hang from standing, if not the cat's;
    // hoofed: standing, the wrist and hock over the hoof, and lying and sitting, the front legs folded under the chest (and all four legs show);
    // crest: its neck's top line bowed up that much (trunkD); legs: how many legs it stands on, if not four (legShows); tuck: lying and sitting, its short legs tucked under it;
    // wave: walking, a hump that runs back along it and down its tail; fore: where its front feet stand, if not the cat's
    private class Shape(val lieT: List<DoubleArray>, val lieB: List<DoubleArray>, val upT: List<DoubleArray>, val upB: List<DoubleArray>,
                        val sitT: List<DoubleArray>, val sitB: List<DoubleArray>, val head: List<DoubleArray>, val chest: DoubleArray? = null, val shins: Boolean = false,
                        val shoulder: DoubleArray? = null, val hip: DoubleArray? = null, val hoofed: Boolean = false, val crest: Double = 0.0, val elbow: DoubleArray? = null,
                        val tuck: Boolean = false, val wave: Double = 0.0, val fore: Double = 0.0, val legs: Int = 4, val shadow: DoubleArray? = null)
    private val catShape = Shape(lieT, lieB, upT, upB, sitT, sitB, emptyList())
    // legs.fold's sit: lying, the chest a little up and set back under a neck rising forward, the back level to the rump
    private val foldShape = Shape(lieT, lieB, upT, upB, pts(9.2, 9.4, 13.0, 7.4, 16.2, 7.4, 19.4, 7.2, 22.8, 7.1, 26.4, 10.4),
        pts(8.6, 11.8, 9.0, 13.6, 12.2, 15.9, 18.0, 15.95, 22.6, 15.95, 26.8, 14.2), emptyList())
    fun folds(p: Plan) = shapes[p.shape] == null && p.fold > 0
    // body.upright's sit: the rump on the floor, the back steep up to high shoulders, the chest up over straight front legs (its
    // own heights: short legs lift nothing sitting); where its shoulder is sitting, and its front legs' elbow, wrist and paw (uprightFore)
    private val uprightShape = Shape(lieT, lieB, upT, upB, pts(10.4, 5.4, 13.2, 3.6, 16.2, 4.6, 18.6, 7.4, 20.2, 11.0, 20.8, 14.6),
        pts(9.4, 8.2, 10.0, 10.2, 12.0, 12.2, 14.4, 14.4, 17.6, 15.95, 21.0, 15.95), emptyList())
    private val uprightShoulder = pt(12.4, 7.6)
    private val uprightFore = pts(12.0, 11.2, 11.7, 14.0, 11.5, 15.25)
    private fun uprights(p: Plan) = shapes[p.shape] == null && !folds(p) && p.upright > 0
    private val shapes = mapOf(
        // a capybara: a deep barrel, the back level and the belly straight; its short legs show below it
        "barrel" to Shape(pts(8.0, 9.6, 11.4, 8.3, 15.2, 7.8, 19.2, 7.6, 23.0, 7.8, 26.2, 10.6), pts(7.6, 14.8, 10.0, 15.9, 14.4, 15.95, 18.6, 15.95, 22.6, 15.95, 25.4, 15.4),
            pts(8.2, 6.6, 11.6, 4.7, 15.4, 4.8, 19.4, 4.8, 23.2, 4.7, 26.2, 7.4), pts(8.0, 12.0, 10.6, 12.3, 14.4, 12.4, 18.6, 12.4, 22.6, 12.5, 25.8, 12.6),
            pts(9.6, 5.4, 12.6, 3.6, 16.2, 5.0, 19.6, 7.8, 22.6, 10.6, 23.8, 14.2), pts(9.4, 11.6, 10.4, 12.4, 12.6, 13.6, 15.6, 15.4, 19.6, 15.95, 23.0, 15.95),
            pts(1.6, 5.2, 1.4, 2.0, 2.6, 1.0), null, shins = true),
        // a squirrel: a short trunk arched over a big round haunch; sat up, its front paws at its chest
        "hunch" to Shape(pts(8.4, 9.2, 11.6, 7.0, 15.4, 6.8, 19.4, 6.8, 23.2, 7.4, 26.0, 10.4), pts(7.8, 14.6, 10.0, 15.9, 14.4, 15.95, 18.8, 15.95, 22.8, 15.95, 25.6, 15.2),
            pts(9.4, 7.0, 12.0, 5.6, 15.4, 4.4, 19.0, 3.4, 22.4, 3.8, 25.0, 8.4), pts(9.2, 11.4, 11.4, 11.8, 14.6, 11.8, 17.4, 12.2, 19.8, 15.4, 24.6, 14.2),
            pts(12.4, 4.4, 15.6, 3.2, 19.2, 4.8, 22.2, 7.6, 24.2, 10.4, 24.8, 12.8), pts(11.6, 9.0, 11.0, 11.4, 12.4, 14.2, 15.6, 15.95, 19.6, 15.95, 22.8, 15.95),
            pts(1.6, 4.8, 2.2, 1.6, 5.6, 0.0), pt(11.4, 10.8), shins = true),
        // a harbour seal: a thick torpedo, widest at the chest, drawn in evenly to the hind flippers; up, its chest held high on its one fore flipper
        "torpedo" to Shape(pts(8.0, 8.7, 12.8, 8.45, 15.0, 8.65, 19.0, 9.6, 22.8, 10.8, 26.4, 12.8), pts(7.8, 14.6, 9.6, 15.9, 14.0, 15.95, 18.6, 15.95, 22.8, 15.95, 26.4, 15.5),
            pts(8.2, 6.0, 11.2, 5.0, 15.0, 6.4, 19.0, 8.4, 22.8, 10.0, 26.4, 12.2), pts(8.6, 12.6, 8.6, 14.0, 12.4, 15.3, 17.0, 15.95, 22.0, 15.95, 26.2, 15.6),
            pts(8.6, 4.2, 11.6, 3.4, 15.2, 5.4, 19.0, 8.2, 22.8, 10.2, 26.4, 12.4), pts(8.8, 11.6, 8.8, 13.4, 12.4, 15.4, 17.0, 15.95, 22.0, 15.95, 26.2, 15.6),
            pts(3.2, 6.0, 3.1, 1.3, 3.6, -0.6), null),
        // a sea otter on land: long and low, the back arched up over the hips, the chest and head low in front; sat up, its front paws at its chest
        "arch" to Shape(pts(7.8, 8.4, 11.6, 7.8, 15.4, 7.4, 19.4, 7.3, 23.2, 7.9, 26.0, 11.0), pts(7.6, 14.8, 10.0, 15.9, 14.4, 15.95, 18.6, 15.95, 22.8, 15.95, 25.8, 15.2),
            pts(7.6, 5.8, 11.4, 5.2, 15.2, 4.6, 19.0, 4.5, 22.8, 5.6, 25.8, 9.4), pts(8.0, 12.8, 11.0, 13.2, 15.0, 13.4, 19.0, 13.4, 22.6, 13.9, 25.6, 12.6),
            pts(14.0, 5.4, 16.2, 4.6, 20.0, 6.6, 23.0, 10.2, 23.8, 13.2, 23.0, 13.8), pts(12.6, 9.0, 10.0, 8.4, 8.8, 12.4, 14.6, 15.95, 18.4, 15.95, 21.6, 15.95),
            pts(1.8, 5.6, 2.0, 3.6, 10.0, -2.6), pt(12.6, 10.2), shins = true, elbow = pt(14.4, 12.2)),
        // a hamster: one egg from the head to the rump, only its feet under the belly; sitting up, a pear; lying, a low loaf
        "egg" to Shape(pts(7.6, 7.6, 11.6, 5.4, 15.6, 4.9, 19.8, 5.0, 23.8, 6.4, 26.3, 10.4), pts(7.0, 14.6, 9.6, 15.9, 14.0, 15.95, 18.4, 15.95, 22.2, 15.95, 25.0, 15.3),
            pts(7.8, 5.2, 11.6, 3.5, 15.6, 2.2, 20.0, 2.6, 24.0, 5.0, 26.4, 9.2), pts(7.0, 13.6, 10.0, 14.7, 14.4, 15.1, 18.8, 15.1, 22.6, 14.6, 25.4, 12.8),
            pts(13.4, 3.4, 18.0, 3.4, 22.0, 6.2, 24.2, 10.0, 24.4, 13.8, 23.2, 15.7), pts(10.8, 9.6, 8.4, 10.0, 7.2, 13.2, 10.2, 15.95, 16.6, 15.95, 21.6, 15.95),
            pts(1.0, 2.7, 1.2, 2.2, 7.4, -1.6), pt(9.6, 11.2)),
        // a horse (a unicorn's, a kirin's): a deep body high on long straight legs, its neck arched up from the withers to a head held high;
        // lying on its folded legs, its head up; sitting, the rump down, the front legs folded under the chest, the neck up
        "steed" to Shape(pts(10.2, 9.4, 12.8, 8.2, 16.2, 8.6, 20.0, 8.6, 23.6, 8.2, 26.4, 10.6), pts(9.4, 12.8, 9.8, 13.6, 13.6, 15.95, 18.4, 15.95, 22.6, 15.95, 26.0, 15.2),
            pts(10.8, 5.8, 13.4, 4.8, 17.0, 5.4, 20.6, 5.3, 23.8, 4.9, 26.6, 7.0), pts(9.8, 8.6, 10.0, 9.2, 13.6, 10.6, 18.0, 10.8, 22.2, 10.2, 26.0, 9.6),
            pts(10.6, 8.4, 12.8, 7.2, 16.4, 7.8, 19.8, 8.6, 23.0, 9.6, 25.6, 12.0), pts(9.6, 11.6, 10.0, 12.4, 13.4, 14.6, 17.0, 15.95, 21.0, 15.95, 24.6, 15.95),
            pts(-0.6, 2.4, -0.4, -1.6, -0.8, -0.2), null, shins = true, shoulder = pt(11.2, 6.0), hip = pt(22.6, 6.0), hoofed = true, crest = 1.2),
        // a firebird (a phoenix's): a pheasant's body upright on its two hind legs, the breast high under a head on a short neck;
        // lying, it broods low on the ground; sitting, it roosts on its folded legs, only its toes under its belly
        "fowl" to Shape(pts(14.6, 9.0, 16.6, 8.0, 19.6, 7.8, 22.6, 8.4, 25.4, 9.4, 27.8, 10.8), pts(14.2, 12.4, 15.0, 14.6, 17.6, 15.9, 21.2, 15.95, 24.8, 15.6, 27.6, 13.2),
            pts(14.6, 5.6, 17.0, 4.2, 19.8, 4.6, 22.6, 5.6, 25.4, 7.0, 27.6, 8.6), pts(14.2, 8.4, 15.2, 10.6, 18.0, 12.0, 21.4, 12.4, 24.6, 11.4, 27.4, 9.8),
            pts(14.6, 5.8, 17.0, 4.8, 19.8, 5.4, 22.6, 6.8, 25.4, 8.6, 27.6, 10.6), pts(14.2, 9.4, 15.2, 12.0, 17.8, 14.6, 21.2, 15.6, 24.6, 15.0, 27.4, 12.2),
            pts(10.4, 2.6, 9.4, -1.6, 9.6, -1.0), null, shins = true, hip = pt(21.4, 8.6), crest = -0.7, legs = 2),
        // a koi: a fish's long deep-bellied body drawn in to the root of its tail fin, no legs; standing it hovers, lying it rests
        // on the bottom, sitting it rises a little nose up
        "koi" to Shape(pts(11.6, 8.9, 13.8, 7.7, 17.2, 7.5, 20.8, 8.5, 24.2, 10.1, 27.2, 11.3), pts(11.4, 15.1, 13.8, 15.9, 17.2, 15.9, 20.8, 14.9, 24.2, 13.5, 27.2, 12.7),
            pts(11.6, 6.0, 13.8, 4.8, 17.2, 4.6, 20.8, 5.6, 24.2, 7.2, 27.2, 8.4), pts(11.4, 12.2, 13.8, 13.0, 17.2, 13.0, 20.8, 12.0, 24.2, 10.6, 27.2, 9.8),
            pts(11.9, 6.8, 14.2, 5.8, 17.6, 5.9, 21.1, 7.2, 24.4, 9.0, 27.3, 10.4), pts(11.3, 13.0, 13.6, 14.0, 17.0, 14.2, 20.6, 13.5, 24.1, 12.4, 27.2, 11.8),
            pts(2.7, 5.1, 2.7, 2.2, 2.9, 2.6), null, legs = 0),
        // a ball (an arcade chomper's): one small round trunk wholly behind its head, the head the ball itself; no legs
        "ball" to Shape(pts(7.4, 11.0, 8.2, 8.4, 10.0, 7.2, 12.0, 7.2, 13.8, 8.4, 14.6, 11.0), pts(7.4, 11.4, 8.0, 13.8, 9.6, 15.0, 12.4, 15.0, 14.0, 13.8, 14.6, 11.4),
            pts(7.4, 11.0, 8.2, 8.4, 10.0, 7.2, 12.0, 7.2, 13.8, 8.4, 14.6, 11.0), pts(7.4, 11.4, 8.0, 13.8, 9.6, 15.0, 12.4, 15.0, 14.0, 13.8, 14.6, 11.4),
            pts(7.4, 11.0, 8.2, 8.4, 10.0, 7.2, 12.0, 7.2, 13.8, 8.4, 14.6, 11.0), pts(7.4, 11.4, 8.0, 13.8, 9.6, 15.0, 12.4, 15.0, 14.0, 13.8, 14.6, 11.4),
            pts(3.0, 2.2, 3.0, 2.2, 3.0, 2.2), null, legs = 0, shadow = pt(10.2, 7.0)),
        // a bean (a crewmate's): one upright rounded trunk under a domed head; two stubby legs under its middle
        "bean" to Shape(pts(15.0, 11.8, 16.0, 8.8, 18.6, 7.4, 22.4, 7.4, 25.0, 8.8, 26.0, 11.8), pts(15.0, 12.4, 15.4, 15.2, 17.4, 15.95, 23.6, 15.95, 25.6, 15.2, 26.0, 12.4),
            pts(15.0, 8.6, 16.0, 5.6, 18.6, 4.2, 22.4, 4.2, 25.0, 5.6, 26.0, 8.6), pts(15.0, 9.2, 15.4, 12.0, 17.4, 13.6, 23.6, 13.6, 25.6, 12.0, 26.0, 9.2),
            pts(15.0, 10.2, 16.0, 7.2, 18.6, 5.8, 22.4, 5.8, 25.0, 7.2, 26.0, 10.2), pts(15.0, 10.8, 15.4, 13.6, 17.4, 15.2, 23.6, 15.2, 25.6, 13.6, 26.0, 10.8),
            pts(14.4, 1.7, 14.4, -0.8, 14.4, 0.8), null, shins = true, hip = pt(20.6, 11.6), legs = 2, shadow = pt(20.4, 6.4)),
        // a wyrm: a long low serpent's body humped up between its short legs, drawn in to the rump as thick as its tail's root;
        // lying, stretched out flat with its legs tucked under it; sitting, its front half reared up; walking, its hump runs back along it
        "serpent" to Shape(pts(8.0, 11.6, 11.0, 11.8, 14.4, 11.6, 18.6, 11.4, 22.8, 12.0, 26.4, 12.4), pts(7.8, 15.2, 10.0, 15.9, 14.4, 15.95, 18.6, 15.95, 22.8, 15.95, 26.4, 15.95),
            pts(8.0, 9.2, 11.0, 9.8, 14.4, 10.2, 18.6, 8.4, 22.8, 10.6, 26.4, 12.2), pts(8.4, 13.4, 10.0, 14.0, 14.4, 13.6, 18.6, 12.4, 22.8, 13.8, 26.4, 15.8),
            pts(12.6, 3.4, 14.0, 6.8, 15.8, 10.2, 18.8, 11.8, 21.6, 12.2, 23.6, 12.4), pts(8.8, 4.6, 10.0, 9.4, 11.6, 13.6, 14.6, 15.95, 19.0, 15.95, 23.6, 15.95),
            pts(-0.6, 7.4, -0.6, 2.8, 3.4, -2.4), null, shins = true, shoulder = pt(14.2, 12.2), hip = pt(23.0, 12.4), crest = 0.6, tuck = true, wave = 1.2, fore = 14.0))
    // a build with its own trunk whose legs show below it (CatMoves.js shapes shins)
    // a short build's floor shadow (CatMoves.js shadowD): its middle and half-width, or null for the cat's
    fun shadowOf(p: Plan): DoubleArray? = shapes[p.shape]?.shadow
    fun shins(p: Plan) = shapes[p.shape]?.shins == true
    // a hoofed build (CatMoves.js shapes hoofed): all four of its legs show
    fun hoofed(p: Plan) = shapes[p.shape]?.hoofed == true
    // which of its legs a plan's build shows (CatMoves.js legShows): a two-legged one its hind pair only, a fish none
    fun legShows(p: Plan, i: Int): Boolean { val S = shapes[p.shape] ?: return true; return S.legs == 4 || S.legs == 2 && i % 2 == 1 }
    fun bipedal(p: Plan) = shapes[p.shape]?.legs == 2
    // where the trunk's outline meets the head, in the head's own points (CatMoves.js neckOf): the cat's neck, nape to throat; a build
    // with its own trunk has none, its back rises on from the crown between the ears and its belly from under the chin
    fun neckOf(p: Plan): List<DoubleArray> = skulls[p.skull]?.neck ?: if (shapes[p.shape] != null) listOf(pt(8.4, 2.9), pt(2.8, 11.8)) else listOf(pt(10.2, 5.6), pt(6.2, 10.6))

    class Trunk(val t: List<DoubleArray>, val b: List<DoubleArray>, val sf: Double, val sh: Double, val sit: Double, val floor: Double,
                val ring: Double, val side: Double, val shoulder: DoubleArray, val hip: DoubleArray, val plan: Plan = Plan.CAT, val held: Double = 0.0,
                val wave: Double = 0.0, val waveG: Double = 0.0) // a wyrm's walking hump: the stride's phase, and how much

    // ---- kept between frames: a pose that holds gives the same Trunk, and what is drawn from that Trunk is built
    // once (a walk changes only the legs; the body, its marks and the tail stay as they were). Per thread: home draws
    // on the main thread, the widget off it
    private class Kept { var key: List<Any>? = null; var trunk: Trunk? = null; var of: Trunk? = null; val made = HashMap<List<Any>, Any>()
        var tailIn: List<DoubleArray>? = null; var tailW = 0.0; var tailF = 0.0; var tailSoft = false; var tailT: Plan? = null; var tail: Tail? = null }
    private val kept = ThreadLocal.withInitial { Kept() }
    @Suppress("UNCHECKED_CAST")
    private fun <T : Any> per(c: Trunk, k: List<Any>, make: () -> T): T {
        val m = kept.get()
        if (m.of !== c || m.made.size > 200) { m.of = c; m.made.clear() } // a head that moves on a still body (a stroke) adds an outline a frame
        return m.made.getOrPut(k, make) as T
    }

    // phase, gait: the stride, for a build whose hump runs along it as it walks (shapes wave); 0 for every other
    fun trunk(stand: Double, sit: Double, bow: Double, arch: Double, crouch: Double, sx: Double, sy: Double, ring: Double, side: Double, plan: Plan = Plan.CAT, phase: Double = 0.0, gait: Double = 0.0): Trunk {
        val m = kept.get()
        val key = listOf(stand, sit, bow, arch, crouch, sx, sy, ring, side, plan, phase, gait)
        if (key == m.key) return m.trunk!!
        return trunkOf(stand, sit, bow, arch, crouch, sx, sy, ring, side, plan, phase, gait).also { m.key = key; m.trunk = it }
    }
    fun waves(p: Plan) = (shapes[p.shape]?.wave ?: 0.0) != 0.0
    private fun trunkOf(stand: Double, sit: Double, bow: Double, arch: Double, crouch: Double, sx: Double, sy: Double, ring: Double, side: Double, plan: Plan, phase: Double, gait: Double): Trunk {
        val F = folds(plan); val V = uprights(plan); val S = shapes[plan.shape]; val B = S ?: if (F) foldShape else if (V) uprightShape else catShape
        val E = if (S != null) 0.0 else legLift(plan); val D = plan.depth; val U = plan.hump; val K = plan.back; val R = if (S != null || V) 0.0 else plan.rear
        val Q = if (F || V) 0.0 else sit // bedded down, its legs lift nothing and its belly stays on the floor
        fun lie(l: DoubleArray, c: DoubleArray, s: DoubleArray) = pt(l[0] + (c[0] - l[0]) * ring + (s[0] - l[0]) * side, l[1] + (c[1] - l[1]) * ring + (s[1] - l[1]) * side)
        val sf = unit(stand - bow)
        val sh = unit(stand + bow)
        val floor = 16 + 2.3 * stand
        fun at(l: DoubleArray, u: DoubleArray, s: DoubleArray, w: Double, lift: Double): DoubleArray {
            val p = mixP(l, u, w)
            val x = p[0] + (s[0] - l[0]) * sit
            val y = p[1] + (s[1] - l[1]) * sit - lift
            val ax = 27 - 6 * sit
            return pt(ax + (x - ax) * sx, floor + (y - 16 + 2.4 * crouch * w) * sy)
        }
        val t = ArrayList<DoubleArray>()
        val b = ArrayList<DoubleArray>()
        for (i in 0 until 6) {
            val w = sf + (sh - sf) * i / 5.0
            val e = E * max(w, Q * (1 - i / 5.0) * (if (E < 0) 0.4 else 1.0)) + R * Q * (1 - i / 5.0) // long legs lift it standing, and its chest sitting (short ones lower the chest less)
            t.add(at(lie(B.lieT[i], curlT[i], sideT[i]), B.upT[i], B.sitT[i], w, 4 * arch * hump[i] + e))
            b.add(at(lie(B.lieB[i], curlB[i], sideB[i]), B.upB[i], B.sitB[i], w, 2.6 * arch * hump[i] * w + e))
            if (D != 1.0) b[i] = mixP(t[i], b[i], 1 + (D - 1) * max(w, Q * (1 - i / 5.0))) // a slimmer chest, standing
            if (U != 0.0) t[i] = pt(t[i][0], t[i][1] - U * humpAt[i] * (0.55 + 0.45 * max(w, sit))) // a hump over the shoulders, lying too
            if (K != 0.0) { // the rump held high, standing: the back arched up to the top of the haunch and round over the tail
                val k = K * backAt[i] * w * (1 - sit)
                t[i] = pt(t[i][0], t[i][1] - k)
                b[i] = pt(b[i][0], b[i][1] - k * 0.6)
            }
        }
        val waveG = if (S != null && S.wave != 0.0 && gait != 0.0) gait * sf * (1 - sit) else 0.0
        if (waveG != 0.0) { // walking, a hump runs back along a serpent's body (its ends stay), its belly never under the floor
            val win = doubleArrayOf(0.0, 0.6, 1.0, 1.0, 0.7, 0.0)
            for (i in 1 until 5) {
                val d = S!!.wave * waveG * win[i] * sin(phase - 1.3 * i)
                t[i] = pt(t[i][0], t[i][1] - d)
                b[i] = pt(b[i][0], min(b[i][1] - d, floor - 0.05))
            }
        }
        val shoulder = at(lie(pt(10.6, 11.4), pt(12.0, 12.0), pt(10.4, 12.6)), S?.shoulder ?: pt(11.2, 8.6), if (F) pt(11.8, 10.8) else if (V) uprightShoulder else pt(10.8, 10.4), sf, E * max(sf, Q) + R * Q)
        val hip = at(lie(pt(22.3, 11.4), pt(21.6, 11.6), pt(22.6, 12.6)), S?.hip ?: pt(22.6, 8.4), if (F) pt(22.3, 11.4) else pt(19.2, 12.6), sh, arch + E * sh + (if (plan.foot == "hare") 0.0 else K * 0.75) * sh * (1 - sit)) // a rabbit's hip stays low in its round haunch
        var held = 0.0
        if (E < 0) { // a low, deep body (an otter's) is held up whole off its feet, its belly never down through the floor
            for (i in 1 until 5) held = max(held, b[i][1] - (floor - 1.5 * (sf + (sh - sf) * i / 5.0) * (1 - sit)))
            for (p in t + b + listOf(shoulder, hip)) p[1] -= held
        }
        return Trunk(t, b, sf, sh, sit, floor, ring, side, shoulder, hip, plan, held, if (waveG != 0.0) phase else 0.0, waveG)
    }
    private val humpAt = doubleArrayOf(0.35, 1.0, 0.75, 0.25, 0.0, 0.0)
    private val backAt = doubleArrayOf(0.0, 0.15, 0.45, 0.8, 1.0, 0.8)

    // a smooth line through points (Catmull-Rom), closed or open
    fun through(p: List<DoubleArray>, closed: Boolean = false): String {
        val n = p.size
        fun g(i: Int) = if (closed) p[((i % n) + n) % n] else p[max(0, min(n - 1, i))]
        val d = StringBuilder("M${f(p[0][0])} ${f(p[0][1])}")
        for (i in 0 until (if (closed) n else n - 1)) {
            val a = g(i - 1); val b = g(i); val c = g(i + 1); val e = g(i + 2)
            d.append("C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}")
        }
        if (closed) d.append("Z")
        return d.toString()
    }

    // a point u (0..1) along such a line
    // CatMoves.js along: end, where the outline runs on past p's last point (trunkD's rump, and the point after it)
    fun along(p: List<DoubleArray>, u: Double, end: List<DoubleArray>? = null): DoubleArray {
        val n = p.size - 1
        if (end != null && u > 1) return along(listOf(p[n - 1], p[n], end[0], end[1]), (u - 1) * n / 3 + 1.0 / 3)
        val i = max(0, min(n - 1, floor(u * n).toInt()))
        val k = u * n - i
        val a = p[max(0, i - 1)]; val b = p[i]; val c = p[i + 1]; val e = if (end != null && i + 2 > n) end[0] else p[min(n, i + 2)]
        fun h(j: Int) = 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * k * k * k)
        return if (k < 0 || k > 1) mixP(b, c, k) else pt(h(0), h(1)) // off either end: straight on
    }

    // a limb: a line of joints with a thickness at each, round at both ends
    fun limb(p: List<DoubleArray>, r: List<Double>, edges: Boolean = false): String {
        val n = p.size
        val l = ArrayList<DoubleArray>()
        val q = ArrayList<DoubleArray>()
        for (i in 0 until n) {
            val a = p[max(0, i - 1)]; val b = p[min(n - 1, i + 1)]
            val x = b[0] - a[0]; val y = b[1] - a[1]; val k = len(x, y)
            val v0 = x / k; val v1 = y / k
            l.add(pt(p[i][0] + v1 * r[i], p[i][1] - v0 * r[i]))
            q.add(0, pt(p[i][0] - v1 * r[i], p[i][1] + v0 * r[i]))
        }
        if (edges) { // only a sliver along its two sides
            val out = l.mapIndexed { i, a -> val s = 0.38 * sin(PI * i / (n - 1)) / r[i]; listOf(a, q[n - 1 - i]).map { e -> mixP(p[i], e, 1 + s) } }
            return through(l + out.map { it[0] }.reversed(), true) + through(q + out.map { it[1] }, true)
        }
        fun cap(k: Int, e: DoubleArray) = "A${f(r[k])} ${f(r[k])} 0 0 1 ${f(e[0])} ${f(e[1])}"
        return through(l) + cap(n - 1, q[0]) + through(q).let { t -> t.indexOf('C').let { i -> if (i < 0) "" else t.substring(i) } } + cap(0, l[0]) + "Z"
    }

    // the trunk's outline runs on up the neck to the back of the skull (nape) and its jaw (throat)
    fun trunkD(c: Trunk, nape: DoubleArray, throat: DoubleArray): String = per(c, listOf("trunk", nape[0], nape[1], throat[0], throat[1])) {
        val m = mixP(nape, c.t[1], 0.55); val crest = shapes[c.plan.shape]?.crest ?: 0.0
        through(listOf(nape, if (crest != 0.0) pt(m[0], m[1] - crest) else m) + c.t.subList(1, 6) + listOf(pt(max(c.t[5][0], c.b[5][0]) + 0.1, (c.t[5][1] + c.b[5][1]) / 2)) +
            c.b.subList(1, 6).reversed() + listOf(throat), true) }

    // a ghost's hem (a plan's body.hem, k): its coat hanging on under the belly in a row of rounded points, as a sheet's,
    // never below the floor (lying, it gathers up under it); first: the hem from just inside the belly; second: its wavy lower line
    fun hemD(c: Trunk, k: Double): Pair<String, String> {
        val n = 10; val fl = c.floor - 0.15
        fun low(p: DoubleArray, h: Double) = pt(p[0], min(p[1] + h * k, fl))
        val top = (0..n).map { along(c.b, 0.08 + 0.86 * it / n) }
        val edge = StringBuilder("M${f(top[0][0])} ${f(top[0][1])}")
        for (i in 0 until n) {
            val a = top[i]; val b = top[i + 1]
            val m = low(pt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), 2.4); val e = low(b, if (i == n - 1) 0.0 else 0.7)
            edge.append("Q${f(m[0])} ${f(m[1])} ${f(e[0])} ${f(e[1])}")
        }
        val back = top.reversed().joinToString("") { "L${f(it[0])} ${f(it[1] - 0.6)}" }
        return Pair(edge.toString() + back + "Z", edge.toString())
    }
    // a band of the trunk between two depths (0 the back, 1 the belly) from u0 to u1, thin at both ends
    fun bandD(c: Trunk, u0: Double, u1: Double, v0: Double, v1: Double): String = per(c, listOf("band", u0, u1, v0, v1)) { bandOf(c, u0, u1, v0, v1) }
    private fun bandOf(c: Trunk, u0: Double, u1: Double, v0: Double, v1: Double): String {
        val a = ArrayList<DoubleArray>()
        val b = ArrayList<DoubleArray>()
        for (i in 0..6) {
            val u = u0 + (u1 - u0) * i / 6.0
            val s = sin(PI * i / 6.0)
            val t = along(c.t, u); val e = along(c.b, u)
            val lo = if (v0 < 0.5) v0 else v1 - (v1 - v0) * s
            val hi = if (v0 < 0.5) v0 + (v1 - v0) * s else v1
            a.add(mixP(t, e, lo))
            b.add(0, mixP(t, e, hi))
        }
        return through(a + b, true)
    }

    // where a joint sits between two others with bones of length a and b; bend picks the side
    fun knee(p: DoubleArray, q: DoubleArray, a: Double, b: Double, bend: Double): DoubleArray {
        val x = q[0] - p[0]; val y = q[1] - p[1]
        val d = max(0.01, min(hypot(x, y), a + b - 0.01))
        val k = (a * a - b * b + d * d) / (2 * d)
        val h = sqrt(max(0.0, a * a - k * k)) * bend
        val m = len(x, y)
        return pt(p[0] + (x * k - y * h) / m, p[1] + (y * k + x * h) / m)
    }

    // the walk's inputs (CafeCat's legs): phase from the distance covered, dir and amp from how stride last moved
    class Gait(val phase: Double, val gait: Double, val gaitLen: Double, val stride: Double, val gallop: Boolean, val dir: Int, val amp: Double)
    private val walkBeats = doubleArrayOf(0.75, 0.5, 0.25, 0.0)
    private val trotBeats = doubleArrayOf(0.0, 0.5, 0.5, 0.0)
    // a plan's gait (CatMoves.js gaits): its beats, how long a foot is down, how high front and hind feet step
    private class PlanGait(val beats: DoubleArray, val on: Double, val up: DoubleArray)
    private val gaits = mapOf("amble" to PlanGait(doubleArrayOf(0.62, 0.5, 0.12, 0.0), 0.66, doubleArrayOf(1.1, 1.3)),
        "hop" to PlanGait(doubleArrayOf(0.5, 0.02, 0.4, 0.0), 0.45, doubleArrayOf(1.4, 2.4)))
    // how far a plan's gait lifts the body: a hop bounds as the hind feet push off, an amble rolls a little; 0 for the cat
    fun gaitLift(p: Plan, phase: Double, gait: Double): Double {
        if (gait < 0.01 || gaits[p.gait] == null) return 0.0
        val t = (((phase / (2 * PI)) % 1) + 1) % 1
        return if (p.gait == "hop") 1.8 * gait * Math.pow(max(0.0, sin(PI * (t - 0.45) / 0.55)), 1.5) * (if (t > 0.45) 1 else 0) else 0.35 * gait * (1 - cos(4 * PI * t)) / 2
    }

    // short legs take shorter, quicker steps (stepK: the bar a stride covers, against the cat's; CatView's phase)
    private fun stepL(p: Plan) = sqrt(min(1.0, p.legLen))
    fun stepK(p: Plan) = p.size * stepL(p)

    // where a foot is from its place under the body: x (forward is -) and how high
    fun footfall(i: Int, w: Gait, p: Plan = Plan.CAT): DoubleArray {
        var x = 0.0
        var y = 0.0
        val g = gaits[p.gait]
        if (g != null && w.gait > 0.01) {
            val reach = 2 * w.gaitLen * stepL(p) * g.on
            val t = (((w.phase / (2 * PI) + g.beats[i]) % 1) + 1) % 1
            val s = (t - g.on) / (1 - g.on)
            x = (if (t < g.on) t / g.on - 0.5 else 0.5 - s * s * (3 - 2 * s)) * reach * w.gait
            y = if (t < g.on) 0.0 else g.up[i % 2] * sin(PI * s) * w.gait * min(1.0, p.legLen)
        } else if (w.gait > 0.01) {
            val slow = w.gaitLen < 8
            val on = if (slow) 0.62 else 0.4
            val reach = 2 * w.gaitLen * stepL(p) * on
            val t = (((w.phase / (2 * PI) + (if (slow) walkBeats else trotBeats)[i]) % 1) + 1) % 1
            val s = (t - on) / (1 - on)
            x = (if (t < on) t / on - 0.5 else 0.5 - s * s * (3 - 2 * s)) * reach * w.gait
            y = if (t < on) 0.0 else (if (slow) 1.7 else 2.8) * sin(PI * s) * w.gait * min(1.0, p.legLen) // a short leg lifts its foot less
        }
        if (w.stride != 0.0 && !w.stride.isNaN()) {
            val k = if (w.gallop) (if (i % 2 != 0) -1 else 1) else if (i == 1 || i == 2) 1 else -1
            x -= 6 * sin(k * w.stride * PI / 180)
            if (k * w.dir > 0) y += 1.7 * (1 - min(1.0, Math.pow(w.stride / w.amp, 2.0)))
        }
        return pt(x, y)
    }

    // a leg's joints: shoulder or hip, elbow or knee, wrist or hock, paw (p), and the paw's tilt (a)
    class Joints(val p: List<DoubleArray>, val a: Double)

    fun legJ(c: Trunk, i: Int, w: Gait, feet: Double, lift: Double): Joints {
        val hind = i % 2 == 1; val far = i < 2
        val st = if (hind) c.sh else c.sf
        val F = c.floor - 0.75
        val f = footfall(i, w, c.plan)
        val fold = folds(c.plan); val L = c.plan.legLen; val E = if (fold || uprights(c.plan)) 0.0 else (legLift(c.plan) + c.plan.rear) * c.sit // long legs: longer bones; sitting, the front ones stand the chest up
        fun at(l: DoubleArray, s: DoubleArray, e: Double): DoubleArray { val p = mixP(l, s, c.sit); return pt(p[0] - (if (far) 1 else 0), c.floor - 16 + p[1] - E * e) }
        val foot = c.plan.foot; val hare = foot == "hare" && hind; val S = shapes[c.plan.shape]; val hoofed = S?.hoofed == true
        val two = S?.legs == 2 // a big bird's two legs stand well apart, the far one set forward
        val A = if (hind) pt(c.hip[0] - (if (far) (if (two) 2.0 else 0.7) else 0.0), c.hip[1]) else pt(c.shoulder[0] - (if (far) 0.9 else 0.0), c.shoulder[1])
        // a rabbit's long hind foot reaches forward under its belly; a plan's gait lifts the body (CatView's hop), the feet stay on the floor
        val P = pt((if (hind) (if (hare) 21.6 else 23.4) else if (S != null && S.fore != 0.0) S.fore else 10.4) - (if (far) (if (two) 4.4 else 1.7) else 0.0) + f[0], F - f[1] + gaitLift(c.plan, w.phase, w.gait) / c.plan.size)
        val C = if (foot == "plant") (if (hind) mixP(pt(P[0] + 2.1 - f[0] * 0.1, P[1] - 0.55 + f[1] * 0.35), pt(P[0] + 0.8, P[1] - 2.1), unit(f[0] / 2.5)) else pt(P[0] + 0.75 - f[0] * 0.05 - f[1] * 0.2, P[1] - 0.9)) // heel down; a hind heel lifts as the foot goes back behind it
            else if (hare) pt(P[0] + 3.3 - f[0] * 0.12, P[1] - 0.4 + f[1] * 0.3) // a long hind foot, its heel on the floor under the haunch
            else if (hind) pt(P[0] + (if (hoofed) 0.4 else 1.25) * L - f[0] * 0.16, P[1] - 2.35 * L + f[1] * 0.2) else pt(P[0] + (if (hoofed) 0.0 else 0.35) * L - f[0] * 0.1 - f[1] * 0.45, P[1] - 1.5 * L) // a hoofed build's wrist and hock over the hoof
        val up = listOf(A, if (hind) knee(A, C, 3.6 * L, 3.5 * L, 1.0) else knee(A, C, 3.0 * L, 3.3 * L, -1.0), C, P).let { u -> // a hoofed build's elbow stays under the chest as the foreleg reaches forward
            if (hoofed && !hind) listOf(u[0], pt(max(u[1][0], c.b[1][0] + 0.4), u[1][1]), u[2], u[3]) else u }
        val low = if (hind && foot == "hare") mutableListOf(A, at(pt(19.2, 12.6), pt(16.6, 12.6), 0.0), at(pt(22.6, 15.1), pt(20.6, 15.1), 0.0), at(pt(16.4, 15.3), pt(14.4, 15.3), 0.0)) // the long foot flat under it
            else if (hind && S?.legs == 2) mutableListOf(A, at(pt(21.6, 14.2), pt(20.6, 14.4), 0.0), at(pt(23.2, 15.2), pt(22.4, 15.3), 0.0), at(pt(20.2, 15.5), pt(19.4, 15.5), 0.0)) // a bird's folded under its belly, its toes forward
            else if (hind && S?.tuck == true) mutableListOf(A, at(pt(23.2, 14.4), pt(20.8, 14.4), 0.0), at(pt(22.0, 15.1), pt(19.8, 15.1), 0.0), at(pt(23.8, 15.3), pt(21.2, 15.3), 0.0)) // a wyrm's short legs tucked under it
            else if (hind && fold) mutableListOf(A, at(pt(18.2, 13.0), pt(18.2, 13.0), 0.0), at(pt(21.6, 14.9), pt(21.6, 14.9), 0.0), at(pt(16.6, 15.25), pt(16.6, 15.25), 0.0)) // bedded down, folded under it as lying
            else if (hind) mutableListOf(A, at(pt(18.2, 13.0), pt(14.2, 12.9), 0.0), at(pt(21.6, 14.9), pt(18.0, 15.1), 0.0), at(pt(16.6, 15.25), pt(13.3, 15.25), 0.0))
            else if (S?.tuck == true) mutableListOf(A, at(pt(14.2, 14.5), pt(13.4, 13.6), 0.0), at(pt(13.0, 15.0), pt(12.8, 14.8), 0.0), at(pt(14.6, 15.25), pt(13.6, 15.25), 0.0))
            else if (hoofed) mutableListOf(A, at(pt(12.0, 14.4), pt(12.0, 14.2), 0.0), at(pt(9.2, 15.1), pt(9.0, 15.0), 0.0), at(pt(12.0, 15.3), pt(11.8, 15.3), 0.0)) // lying and sitting, folded under the chest: the knee forward, the hoof back
            else if (fold) mutableListOf(A, at(pt(11.8, 14.3), pt(10.6, 13.4), 0.0), at(pt(8 + feet * 0.7, 14.9), pt(6.8, 14.9), 0.0), at(pt(5.4 + feet, 15.25), pt(9.8, 15.3), 0.0)) // bedded down, the knee folded out in front of the chest, the hoof back under it
            else mutableListOf(A, at(pt(11.8, 14.3), pt(11.5, 12.4), 0.65), at(pt(8 + feet * 0.7, 14.9), pt(10.0, 14.0), 0.25), at(pt(5.4 + feet, 15.25), pt(9.6, 15.25), 0.0))
        if (c.side != 0.0) { // flopped: front legs out forward, hind ones back, along the floor
            val out = if (hind) pts(0.0, 0.0, 25.6, 13.6, 27.8, 14.6, 29.4, 15.25) else pts(0.0, 0.0, 8.8, 14.2, 5.8, 14.9, 3.6, 15.25)
            for (k in 1 until 4)
                low[k] = mixP(low[k], pt(out[k][0] - (if (far) 1.2 else 0.0), c.floor - 16 + out[k][1] - (if (far) 0.6 else 0.0)), c.side * (1 - c.sit))
        }
        if (!hind && c.sit < 0.5) {
            low[3][1] += lift
            low[2][1] += lift * 0.6
        }
        if (!hind && uprights(c.plan))
            for (k in 1 until 4)
                low[k] = mixP(low[k], pt(uprightFore[k - 1][0] - (if (far) 2.2 else 0.0), c.floor - 16 + uprightFore[k - 1][1]), c.sit)
        val chest = S?.chest
        if (!hind && chest != null) { // sitting up, a build with its own trunk holds its front paws up at its chest
            val q = pt(chest[0] - (if (far) 1.2 else 0.0), c.floor - 16 + chest[1] - (if (far) 0.2 else 0.0))
            low[3] = mixP(low[3], q, c.sit)
            low[2] = mixP(low[2], pt(q[0] + 0.7, q[1] + 0.9), c.sit)
            val e = shapes[c.plan.shape]?.elbow // and its elbow in against its side, under them
            if (e != null) low[1] = mixP(low[1], pt(e[0] - (if (far) 1.2 else 0.0), c.floor - 16 + e[1]), c.sit)
        }
        val j = up.mapIndexed { k, p -> if (k != 0) mixP(low[k], p, st) else p }
        return Joints(j, st * (f[1] * -12 + (if (f[1] != 0.0) 0.0 else max(0.0, f[0]) * -2)))
    }

    // a leg's two lines of joints with its thickness at each: up, hip or shoulder to knee or elbow; low, from there to the paw
    private class Lines(val up: List<DoubleArray>, val upR: List<Double>, val low: List<DoubleArray>, val lowR: List<Double>)

    private fun legLines(c: Trunk, i: Int, j: Joints): Lines {
        val hind = i % 2 == 1
        val st = if (hind) c.sh else c.sf
        val far = if (i < 2) 0.9 else 1.0
        fun k(l: Double, u: Double, s: Double) = (l + (u - l) * st + (s - l) * c.sit) * far
        val T = c.plan.thick
        val r = (if (hind) listOf(k(3.7, 2.7, 3.3), k(1.9, 1.55, 2.1), 0.8 * far, 0.72 * far) else listOf(k(2.2, 2.0, 2.2), k(1.2, 1.15, 1.3), 0.82 * far, 0.8 * far))
            .let { rs -> if (T == 1.0) rs else rs.mapIndexed { n, x -> x * (if (n != 0) T else (1 + T) / 2) } } // slim legs: the thigh and shoulder half as much
        val p = j.p
        return Lines(listOf(p[0], mixP(p[0], p[1], 0.55), p[1]), listOf(r[0], (r[0] + r[1]) * (if (hind) 0.57 else 0.52), r[1]),
            listOf(p[1], mixP(p[1], p[2], 0.35), mixP(p[1], p[2], 0.7), p[2], p[3]), listOf(r[1] * 0.95, r[1] * 0.8 + r[2] * 0.2, r[1] * 0.35 + r[2] * 0.65, r[2], r[3]))
    }

    class Leg(val upper: String, val rim: String, val lower: String, val edges: String, val paw: String)

    fun legD(c: Trunk, i: Int, j: Joints): Leg {
        val l = legLines(c, i, j)
        fun top(d: Double) = limb(l.up.map { pt(it[0] + d, it[1] + abs(d) * 0.2) }, l.upR)
        return Leg(top(0.0), top(if (i % 2 == 1) -0.4 else 0.4), limb(l.low, l.lowR), limb(l.low, l.lowR, true), pawD(j.p[3], j.a, (if (i < 2) 0.9 else 1.0) * c.plan.paw, footOf(c.plan, i)))
    }
    // a leg's foot: a front one its own (fore) if the plan says, a rabbit's long foot only behind
    fun footOf(p: Plan, i: Int) = if (i % 2 == 1) p.foot else if (p.fore != "") p.fore else if (p.foot != "hare") p.foot else "paw"

    // a skin's mark on a leg: x 0..10 along its upper part (up) or its lower one, y -5..5 from edge to edge
    fun legMarkD(c: Trunk, i: Int, j: Joints, d: String, up: Boolean): String {
        val l = legLines(c, i, j)
        val p = if (up) l.up else l.low
        val r = if (up) l.upR else l.lowR
        val n = r.size - 1
        return mapD(d) { q ->
            val s = q[0] / 10
            val a = along(p, s - 0.02); val b = along(p, s + 0.02); val o = along(p, s)
            val x = b[0] - a[0]; val y = b[1] - a[1]; val k = len(x, y)
            val ff = max(0.0, min(n.toDouble(), s * n))
            val g = min(n - 1, floor(ff).toInt())
            val w = (r[g] + (r[g + 1] - r[g]) * (ff - g)) * q[1] / 5
            pt(o[0] - y / k * w, o[1] + x / k * w)
        }
    }

    // a paw: a round heel, a domed top and toes set forward, flat on the floor; a: its tilt
    // foot hoof: a horse's, a hard rim sloped forward from the pastern; hare: a rabbit's long hind sole; flipper: a seal's; talon: a bird's thin toes, each to a hooked claw
    fun pawD(p: DoubleArray, a: Double, k: Double, foot: String = "paw"): String {
        val s = sin(rad(a)); val c = cos(rad(a))
        fun q(x: Double, y: Double) = f(p[0] + (x * c - y * s) * k) + " " + f(p[1] + 0.75 + ((y - 0.75) * c + x * s) * k)
        if (foot == "hare") return "M${q(3.2, 0.75)}C${q(3.3, 0.1)} ${q(2.0, -0.45)} ${q(0.4, -0.55)}C${q(-0.6, -0.65)} ${q(-1.6, -0.3)} ${q(-1.7, 0.3)}C${q(-1.7, 0.6)} ${q(-1.3, 0.75)} ${q(-0.9, 0.75)}Z"
        if (foot == "flipper") return "M${q(1.0, 0.2)}C${q(0.7, -0.75)} ${q(-0.9, -0.7)} ${q(-2.3, -0.05)}C${q(-3.0, 0.25)} ${q(-3.0, 0.75)} ${q(-2.4, 0.75)}L${q(0.6, 0.75)}C${q(0.95, 0.75)} ${q(1.05, 0.5)} ${q(1.0, 0.2)}Z"
        if (foot == "hoof") return "M${q(0.7, -0.5)}Q${q(-0.1, -0.8)} ${q(-0.75, -0.55)}L${q(-1.15, 0.75)}L${q(0.8, 0.75)}Z"
        if (foot == "dig") return "M${q(1.0, 0.1)}C${q(0.95, -0.85)} ${q(-0.2, -1.0)} ${q(-0.9, -0.62)}C${q(-1.5, -0.3)} ${q(-1.8, 0.0)} ${q(-2.6, 0.2)}Q${q(-3.2, 0.35)} ${q(-3.3, 0.75)}Q${q(-2.9, 0.45)} ${q(-2.2, 0.5)}" +
            "Q${q(-2.7, 0.6)} ${q(-2.8, 0.85)}Q${q(-2.3, 0.65)} ${q(-1.6, 0.75)}L${q(0.5, 0.75)}C${q(0.85, 0.75)} ${q(1.0, 0.5)} ${q(1.0, 0.1)}Z" // a badger's front foot: three long claws out in front
        if (foot == "talon") return "M${q(0.55, -0.4)}Q${q(-0.1, -0.7)} ${q(-0.6, -0.1)}L${q(-1.9, 0.45)}Q${q(-2.35, 0.6)} ${q(-2.3, 1.05)}Q${q(-2.05, 0.75)} ${q(-1.7, 0.75)}" +
            "L${q(-1.05, 0.75)}L${q(-1.45, 0.95)}Q${q(-1.55, 1.15)} ${q(-1.4, 1.3)}Q${q(-1.1, 1.0)} ${q(-0.6, 0.75)}L${q(0.7, 0.75)}Q${q(1.2, 0.8)} ${q(1.5, 1.15)}Q${q(1.4, 0.55)} ${q(0.95, 0.4)}Z"
        return "M${q(1.0, 0.1)}C${q(0.95, -0.85)} ${q(-0.2, -1.0)} ${q(-0.9, -0.62)}C${q(-1.55, -0.3)} ${q(-1.85, 0.25)} ${q(-1.65, 0.52)}" +
            "C${q(-1.5, 0.78)} ${q(-1.1, 0.75)} ${q(-0.8, 0.75)}L${q(0.5, 0.75)}C${q(0.85, 0.75)} ${q(1.0, 0.5)} ${q(1.0, 0.1)}Z"
    }

    // an open paw seen from below: a palm pad and four toe beans round the line from the wrist w to the paw p, k: how open
    fun padsD(w: DoubleArray, p: DoubleArray, k: Double): String {
        val x = p[0] - w[0]; val y = p[1] - w[1]; val l = len(x, y); val ux = x / l; val uy = y / l
        fun at(a: Double, b: Double) = pt(p[0] + ux * a - uy * b, p[1] + uy * a + ux * b)
        val c = at(0.15, 0.0)
        val d = StringBuilder(ell(c[0], c[1], 0.62 * k, 0.62 * k))
        for ((a, b) in listOf(0.95 to -0.75, 1.25 to -0.27, 1.25 to 0.27, 0.95 to 0.75)) {
            val q = at(a, b)
            d.append(ell(q[0], q[1], 0.27 * k, 0.27 * k))
        }
        return d.toString()
    }

    // the lines between its toes
    fun toesD(p: DoubleArray, a: Double): String {
        fun q(x: Double, y: Double): String { val r = turn(pt(p[0] + x, p[1] + y), pt(p[0], p[1] + 0.75), a); return f(r[0]) + " " + f(r[1]) }
        return "M${q(-1.05, 0.0)}Q${q(-1.2, 0.3)} ${q(-1.1, 0.6)}M${q(-0.45, -0.05)}Q${q(-0.6, 0.3)} ${q(-0.5, 0.6)}"
    }

    // the raised front leg: its tip where the moves have always put it, turned by paw on a point by the chest
    // CatMoves.js raisedJ: pawUp held up clear of the chest sitting; never longer than the front leg unless hung over an edge
    fun raisedJ(c: Trunk, paw: Double, pawX: Double, pawY: Double, reach: Double, lift: Double = 0.0): Joints {
        val a = rad(paw); val A = c.shoulder; val up = lift * c.sit
        var tip = pt(5.6 + pawX - reach * sin(a) - 1.4 * up, 11 + pawY + reach * cos(a) - 1.8 * up)
        val dx = tip[0] - A[0]; val dy = tip[1] - A[1]; val dd = len(dx, dy)
        if (reach <= 10 && dd > 6.4) tip = pt(A[0] + dx * 6.4 / dd, A[1] + dy * 6.4 / dd)
        val E = knee(A, tip, 3.2, 3.6, -1.0)
        val x = tip[0] - E[0]; val y = tip[1] - E[1]; val k = len(x, y)
        val P = pt(tip[0] - x / k * 0.9, tip[1] - y / k * 0.9)
        return Joints(listOf(A, E, pt(P[0] - x / k * 1.3, P[1] - y / k * 1.3), P), atan2(-y, -x) * 180 / PI)
    }

    // the near hind leg on its way to the ear (k 1: there)
    fun scratchJ(j: Joints, ear: DoubleArray, k: Double): Joints {
        val p = j.p
        val P = mixP(p[3], ear, k)
        val K = mixP(p[1], pt(p[0][0] - 3.4, p[0][1] - 1.6), k)
        val x = P[0] - K[0]; val y = P[1] - K[1]
        return Joints(listOf(p[0], K, mixP(p[2], pt(K[0] + x * 0.66 + 0.3, K[1] + y * 0.66 - 0.3), k), P), k * 60)
    }

    // a hedgehog's coat (CatMoves.js spinesD, a plan's coat.spines k): a dome of spines over the back, its outline fine
    // points laid back toward the rump, its lower edge ragged; d the dome, tips the pale bands of the spines as strokes
    class Spines(val d: String, val tips: String)
    fun spinesD(c: Trunk, k: Double): Spines = per(c, listOf("spines", k)) {
        val n = 44; val top = ArrayList<DoubleArray>(); val low = ArrayList<DoubleArray>(); val tips = StringBuilder()
        fun fr(u: Double): DoubleArray { val a = along(c.t, max(0.0, u - 0.02)); val b = along(c.t, min(1.0, u + 0.02)); val x = b[0] - a[0]; val y = b[1] - a[1]; val l = len(x, y); return pt(x / l, y / l) }
        fun depth(u: Double) = 0.66 + 0.2 * u * u // how far down the flank, deeper over the haunch
        for (i in 0..n) {
            val u = i.toDouble() / n; val o = along(c.t, u); val t = fr(u); val v = pt(t[1], -t[0]); val spike = i % 2 == 0
            val out = if (spike) 1.75 * k * (0.6 + 0.4 * sin(PI * min(1.0, u * 1.15))) else 0.45; val lean = if (spike) 0.75 * out else 0.0
            top.add(pt(o[0] + v[0] * out + t[0] * lean, o[1] + v[1] * out + t[1] * lean))
            val e = mixP(o, along(c.b, u), depth(u) + (if (i % 4 == 0) 0.07 else 0.0))
            low.add(0, if (i % 4 == 0) pt(e[0] + 0.5, e[1] + 0.25) else e)
        }
        for (i in 0 until 64) { // scattered, not in rows (rows read as stripes): a low-discrepancy spread over the dome
            val u = 0.02 + 0.95 * ((i * 0.618034) % 1); val v = 0.04 + 0.6 * ((i * 0.7548777 + 0.3) % 1); val ln = (0.75 + 0.55 * ((i * 0.5698403) % 1)) * (1 - 0.35 * v)
            val o = mixP(along(c.t, u), along(c.b, u), v * depth(u) / 0.66); val t = fr(u); val a = pt(t[0] * 0.8 + t[1] * 0.6, t[1] * 0.8 - t[0] * 0.6)
            tips.append("M${f(o[0])} ${f(o[1])}L${f(o[0] + a[0] * ln * k)} ${f(o[1] + a[1] * ln * k)}")
        }
        Spines(polyD(top + low), tips.toString())
    }
    // a closed run of straight lines
    fun polyD(p: List<DoubleArray>): String = p.mapIndexed { i, q -> (if (i != 0) "L" else "M") + f(q[0]) + " " + f(q[1]) }.joinToString("") + "Z"

    // the tail, five bones from its root in the rump: which way each points laid round the front, sitting, hung and up
    private val tailA = mapOf(
        "lie" to doubleArrayOf(40.0, 78.0, 140.0, 176.0, 184.0), "sit" to doubleArrayOf(55.0, 12.0, 2.0, -8.0, -40.0),
        "hang" to doubleArrayOf(22.0, 52.0, 72.0, 58.0, 20.0), "cat" to doubleArrayOf(-12.0, -50.0, -84.0, -98.0, -106.0),
        "bobLie" to doubleArrayOf(14.0, 30.0, 42.0, 50.0, 54.0), "bob" to doubleArrayOf(-28.0, -42.0, -54.0, -60.0, -64.0),
        "curl" to doubleArrayOf(-20.0, -75.0, -150.0, -225.0, -300.0), "ring" to doubleArrayOf(80.0, 130.0, 172.0, 180.0, 186.0),
        // a plan's carry: a fox's brush held out level; plume: a squirrel's S, up off the rump, over the back, the end turned back out
        "low" to doubleArrayOf(26.0, 16.0, 8.0, 2.0, -10.0), "plume" to doubleArrayOf(-58.0, -92.0, -122.0, -105.0, -50.0),
        // down: a wolf's, hung behind the hocks; sickle: a husky's, curled forward and down onto its back over the hip, standing or sitting
        "down" to doubleArrayOf(30.0, 50.0, 64.0, 72.0, 78.0), "sickle" to doubleArrayOf(-75.0, -115.0, -160.0, -200.0, -235.0),
        // sickleSit: a husky's sitting, down off the rump to the floor in one short sweep close round the haunch, the end
        // turned a little up; it gives way to the curl by how far it sits rather than stands (tailP)
        "sickleSit" to doubleArrayOf(75.0, 140.0, 180.0, 208.0, 250.0),
        // hook: a big cat's, hung low off the rump and the end turned up and out
        "hook" to doubleArrayOf(34.0, 66.0, 84.0, 52.0, -8.0),
        // flat: a sea otter's, down off the rump and along the floor behind it, however it stands, lies or sits
        "flat" to doubleArrayOf(40.0, 14.0, 2.0, 0.0, 0.0),
        // serpent: a wyrm's, out behind it along the floor in a hump, the end turned up, however it stands or lies
        "serpent" to doubleArrayOf(-8.0, -38.0, 22.0, 46.0, 6.0),
        // wrap: a hung tail (hook, down) sitting: down off the rump to the floor, forward round the feet, the end turned up;
        // not a hoofed beast's hair tail (a unicorn's), which hangs behind the rump and lies on the floor behind
        "wrap" to doubleArrayOf(96.0, 150.0, 178.0, 188.0, 214.0),
        // train: a firebird's long tail feathers, trailing back and a little down; swim: a fish's, straight back off its body (both so however it lies or sits)
        "train" to doubleArrayOf(6.0, 12.0, 20.0, 30.0, 42.0), "swim" to doubleArrayOf(0.0, 0.0, 2.0, 4.0, 4.0))
    fun wraps(p: Plan) = (p.carry == "hook" || p.carry == "down") && p.foot != "hoof" && p.brush == 0.0 // a brush lies out behind, round the haunch
    // how far a husky's tail (carry sickle) is curled over its back, and so drawn whole in front of its flank (CatView):
    // 0 lying with it down, 1 up standing, eased in between so the copy in front fades in, never pops; sitting, it gives
    // way (by sit) to the sweep on the floor, whose part round the haunch lies in front as a hung tail's does
    fun curlW(p: Plan, tailUp: Double, sh: Double, sit: Double): Double {
        if (p.carry != "sickle") return 0.0
        val x = unit((max(tailUp, sh) - 0.35) / 0.3)
        return x * x * (3 - 2 * x) * (1 - sit)
    }
    private val bone = mapOf("cat" to 2.2, "bob" to 0.95, "curl" to 1.7)

    fun tailP(c: Trunk, kind: String, up: Double, swing: Double, flick: Double): List<DoubleArray> = per(c, listOf("tail", kind, up, swing, flick)) { tailOf(c, kind, up, swing, flick) }
    private fun tailOf(c: Trunk, kind: String, upIn: Double, swing: Double, flick: Double): List<DoubleArray> {
        val up = if (kind == "cat" && (c.plan.carry == "plume" || c.plan.carry == "flat" || c.plan.carry == "train" || c.plan.carry == "swim")) 1.0 // a squirrel's, up over the back however it lies or sits; a sea otter's along the floor; a firebird's, a fish's out behind
            else if (kind == "cat" && c.plan.carry == "serpent") 1 - c.sit // a wyrm's; sitting, it lies out behind as a hung tail does
            else if (kind == "cat" && c.plan.carry == "sickle") max(upIn, max(c.sit, c.sh)) // a husky's stays curled over its back standing or sitting
            else if ((kind == "cat" && c.plan.flipper != 0.0) || c.plan.fin != 0.0) max(upIn, 1 - c.sit) else upIn // a seal's lies out behind it; an axolotl's finned tail too
        val snake = kind == "cat" && c.plan.carry == "serpent"
        val p = arrayListOf(pt(c.t[5][0] - 1.2, if (snake) (c.t[5][1] + c.b[5][1]) / 2 else c.t[5][1] + 0.8)) // a wyrm's from the middle of its thin rump
        fun mix(a: Double, b: Double, k: Double) = a + (b - a) * k
        val lie = tailA.getValue(if (kind == "cat" && c.plan.brush != 0.0) "sit" else "lie"); val ring = tailA.getValue("ring"); val sit = tailA.getValue("sit"); val hang = tailA.getValue("hang"); val wrap = tailA.getValue("wrap")
        val sickle = kind == "cat" && c.plan.carry == "sickle"
        val sat = if (sickle) c.sit / max(c.sit + c.sh, 0.25) else 0.0 // sitting down from lying it goes straight to the sweep
        val own = if (sickle) tailA.getValue("sickle").let { u -> val v = tailA.getValue("sickleSit"); DoubleArray(5) { u[it] + (v[it] - u[it]) * sat } }
            else (if (kind == "cat") tailA[c.plan.carry] else tailA[kind]) ?: tailA.getValue("cat")
        for (i in 0 until 5) {
            val w = if (kind == "cat" && wraps(c.plan)) c.sit else 0.0 // sitting, it lies round the feet, held up or not
            val low = if (kind == "bob") tailA.getValue("bobLie")[i] else mix(mix(mix(lie[i], ring[i], c.ring), if (w > 0) wrap[i] else sit[i], c.sit), hang[i], c.sh)
            val a = (if (kind == "curl") tailA.getValue("curl")[i] else mix(low, mix(own[i], wrap[i], w), up)) + swing * (0.4 + 0.3 * i) +
                (if (i > 2) flick * (1 - up) * (if (c.sit > 0.5) -1 else 1) * (i - 2) else 0.0) +
                (if (kind == "cat" && c.plan.carry == "train") 6.0 * i * c.sit else 0.0) + // a roosting firebird's tail feathers held lower
                (if (snake && c.waveG != 0.0) 24 * c.waveG * cos(c.wave - 1.3 * (5 + i)) else 0.0) // a wyrm's walking hump runs on down it
            val s = (bone[kind] ?: 2.2) * c.plan.tailLen * (if (kind == "cat") 1 + 0.65 * c.ring else 1.0) *
                (if (sickle) 1 - 0.32 * c.sit else 1.0) * // a husky's sitting sweep kept short, close round the haunch
                mix(1.0, min(1.0, 1.12 / c.plan.tailLen), w) * // round the feet a long one comes toward you, seen shorter: its end no further than the front paw
                (if (kind == "cat" && c.plan.lieRoot != 0.0) mix(1.0, if (i < 2) 1 / c.plan.tailLen else 1 + 2 * (c.plan.tailLen - 1) / (3 * c.plan.tailLen), c.plan.lieRoot * (1 - up) * (1 - c.sit) * (1 - c.sh)) else 1.0) // lying, rooted in the haunch (lieRoot)
            val x = s * cos(rad(a))
            val y = min(c.floor - 0.8, p[i][1] + s * sin(rad(a)))
            val dy = y - p[i][1]
            p.add(pt(p[i][0] + (if (x < 0) -1 else 1) * sqrt(max(0.0, s * s - dy * dy)), y))
        }
        return p
    }

    // tail k of a fan of n (CatMoves.js fanP): as the cat, n of its tail all up, spread degrees apart. A plan that varies
    // them: each a long brush of its own from its own place down the back of the haunch, bending up and over, its end
    // turned forward like a flame's, between them sweeping from hung low behind to arched over the back. Each sways on
    // its own beat: walking, a lag of the stride's phase behind the one before; at rest (idle, the breath's clock in
    // radians) slowly, every one out of step with the next
    private val fanJ = doubleArrayOf(0.35, -0.8, 0.55, -0.15, 0.9, -0.5, 0.1, -0.95, 0.6, -0.35, 0.45)
    fun fanP(c: Trunk, k: Int, n: Int, up: Double, swing: Double, flick: Double, phase: Double, gait: Double, idle: Double = 0.0): List<DoubleArray> {
        val t = c.plan
        val m = k - (n - 1) / 2.0
        if (t.vary == 0.0 && t.lag == 0.0) return tailP(c, "cat", 1.0, swing + m * t.spread, flick)
        return per(c, listOf("fan", k, n, up, swing, flick, phase, gait, idle)) {
            // drawn from the outside in, so the middle ones stand in front; slot: where in the sweep it lies, 0 lowest .. 1 arched furthest forward
            val f = (if (k % 2 == 1) 1 else -1) * ((n - 1) / 2.0 - k / 2)
            val slot = f + (n - 1) / 2.0; val si = Math.round(slot).toInt(); val v = if (n > 1) slot / (n - 1) else 0.5
            val j = fanJ[si % fanJ.size]
            fun mix(a: Double, b: Double, x: Double) = a + (b - a) * x
            val w = 0.5 + (v - 0.5) * t.spread / 16 // spread: how wide the sweep (16, a kitsune's, all of it)
            val lo = mix(mix(6.0, -120.0, w), mix(-10.0, -128.0, w), c.sit) + t.sweep
            val hi = mix(mix(-48.0, -164.0, w), mix(-34.0, -150.0, w), c.sit) + 6 * j * t.vary + t.sweep // where it heads, root to tip
            val B = 40 + 12 * j; val L = 11 * t.tailLen * (1 + 0.2 * j) * (1 - 0.22 * Math.pow(sin(rad(mix(lo, hi, up))), 2.0)) / 5; val turn = if (si % 2 == 1) 34.0 else -20.0
            val sw = swing * (1 - 0.4 * t.lag * v) + 9 * gait * sin(2 * phase - slot * t.lag) + 5 * sin(idle + 1.7 * slot) + flick * (1 - up) * v
            val r = pt(c.t[5][0] - 1.2 - 1.8 * v, c.t[5][1] + 1.4 - 0.2 * v) // in the haunch, the body over it
            fun line(th: Double): List<DoubleArray> {
                val p = arrayListOf(r)
                for (i in 0 until 5) {
                    val s = (i + 0.5) / 5; val h = rad(th + B * (1 - 2 * s) - turn * Math.pow(s, 3.0) + sw * Math.pow(s, 1.4))
                    p.add(pt(p[i][0] + L * cos(h), min(c.floor - 0.8, p[i][1] + L * sin(h))))
                }
                return p
            }
            // by the clock behind it and under the screen's edge: a tail reaching past the clock leans up and over until
            // it clears it; one still past either line, or over the head, is drawn in toward its root
            val z = t.size; val X = 16 + 12.2 / z; val Y = c.floor - (14.6 + 1.2 * up) / z
            var th = mix(lo, hi, up); var p = line(th)
            var i = 0
            while (i < 8 && p.any { it[0] > X }) { th -= 10; p = line(th); i++ }
            var k2 = 1.0
            for (q in p) {
                if (r[0] + (q[0] - r[0]) * k2 > X) k2 = min(k2, (X - r[0]) / (q[0] - r[0]))
                if (r[1] + (q[1] - r[1]) * k2 < Y) k2 = min(k2, (r[1] - Y) / (r[1] - q[1]))
                if (r[0] + (q[0] - r[0]) * k2 < 13) k2 = min(k2, (r[0] - 13) / (r[0] - q[0]))
            }
            if (k2 < 1) p.map { q -> pt(r[0] + (q[0] - r[0]) * k2, r[1] + (q[1] - r[1]) * k2) } else p
        }
    }

    fun turn(p: DoubleArray, o: DoubleArray, deg: Double): DoubleArray {
        val s = sin(rad(deg)); val c = cos(rad(deg)); val x = p[0] - o[0]; val y = p[1] - o[1]
        return pt(o[0] + x * c - y * s, o[1] + x * s + y * c)
    }

    // a brush (fluff) adds its shaded side, the line its tip shades in along (tipLine), its outline without the locks (edge) and the locks
    class Tail(val d: String, val front: String, val rings: String, val tip: String, val shade: String = NONE, val tipLine: List<DoubleArray>? = null,
               val edge: String = NONE, val locks: String = NONE, val fin: String? = null, val top: String = NONE) {
        val frontEdge: String get() = front.substring(0, front.lastIndexOf('A')) // open where it is cut, no line across the haunch
    }

    // a tail w thick: the whole of it, the part in front of a cat lying on it, its rings and its tip, thinning all the way;
    // fluff (a plan's tail.fluff): a brush, narrow at the root, full past its middle, to a point, with locks of fur
    // T (a plan's tail): tuft, a lion's tassel; taper, an otter's, thick at the root and drawn to a point; fin, an
    // axolotl's membrane along it above and below (fin: its outline)
    fun tailD(p: List<DoubleArray>, w: Double, fluff: Double = 0.0, soft: Boolean = false, T: Plan = Plan.CAT): Tail {
        val m = kept.get()
        if (m.tailIn === p && m.tailW == w && m.tailF == fluff && m.tailSoft == soft && m.tailT == T) return m.tail!!
        return tailDOf(p, w, fluff, soft, T).also { m.tailIn = p; m.tailW = w; m.tailF = fluff; m.tailSoft = soft; m.tailT = T; m.tail = it }
    }
    // soft (a fan's): fewer locks, a brush full past its middle and drawn out to a point, a flame
    private fun tailDOf(p: List<DoubleArray>, w: Double, fl: Double, soft: Boolean, T: Plan): Tail {
        val n = 18
        val m = ArrayList<DoubleArray>()
        val r = ArrayList<Double>()
        for (i in 0..n) {
            val u = i.toDouble() / n
            m.add(along(p, u))
            val cat = w * (0.4 - 0.12 * u + 0.04 * sin(PI * u))
            r.add(if (soft) w * (0.14 + 0.5 * sin(PI * Math.pow(u, 1.5))) * Math.pow(1 - Math.pow(u, 6.0), 0.6) else if (fl != 0.0) cat + (w * (0.26 + 0.36 * sin(PI * Math.pow(u, 1.25))) * (1 - 0.62 * Math.pow(u, 3.0)) - cat) * fl else cat)
            if (T.tuft != 0.0 && T.brush != 0.0) { val k = unit((u - 0.7 + 0.12 * T.point) / (0.3 + 0.12 * T.point)); r[i] = max(r[i] * (1 - k), w * 0.62 * T.tuft * sin(PI * Math.pow(k, 0.6 - 0.2 * T.point)) * Math.pow(1 - k, 0.6 * T.point)) } // a pointed brush (point: longer, drawn out finer)
            else if (T.tuft != 0.0) r[i] = max(r[i], w * 0.62 * T.tuft * sqrt(max(0.0, 1 - Math.pow((u - 0.88) / 0.15, 2.0))))
            if (T.taper != 0.0) r[i] += (w * (0.55 * Math.pow(1 - u, 1.1) + 0.05) - r[i]) * T.taper
        }
        if (T.links != 0.0) { // a robot's: short metal links, the tail pinched a little at each joint (every other point), a cap on its end
            for (j in 2 until n - 1 step 2) r[j] *= 1 - 0.18 * T.links
            r[n - 1] = r[n - 2] * (1 + 0.6 * T.links); r[n] = r[n - 1]
        }
        fun cut(a: Int, b: Int) = limb(m.subList(a, b), r.subList(a, b))
        val fin = if (T.fin != 0.0) limb(m, r.mapIndexed { i, x -> x + w * 0.55 * T.fin * sin(PI * Math.pow(i.toDouble() / n, 0.7)) }) else null
        var flip = "" // a seal's two hind flippers fanned back from its end
        if (T.flipper != 0.0) {
            val e = m[n]; val a = m[n - 3]; val l = len(e[0] - a[0], e[1] - a[1]); val ux = (e[0] - a[0]) / l; val uy = (e[1] - a[1]) / l
            val L = w * 0.9 * T.flipper; val H = w * 0.42 * T.flipper; val rb = r[n - 3]
            fun at(x: Double, y: Double) = f(e[0] + ux * x + uy * y) + " " + f(e[1] + uy * x - ux * y)
            flip = "M${f(a[0] + uy * rb)} ${f(a[1] - ux * rb)}Q${at(0.0, H * 0.6)} ${at(L, H)}Q${at(L * 0.75, H * 0.25)} ${at(L * 0.45, 0.0)}Q${at(L * 0.7, -H * 0.35)} ${at(L * 0.9, -H * 0.85)}" +
                "Q${at(0.0, -H * 0.55)} ${f(a[0] - uy * rb)} ${f(a[1] + ux * rb)}Z"
        }
        val rings = StringBuilder()
        val links = T.links != 0.0
        var i = if (links) 2 else 6
        while (i < n - 1) {
            if (links) { // a thin joint line across the pinch, not a band
                val a = m[i]; val b = m[i + 1]; val x = (b[0] - a[0]) * 0.14; val y = (b[1] - a[1]) * 0.14; val k = r[i] / len(x, y)
                rings.append("M${f(a[0] - x + y * k)} ${f(a[1] - y - x * k)}L${f(a[0] + x + y * k)} ${f(a[1] + y - x * k)}L${f(a[0] + x - y * k)} ${f(a[1] + y + x * k)}L${f(a[0] - x - y * k)} ${f(a[1] - y + x * k)}Z")
                i += 2
                continue
            }
            val a = m[i]; val b = m[i + 1]; val x = b[0] - a[0]; val y = b[1] - a[1]; val k = r[i] / len(x, y)
            rings.append("M${f(a[0] + y * k)} ${f(a[1] - x * k)}L${f(b[0] + y * k)} ${f(b[1] - x * k)}L${f(b[0] - y * k)} ${f(b[1] + x * k)}L${f(a[0] - y * k)} ${f(a[1] + x * k)}Z")
            i += 3
        }
        val tipAt = if (soft) n - 5 else if (fl != 0.0) n - 4 - Math.round(2 * fl).toInt() else n - 4
        val front = cut(6, n + 1)
        if (fl == 0.0) return Tail(cut(0, n + 1) + flip, front, rings.toString(), cut(tipAt, n + 1), fin = fin)
        fun ptS(q: DoubleArray) = f(q[0]) + " " + f(q[1])
        fun dir(i: Int): DoubleArray { val a = m[max(0, i - 1)]; val b = m[min(n, i + 1)]; val l = len(b[0] - a[0], b[1] - a[1]); return pt((b[0] - a[0]) / l, (b[1] - a[1]) / l) }
        fun side(i: Int, k: Double): DoubleArray { val u = dir(i); return pt(m[i][0] + u[1] * k * r[i], m[i][1] - u[0] * k * r[i]) }
        val down = if (dir(n shr 1)[0] > 0) -1 else 1
        // a lock: a leaf of fur from the edge, laid back toward the tip and out; the brush's end drawn out to a point
        val locks = StringBuilder(); val tipLocks = StringBuilder()
        for ((i, s, kk) in if (soft) listOf(Triple(9, -down, 0.9), Triple(13, -down, 0.8), Triple(11, down, 0.7), Triple(n - 1, 1, 0.9), Triple(n - 1, -1, 0.9), Triple(n, 0, 1.2)) else listOf(Triple(5, -down, 0.8), Triple(8, -down, 1.0), Triple(11, -down, 0.9), Triple(14, -down, 0.85), Triple(7, down, 0.7), Triple(12, down, 0.75),
                Triple(n - 1, 1, 0.8), Triple(n - 1, -1, 0.8), Triple(n, 0, 1.0))) {
            val u = dir(i); val R = r[i]; val L = (0.45 + 0.6 * R) * fl * kk; val o = if (s != 0) side(i, 0.9 * s) else m[n]
            fun at(a: Double, b: Double) = pt(o[0] + u[0] * a + u[1] * s * b, o[1] + u[1] * a - u[0] * s * b)
            val d = if (s != 0) "M${ptS(at(-L * 0.8, -R * 0.35))}Q${ptS(at(L * 0.3, L * 0.45))} ${ptS(at(L * 1.25, L * 0.42))}Q${ptS(at(L * 0.6, -R * 0.1))} ${ptS(at(L * 0.4, -R * 0.45))}Z"
                else "M${ptS(side(n, 0.95))}Q${ptS(pt(o[0] + u[0] * R * 1.2 + u[1] * R * 0.5, o[1] + u[1] * R * 1.2 - u[0] * R * 0.5))} ${ptS(pt(o[0] + u[0] * (R + L * 1.3), o[1] + u[1] * (R + L * 1.3)))}" +
                    "Q${ptS(pt(o[0] + u[0] * R * 1.2 - u[1] * R * 0.5, o[1] + u[1] * R * 1.2 + u[0] * R * 0.5))} ${ptS(side(n, -0.95))}Z"
            if (i > tipAt) tipLocks.append(d)
            locks.append(d)
        }
        // and its shaded side, under the light from above: a crescent along the lower edge
        val under = m.indices.map { side(it, 0.55 * down) }
        val edge = cut(0, n + 1)
        return Tail(edge + locks, front, rings.toString(), cut(tipAt, n + 1) + tipLocks, limb(under, r.map { it * 0.45 }), listOf(m[tipAt - 2], m[n]), edge, locks.toString(), fin,
            limb(m.indices.map { side(it, -0.5 * down) }, r.map { it * 0.5 })) // a brush's top: a band along its upper side (a skunk's white)
    }

    // ---- a skin's marks, drawn on the old low body (Skins.js), laid onto this one (CatMoves.js layOut, markD) ----
    private val hill = List(41) { i ->
        fun bez(a: Double, b: Double, c: Double, d: Double, t: Double) = a * Math.pow(1 - t, 3.0) + 3 * b * t * Math.pow(1 - t, 2.0) + 3 * c * t * t * (1 - t) + d * Math.pow(t, 3.0)
        val t = (i % 20) / 20.0
        if (i < 20) pt(bez(5.5, 5.0, 8.5, 15.5, t), bez(15.8, 11.0, 6.4, 6.0, t)) else if (i < 40) pt(bez(15.5, 22.5, 27.6, 27.6, t), bez(6.0, 5.6, 9.0, 13.3, t)) else pt(27.6, 13.3)
    }

    // [u, v, h]: how far along the old back, how deep, how high above it
    private fun onHill(x: Double, y: Double): DoubleArray {
        var i = 3
        while (i < 39 && hill[i + 1][0] < x) i++
        val a = hill[i]; val b = hill[i + 1]
        val top = min(14.0, a[1] + (b[1] - a[1]) * max(-1.0, min(1.0, (x - a[0]) / (b[0] - a[0]))))
        return doubleArrayOf((x - 5.5) / 22.1, if (y < top) 0.0 else (y - top) / (15.8 - top), max(0.0, top - y))
    }

    // an SVG arc as cubics: [[c1, c2, end], ..]
    private fun arcs(x0: Double, y0: Double, rx0: Double, ry0: Double, rot: Double, big: Double, sweep: Double, x: Double, y: Double): List<List<DoubleArray>> {
        val fr = rad(rot); val cf = cos(fr); val sf = sin(fr); val dx = (x0 - x) / 2; val dy = (y0 - y) / 2
        val a = cf * dx + sf * dy; val b = cf * dy - sf * dx
        val g = max(1.0, sqrt(a * a / (rx0 * rx0) + b * b / (ry0 * ry0)))
        val rx = rx0 * g; val ry = ry0 * g
        val q = rx * rx * b * b + ry * ry * a * a
        val m = sqrt(max(0.0, (rx * rx * ry * ry - q) / (if (q == 0.0) 1.0 else q))) * (if (big == sweep) -1 else 1)
        val u = m * rx * b / ry; val v = -m * ry * a / rx
        val cx = cf * u - sf * v + (x0 + x) / 2; val cy = sf * u + cf * v + (y0 + y) / 2
        val t0 = atan2((b - v) / ry, (a - u) / rx)
        var dt = atan2((-b - v) / ry, (-a - u) / rx) - t0
        if (sweep != 0.0 && dt < 0) dt += 2 * PI
        if (sweep == 0.0 && dt > 0) dt -= 2 * PI
        val n = max(1, ceil(abs(dt) / 1.6).toInt()); val s = dt / n; val k = 4.0 / 3 * tan(s / 4)
        fun at(p: Double, r: Double) = pt(cx + cf * rx * p - sf * ry * r, cy + sf * rx * p + cf * ry * r)
        return List(n) { i ->
            val c0 = cos(t0 + i * s); val s0 = sin(t0 + i * s); val c1 = cos(t0 + (i + 1) * s); val s1 = sin(t0 + (i + 1) * s)
            listOf(at(c0 - k * s0, s0 + k * c0), at(c1 + k * s1, s1 - k * c1), at(c1, s1))
        }
    }

    // a path (absolute commands) as pieces of cubics: start, then c1, c2, end, c1, ..; z: closed
    class Piece(val p: ArrayList<DoubleArray>, var z: Boolean = false)
    private val token = Regex("[A-Z]|-?\\d*\\.?\\d+(?:e-?\\d+)?")

    private fun piecesOf(d: String): List<Piece> {
        val out = ArrayList<Piece>()
        val t = token.findAll(d).map { it.value }.toList()
        var i = 0
        var cmd = ""
        var p: Piece? = null
        var x = 0.0; var y = 0.0; var qx = 0.0; var qy = 0.0
        fun num() = t[i++].toDouble()
        fun curve(a: DoubleArray, b: DoubleArray, e: DoubleArray) { p!!.p.add(a); p!!.p.add(b); p!!.p.add(e); x = e[0]; y = e[1] }
        // long straight edges get points in between, or they would cut across a curved back
        fun line(a: Double, b: Double) {
            val n = ceil(hypot(a - x, b - y) / 3 - 1e-9).toInt().let { if (it == 0) 1 else it }
            val sx = x; val sy = y
            fun at(j: Double) = pt(sx + (a - sx) * j / n, sy + (b - sy) * j / n)
            for (k in 0 until n) curve(at(k + 1.0 / 3), at(k + 2.0 / 3), at(k + 1.0))
        }
        fun quad(a: Double, b: Double, e: Double, f: Double) { val s = pt(x, y); qx = a; qy = b; curve(mixP(s, pt(a, b), 2.0 / 3), mixP(pt(e, f), pt(a, b), 2.0 / 3), pt(e, f)) }
        while (i < t.size) {
            if (t[i][0] in 'A'..'Z') cmd = t[i++]
            if (cmd == "Z") {
                val pp = p!!
                line(pp.p[0][0], pp.p[0][1])
                pp.z = true
                continue
            }
            if (cmd == "M") { x = num(); y = num(); val np = Piece(arrayListOf(pt(x, y))); p = np; out.add(np); cmd = "L"; continue }
            val wx = x; val wy = y
            when (cmd) {
                "L" -> { val a = num(); line(a, num()) }
                "H" -> line(num(), y)
                "V" -> line(x, num())
                "C" -> { val a = pt(num(), num()); val b = pt(num(), num()); curve(a, b, pt(num(), num())) }
                "Q" -> { val a = num(); val b = num(); val e = num(); quad(a, b, e, num()) }
                "T" -> { val e = num(); quad(2 * x - qx, 2 * y - qy, e, num()) }
                "A" -> { val v = DoubleArray(7) { num() }; for (c in arcs(wx, wy, v[0], v[1], v[2], v[3], v[4], v[5], v[6])) curve(c[0], c[1], c[2]) }
                else -> throw IllegalArgumentException("path command $cmd")
            }
        }
        return out
    }

    // caches, not leaks: dropped whole when they grow (a long session draws many)
    private val parsed = HashMap<String, List<Piece>>()
    private val turned = HashMap<String, String>()
    private val laid = HashMap<String, List<Laid>>()
    private fun <V> HashMap<String, V>.keep(k: String, make: () -> V): V = synchronized(this) { get(k) } ?: make().also { synchronized(this) { if (size > 3000) clear(); put(k, it) } }
    fun pieces(d: String): List<Piece> = parsed.keep(d) { piecesOf(d) }

    // a mark's piece, laid out: c, the [u, v, h] its points are turned and moved to whole (then p are offsets), or null (then p are [u, v, h])
    class Laid(val z: Boolean, val c: DoubleArray?, val p: List<DoubleArray>, val up: Boolean = false, val sling: DoubleArray? = null, val floor: Boolean = false)

    // low: past 10 a uv mark goes on down below the belly (rain under a cloud), up to 30. low without uv: it floats, tied to the back
    // at its first point and never turned with it (balloons on a string). A weapon on the back has two more bare points after that one, its middle
    // and one further along it: as the cat sits down it comes to lie along the back, its middle on the strap. Tied at y 30, a thing lies on the floor: 30 is the floor in every pose
    private const val slingU = 0.56; private const val slingOff = 0.9; private const val slingLean = 0.28 // sitting: where on the back its middle lies, how far off it, how much steeper than the back
    fun layOut(d: String, uv: Boolean, low: Boolean = false): List<Laid> = laid.keep((if (uv) if (low) "uvlow" else "uv" else if (low) "low" else "") + d) {
        if (uv) pieces(d).map { s -> Laid(s.z, null, s.p.map { doubleArrayOf(it[0] / 20, max(0.0, min(if (low) 3.0 else 1.05, it[1] / 10)), max(0.0, -it[1])) }) }
        else if (low) { val all = pieces(d); val (x, y) = all[0].p[0]; val sl = all.size > 2 && all[1].p.size == 1 && all[2].p.size == 1
            val sling = if (sl) { val a = all[1].p[0]; val b = all[2].p[0]; doubleArrayOf(a[0] - x, a[1] - y, atan2(b[1] - a[1], b[0] - a[0])) } else null
            all.drop(if (sl) 3 else 0).map { s -> Laid(s.z, onHill(x, if (y == 30.0) 6.0 else y), s.p.map { pt(it[0] - x, it[1] - y) }, up = true, sling = sling, floor = y == 30.0) } }
        else {
            val all = pieces(d)
            val px = all.flatMap { s -> s.p.map { it[0] } }
            val py = all.flatMap { s -> s.p.map { it[1] } }
            // what stands off the back (wings, packs, a shell) is stiff: all of it turns as one; spines grow from the back and follow it
            val up = py.minOrNull() ?: Double.POSITIVE_INFINITY // JS: Math.min() of nothing
            val stiff = py.isNotEmpty() && (up < 3.3 || up < 5.5 && py[0] < 6.1) && py.max() < 10.5 && px.min() + px.max() > 23.8
            all.map { s ->
                if (stiff) Laid(s.z, onHill(18.0, 6.0), s.p.map { pt(it[0] - 18, it[1] - 6) })
                else {
                    val xs = s.p.map { it[0] }; val ys = s.p.map { it[1] }
                    val x0 = xs.min(); val x1 = xs.max(); val y0 = ys.min(); val y1 = ys.max()
                    val tiny = x1 - x0 < 3.4 && y1 - y0 < 3.4
                    val stripe = tiny && !s.z && y0 >= 5.5 && onHill(xs[0], ys[0])[1] < 0.1
                    val small = tiny && !stripe
                    val mx = (x0 + x1) / 2; val my = (y0 + y1) / 2
                    if (small) Laid(s.z, onHill(mx, my), s.p.map { pt(it[0] - mx, it[1] - my) })
                    else Laid(s.z, null, s.p.map { val q = onHill(it[0], it[1]); if (stripe) doubleArrayOf(q[0], q[1] * 1.4, q[2]) else q })
                }
            }
        }
    }

    // a mark hangs over the haunch, unless it is the belly's own
    fun underHaunch(d: String): Boolean {
        val y = pieces(d).flatMap { s -> s.p.map { it[1] } }
        return y.isNotEmpty() && y.min() > 9 && y.max() > 15
    }

    private fun cubics(out: StringBuilder, p: List<DoubleArray>, z: Boolean) {
        out.append("M${f(p[0][0])} ${f(p[0][1])}")
        var i = 1
        while (i < p.size) {
            out.append("C${f(p[i][0])} ${f(p[i][1])} ${f(p[i + 1][0])} ${f(p[i + 1][1])} ${f(p[i + 2][0])} ${f(p[i + 2][1])}")
            i += 3
        }
        if (z) out.append("Z")
    }

    // a body mark in this pose; w: the width it is stroked, 0 for none; uv: drawn on the new body itself
    fun markD(d: String, c: Trunk, w: Double, uv: Boolean, below: Boolean = false): String = per(c, listOf("mark", d, w, uv, below)) { markOf(d, c, w, uv, below) }
    private fun markOf(d: String, c: Trunk, w: Double, uv: Boolean, below: Boolean): String {
        val rump = pt(max(c.t[5][0], c.b[5][0]) + 0.1, (c.t[5][1] + c.b[5][1]) / 2); val top = listOf(rump, c.b[5]); val low = listOf(rump, c.t[5]) // trunkD's rump
        fun at(q: DoubleArray): DoubleArray {
            val t = along(c.t, q[0], top); val e = along(c.b, q[0], low)
            if (q[2] <= 0.25) return mixP(t, e, max(q[1], 0.45 * w / len(e[0] - t[0], e[1] - t[1])))
            val a = along(c.t, q[0] + 0.02, top)
            val x = a[0] - t[0]; val y = a[1] - t[1]; val k = len(x, y)
            val nx = y / k; val ny = -x / k - 1; val m = len(nx, ny) // off the back, half way to straight up
            return pt(t[0] + nx / m * q[2], t[1] + ny / m * q[2])
        }
        val out = StringBuilder()
        for (s in layOut(d, uv, below)) {
            val cc = s.c
            val p = if (cc != null) {
                val o = if (s.floor) pt(at(cc)[0], c.floor) else at(cc); val a = along(c.t, cc[0] - 0.05); val b = along(c.t, cc[0] + 0.05)
                val x = if (s.up) 1.0 else b[0] - a[0]; val y = if (s.up) 0.0 else b[1] - a[1]; val k = len(x, y) / 0.9
                val back = if (s.up && !s.floor) 0.2 * c.sit else 0.0 // sitting, what floats leans a little back, clear of the head
                val w3 = s.sling
                if (w3 == null) s.p.map { q -> pt(o[0] + (q[0] * x - q[1] * y) / k - back * min(0.0, q[1]), o[1] + (q[0] * y + q[1] * x) / k) }
                else { // from where it is carried standing to along the back, sitting
                    val (mx, my, a0) = w3; val e = along(c.t, slingU - 0.14); val f = along(c.t, slingU + 0.14); val g = atan2(f[1] - e[1], f[0] - e[0])
                    val r = (g + slingLean - a0) * c.sit; val cr = cos(r) * 0.9; val sr = sin(r) * 0.9
                    val m = mixP(pt(o[0] + mx * 0.9, o[1] + my * 0.9), pt((e[0] + f[0]) / 2 + sin(g) * slingOff, (e[1] + f[1]) / 2 - cos(g) * slingOff), c.sit)
                    s.p.map { q -> pt(m[0] + (q[0] - mx) * cr - (q[1] - my) * sr, m[1] + (q[0] - mx) * sr + (q[1] - my) * cr) }
                }
            } else s.p.map { at(it) }
            if (below && p.all { it[1] >= c.floor }) continue // what falls below the belly and has no room (lying) is not there
            cubics(out, p.map { pt(it[0], min(it[1], c.floor)) }, s.z) // nothing worn or grown goes under the floor
        }
        return out.toString()
    }

    // ---- the head: 13 x 13 of its own pixels, worn at the plan's headK ----
    fun headAt(c: Trunk): DoubleArray {
        val up = max(c.sf, if (folds(c.plan)) 0.0 else c.sit) // bedded down, its neck holds its head up as a cat's sat up
        val S = shapes[c.plan.shape]
        if (S != null) { // a build's own trunk carries its head where it says
            val p = mixP(S.head[0], S.head[1], c.sf)
            return pt(p[0] + (S.head[2][0] - S.head[0][0]) * c.sit, p[1] + (S.head[2][1] - S.head[0][1]) * c.sit + c.floor - 16)
        }
        return pt(1.3 - 0.4 * c.sf + 1.6 * c.sit + 0.4 * c.plan.drop * up, 4.4 + (c.floor - 16) * (1 - c.sf) - 1.3 * c.sf - 4.6 * c.sit - legLift(c.plan) * up - c.plan.rear * c.sit + c.plan.drop * up + c.plan.low * c.sit - c.held)
    }
    // a stub tail's pompom: on the rump, tucked into the haunch sitting
    fun stubAt(c: Trunk): DoubleArray = mixP(pt(c.t[5][0] + 0.6, c.t[5][1] + 1.2), pt(c.t[5][0] - 0.9, c.t[5][1] - 0.6), c.sit)
    const val skull = "M3 4.1C4.1 3.1 5.3 2.8 6.6 2.8C8 2.8 9.3 3.2 10.1 4.2C11 5.2 11.6 6.6 11.5 8C11.4 9 10.9 9.7 10.2 10.2C9.7 10.7 9 10.9 8.3 11.1C7.4 11.7 6.4 12 5.3 11.95C4 11.9 3 11.3 2.5 10.4C1.8 9.6 1.4 8.6 1.5 7.4C1.6 6 2.2 4.8 3 4.1Z"
    // its outline without the crown between the ears (a pale coat's edge: its ends go under the ears, no dash left between them)
    const val skullRim = "M10.1 4.2C11 5.2 11.6 6.6 11.5 8C11.4 9 10.9 9.7 10.2 10.2C9.7 10.7 9 10.9 8.3 11.1C7.4 11.7 6.4 12 5.3 11.95C4 11.9 3 11.3 2.5 10.4C1.8 9.6 1.4 8.6 1.5 7.4C1.6 6 2.2 4.8 3 4.1"
    // cheek pouches (a plan's pouch, k): the skull's outline swollen round at the lower cheeks, in front and under the jaw;
    // the skull, its edge, the shade under the cheek and what is worn round the neck go through it (before snoutD)
    fun pouchD(d: String, k: Double): String {
        if (k == 0.0) return d
        return turned.keep("pouch$k$d") {
            mapD(d) { p ->
                val x = p[0] - 6.5; val y = p[1] - 7.4; val l = len(x, y); val near = hypot(p[0] - 7.6, p[1] - 11.6); val far = hypot(p[0] - 2.3, p[1] - 10.2)
                val g = k * (1.1 * exp(-near * near / 3.4) + 1.2 * exp(-far * far / 3.0))
                pt(p[0] + x / l * g, p[1] + y / l * g)
            }
        }
    }
    // only its face's edge, from the jaw round the front to the brow (a build with its own trunk: the rest of it is inside the body)
    const val faceRim = "M2.5 10.4C1.8 9.6 1.4 8.6 1.5 7.4C1.6 6 2.2 4.8 3 4.1"
    // a plan's own head (skull), drawn as the cat's is (snoutD carries its lower front forward): d, its outline; rim, its
    // face's edge (faceRim); neck, where the trunk's outline meets it (neckOf); hat, how far forward and up a hat sits on it (eyesOn). CatMoves.js skulls
    class Skull(val d: String, val rim: String, val neck: List<DoubleArray>? = null, val hat: DoubleArray? = null, val bare: Boolean = false, val lie: String? = null)
    val skulls = mapOf(
        // a capybara's: a long deep block, flat on top from the brow back into its back, its front square and blunt
        "block" to Skull("M-0.2 3.1C3 2.9 8 2.8 10.9 2.9C11.9 3 12.3 3.8 12.3 5L12.2 8.6C12.1 10.4 11.2 11.6 9.4 12C7.4 12.4 4.6 12.5 2.8 12.3C2 12.2 1.6 11.6 1.7 10.8L1.7 9.4C1.2 8.2 -1 7.6 -1 6.6L-1 4.2C-1 3.5 -0.7 3.1 -0.2 3.1Z", "M1.7 10.8L1.7 9.4C1.2 8.2 -1 7.6 -1 6.6L-1 4.2C-1 3.5 -0.7 3.1 -0.2 3.1", listOf(pt(11.6, 3.4), pt(3.2, 12.3)), hat = pt(-1.8, -0.7)),
        // a squirrel's: a small wedge, the brow sloping down to a short blunt nose, the crown round behind
        "wedge" to Skull("M2.2 6.2C3.2 4.4 5 3.2 7.2 3.1C9.4 3 11 4.4 11.2 6.6C11.4 8.8 10.2 10.6 8.2 11.2C6.6 11.7 4.6 11.6 3.4 10.9C2.2 10.2 1.4 9.2 1.3 8.2C1.2 7.4 1.6 6.8 2.2 6.2Z", "M3.4 10.9C2.2 10.2 1.4 9.2 1.3 8.2C1.2 7.4 1.6 6.8 2.2 6.2C3.2 4.4 5 3.2 7.2 3.1"),
        // a harbour seal's: a round dome with no ears, its back running on down into the neck; lying (lie, the same commands, skullAt),
        // its crown runs level back over the nape before it rounds down, so its back runs on off the head with no notch
        "seal" to Skull("M1.8 7C2 4.6 4.2 3 7 3C8.3 3 9.4 3.35 10.25 3.975C11.1 4.6 11.7 5.5 12 6.6C12.2 7.6 12.4 8.6 12.6 9.6C11.6 11.4 9.6 12.2 7.4 12.2C5.4 12.2 3.6 11.8 2.6 10.8C1.8 10 1.6 8.4 1.8 7Z", "M2.6 10.8C1.8 10 1.6 8.4 1.8 7C2 4.6 4.2 3 7 3", listOf(pt(10.2, 4.1), pt(4.6, 12.2)), lie = "M1.8 7C2 4.6 4.2 3 7 3C9.4 3 10.6 3 11.4 3.15C12.8 3.45 13.8 4.6 14.1 6.2C14.4 7.6 13.4 9 12.6 9.6C11.6 11.4 9.6 12.2 7.4 12.2C5.4 12.2 3.6 11.8 2.6 10.8C1.8 10 1.6 8.4 1.8 7Z"),
        // a horse's, in profile: a long wedge angled down from the poll to a blunt muzzle, the jaw round under a deep cheek, a notch at the throat
        "horse" to Skull("M9.4 1.6C10.6 1.6 11.3 2.4 11.2 3.6C11.1 4.8 10.9 6 10.6 7.2L10.2 7.6C10.2 8.8 9.6 10.4 8.4 11.2C7.4 11.8 6.2 11.9 5.6 11.8C4.6 11.8 3.8 11.8 3.2 11.7C2.3 11.6 1.6 11 1.6 10.2L1.6 8.8C1.8 7.6 2.5 6.4 3.3 5.6C4.6 4.2 6.2 3 7.4 2.2C8 1.8 8.7 1.6 9.4 1.6Z", "M10.2 7.6C10.2 8.8 9.6 10.4 8.4 11.2C7.4 11.8 6.2 11.9 5.6 11.8C4.6 11.8 3.8 11.8 3.2 11.7C2.3 11.6 1.6 11 1.6 10.2L1.6 8.8C1.8 7.6 2.5 6.4 3.3 5.6C4.6 4.2 6.2 3 7.4 2.2", listOf(pt(10.8, 3.2), pt(10.4, 7.6)), bare = true),
        // an eagle's (a griffin's): a round crown, its hackles laid back in points down the nape into the neck and chest
        "eagle" to Skull("M2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9L12.6 4.6L11.5 5.4L13.4 6.4L12 7.1L13.6 8.4L12.1 8.9L13.2 10.4L11.6 10.6L12.2 12.2L10.4 11.8L10.2 12.9L8.6 12C7.4 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9Z", "M8.6 12C7.4 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9L12.6 4.6L11.5 5.4L13.4 6.4L12 7.1L13.6 8.4L12.1 8.9L13.2 10.4L11.6 10.6L12.2 12.2L10.4 11.8L10.2 12.9L8.6 12", listOf(pt(10.8, 4.4), pt(8.6, 12.4)), bare = true),
        // a bird's (a firebird's): a small round head, the eagle's without its hackles, on a slim neck
        "bird" to Skull("M2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9C11.8 5 12.2 6.6 12 8.2C11.8 9.8 10.8 11.4 9.2 12C7.8 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9Z", "M9.2 12C7.8 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9C11.3 4.4 11.6 4.9 11.8 5.5", listOf(pt(11.2, 5.2), pt(8.2, 12.3)), bare = true),
        // a badger's (a honey badger's), in profile: a long low wedge, the crown flat from the nape, the brow sloping down to a long snout
        "mustelid" to Skull("M12 5.2C11.6 4.2 10.6 3.7 9.2 3.6C7.6 3.5 6.2 3.8 5.2 4.4C4.2 5 3.2 6 2.4 7.1C1.8 7.9 1.5 8.5 1.6 9C1.7 9.6 2.3 9.9 3 10.1C4.4 10.6 6 11 7.6 11.1C9 11.2 10.3 10.9 11.1 10.2C11.9 9.4 12.3 8.2 12.3 7C12.3 6.3 12.2 5.7 12 5.2Z",
            "M7.6 11.1C6 11 4.4 10.6 3 10.1C2.3 9.9 1.7 9.6 1.6 9C1.5 8.5 1.8 7.9 2.4 7.1C3.2 6 4.2 5 5.2 4.4C6.2 3.8 7.6 3.5 9.2 3.6", listOf(pt(11.6, 4.4), pt(10.2, 10.6)), pt(1.0, 0.2)),
        // a koi's: no head piece of its own, the body runs on round its blunt snout (its neck: the top and the foot of the snout), its face on the front of the body
        "koi" to Skull("M0 0", "M0 0", listOf(pt(3.0, 5.8), pt(2.6, 10.4)), bare = true),
        // a wyrm's, in profile: a dragon's flat skull, its brow low over the eye, two long thin horns swept straight back, a deep snout over
        // a lower jaw, the mouth's corner a notch between them; a halo sits over its crown (hat)
        "wyrm" to Skull("M2 8C3.6 7.2 5.6 6.2 7 5.6C7.6 5 8.4 4.8 9.4 4.8L10.2 4.6C11.6 3.4 13.2 2.6 15.4 2.2C13.6 3.2 12.4 4 11.4 4.8L11.8 5C13.2 4.6 14.8 4.4 16.6 4.6C15 5.2 13.6 5.8 12.4 6.2C12.6 7.6 12.4 9 11.8 10C10.8 11.4 9.4 12 7.6 12.2C5.4 12.4 3.2 12.2 2 11.6C1.4 11.2 1.4 10.6 1.8 10.2L2.6 9.9L1.5 9.5C1.2 9 1.4 8.4 2 8Z",
            "M11.8 10C10.8 11.4 9.4 12 7.6 12.2C5.4 12.4 3.2 12.2 2 11.6C1.4 11.2 1.4 10.6 1.8 10.2L2.6 9.9L1.5 9.5C1.2 9 1.4 8.4 2 8C3.6 7.2 5.6 6.2 7 5.6C7.6 5 8.4 4.8 9.4 4.8L10.2 4.6C11.6 3.4 13.2 2.6 15.4 2.2C13.6 3.2 12.4 4 11.4 4.8L11.8 5C13.2 4.6 14.8 4.4 16.6 4.6C15 5.2 13.6 5.8 12.4 6.2", listOf(pt(12.4, 6.4), pt(10.4, 11.2)), pt(1.9, 2.6), bare = true)
    )
    // where a wyrm's tail runs on out of its rump: the fur over the trunk's end, inside both outlines, so no seam shows (CatMoves.js seamD)
    fun seamD(c: Trunk): String { val a = c.t[5]; val b = c.b[5]; return ell(a[0] - 0.6, (a[1] + b[1]) / 2, 1.6, max(0.1, (b[1] - a[1]) / 2 - 0.3)) }
    fun skullOf(p: Plan) = skulls[p.skull]?.d ?: skull
    // the skull for a pose: a skull's lying outline (lie) blended in number by number by how far it lies, k (0 up, 1 lying)
    private val pathNum = Regex("-?\\d*\\.?\\d+")
    fun skullAt(p: Plan, k: Double): String {
        val s = skulls[p.skull]; val lie = s?.lie
        if (s == null || lie == null || k <= 0) return skullOf(p)
        if (k >= 1) return lie
        val b = pathNum.findAll(lie).map { it.value.toDouble() }.toList(); var i = 0
        return pathNum.replace(s.d) { val a = it.value.toDouble(); f(a + (b[i++] - a) * k) }
    }
    fun faceRimOf(p: Plan) = skulls[p.skull]?.rim ?: faceRim
    // what is worn over the eyes (glasses) moved with a plan's eyes (eyeX, eyeY, eyeGap); a collar under them stays, and a hat
    // (a mark wholly above y 6) goes where its head's own skull sets it (Skull.hat), its brim over the snout
    fun eyesOn(d: String, p: Plan): String {
        val hat = skulls[p.skull]?.hat
        if (p.eyeX == 0.0 && p.eyeY == 0.0 && p.eyeGap == 0.0 && hat == null) return d
        if (hat != null && pieces(d).all { s -> s.p.all { it[1] < 6.0 } }) return mapD(d) { q -> pt(q[0] + hat[0], q[1] + hat[1]) }
        fun sm(x0: Double): Double { val x = max(0.0, min(1.0, x0)); return x * x * (3 - 2 * x) }
        return mapD(d) { q -> val w = sm((q[1] - 3.6) / 1.4) * sm((10 - q[1]) / 1.2); pt(q[0] + w * (p.eyeX + if (q[0] < 6.2) -p.eyeGap else p.eyeGap), q[1] + w * p.eyeY) }
    }
    // whiskers, fanned from the muzzle; a plan's whiskerLen draws each that much of its length from its root
    const val whiskers = "M3 9.3Q1.2 8.4 -0.9 8.5M2.9 9.8Q1 9.7 -0.8 10.4M7.3 9.3Q9.3 8.3 11.6 8.3M7.3 9.8Q9.3 9.6 11.5 10.2"
    fun whiskersD(k: Double): String {
        if (k == 1.0) return whiskers
        fun at(r: DoubleArray, p: DoubleArray) = "${f(r[0] + (p[0] - r[0]) * k)} ${f(r[1] + (p[1] - r[1]) * k)}"
        return listOf(pts(3.0, 9.3, 1.2, 8.4, -0.9, 8.5), pts(2.9, 9.8, 1.0, 9.7, -0.8, 10.4), pts(7.3, 9.3, 9.3, 8.3, 11.6, 8.3), pts(7.3, 9.8, 9.3, 9.6, 11.5, 10.2))
            .joinToString("") { (r, q, e) -> "M${n(r[0])} ${n(r[1])}Q${at(r, q)} ${at(r, e)}" }
    }
    const val cheek = "M10.6 4.8C11.2 5.7 11.6 6.8 11.5 8C11.4 9 10.9 9.7 10.2 10.2C9.7 10.7 9 10.9 8.3 11.1C7.4 11.7 6.4 12 5.3 11.95C7.5 11.5 9.2 10.6 9.9 9.1C10.6 7.7 10.8 6.3 10.6 4.8Z"
    const val brow = "M3.6 3.9C4.6 3.2 5.6 3 6.6 3C7.6 3 8.6 3.2 9.4 3.8C8.4 3.7 7.5 3.8 6.5 3.9C5.5 3.9 4.5 3.8 3.6 3.9Z"
    const val muzzle = "M5 8.9C5.9 8.3 7.3 8.6 7.4 9.7C7.45 10.5 6.9 10.9 6.3 11C6.1 11.5 5.6 11.75 5 11.75C4.3 11.75 3.8 11.5 3.7 11C3 10.9 2.5 10.4 2.6 9.7C2.7 8.6 4.1 8.3 5 8.9Z"

    // the face turned three-quarters: its features lie on a ball (the skull) that turns yaw degrees, the muzzle forward of it
    private val STIFF = Regex("^M(-?[\\d.]+) (-?[\\d.]+)M")
    fun yawD(d: String, yaw: Double): String {
        val k = Math.round(yaw)
        if (k == 0L || d.isEmpty() || d == NONE) return d
        return turned.keep("$k$d") {
            val a = rad(k.toDouble()); val cx = 6.5; val cy = 7.2; val R = 5.4
            val f = { p: DoubleArray ->
                val ry = max(-1.0, min(1.0, (p[1] - cy) / R)); val r = R * sqrt(1 - ry * ry); val dx = p[0] - cx
                val u = if (r > 0.01) max(-1.0, min(1.0, dx / r)) else 0.0
                val t = max(-PI / 2, min(PI / 2, asin(u) - a))
                val nose = 1.1 * exp(-dx * dx / 5 - (p[1] - 9.8) * (p[1] - 9.8) / 2.6)
                pt(cx + r * sin(t) + (dx - r * u) - nose * sin(a), p[1])
            }
            val tie = STIFF.find(d)?.let { pt(it.groupValues[1].toDouble(), it.groupValues[2].toDouble()) } // a stiff thing (a dial, a medal): a lone point first, and all of it moves as that point does
            if (tie == null) mapD(d, f) else { val by = f(tie)[0] - tie[0]; mapD(d) { p -> pt(p[0] + by, p[1]) } }
        }
    }

    // a snout (a plan's head.muzzle, m): the face below the eyes drawn forward and down into a muzzle, its jaw slimmer;
    // the skull, cheek, nose, mouth and the head's marks go through it, before yawD
    fun snoutD(d: String, m: Double): String {
        if (m == 0.0 || d.isEmpty() || d == NONE) return d
        return turned.keep("snout$m$d") {
            fun s(v: Double): Double { val x = max(0.0, min(1.0, v)); return x * x * (3 - 2 * x) }
            mapD(d) { p ->
                val g = s((10 - p[0]) / 6.5) * s((p[1] - 6.9) / 2.4)
                pt(p[0] - 3.4 * m * g, p[1] + m * g * (0.55 - 0.42 * max(0.0, p[1] - 9.3)))
            }
        }
    }
    // a nose on a snout (m) and the mouth under it (d, either; nose, the nose they go by): carried whole (the mouth drawn in
    // narrower), not warped wide and flat by snoutD, to where the face's old turn (yaw) puts the nose, and for a long snout
    // on to its tip (1.8 - 3.4 m) so no bare snout runs on in front of it. A cat's (m 0) turns with its face, as before
    fun tipD(d: String, nose: String, m: Double, yaw: Double): String {
        if (m == 0.0) return yawD(d, yaw)
        return turned.keep("tip$m|${Math.round(yaw)}|$nose|$d") {
            val ps = pieces(nose).flatMap { it.p }
            val x0 = ps.minOf { it[0] }; val x1 = ps.maxOf { it[0] }; val cx = (x0 + x1) / 2; val cy = (ps.minOf { it[1] } + ps.maxOf { it[1] }) / 2
            val t = Regex("-?\\d*\\.?\\d+").findAll(yawD(snoutD("M$cx ${cy}L$cx $cy", m), yaw)).map { it.value.toDouble() }.toList()
            val w = min(1.0, m / 0.6)
            val tx = (1 - w) * t[0] + w * (1.8 - 3.4 * m + 0.15 + (x1 - x0) / 2)
            val k = if (d == nose) 1.0 else 1 - 0.5 * w // the mouth drawn in to the snout's narrow end
            mapD(d) { q -> pt(tx + (q[0] - cx) * k, q[1] + t[1] - cy) }
        }
    }
    // the nose and the mouth under it: a cat's, or a dog's broader nose leather on a longer line to the lip
    class Nose(val nose: String, val mouth: String)
    val noses = mapOf("cat" to Nose("M4.2 8.3Q5 8 5.8 8.3Q5.5 9 5 9.2Q4.5 9 4.2 8.3Z", "M5 9.2V9.7M5 9.7Q4.5 10.4 3.7 10.1M5 9.7Q5.5 10.4 6.4 10.1"),
        "dog" to Nose("M3.8 8.15Q4.9 7.6 6.1 8.1Q6.3 8.8 5.6 9.3Q5 9.55 4.4 9.3Q3.7 8.9 3.8 8.15Z", "M5 9.5V10.1M5 10.1Q4.3 10.7 3.3 10.35M5 10.1Q5.6 10.7 6.5 10.4"),
        // a bear's pad, a koala's spoon, a rabbit's small nose, a hedgehog's button
        "bear" to Nose("M3.5 8Q5 7.3 6.5 8Q6.7 8.9 5.7 9.55Q5 9.85 4.3 9.55Q3.3 8.9 3.5 8Z", "M5 9.8V10.4M5 10.4Q4.2 11 3.3 10.6M5 10.4Q5.8 11 6.7 10.6"),
        "spoon" to Nose("M3.2 7.1Q5 6.2 6.8 7.1Q7.3 8.7 6.3 10Q5 10.8 3.7 10Q2.7 8.7 3.2 7.1Z", "M5 10.6V11M5 11Q4.4 11.5 3.7 11.2M5 11Q5.6 11.5 6.3 11.2"),
        "bunny" to Nose("M4.3 8.4Q5 8.1 5.7 8.4Q5.5 8.9 5 9.15Q4.5 8.9 4.3 8.4Z", "M5 9.15V9.7M5 9.7Q4.6 10.25 4 10M5 9.7Q5.4 10.25 6 10"),
        // a capybara's broad flat nose across the end of its blunt muzzle
        "capy" to Nose("M3 8.2Q5 7.7 7 8.2Q7.1 8.8 6.2 9Q5 9.15 3.8 9Q2.9 8.8 3 8.2Z", "M5 9.1V9.9M4.2 10.2H5.8"),
        // an axolotl's: no nose to speak of, a wide smile
        "smile" to Nose("M4.3 8.6Q4.5 8.4 4.7 8.6Q4.5 8.8 4.3 8.6ZM5.5 8.6Q5.7 8.4 5.9 8.6Q5.7 8.8 5.5 8.6Z", "M3.8 10.38Q5.74 10.86 7.74 10.02"),
        // a bird's hooked beak; a horse's two nostrils on the end of its long face; a dragon's flared slits over a long grin
        "beak" to Nose("M2.9 7.4Q5 6.7 7 7.5Q6.6 8.6 5.2 9.4Q3.6 10.3 2.4 11.4Q2.3 9.9 2.6 8.7Q2.6 7.9 2.9 7.4Z", "M3.2 10.4Q4.6 9.8 6.2 8.4"),
        // a horse's in profile: one nostril on the end of its muzzle over a short mouth
        "steed" to Nose("M3.8 8.6Q4.5 8.1 5 8.7Q4.4 9.1 3.8 8.6Z", "M3.6 10.4Q4.4 10.6 5.2 10.4"),
        // a griffin's: an eagle's beak, hooked down well out in front of its face
        "hook" to Nose("M6.4 7.6Q5 6.8 3.2 7.1Q0.8 7.5 -0.3 9.5Q-0.7 10.7 -0.1 11.5Q0.3 10.5 1 10.2Q3.4 9.8 5.5 9.8Q6.6 9.2 6.4 7.6Z", "M5.3 9.75Q3.6 9.6 1 10.2"),
        // a koi's: full lips at the front of its head, a barbel hung from each corner of the mouth
        "koi" to Nose("M1.6 7.6Q0.6 7.8 0.5 8.6Q0.6 9.4 1.5 9.5Q1.2 10.1 1.1 11.2Q1.5 10.4 1.9 10Q2.1 9.7 2.5 9.4Q2.8 10.2 3.4 10.8Q3.2 10 3.2 9.4Q3 8.6 2.6 8.4Q2.4 7.8 1.6 7.6Z", "M0.7 8.6Q1.5 8.5 2.3 8.7"),
        "horse" to Nose("M3.3 8.7Q3.8 8 4.4 8.6Q4.1 9.1 3.3 8.7ZM5.7 8.6Q6.3 8 6.8 8.7Q6 9.1 5.7 8.6Z", "M3.6 10.5Q5.1 11.2 6.6 10.5"),
        "snout" to Nose("M3.5 8.4Q4 7.7 4.8 8.2Q4.2 8.3 3.9 8.7ZM5.3 8.2Q6.1 7.7 6.6 8.4L6.2 8.7Q6 8.3 5.3 8.2Z", "M1.4 9.4Q2.6 10.2 5 10.3Q7.4 10.2 8.8 9.3M2.2 9.9L2.5 10.4M7.9 9.9L7.6 10.4"),
        "button" to Nose("M3.9 8.5Q3.9 7.75 4.85 7.75Q5.8 7.75 5.8 8.5Q5.8 9.3 4.85 9.3Q3.9 9.3 3.9 8.5Z", "M4.85 9.3V9.6M4.85 9.6Q4.4 9.95 3.9 9.8"))
    // a fox's eyes (a plan's head.slant, k): narrower, their outer corners turned up
    fun slantD(d: String, k: Double): String {
        if (k == 0.0 || d.isEmpty() || d == NONE) return d
        return turned.keep("slant$k$d") {
            mapD(d) { p ->
                val left = p[0] < 6.2; val cx = if (left) 4.3 else 8.1; val x = p[0] - cx; val y = (p[1] - 6.6) * (1 - 0.28 * k); val a = (if (left) 16 else -16) * k * PI / 180
                pt(cx + x * cos(a) - y * sin(a), 6.6 + x * sin(a) + y * cos(a))
            }
        }
    }
    fun slantEyes(e: Eyes, k: Double) = if (k == 0.0) e else Eyes(slantD(e.line, k), slantD(e.iris, k), slantD(e.pupil, k), slantD(e.shine, k))
    // and by a plan's head: slanted, each eye scaled about its middle (eyeK), a round pupil for a round eye
    fun planEyes(e0: Eyes, p: Plan): Eyes {
        var e = slantEyes(e0, p.slant)
        if (p.eyes == 1) { // a head in profile: only the near eye, every piece of the far one dropped (each starts right of x 6.2)
            fun near(d: String) = Regex("M[^M]*").findAll(d).map { it.value }.filter { Regex("^M\\s*(-?[\\d.]+)").find(it)!!.groupValues[1].toDouble() < 6.2 }.joinToString("").ifEmpty { NONE }
            val one = Eyes(near(e.line), near(e.iris), near(e.pupil), near(e.shine))
            // a wink of the far eye closes the near one: a wink that shows nothing would look missed
            e = if (e.line != NONE && one.line == NONE && one.iris != NONE) Eyes(slantD("M3.4 6.6Q4.3 7.5 5.2 6.6", p.slant)) else one
        }
        if (p.eyeK == 1.0 && p.eye != "round" && p.eyeX == 0.0 && p.eyeY == 0.0 && p.eyeGap == 0.0) return e
        val r = p.eye == "round"
        fun sc(d: String, rx: Double, ry: Double) = if (d == NONE) d else mapD(d) { q -> val cx = if (q[0] < 6.2) 4.3 else 8.1; pt(cx + (q[0] - cx) * p.eyeK * rx + p.eyeX + (if (cx < 6.2) -p.eyeGap else p.eyeGap), 6.6 + (q[1] - 6.6) * p.eyeK * ry + p.eyeY) }
        return Eyes(sc(e.line, 1.0, 1.0), sc(e.iris, 1.0, if (r) 1.05 else 1.0), sc(e.pupil, if (r) 1.5 else 1.0, if (r) 0.85 else 1.0), sc(e.shine, 1.0, 1.0))
    }

    // a path with every point moved by g
    fun mapD(d: String, g: (DoubleArray) -> DoubleArray): String {
        val out = StringBuilder()
        for (s in pieces(d)) cubics(out, s.p.map(g), s.z)
        return out.toString()
    }

    // a pointed ear with a bowed outer edge and a rounded tip, from the skins' three-cornered one; other ears as they are
    private val earShape = Regex("^M(\\S+) (\\S+)L(\\S+) (\\S+)L(\\S+) (\\S+)Z$")
    fun earD(d: String): String = turned.keep("ear$d") { earOf(d) }
    private fun earOf(d: String): String {
        val m = earShape.find(d) ?: return d
        val v = m.groupValues.drop(1).map { it.toDoubleOrNull() ?: Double.NaN }
        val ax = v[0]; val ay = v[1]; val tx = v[2]; val ty = v[3]; val bx = v[4]; val by = v[5]
        fun out(px: Double, py: Double, k: Double): DoubleArray {
            val mx = (px + tx) / 2; val my = (py + ty) / 2; val cx = (ax + bx + tx) / 3; val cy = (ay + by + ty) / 3; val l = len(mx - cx, my - cy)
            return pt(n2(mx + (mx - cx) / l * k), n2(my + (my - cy) / l * k))
        }
        val size = hypot(ax - bx, ay - by) / 4
        val p = out(ax, ay, 0.75 * size); val q = out(bx, by, 0.6 * size)
        fun near(x: Double, y: Double) = pt(n2(tx + (x - tx) * 0.12), n2(ty + (y - ty) * 0.12))
        val u = near(ax, ay); val w = near(bx, by)
        return "M${n(ax)} ${n(ay)}Q${n(p[0])} ${n(p[1])} ${n(u[0])} ${n(u[1])}Q${n(tx)} ${n(ty)} ${n(w[0])} ${n(w[1])}Q${n(q[0])} ${n(q[1])} ${n(bx)} ${n(by)}Z"
    }
}
