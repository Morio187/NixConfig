package dev.crema.launcher

import androidx.compose.ui.graphics.toArgb
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// the house tinted from a wallpaper keeps its text readable: AA (4.5:1) on every ground, in latte and espresso
class YouTest {
    private val house = JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks").getJSONObject(0)
    private fun palette(mode: String) = house.getJSONObject(mode).let { o ->
        Palette(o.keys().asSequence().associateWith { k ->
            val hex = o.getString(k).removePrefix("#"); val v = hex.toLong(16)
            androidx.compose.ui.graphics.Color(if (hex.length == 8) v.toInt() else (0xFF000000 or v).toInt())
        })
    }
    // a red, a blue, a green, a yellow, a grey and a near-black wallpaper
    private val seeds = listOf(0xffd03030, 0xff2050c0, 0xff30a050, 0xfff0d020, 0xff808080, 0xff101418).map { it.toInt() }
    private val pairs = listOf("ink" to "surface", "ink" to "raised", "ink" to "sunken", "inkSoft" to "surface", "inkSoft" to "raised",
        "accent" to "surface", "accentInk" to "accent")

    @Test fun textStaysReadableOnEverySeed() {
        for (mode in listOf("latte", "espresso")) for (seed in seeds) {
            val p = You.derive(palette(mode), seed)
            for ((fg, bg) in pairs) {
                val r = You.contrast(p[fg].toArgb(), p[bg].toArgb())
                assertTrue("$mode ${Integer.toHexString(seed)}: $fg on $bg is $r", r >= 4.5)
            }
        }
    }

    @Test fun meaningColoursAndEveryKeyStay() {
        val base = palette("latte")
        val p = You.derive(base, seeds[1])
        assertEquals(base.c.keys, p.c.keys)
        for (k in listOf("cherry", "sage", "shadow")) assertEquals(base[k], p[k])
        assertEquals("glass keeps its see-through", base.glass.alpha, p.glass.alpha, 0.01f)
    }

    @Test fun aBlueWallpaperMakesABlueAccent() {
        val a = You.derive(palette("latte"), seeds[1]).accent.toArgb()
        assertTrue("blue leads", (a and 255) > (a shr 16 and 255))
    }
}
