package dev.crema.launcher

import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import org.json.JSONArray
import org.json.JSONObject

// The toys' full drawings and their moves, as the laptop's ToyArt.js has them (cat-bridge.js toyArt, toyTrack) and
// PropShape.qml draws them: parts, each turning about its own pivot, of path layers filled and stroked in colours or
// in gradients laid over the path's own bounds (SVG's objectBoundingBox). The parsing is plain data (UnitTest: ToyArtTest).
internal class ToyArt(val box: FloatArray, val foot: Float, val parts: List<Part>, val sx: Float = 0f) { // sx: its shadow's middle, where that is off its origin
    class Part(val n: String, val px: Float, val py: Float, val o: Float, val back: Boolean, val l: List<Layer>)
    // a fill or stroke: one colour (argb), or a gradient: linear p = x1, y1, x2, y2; radial p = cx, cy, r; in shares of the bounds
    class Paint(val argb: Int, val radial: Boolean = false, val p: FloatArray? = null, val at: FloatArray? = null, val cs: IntArray? = null)
    class Layer(val d: String, val f: Paint?, val s: Paint?, val w: Float, val o: Float) {
        // made at the first draw and kept: the path, and each paint's brush over its bounds
        private var path: Path? = null
        private var fb: Brush? = null
        private var sb: Brush? = null
        fun draw(on: DrawScope, alpha: Float) {
            val p = path ?: PathParser().parsePathString(d).toPath().also { path = it; fb = brush(f, it); sb = brush(s, it) }
            val a = alpha * o
            fb?.let { on.drawPath(p, it, alpha = a, style = Fill) }
            if (w > 0) sb?.let { on.drawPath(p, it, alpha = a, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
        }
    }

    companion object {
        fun parse(json: String): ToyArt? {
            if (json == "null") return null
            val o = JSONObject(json)
            val b = o.getJSONArray("box")
            val ps = o.getJSONArray("parts")
            return ToyArt(FloatArray(4) { b.getDouble(it).toFloat() }, o.optDouble("foot", 0.0).toFloat(), List(ps.length()) { i ->
                val q = ps.getJSONObject(i)
                val ls = q.getJSONArray("l")
                Part(q.getString("n"), q.optDouble("px", 0.0).toFloat(), q.optDouble("py", 0.0).toFloat(), q.optDouble("o", 1.0).toFloat(), q.optBoolean("back"), List(ls.length()) { j ->
                    val l = ls.getJSONObject(j)
                    Layer(l.getString("d"), paint(l.opt("f")), paint(l.opt("s")), l.optDouble("w", 0.0).toFloat(), l.optDouble("o", 1.0).toFloat())
                })
            }, o.optDouble("sx", 0.0).toFloat())
        }
        // "#rrggbb" or "#aarrggbb", as Qt reads them
        fun argb(s: String): Int {
            val h = s.removePrefix("#")
            require(h.length == 6 || h.length == 8) { "not a colour: $s" }
            return (if (h.length == 6) 0xFF000000L or h.toLong(16) else h.toLong(16)).toInt()
        }
        private fun paint(v: Any?): Paint? = when (v) {
            is String -> Paint(argb(v))
            is JSONObject -> {
                val p = v.getJSONArray("p"); val c = v.getJSONArray("c")
                Paint(0, v.getString("g") == "r", FloatArray(p.length()) { p.getDouble(it).toFloat() },
                    FloatArray(c.length()) { c.getJSONArray(it).getDouble(0).toFloat() }, IntArray(c.length()) { argb(c.getJSONArray(it).getString(1)) })
            }
            else -> null
        }
        private fun brush(p: Paint?, path: Path): Brush? {
            if (p == null) return null
            val cs = p.cs ?: return androidx.compose.ui.graphics.SolidColor(Color(p.argb))
            val g = p.p!!
            // drawn in a unit square, then stretched over the bounds: a radial one goes oval with them, as in SVG
            val shader = if (p.radial) android.graphics.RadialGradient(g[0], g[1], g[2].coerceAtLeast(1e-4f), cs, p.at, android.graphics.Shader.TileMode.CLAMP)
                else android.graphics.LinearGradient(g[0], g[1], g[2], g[3], cs, p.at, android.graphics.Shader.TileMode.CLAMP)
            val r = path.getBounds()
            shader.setLocalMatrix(android.graphics.Matrix().apply { setScale(r.width.coerceAtLeast(1e-3f), r.height.coerceAtLeast(1e-3f)); postTranslate(r.left, r.top) })
            return object : ShaderBrush() { override fun createShader(size: Size) = shader }
        }
    }
}

// how far a toy, and each of its parts, is moved from rest (ToyArt.js pose): r in degrees about px, py
internal class ToyPose(val x: Float = 0f, val y: Float = 0f, val r: Float = 0f, val sx: Float = 1f, val sy: Float = 1f,
                       val px: Float? = null, val py: Float? = null, val o: Float? = null, val parts: Map<String, ToyPose> = emptyMap()) {
    companion object {
        fun parse(q: JSONObject?): ToyPose? {
            if (q == null) return null
            fun f(k: String) = if (q.has(k) && !q.isNull(k)) q.getDouble(k).toFloat() else null
            val ps = q.optJSONObject("parts")
            return ToyPose(f("x") ?: 0f, f("y") ?: 0f, f("r") ?: 0f, f("sx") ?: 1f, f("sy") ?: 1f, f("px"), f("py"), f("o"),
                ps?.keys()?.asSequence()?.associateWith { parse(ps.getJSONObject(it))!! } ?: emptyMap())
        }
        fun track(json: String): List<ToyPose?> = JSONArray(json).let { a -> List(a.length()) { parse(a.optJSONObject(it)) } }
    }
}

// a fling, every 1/30 s from let-go to landed (ToyArt.js flight, cat-bridge.js toyFlight): x a share of the way, lift in
// cat units, spin in degrees, sx and sy its squash on a bounce
internal class Flight(val x: Float, val lift: Float, val spin: Float, val sx: Float, val sy: Float) {
    companion object {
        fun track(json: String): List<Flight> = JSONArray(json).let { a -> List(a.length()) { i -> a.getJSONObject(i).let { o ->
            fun f(k: String) = o.getDouble(k).toFloat()
            Flight(f("x"), f("lift"), f("spin"), f("sx"), f("sy"))
        } } }
    }
}

// PropShape.qml's Moved: scaled, then turned, about its pivot, then shifted
private inline fun DrawScope.moved(q: ToyPose?, px: Float, py: Float, block: DrawScope.() -> Unit) {
    if (q == null) return block()
    translate(q.x, q.y) { rotate(q.r, Offset(px, py)) { scale(q.sx, q.sy, Offset(px, py)) { block() } } }
}

// the drawing centred on x, y (its own origin), s px a prop unit, turned by turn degrees; inside: the cat sits in it
internal fun DrawScope.drawToy(a: ToyArt, x: Float, y: Float, s: Float, pose: ToyPose? = null, alpha: Float = 1f, turn: Float = 0f, inside: Boolean = false) {
    if (alpha <= 0f) return
    translate(x, y) { rotate(turn, Offset.Zero) { scale(s, s, Offset.Zero) {
        moved(pose, pose?.px ?: 0f, pose?.py ?: a.box[3]) {
            for (p in a.parts) {
                val q = pose?.parts?.get(p.n)
                val o = (q?.o ?: p.o) * alpha
                if (o <= 0f || (inside && p.back)) continue
                moved(q, q?.px ?: p.px, q?.py ?: p.py) { for (l in p.l) l.draw(this, o) }
            }
        }
    } } }
}

// every kind's drawing, fetched from the cat's sandbox once per process; a Compose map, so what waits on one redraws
// shortcut: kept in memory only (the room's lamp, post and basket show once the sandbox answers); keep them in prefs if that shows on a cold start
internal object ToyArts {
    private val arts = mutableStateMapOf<String, ToyArt>()
    private val tracks = HashMap<String, List<ToyPose?>>()
    operator fun get(kind: String): ToyArt? = arts[kind]
    suspend fun load(j: CatJs, kinds: Collection<String>) {
        // put in together: each put draws everything again that shows one
        arts.putAll(kinds.filter { it !in arts }.mapNotNull { k -> ToyArt.parse(j.call("toyArt", k))?.let { k to it } })
    }
    // its move after a knock from the side d
    suspend fun track(j: CatJs, kind: String, d: Int): List<ToyPose?> = "$kind$d".let { key -> tracks[key] ?: ToyPose.track(j.call("toyTrack", kind, d)).also { tracks[key] = it } }
    // a fling let go lift cat units up, to land dx cat units on; scale: its cat units a prop unit
    suspend fun flight(j: CatJs, kind: String, scale: Float, lift: Float, dx: Float): List<Flight> = Flight.track(j.call("toyFlight", kind, scale.toDouble(), lift.toDouble(), dx.toDouble()))
    // the room's lamp ("lamp", on: switched on), post ("post") or basket ("basket"), its move every 1/30 s, the last at rest
    suspend fun room(j: CatJs, which: String, on: Boolean = true): List<ToyPose?> = "room$which$on".let { key -> tracks[key] ?: ToyPose.track(j.call("roomTrack", which, on)).also { tracks[key] = it } }
}
