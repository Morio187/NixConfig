package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.ImageShader
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.PaintingStyle
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// A look's panel beyond its colour, as the laptop's Glass.qml: its texture tiled over the panel (Texture.qml), a second
// line inside the edge for trim "double" (Trim.qml), a lit top-left and a shaded bottom-right edge for a bevel (Bevel.qml),
// a tag's eyelet and a bamboo frame's nodes (Outline.qml, Nodes.qml); its outline (lookShape), buttons and sliders.
// Each tile is drawn once per look, mode and density into a small bitmap and repeated by a shader: nothing per frame.
private val tiles = ConcurrentHashMap<Pair<Tile, Float>, ImageBitmap>()

private fun bitmapOf(t: Tile, density: Float): ImageBitmap = tiles.getOrPut(t to density) {
    val w = max(1, (t.w * density).roundToInt()); val h = max(1, (t.h * density).roundToInt())
    ImageBitmap(w, h).also { b ->
        val c = Canvas(b)
        c.scale(w / t.w, h / t.h)
        for (l in t.layers) {
            val path = PathParser().parsePathString(l.d).toPath().apply { fillType = if (l.evenOdd) PathFillType.EvenOdd else PathFillType.NonZero }
            c.drawPath(path, Paint().apply {
                color = l.color
                if (l.stroke > 0f) { style = PaintingStyle.Stroke; strokeWidth = l.stroke; strokeCap = StrokeCap.Round }
            })
        }
    }
}

// on a panel already filled with p's glass or raised colour (put it after background), before its border and padding
fun Modifier.lookSurface(look: Look, p: Palette, shape: Shape): Modifier {
    val w = look.world
    val dark = p === look.espresso
    val tile = if (dark) w.tileEspresso else w.tileLatte
    if (tile == null && w.trim != "double" && !w.bevel && w.outline != "tag" && w.outline != "bamboo") return this
    return drawWithCache {
        val clip = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithCache)) }
        val brush = tile?.let { ShaderBrush(ImageShader(bitmapOf(it, density), TileMode.Repeated, TileMode.Repeated)) }
        val edge = w.border.dp.toPx()
        // Trim.qml's double: inset by the edge and 2, a line the edge less one (one at least), in brass
        val inset = edge + 2.dp.toPx()
        val inner = if (w.trim == "double" && size.width > 2 * inset && size.height > 2 * inset)
            shape.createOutline(Size(size.width - 2 * inset, size.height - 2 * inset), layoutDirection, this) else null
        val line = max(1.dp.toPx(), edge - 1.dp.toPx())
        // Bevel.qml: an edge the border less one, lit white, shaded black by night and in the ink by day
        val bevel = max(1.dp.toPx(), edge - 1.dp.toPx())
        val lit = if (dark) Color(0x38FFFFFF) else Color(0xD0FFFFFF)
        val shade = if (dark) Color(0x70000000) else p.ink.copy(alpha = 0.22f)
        val tall = size.height >= 60.dp.toPx()
        // Outline.qml's eyelet: a brass ring on the tag's end (a tall panel's top, a short one's left), the hole through it
        val eye = if (w.outline == "tag") (if (tall) Offset(size.width / 2, edge / 2) else Offset(edge / 2, size.height / 2)) else null
        val ring = p["brass"].copy(alpha = 1f)
        // Nodes.qml: across the edge every 44 dp or so, along the top and the foot (and the sides of a tall panel)
        val box = size // inside buildList, size is the list's
        val nodes = if (w.outline != "bamboo") emptyList() else buildList {
            val e = edge + 4.dp.toPx(); val out = -2.dp.toPx()
            val nx = max(1, (box.width / 44.dp.toPx()).roundToInt()); val sx = box.width / (nx + 1)
            for (k in 1..nx) { add(Triple(Offset(k * sx, out), true, e)); add(Triple(Offset(k * sx + sx * 0.3f, box.height - e - out), true, e)) }
            if (tall) {
                val ny = max(1, (box.height / 44.dp.toPx()).roundToInt()); val sy = box.height / (ny + 1)
                for (k in 1..ny) { add(Triple(Offset(out, k * sy), false, e)); add(Triple(Offset(box.width - e - out, k * sy + sy * 0.3f), false, e)) }
            }
        }
        val node = 3.dp.toPx(); val nodeLight = 1.dp.toPx()
        val nodeDark = p.ink.copy(alpha = 0.7f); val nodeLit = p["foam"].copy(alpha = 0.7f)
        onDrawBehind {
            clipPath(clip) {
                brush?.let { drawRect(it) }
                if (w.bevel) {
                    drawRect(lit, size = Size(size.width, bevel))
                    drawRect(lit, size = Size(bevel, size.height))
                    drawRect(shade, Offset(0f, size.height - bevel), Size(size.width, bevel))
                    drawRect(shade, Offset(size.width - bevel, 0f), Size(bevel, size.height))
                }
            }
            inner?.let { translate(inset, inset) { drawOutline(it, p["brass"], style = Stroke(line)) } }
            eye?.let { drawCircle(p.sunken, 4.dp.toPx(), it); drawCircle(ring, 4.dp.toPx(), it, style = Stroke(2.dp.toPx())) }
            for ((o, across, e) in nodes) {
                drawRect(nodeDark, o, if (across) Size(node, e) else Size(e, node))
                drawRect(nodeLit, if (across) o + Offset(node, 0f) else o + Offset(0f, node), if (across) Size(nodeLight, e) else Size(e, nodeLight))
            }
        }
    }
}

// A café look's panel outline (Outline.qml, Glass.qml): "arch" round along the top like a window, "tag" its end's corners
// cut (a tall panel's top, a short one's left), "shield" a short panel's ends cut to a point and a tall one's foot drawn
// to a point (inside the panel here: the cards sit close, a foot below would reach the next). Else the rounded box. One
// shape per outline, kept; its path is made when a panel's size changes, never per frame.
private val shapes = ConcurrentHashMap<String, Shape>()

fun lookShape(look: Look, radius: Dp): Shape = when (val o = look.world.outline) {
    "arch", "tag", "shield" -> shapes.getOrPut(o) { OutlineShape(o) }
    else -> RoundedCornerShape(radius)
}

internal class OutlineShape(private val kind: String) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline {
        val w = size.width; val h = size.height
        val tall = h >= with(density) { 60.dp.toPx() }
        if (kind == "arch") {
            val a = CornerRadius(min(h / 2, with(density) { 40.dp.toPx() })); val b = CornerRadius(with(density) { 2.dp.toPx() })
            return Outline.Rounded(RoundRect(0f, 0f, w, h, a, a, b, b))
        }
        return Outline.Generic(Path().apply {
            when {
                kind == "tag" && tall -> { val c = with(density) { 16.dp.toPx() }
                    moveTo(c, 0f); lineTo(w - c, 0f); lineTo(w, c); lineTo(w, h); lineTo(0f, h); lineTo(0f, c) }
                kind == "tag" -> { val c = h * 0.3f
                    moveTo(c, 0f); lineTo(w, 0f); lineTo(w, h); lineTo(c, h); lineTo(0f, h - c); lineTo(0f, c) }
                tall -> { val f = with(density) { 14.dp.toPx() }
                    moveTo(0f, 0f); lineTo(w, 0f); lineTo(w, h - f)
                    cubicTo(w, h - f * 0.55f, w * 0.62f, h - f * 0.2f, w / 2, h)
                    cubicTo(w * 0.38f, h - f * 0.2f, 0f, h - f * 0.55f, 0f, h - f) }
                else -> { val c = h * 0.32f
                    moveTo(c, 0f); lineTo(w - c, 0f); lineTo(w, h / 2); lineTo(w - c, h); lineTo(c, h); lineTo(0f, h / 2) }
            }
            close()
        })
    }
}

// A café look's buttons (QuickToggle.qml): soft pills, square and calm, or heavy plates with a 3 dp bevel; else the
// rounded box of `radius`. Clips and fills the button in `color`: put it where clip and background stood.
fun Modifier.lookButton(look: Look, p: Palette, color: Color, radius: Dp): Modifier {
    val b = look.world.button
    val shape = when (b) { "pill" -> RoundedCornerShape(50); "square" -> RectangleShape; else -> RoundedCornerShape(radius) }
    val filled = clip(shape).background(color)
    if (b != "bevel") return filled
    val dark = p.surface.luminance() < 0.4f // p may be a copy, so its own colour says the mode
    return filled.drawWithCache {
        val e = 3.dp.toPx()
        val lit = if (dark) Color(0x38FFFFFF) else Color(0xD0FFFFFF)
        val shade = if (dark) Color(0x70000000) else p.ink.copy(alpha = 0.22f)
        onDrawBehind {
            drawRect(lit, size = Size(size.width, e))
            drawRect(lit, size = Size(e, size.height))
            drawRect(shade, Offset(0f, size.height - e), Size(size.width, e))
            drawRect(shade, Offset(size.width - e, 0f), Size(e, size.height))
        }
    }
}

// Matcha's slider a bamboo stalk (CremaFill.qml): over the track, a node across it every 36 dp or so, dark with a light
// ring beside it. Put it on a Slider's track; the thumb stays above it.
fun Modifier.lookTrack(look: Look, p: Palette): Modifier = if (look.world.slider != "bamboo") this else drawWithContent {
    drawContent()
    val n = max(1, (size.width / 36.dp.toPx()).roundToInt())
    val dark = p.ink.copy(alpha = 0.45f); val lit = p["foam"].copy(alpha = 0.6f)
    for (k in 1 until n) {
        val x = k * size.width / n
        drawRect(dark, Offset(x, 0f), Size(2.dp.toPx(), size.height))
        drawRect(lit, Offset(x + 2.dp.toPx(), 0f), Size(1.dp.toPx(), size.height))
    }
}
