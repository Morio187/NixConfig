package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.json.JSONObject

// The house look's own icons (crema/theme/glyphs/House.js, exported to assets/house-glyphs.json by tools/export.js),
// drawn as the laptop's HouseGlyph.qml: on a 24-unit grid the outline in round strokes, a faint part, one solid
// accent; at rule.smallAt dp and under, the drawing's simpler `s` variant and a stroke of rule.small real dp.
// Only in looks with world.house (the house and the café looks that only recolour it).
object HouseGlyphs {
    class Drawing(val d: Path?, val fill: Path?, val faint: Path?, val s: Drawing?)
    class Kit(val stroke: Float, val small: Float, val smallAt: Float, val faint: Float, val drawings: Map<String, Drawing>)

    @Volatile private var kit: Kit? = null
    fun of(ctx: Context): Kit = kit ?: synchronized(this) { kit ?: load(ctx).also { kit = it } }

    private fun load(ctx: Context): Kit {
        val o = JSONObject(ctx.assets.open("house-glyphs.json").bufferedReader().use { it.readText() })
        fun path(d: String) = if (d.isEmpty()) null else PathParser().parsePathString(d).toPath()
        fun drawing(j: JSONObject): Drawing = Drawing(path(j.optString("d")), path(j.optString("fill")), path(j.optString("faint")), j.optJSONObject("s")?.let { drawing(it) })
        val r = o.getJSONObject("rule"); val ds = o.getJSONObject("drawings")
        return Kit(r.getDouble("stroke").toFloat(), r.getDouble("small").toFloat(), r.getDouble("smallAt").toFloat(), r.getDouble("faint").toFloat(),
            ds.keys().asSequence().associateWith { drawing(ds.getJSONObject(it)) })
    }
}

// one house icon filling the draw area, in the tint
internal fun DrawScope.house(ctx: Context, name: String, tint: Color) {
    val set = HouseGlyphs.of(ctx)
    val full = set.drawings[name] ?: return
    val dp = size.width.toDp().value
    val small = dp <= set.smallAt
    val g = if (small) full.s ?: full else full
    val w = if (small) set.small * 24 / dp else set.stroke
    val line = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round)
    scale(size.width / 24f, Offset.Zero) {
        g.fill?.let { drawPath(it, tint) }
        g.faint?.let { drawPath(it, tint.copy(alpha = tint.alpha * set.faint), style = line) }
        g.d?.let { drawPath(it, tint, style = line) }
    }
}

@Composable
fun HouseGlyph(name: String, tint: Color, size: Dp = 20.dp) {
    val ctx = LocalContext.current
    Canvas(Modifier.size(size).testTag("house-$name")) { house(ctx, name, tint) }
}
