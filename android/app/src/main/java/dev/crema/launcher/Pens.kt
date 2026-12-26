package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.json.JSONObject
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.sin

// The looks' own icon pens (assets/pens.json, written by tools/pens.js from crema/theme/glyphs): the house and each set of
// its own (nib, circuit, handheld), drawn by its rule's engine as the laptop's HouseGlyph.qml and WorldGlyph.qml. Each
// drawing is final path strings on the 24 grid; `s` is the drawing at rule.smallAt dp and under. A Material name finds its drawing as MIcon.qml does (Pens.drawn).
object Pens {
    class Drawing(val d: String?, val fill: String?, val gilt: String?, val faint: String?, val level: String?, val s: Drawing?)
    // every set's rule in one shape; a key a set has not is 0 (engine: "house" for the house's, which names none)
    class Rule(val engine: String, val smallAt: Double, val faint: Double, val stroke: Double, val small: Double, val minPx: Double,
               val angle: Double, val thick: Double, val thin: Double, val smallThick: Double, val smallThin: Double, val gilt: List<String>)
    // props: the house family's own props by set (HouseLooks.js), drawn by name only (Pages.kt), never for a Material name
    class Kit(val rules: Map<String, Rule>, val swap: Map<String, Map<String, String>>, val sets: Map<String, Map<String, Drawing>>,
              val props: Map<String, Map<String, Drawing>> = emptyMap())

    // loaded once off the main thread at start (load, from Home); until it is there every row stays plain (kit null), and
    // a composable that reads it draws again when it comes
    var kit by mutableStateOf<Kit?>(null)
        private set
    fun load(ctx: Context) { if (kit == null) kit = parse(ctx.assets.open("pens.json").bufferedReader().use { it.readText() }) }

    fun parse(json: String): Kit {
        val o = JSONObject(json)
        fun str(j: JSONObject, k: String) = j.optString(k).ifEmpty { null }
        fun drawing(j: JSONObject): Drawing = Drawing(str(j, "d"), str(j, "fill"), str(j, "gilt"), str(j, "faint"), str(j, "level"), j.optJSONObject("s")?.let { drawing(it) })
        val rs = o.getJSONObject("rules"); val ss = o.getJSONObject("sets"); val sw = o.optJSONObject("swap") ?: JSONObject()
        val ps = o.optJSONObject("props") ?: JSONObject()
        // a family set stores only what differs from its base set ("@base") and names the base's drawings it lacks ("@drop");
        // a family's props are names into its set
        fun own(s: JSONObject) = s.keys().asSequence().filter { !it.startsWith("@") }.associateWith { drawing(s.getJSONObject(it)) }
        val plain = ss.keys().asSequence().associateWith { own(ss.getJSONObject(it)) }
        val sets = plain.mapValues { (k, m) ->
            val s = ss.getJSONObject(k); val base = s.optString("@base")
            if (base.isEmpty()) m else plain.getValue(base) - s.getJSONArray("@drop").let { a -> List(a.length()) { a.getString(it) } }.toSet() + m
        }
        return Kit(rs.keys().asSequence().associateWith { k ->
            val r = rs.getJSONObject(k)
            fun n(x: String) = r.optDouble(x, 0.0)
            val g = r.optJSONArray("gilt")
            Rule(r.optString("engine", "house"), n("smallAt"), n("faint"), n("stroke"), n("small"), n("minPx"), n("angle"), n("thick"), n("thin"), n("smallThick"), n("smallThin"),
                if (g == null) emptyList() else List(g.length()) { g.getString(it) })
        }, sw.keys().asSequence().associateWith { k -> sw.getJSONObject(k).let { m -> m.keys().asSequence().associateWith { m.getString(it) } } },
            sets, ps.keys().asSequence().associateWith { k -> ps.optJSONArray(k)?.let { a -> List(a.length()) { a.getString(it) }.associateWith { sets.getValue(k).getValue(it) } }
                ?: ps.getJSONObject(k).let { s -> s.keys().asSequence().associateWith { drawing(s.getJSONObject(it)) } } })
    }

    // the drawing a look's pen draws for a Material name, or null (the caller keeps its own), as MIcon.qml: the glyph is
    // the café theme's swap, else the house's (House.swap), else the name. The house draws only that glyph; a world's own
    // set draws the plain name itself where it has it (it redraws what a swap got wrong), else the glyph.
    fun drawn(kit: Kit, look: Look, icon: String): String? = drawnIn(kit, look.world.pen, look.world.icons, icon)
    fun drawnIn(kit: Kit, pen: String, icons: Map<String, String>, icon: String): String? {
        val set = kit.sets[pen] ?: return null
        val glyph = icons[icon] ?: (if (pen == "house") kit.swap["house"]?.get(icon) else null) ?: icon
        return if (pen != "house" && icon in set) icon else if (glyph in set) glyph else null
    }

    // Circuit.js, ported: JS Math.round (halves up), and its numbers printed as JS prints them
    private fun round(v: Double) = floor(v + 0.5)
    private fun num(v: Double) = if (v == floor(v)) v.toLong().toString() else v.toString()
    // the trail's width at a real size, in whole pixels
    fun width(r: Rule, size: Double) = max(r.minPx, round(r.stroke * size / 24))
    // a path (absolute M L H V Z only) at a real size with every point on the pixel grid, on pixel centres for an odd width
    fun snap(d: String, r: Rule, size: Double): String {
        val k = size / 24
        val half = if (width(r, size) % 2 != 0.0) 0.5 else 0.0
        return Regex("([MLHVZ])([^MLHVZ]*)").replace(d) { m ->
            val a = m.groupValues[2].trim()
            m.groupValues[1] + (if (a.isEmpty()) emptyList() else a.split(Regex("[\\s,]+")).map { it.toDouble() })
                .joinToString(" ") { num(round(it * k - half) + half) }
        }
    }

    // parsed once per string; circuit strings differ per pixel size, a handful of sizes in practice
    private val paths = HashMap<String, Path>()
    fun path(d: String): Path = synchronized(paths) { paths.getOrPut(d) { PathParser().parsePathString(d).toPath() } }
    fun colour(hex: String) = Color(0xFF000000 or hex.removePrefix("#").toLong(16))
}

// one glyph of a pen's set filling the draw area, in the tint. solid: a gauge filling up, its level lit; dark: the nib's
// gilt for espresso. Small (the `s` drawing, the nib's small widths, the house's thin stroke) by dp, as HouseGlyphs.kt;
// the circuit snaps to real pixels, where its whole-pixel trail stays sharp.
internal fun DrawScope.pen(ctx: Context, set: String, name: String, tint: Color, dark: Boolean = false, solid: Boolean = false) {
    val kit = Pens.kit ?: return
    val r = kit.rules[set] ?: return
    val full = (kit.sets[set] ?: kit.props[set])?.get(name) ?: return
    val px = size.width
    val dp = px.toDp().value
    val small = dp <= r.smallAt
    val g = if (small) full.s ?: full else full
    fun faded(a: Double) = tint.copy(alpha = tint.alpha * a.toFloat())
    when (r.engine) {
        "circuit" -> {
            // Qt ShapePath's miter limit is 2, Compose's 4
            val line = Stroke(Pens.width(r, px.toDouble()).toFloat(), miter = 2f, cap = StrokeCap.Square, join = StrokeJoin.Miter)
            val lit = (g.fill ?: "") + (if (solid) g.level ?: "" else "")
            if (lit.isNotEmpty()) drawPath(Pens.path(Pens.snap(lit, r, px.toDouble())), tint)
            g.faint?.let { drawPath(Pens.path(Pens.snap(it, r, px.toDouble())), faded(r.faint), style = line) }
            g.d?.let { drawPath(Pens.path(Pens.snap(it, r, px.toDouble())), tint, style = line) }
        }
        "nib" -> scale(px / 24f, Offset.Zero) {
            val thin = (if (small) r.smallThin else r.thin).toFloat()
            val reach = (if (small) r.smallThick else r.thick).toFloat() - thin // the nib's width past the thin line
            val a = Math.toRadians(r.angle)
            if (solid) g.level?.let { drawPath(Pens.path(it), faded(0.4)) }
            g.gilt?.let { r.gilt.getOrNull(if (dark) 0 else 1)?.let { c -> drawPath(Pens.path(it), Pens.colour(c)) } }
            g.faint?.let { drawPath(Pens.path(it), faded(r.faint), style = Stroke(thin + reach * 0.6f, miter = 2f, cap = StrokeCap.Butt, join = StrokeJoin.Miter)) }
            g.d?.let { d ->
                val p = Pens.path(d)
                val ink = Stroke(thin, miter = 2f, cap = StrokeCap.Butt, join = StrokeJoin.Miter)
                // the seven copies overlap: drawn opaque into one layer that takes the tint's alpha, so a faint icon is
                // as faint as its tint and even at the edges, not darker where copies pile up
                drawIntoCanvas { it.saveLayer(Rect(-2f, -2f, 26f, 26f), Paint().apply { alpha = tint.alpha }) }
                for (i in 0..6) { // the thin line at seven points along the nib's edge
                    val t = (i / 6f - 0.5f) * reach
                    translate((t * cos(a)).toFloat(), (-t * sin(a)).toFloat()) { drawPath(p, tint.copy(alpha = 1f), style = ink) }
                }
                drawIntoCanvas { it.restore() }
            }
        }
        else -> scale(px / 24f, Offset.Zero) { // house
            val line = Stroke((if (small) r.small * 24 / dp else r.stroke).toFloat(), cap = StrokeCap.Round, join = StrokeJoin.Round)
            if (solid) g.level?.let { drawPath(Pens.path(it), faded(0.4)) } // HouseGlyph.qml: a gauge's level under the outline
            g.fill?.let { drawPath(Pens.path(it), tint) }
            g.faint?.let { drawPath(Pens.path(it), faded(r.faint), style = line) }
            g.d?.let { drawPath(Pens.path(it), tint, style = line) }
        }
    }
}

// a look's own icon for a Material name in its pen, at a size; false when the look's pen has none, so the caller can
// draw nothing (or its own) instead
@Composable
fun PenIcon(look: Look, icon: String, tint: Color, size: Dp = 20.dp, dark: Boolean = false, solid: Boolean = false): Boolean {
    val ctx = LocalContext.current
    val name = Pens.drawn(Pens.kit ?: return false, look, icon) ?: return false
    Canvas(Modifier.size(size).testTag("pen-$icon")) { pen(ctx, look.world.pen, name, tint, dark, solid) }
    return true
}
