package dev.crema.launcher

import android.app.WallpaperManager
import android.content.Context
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

// Material You for the house look, an option (off by default): House roast takes its hue from the wallpaper and keeps
// its own lightness, so every surface sits where the house's does and ink stays readable (AA, 4.5:1). Other looks and
// the house with the option off are untouched.
object You {
    private val onState = mutableStateOf<Boolean?>(null)
    private val changed = mutableIntStateOf(0) // bumped when the wallpaper's colours change
    private var worn: Int? = null // the accent the tint was made from
    fun systemColoursChanged() { changed.intValue++ } // the system's colour overlay swapped in place: home is not re-created for it
    fun on(ctx: Context) = onState.value ?: ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getBoolean("houseYou", false).also { onState.value = it }
    fun set(ctx: Context, v: Boolean) { onState.value = v; ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("houseYou", v).apply() }

    // the wallpaper's accent: the platform's dynamic colour, unless crema itself set the phone's colours from the look
    // (then they are the house's own, not the wallpaper's) and the wallpaper's own primary colour stands in
    fun seed(ctx: Context): Int? =
        if (!SystemColors.on(ctx)) ctx.resources.getColor(android.R.color.system_accent1_500, null)
        else WallpaperManager.getInstance(ctx).getWallpaperColors(WallpaperManager.FLAG_SYSTEM)?.primaryColor?.toArgb()

    // the house as home wears it: tinted while the option is on, itself otherwise. Re-read while home is resumed, when
    // the wallpaper's colours change
    @Composable
    fun of(base: Look): Look {
        val ctx = LocalContext.current
        androidx.lifecycle.compose.LifecycleResumeEffect(base) {
            // they may have changed while home was away: only a new accent re-tints (a bump recomposes all of home, on every return)
            if (base.id.isEmpty() && on(ctx) && seed(ctx) != worn) changed.intValue++
            val wm = WallpaperManager.getInstance(ctx)
            val l = WallpaperManager.OnColorsChangedListener { _, which -> if (which and WallpaperManager.FLAG_SYSTEM != 0) changed.intValue++ }
            wm.addOnColorsChangedListener(l, android.os.Handler(android.os.Looper.getMainLooper()))
            onPauseOrDispose { wm.removeOnColorsChangedListener(l) }
        }
        val on = base.id.isEmpty() && on(ctx)
        val n = changed.intValue
        return remember(base, on, n) {
            val s = if (on) seed(ctx) else null
            worn = s
            if (s == null) base else Look(base.id, base.name, base.about, derive(base.latte, s), derive(base.espresso, s), base.world, base.seed, base.style, aboutDe = base.aboutDe)
        }
    }

    private val accents = setOf("accent", "accentSoft", "liquid", "foam", "brass")
    private val kept = setOf("cherry", "sage", "shadow") // meaning colours (a warning, a success) and the shadow stay

    // every colour takes the seed's hue at its own lightness: the accents its saturation too, the neutrals only a hint
    fun derive(base: Palette, seed: Int): Palette {
        val sh = hsl(seed)
        val c = base.c.mapValues { (k, v) ->
            if (k in kept) return@mapValues v
            val (_, s, l) = hsl(v.toArgb())
            val s1 = if (k in accents) min(0.85f, (s + sh[1]) / 2) else min(s, 0.18f)
            Color(argb(sh[0], s1, l, v.toArgb() ushr 24))
        }.toMutableMap()
        // text on its grounds, at least AA. The accent first: accentInk is judged on the accent it ends with
        for ((fg, bg) in listOf("ink" to "surface", "ink" to "raised", "ink" to "sunken", "inkSoft" to "surface", "inkSoft" to "raised",
                "accent" to "surface", "accentInk" to "accent")) {
            val f = c[fg] ?: continue; val b = c[bg] ?: continue
            c[fg] = Color(readable(f.toArgb(), b.toArgb()))
        }
        return Palette(c)
    }

    // fg's lightness moved away from bg until 4.5:1 (or the target); black or white, where it ends, always reaches 4.5
    fun readable(fg: Int, bg: Int, target: Double = 4.5): Int {
        val (h, s, l0) = hsl(fg)
        val down = luminance(bg) > 0.179 // the lightness where black and white read equally on it
        var l = l0; var c = fg
        while (contrast(c, bg) < target && l in 0f..1f) { l += if (down) -0.01f else 0.01f; c = argb(h, s, l.coerceIn(0f, 1f), fg ushr 24) }
        return c
    }

    fun luminance(c: Int): Double {
        fun lin(v: Int) = (v / 255.0).let { if (it <= 0.04045) it / 12.92 else ((it + 0.055) / 1.055).pow(2.4) }
        return 0.2126 * lin(c shr 16 and 255) + 0.7152 * lin(c shr 8 and 255) + 0.0722 * lin(c and 255)
    }
    fun contrast(a: Int, b: Int): Double { val x = luminance(a); val y = luminance(b); return (max(x, y) + 0.05) / (min(x, y) + 0.05) }

    private fun hsl(c: Int): FloatArray {
        val r = (c shr 16 and 255) / 255f; val g = (c shr 8 and 255) / 255f; val b = (c and 255) / 255f
        val mx = max(r, max(g, b)); val mn = min(r, min(g, b)); val l = (mx + mn) / 2; val d = mx - mn
        if (d == 0f) return floatArrayOf(0f, 0f, l)
        val s = d / (1 - kotlin.math.abs(2 * l - 1))
        val h = when (mx) { r -> ((g - b) / d).mod(6f); g -> (b - r) / d + 2; else -> (r - g) / d + 4 } * 60
        return floatArrayOf(h, s, l)
    }
    private fun argb(h: Float, s: Float, l: Float, a: Int): Int {
        val k = (1 - kotlin.math.abs(2 * l - 1)) * s; val x = k * (1 - kotlin.math.abs((h / 60).mod(2f) - 1)); val m = l - k / 2
        val (r, g, b) = when ((h / 60).toInt() % 6) { 0 -> Triple(k, x, 0f); 1 -> Triple(x, k, 0f); 2 -> Triple(0f, k, x); 3 -> Triple(0f, x, k); 4 -> Triple(x, 0f, k); else -> Triple(k, 0f, x) }
        fun ch(v: Float) = ((v + m) * 255).toInt().coerceIn(0, 255)
        return (a shl 24) or (ch(r) shl 16) or (ch(g) shl 8) or ch(b)
    }
}

// The Looks sheet's row for it, under the wallpaper one: shown for every look, it acts on the house
@Composable
fun YouRow(look: Look, p: Palette) {
    val ctx = LocalContext.current
    val feel = LocalHapticFeedback.current
    var on by remember { mutableStateOf(You.on(ctx)) }
    Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(Words.of("House colours from the wallpaper"), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
            Text(Words.of("House roast takes the wallpaper's hue"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
        }
        Switch(on, { on = it; Haptics.toggle(feel, it); You.set(ctx, it) }, colors = switchColors(p), modifier = Modifier.testTag("house-you"))
    }
}
