package dev.crema.launcher

import android.app.WallpaperManager
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import android.content.Context
import android.graphics.BitmapFactory
import androidx.compose.ui.geometry.Rect
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

// How light the wallpaper is under each glass panel (the glance, page 1's row, the dock), so a panel over a dark scene
// wears the look's dark glass and light ink, and over a light one its latte glass: never a bright box pasted on a night
// scene. Read from the look's own still (<files>/walls/<look>-<mode>.webp, the one LiveWall and Walls show), as a small
// grid of luminance laid over the screen as the wallpaper covers it. Unknown (someone else's wallpaper): null.
class WallTone(private val w: Int, private val h: Int, private val lum: FloatArray, private val screenW: Float, private val screenH: Float) {
    // the mean luminance under a window rect, 0..1
    fun under(r: Rect): Float {
        // the still covers the screen: scaled to fill, centred
        val s = maxOf(screenW / w, screenH / h)
        val ox = (w * s - screenW) / 2; val oy = (h * s - screenH) / 2
        val x0 = ((r.left + ox) / s).toInt().coerceIn(0, w - 1); val x1 = ((r.right + ox) / s).toInt().coerceIn(x0 + 1, w)
        val y0 = ((r.top + oy) / s).toInt().coerceIn(0, h - 1); val y1 = ((r.bottom + oy) / s).toInt().coerceIn(y0 + 1, h)
        var sum = 0f
        for (y in y0 until y1) for (x in x0 until x1) sum += lum[y * w + x]
        return sum / ((x1 - x0) * (y1 - y0))
    }
    // as home shows it: darkened by its veil (WallDim, black at `dim`), then home's day wash (DayWash) over that, each
    // laid over the scene's lightness by its alpha, so a light still under the night's roast can still read as dark ground
    fun dark(r: Rect, wash: androidx.compose.ui.graphics.Color = androidx.compose.ui.graphics.Color.Transparent, dim: Float = 0f) = washed(under(r), wash, dim) < 0.5f

    companion object {
        fun washed(l0: Float, wash: androidx.compose.ui.graphics.Color, dim: Float = 0f): Float {
            val l = l0 * (1 - dim)
            if (wash.alpha <= 0f) return l
            fun lin(v: Float) = if (v <= 0.04045f) v / 12.92f else Math.pow(((v + 0.055f) / 1.055f).toDouble(), 2.4).toFloat()
            val w = Math.cbrt((0.2126f * lin(wash.red) + 0.7152f * lin(wash.green) + 0.0722f * lin(wash.blue)).toDouble()).toFloat()
            return l * (1 - wash.alpha) + w * wash.alpha
        }
        suspend fun load(ctx: Context, lookId: String, dark: Boolean, screenW: Float, screenH: Float): WallTone? = withContext(Dispatchers.IO) {
            val wm = WallpaperManager.getInstance(ctx)
            val ours = wm.wallpaperInfo?.packageName == ctx.packageName || Walls.on(ctx)
            val f = java.io.File(ctx.getExternalFilesDir("walls"), "${lookId.ifEmpty { "house" }}-${if (dark) "espresso" else "latte"}.webp")
            if (!ours || !f.exists()) return@withContext null
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }.also { BitmapFactory.decodeFile(f.path, it) }
            val b = BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = maxOf(1, bounds.outWidth / 64) }) ?: return@withContext null
            val px = IntArray(b.width * b.height).also { b.getPixels(it, 0, b.width, 0, 0, b.width, b.height) }
            b.recycle()
            fun lin(c: Int): Float { val v = c / 255f; return if (v <= 0.04045f) v / 12.92f else Math.pow(((v + 0.055f) / 1.055f).toDouble(), 2.4).toFloat() }
            // relative luminance, then back to a perceived lightness (about L*/100): under 0.5 is a dark scene
            val lum = FloatArray(px.size) { i -> val c = px[i]
                val y = 0.2126f * lin(c shr 16 and 255) + 0.7152f * lin(c shr 8 and 255) + 0.0722f * lin(c and 255)
                Math.cbrt(y.toDouble()).toFloat() }
            WallTone(b.width, b.height, lum, screenW, screenH)
        }
    }
}

// the drawer's and the pickers' ground: the look's surface, see-through to its own (blurred) wallpaper where the system
// blurs behind windows, nearly opaque where it cannot
object Veil {
    var blur by androidx.compose.runtime.mutableStateOf(false) // whether the system blurs now (battery saver turns it off)
    fun of(p: Palette) = p.surface.copy(alpha = if (blur) 0.85f else 0.94f)
}
