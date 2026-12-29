package dev.crema.launcher

import androidx.compose.ui.graphics.vector.PathParser
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// the house's own icons as tools/export.js writes them (assets/house-glyphs.json, looks.json's world.house)
class HouseGlyphsTest {
    private val glyphs = JSONObject(File("src/main/assets/house-glyphs.json").readText())
    private val drawings = glyphs.getJSONObject("drawings")

    @Test fun everyDrawingParses() {
        assertTrue("no drawings (run tools/export.js)", drawings.length() > 20)
        fun ok(name: String, j: JSONObject) {
            assertTrue("$name: no outline", j.optString("d").isNotEmpty())
            for (k in listOf("d", "fill", "faint")) j.optString(k).takeIf { it.isNotEmpty() }?.let {
                assertTrue("$name.$k parses to nothing", PathParser().parsePathString(it).toNodes().isNotEmpty())
            }
        }
        for (n in drawings.keys()) drawings.getJSONObject(n).let { ok(n, it); it.optJSONObject("s")?.let { s -> ok("$n.s", s) } }
        val r = glyphs.getJSONObject("rule")
        for (k in listOf("stroke", "small", "smallAt", "faint")) assertTrue("rule.$k", r.getDouble(k) > 0)
    }

    // a swap names a house drawing or a Material glyph (whose font the phone doesn't carry, so only its name's form is checked)
    @Test fun swapsNameADrawingOrAMaterialGlyph() {
        val swap = glyphs.getJSONObject("swap")
        assertTrue(swap.length() > 0)
        for (k in swap.keys()) swap.getString(k).let { assertTrue("$k → $it", drawings.has(it) || Regex("[a-z0-9_]+").matches(it)) }
        assertTrue("catering's to-go cup is a drawing", drawings.has(swap.getString("takeout_dining")))
    }

    @Test fun theHouseAndItsSevenCafeLooksUseTheSet() {
        val looks = JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks")
        val house = (0 until looks.length()).map { looks.getJSONObject(it) }.filter { it.getJSONObject("world").getBoolean("house") }
        // and the five shaped looks, judged in greyscale before their own icons are drawn (Themes.js structures)
        assertEquals(listOf("", "matcha", "earlgrey", "strawberry", "lavender", "diner", "gold", "renowned",
            "templecrumb", "biggerboat", "marmalade", "pastrybox", "checkpoint"), house.map { it.getString("id") })
        assertTrue("a look with a world of its own", house.all { it.getJSONObject("world").isNull("props") })
    }
}
