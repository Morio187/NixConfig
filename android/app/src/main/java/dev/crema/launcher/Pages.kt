package dev.crema.launcher

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.PagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject

// The page indicator is the laptop bar's workspace selector (crema/modules/bar/Workspaces.qml): page 1 is the
// counter's place (its cup, or a world's own counter prop), every app page a workspace marker: the house's coffee
// bean, Falling blocks' four-cell pieces, or the world's own props in turn (PropPip.qml), all drawn from the laptop's
// own paths (tools/export.js → looks.json). Empty it is dimmed and a little smaller, with apps at full strength,
// focused it pops past its size and settles, on the accent coaster. The coaster follows the swipe as the finger moves.
object Markers {
    lateinit var bean: Pair<String, String>
    lateinit var cup: Pair<String, String>
    lateinit var cells: List<List<Pair<Int, Int>>>
    fun load(o: JSONObject) {
        fun bl(k: String) = o.getJSONObject(k).let { it.getString("body") to it.getString("line") }
        bean = bl("bean"); cup = bl("cup")
        val c = o.getJSONArray("cells")
        cells = (0 until c.length()).map { i -> val p = c.getJSONArray(i); (0 until p.length()).map { j -> p.getJSONArray(j).let { it.getInt(0) to it.getInt(1) } } }
    }
}

class Layer(val d: String, val color: Color, val stroke: Boolean, val edge: Boolean)
fun layers(a: JSONArray?): List<Layer> = if (a == null) emptyList() else (0 until a.length()).map { a.getJSONObject(it) }
    .map { Layer(it.getString("d"), Color(android.graphics.Color.parseColor(it.getString("color"))), it.getBoolean("stroke"), it.getBoolean("edge")) }

private val parsed = HashMap<String, androidx.compose.ui.graphics.Path>()
private fun path(d: String) = parsed.getOrPut(d) { PathParser().parsePathString(d).toPath() }

// Theme.qml standOff: the colour, lighter or darker in its own hue, until it reads at 4.5:1 on the surface
private fun lum(c: Color): Double {
    fun ch(v: Float) = if (v <= 0.03928f) v / 12.92 else Math.pow((v + 0.055) / 1.055, 2.4)
    return 0.2126 * ch(c.red) + 0.7152 * ch(c.green) + 0.0722 * ch(c.blue)
}
fun standOff(c: Color, on: Color): Color {
    val up = lum(on) < 0.18
    val hsl = FloatArray(3).also { androidx.core.graphics.ColorUtils.colorToHSL(android.graphics.Color.rgb((c.red * 255).toInt(), (c.green * 255).toInt(), (c.blue * 255).toInt()), it) }
    var l = hsl[2]
    repeat(15) {
        val t = Color(androidx.core.graphics.ColorUtils.HSLToColor(floatArrayOf(hsl[0], hsl[1], l.coerceIn(0f, 1f))))
        val k = (maxOf(lum(t), lum(on)) + 0.05) / (minOf(lum(t), lum(on)) + 0.05)
        if (k >= 4.5) return t
        l += if (up) 0.04f else -0.04f
    }
    return c
}

// one painted prop (Glyphs.paintLayers), in its 24-unit box
private fun DrawScope.paint(ls: List<Layer>, surface: Color) = scale(size.width / 24f, pivot = Offset.Zero) {
    for (l in ls) {
        val c = if (l.edge) standOff(l.color, surface) else l.color
        if (l.stroke) drawPath(path(l.d), c, style = Stroke(1.5f, cap = StrokeCap.Round, join = StrokeJoin.Round)) else drawPath(path(l.d), c)
    }
}
// CoffeeIcon: the outline in 2-unit strokes, or filled with its detail cut in the accent's ink
internal fun DrawScope.coffee(bl: Pair<String, String>, filled: Boolean, color: Color, cut: Color) = scale(size.width / 24f, pivot = Offset.Zero) {
    if (filled) drawPath(path(bl.first), color)
    drawPath(path(bl.first), color, style = Stroke(2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
    drawPath(path(bl.second), if (filled) cut else color, style = Stroke(if (filled) 1.6f else 2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
}
// BlockPiece: four cells in the piece's colour, a lit top edge and a dark rim; a ghost is outlined only
private fun DrawScope.piece(kind: Int, hue: Color, ghost: Boolean, rim: Color) {
    val cells = Markers.cells[kind % 7]
    val cell = size.width / 4f
    val h = (cells.maxOf { it.second } + 1) * cell
    val top = (size.height - h) / 2
    for ((x, y) in cells) {
        val o = Offset(x * cell, top + y * cell)
        if (!ghost) {
            drawRect(hue, o, Size(cell, cell))
            drawRect(Color(androidx.core.graphics.ColorUtils.blendARGB(hue.toArgbInt(), android.graphics.Color.WHITE, 0.4f)), o + Offset(1f, 1f), Size(cell - 3f, 1.5f))
        }
        drawRect(if (ghost) rim else Color(androidx.core.graphics.ColorUtils.blendARGB(hue.toArgbInt(), android.graphics.Color.BLACK, 0.42f)), o, Size(cell, cell), style = Stroke(1.5f))
    }
}
private fun Color.toArgbInt() = android.graphics.Color.argb((alpha * 255).toInt(), (red * 255).toInt(), (green * 255).toInt(), (blue * 255).toInt())

@Composable
fun PageSelector(look: Look, p: Palette, dark: Boolean, pager: PagerState, occupied: (Int) -> Boolean, modifier: Modifier = Modifier) {
    val w = look.world
    val item = 40.dp
    val ctx = LocalContext.current
    // a house-family look (HouseLooks.js): its props in the house pen by name, as PropPip.qml and PropFill.qml draw them
    // (the nib, circuit, handheld and console pens keep theirs among their icons)
    val fam = Pens.kit?.run { props[w.pen] ?: sets[w.pen] }
    Box(modifier.testTag("page-selector")) {
        // the coaster behind the focused marker, sliding with the pager as the finger moves (drawn, not recomposed)
        Box(Modifier.size(item, 34.dp).graphicsLayer {
            translationX = (pager.currentPage + pager.currentPageOffsetFraction) * item.toPx()
        }.background(p.accentSoft, RoundedCornerShape((8 * w.round).dp)))
        Row {
            for (i in 0 until pager.pageCount) {
                val focused = pager.currentPage == i
                val full = i == 0 || occupied(i)
                val pop by animateFloatAsState(if (focused) 1.15f else if (full) 1f else 0.9f,
                    spring(dampingRatio = if (focused) Spring.DampingRatioMediumBouncy else 1f, stiffness = 700f), label = "pop")
                Box(Modifier.size(item, 34.dp), contentAlignment = Alignment.Center) {
                    Canvas(Modifier.size(24.dp).graphicsLayer { scaleX = pop; scaleY = pop; alpha = if (focused || full) 1f else 0.62f }) {
                        val ink = if (focused) (if (dark) p.accent else p.ink) else if (full) (if (dark) p.inkSoft else p.accent) else p.inkSoft
                        when {
                            // a sprite in its look's colours (the pixel family): the counter, and a page with apps or in focus;
                            // an empty page falls to the pen's one colour below, as PropPip.qml
                            i == 0 && w.counter.isNotEmpty() -> paint(w.counter, p.surface)
                            i > 0 && w.pip == "prop" && fam != null && (focused || full) && w.pips.getOrNull((i - 1) % w.pips.size.coerceAtLeast(1))?.isNotEmpty() == true ->
                                paint(w.pips[(i - 1) % w.pips.size], p.surface)
                            i == 0 && fam != null && w.counterName in fam ->
                                pen(ctx, w.pen, w.counterName, if (focused) (if (dark) p.accent else p.ink) else p.inkSoft, solid = true)
                            i > 0 && w.pip == "prop" && fam != null && w.pipNames.isNotEmpty() -> {
                                // the bar's three states: the focused page is the active workspace, a page with apps one with windows
                                val n = w.pipNames[(i - 1) % w.pipNames.size]
                                val form = n + if (focused) "_active" else if (full) "" else "_empty"
                                // an empty page of a painted family in its pen (the nib and painted families) recedes in a grey half way
                                // to the ground, as PropPip.qml
                                val quiet = !focused && !full && w.pips.isNotEmpty() && Pens.kit?.rules?.get(w.pen)?.engine != "circuit"
                                pen(ctx, w.pen, if (form in fam) form else n, if (focused) p.accent else if (quiet) lerp(p.ink, p.surface, 0.5f) else p.ink, solid = true)
                            }
                            i == 0 && w.sign.isNotEmpty() -> shapePip(w.sign, focused, true, ink, p.inkSoft, p.surface, 0f)
                            i == 0 -> coffee(Markers.cup, focused, ink, p.accentInk)
                            // a shaped look's drawn mark (Shaped.kt, ShapePip.qml): the route and the key board run through
                            // the whole cell (40 dp, the canvas 24: 6.7 units either side)
                            w.pip in shapedPips -> shapePip(w.pip, focused, full, ink, p.inkSoft, p.surface, 20f * 8f / 24f, p["cherry"])
                            w.pip == "piece" -> piece(i - 1, w.pieces.getOrElse((i - 1) % 7) { p.accent }, !focused && !full, p.inkSoft)
                            w.pip == "prop" && w.pips.isNotEmpty() -> paint(w.pips[(i - 1) % w.pips.size], p.surface)
                            else -> coffee(Markers.bean, focused || full, ink, p.accentInk)
                        }
                    }
                }
            }
        }
        // the fin over the focused page's wave, gliding with the pager as the coaster does (only as the pages move);
        // none over page 1, the counter's cup
        if (w.pip == "fin") Box(Modifier.size(item, 34.dp).graphicsLayer {
            val at = pager.currentPage + pager.currentPageOffsetFraction
            translationX = at * item.toPx(); alpha = at.coerceIn(0f, 1f)
        }, contentAlignment = Alignment.Center) {
            Canvas(Modifier.size(24.dp)) { scale(size.width / 20f, pivot = Offset.Zero) { drawPath(Pens.path(FIN), if (dark) p.accent else p.ink) } }
        }
    }
}
