package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

// the café looks' panels on screen (Surface.kt): a texture of their own that only lightens a latte panel and only darkens
// an espresso one, Earl Grey's second line inside the edge, the house's panel plain
class SurfaceLookTest {
    @get:Rule val rule = createComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val cafe = listOf("matcha", "earlgrey", "strawberry", "lavender", "diner", "gold", "renowned")

    // one 160 × 96 dp panel of the look's raised colour with its surface, as pixels; the rule takes its content once, so
    // the look it shows is state
    private val shown = mutableStateOf<Pair<String, Boolean>?>(null)
    private fun panel(id: String, dark: Boolean): IntArray {
        if (shown.value == null) rule.setContent {
            shown.value?.let { (id, dark) ->
                val look = Looks.byId(ctx, id); val p = look.palette(dark)
                val shape = RoundedCornerShape((14 * look.world.round).dp)
                Box(Modifier.size(160.dp, 96.dp).background(p.raised, shape).lookSurface(look, p, shape).testTag("s"))
            }
        }
        shown.value = id to dark
        rule.waitForIdle()
        val b = rule.onNodeWithTag("s").captureToImage().asAndroidBitmap()
        return IntArray(b.width * b.height).also { b.getPixels(it, 0, b.width, 0, 0, b.width, b.height) }.let { all ->
            // the middle only: corners, bevel and trim stay out
            val w = b.width; val h = b.height
            (h / 4 until h * 3 / 4).flatMap { y -> (w / 4 until w * 3 / 4).map { x -> all[y * w + x] } }.toIntArray()
        }
    }
    private fun lum(c: Int) = ((c shr 16) and 0xff) * 0.2126 + ((c shr 8) and 0xff) * 0.7152 + (c and 0xff) * 0.0722

    @Test fun theCafeTexturesShowAndNeverCostTheInk() {
        for (id in cafe) for (dark in listOf(false, true)) {
            val raised = lum(Looks.byId(ctx, id).palette(dark).raised.toArgb())
            val px = panel(id, dark)
            assertTrue("$id ${if (dark) "espresso" else "latte"}: the texture shows (${px.toSet().size} colours)", px.toSet().size > 1)
            if (dark) assertTrue("$id espresso: nothing lighter than the panel", px.all { lum(it) <= raised + 1.5 })
            else assertTrue("$id latte: nothing darker than the panel", px.all { lum(it) >= raised - 1.5 })
        }
    }

    @Test fun theHousePanelIsPlain() {
        assertEquals("the house draws no texture", 1, panel("", false).toSet().size)
    }

    @Test fun earlGreyDrawsItsSecondLine() {
        val look = Looks.byId(ctx, "earlgrey"); val p = look.palette(false)
        rule.setContent { Box(Modifier.size(160.dp, 96.dp).background(p.raised).lookSurface(look, p, RoundedCornerShape(0.dp)).testTag("s")) }
        val b = rule.onNodeWithTag("s").captureToImage().asAndroidBitmap()
        val d = ctx.resources.displayMetrics.density
        // the line runs inside the edge, 3 dp in (Trim.qml: edge + 2), down the middle of the left side
        val x = (3 * d).toInt(); val brass = p["brass"].toArgb()
        val near = (x - 2..x + 2).any { lum(b.getPixel(it, b.height / 2)) < lum(p.raised.toArgb()) - 4 || b.getPixel(it, b.height / 2) == brass }
        assertTrue("a line 3 dp inside the left edge", near)
    }

    // round 2: the outlines, buttons and sliders (Surface.kt lookShape, lookButton, lookTrack) on a green backdrop, a
    // pixel in dp where the look's shape must leave the backdrop showing or must fill it
    private val green = Color(0xFF00FF00).toArgb()
    // the rule takes its content once per test, so what it draws is state, as panel's
    private val slot = mutableStateOf<Triple<Int, Int, @androidx.compose.runtime.Composable () -> Unit>?>(null)
    private var set = false
    private fun drawn(w: Int, h: Int, content: @androidx.compose.runtime.Composable () -> Unit): (Float, Float) -> Int {
        if (!set) { set = true; rule.setContent { slot.value?.let { (sw, sh, c) -> Box(Modifier.size(sw.dp, sh.dp).background(Color(0xFF00FF00)).testTag("g")) { c() } } } }
        slot.value = Triple(w, h, content)
        rule.waitForIdle()
        val b = rule.onNodeWithTag("g").captureToImage().asAndroidBitmap()
        val d = ctx.resources.displayMetrics.density
        return { x, y -> b.getPixel(((if (x < 0) w + x else x) * d).toInt().coerceIn(0, b.width - 1), ((if (y < 0) h + y else y) * d).toInt().coerceIn(0, b.height - 1)) }
    }
    private fun panelOf(id: String): (Float, Float) -> Int {
        val look = Looks.byId(ctx, id); val p = look.palette(false); val shape = lookShape(look, (14 * look.world.round).dp)
        return drawn(160, 96) { Box(Modifier.size(160.dp, 96.dp).background(p.raised, shape).lookSurface(look, p, shape)) }
    }

    @Test fun earlGreyIsATagWithItsCornersCut() {
        val px = panelOf("earlgrey")
        assertEquals("the top-left corner is cut", green, px(4f, 4f))
        assertEquals("the top-right corner is cut", green, px(-4f, 4f))
        assertTrue("the foot keeps its corners", px(3f, -3f) != green && px(-3f, -3f) != green)
    }

    @Test fun renownedIsAShieldWithAFoot() {
        val px = panelOf("renowned")
        assertEquals("the foot curves in at the left", green, px(3f, -3f))
        assertEquals("and at the right", green, px(-3f, -3f))
        assertTrue("its point reaches the foot", px(80f, -2f) != green)
        assertTrue("the top is square", px(1.5f, 1.5f) != green)
    }

    @Test fun lavenderIsArchedAlongTheTop() {
        val px = panelOf("lavender")
        assertEquals("the top is round", green, px(6f, 6f))
        assertTrue("the foot is square", px(3f, -3f) != green)
    }

    @Test fun matchaHasBambooNodes() {
        val look = Looks.byId(ctx, "matcha"); val raised = lum(look.palette(false).raised.toArgb())
        val px = panelOf("matcha")
        assertTrue("a dark node across the top edge", (10 until 150).any { lum(px(it.toFloat(), 1f)) < raised - 30 })
        val house = panelOf("")
        assertTrue("the house's edge has none", (14 until 146).none { lum(house(it.toFloat(), 1f)) < lum(Looks.byId(ctx, "").palette(false).raised.toArgb()) - 30 })
    }

    @Test fun theButtons() {
        fun button(id: String): (Float, Float) -> Int {
            val look = Looks.byId(ctx, id); val p = look.palette(false)
            return drawn(160, 48) { Box(Modifier.size(160.dp, 48.dp).lookButton(look, p, p.raised, (12 * look.world.round).dp)) }
        }
        val pill = button("lavender")
        assertEquals("lavender's pill: round ends", green, pill(4f, 4f))
        assertTrue("its middle filled", pill(80f, 24f) != green)
        assertTrue("matcha's square: its corner filled", button("matcha")(0.5f, 0.5f) != green)
        val plate = button("renowned"); val mid = lum(plate(80f, 24f))
        assertTrue("renowned's bevel: lit along the top", lum(plate(80f, 1f)) > mid + 4)
        assertTrue("and shaded along the foot", lum(plate(80f, -1f)) < mid - 4)
    }

    @Test fun matchaSliderIsAStalk() {
        val look = Looks.byId(ctx, "matcha"); val p = look.palette(false)
        val px = drawn(216, 16) { Box(Modifier.size(216.dp, 16.dp).background(p.sunken).lookTrack(look, p)) }
        val ground = lum(p.sunken.toArgb())
        // six nodes in 216 dp: one at 36 dp
        assertTrue("a node at 36 dp", (35..37).any { lum(px(it.toFloat(), 8f)) < ground - 10 })
        val house = Looks.byId(ctx, "")
        val plain = drawn(216, 16) { Box(Modifier.size(216.dp, 16.dp).background(house.palette(false).sunken).lookTrack(house, house.palette(false))) }
        assertEquals("the house's track is plain", 1, (0 until 216).map { plain(it.toFloat(), 8f) }.toSet().size)
    }
}
