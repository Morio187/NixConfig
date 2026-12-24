package dev.crema.launcher

import androidx.compose.ui.graphics.toArgb
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// High contrast on every look, latte and espresso: the ink at AAA (7:1) on each ground, one ink for all three, nothing
// see-through but the shadow
class ContrastTest {
    private val looks = JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks")
    private fun palette(o: JSONObject) = Palette(o.keys().asSequence().associateWith { k ->
        val hex = o.getString(k).removePrefix("#"); val v = hex.toLong(16)
        androidx.compose.ui.graphics.Color(if (hex.length == 8) v.toInt() else (0xFF000000 or v).toInt())
    })

    @Test fun everyLookReadsAtFullInk() {
        for (i in 0 until looks.length()) for (mode in listOf("latte", "espresso")) {
            val l = looks.getJSONObject(i); val base = palette(l.getJSONObject(mode)); val p = Contrast.of(base)
            val what = "${l.getString("id").ifEmpty { "house" }} $mode"
            assertEquals(what, base.c.keys, p.c.keys)
            for (g in listOf("surface", "raised", "sunken", "glass")) if (g in p.c) {
                val r = You.contrast(p.ink.toArgb(), p[g].toArgb())
                assertTrue("$what: ink on $g is $r", r >= 7.0)
            }
            assertEquals(what, p.ink, p.inkSoft); assertEquals(what, p.ink, p.inkFaint)
            for ((k, v) in p.c) if (k != "shadow") assertEquals("$what: $k opaque", 1f, v.alpha, 0.001f)
            assertEquals(what, base["shadow"], p["shadow"])
            assertTrue("$what: accentInk on accent", You.contrast(p.accentInk.toArgb(), p.accent.toArgb()) >= 4.5)
        }
    }
}
