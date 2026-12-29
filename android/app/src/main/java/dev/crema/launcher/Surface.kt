package dev.crema.launcher

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.ImageShader
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.PaintingStyle
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.dp
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.max
import kotlin.math.roundToInt

// A look's panel beyond its colour, as the laptop's Glass.qml: its texture tiled over the panel (Texture.qml), a second
// line inside the edge for trim "double" (Trim.qml), a lit top-left and a shaded bottom-right edge for a bevel (Bevel.qml).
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
    if (tile == null && w.trim != "double" && !w.bevel) return this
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
        }
    }
}
