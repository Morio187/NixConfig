package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

// "High contrast" (Home settings → Look): Android's high-contrast text reaches View text only, never crema's Compose
// text, so crema has its own. On, every palette home wears is redrawn: the ink at least 7:1 (AAA) on each ground, the
// soft and faint inks the same full ink, and the glass and every see-through colour opaque. Until the switch is
// touched it follows the phone's own high-contrast text
object Contrast {
    internal val state = mutableStateOf<Boolean?>(null) // internal: a test starts it over
    fun on(ctx: Context): Boolean = state.value ?: ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).let {
        if (it.contains("contrast")) it.getBoolean("contrast", false) else system(ctx) }.also { state.value = it }
    fun set(ctx: Context, v: Boolean) { state.value = v; ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("contrast", v).apply() }
    // a hidden setting, but readable without a permission; a phone that refuses it reads as off
    // shortcut: read once per run, so the phone's switch turned while crema runs shows at its next start; follow a ContentObserver if that matters
    fun system(ctx: Context) = try { android.provider.Settings.Secure.getInt(ctx.contentResolver, "high_text_contrast_enabled", 0) == 1 } catch (e: Exception) { false }

    fun of(base: Palette): Palette {
        val c = base.c.mapValues { (k, v) -> if (k == "shadow") v else v.copy(alpha = 1f) }.toMutableMap()
        var ink = base.ink.toArgb()
        for (g in listOf("surface", "raised", "sunken", "glass")) c[g]?.let { ink = You.readable(ink, it.toArgb(), 7.0) }
        for (k in listOf("ink", "inkSoft", "inkFaint")) c[k] = Color(ink)
        c["accentInk"] = Color(You.readable(base.accentInk.toArgb(), base.accent.copy(alpha = 1f).toArgb(), 7.0))
        return Palette(c)
    }

    // the look as home wears it: itself while off
    @Composable
    fun of(look: Look): Look {
        val on = on(LocalContext.current)
        return remember(look, on) { if (!on) look else Look(look.id, look.name, look.about, of(look.latte), of(look.espresso), look.world, look.seed, look.style, aboutDe = look.aboutDe) }
    }
}

// a tile's name: on the wallpaper, while high contrast is on, it sits on a plate of the look's ground in its ink
@Composable
fun ContrastLabel(text: String, look: Look, p: Palette, onWall: Boolean) {
    if (onWall && Contrast.on(LocalContext.current)) Box(Modifier.background(p.surface, RoundedCornerShape(6.dp))) { TileLabel(text, look, p, false) }
    else TileLabel(text, look, p, onWall)
}
