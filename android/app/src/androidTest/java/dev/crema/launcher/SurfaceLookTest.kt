package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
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
import kotlin.math.abs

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
            // the middle only: corners, bevel and trim stay out, and the paper panes in Matcha bar's corner (from 100 dp on)
            val w = b.width; val h = b.height
            (h / 4 until h * 3 / 4).flatMap { y -> (w / 4 until w * 5 / 8).map { x -> all[y * w + x] } }.toIntArray()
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

    private fun raisedOf(id: String) = lum(Looks.byId(ctx, id).palette(false).raised.toArgb())

    @Test fun earlGreyStandsOnASaucer() {
        val px = panelOf("earlgrey"); val raised = raisedOf("earlgrey")
        assertEquals("the foot is round at the left", green, px(3f, -3f))
        assertEquals("and at the right", green, px(-3f, -3f))
        assertTrue("the top keeps its corners", px(3f, 3f) != green && px(-3f, 3f) != green)
        assertTrue("a second line inside the foot", (-11..-7).any { lum(px(80f, it.toFloat())) < raised - 30 })
        assertTrue("none inside the top", (7..11).none { lum(px(80f, it.toFloat())) < raised - 30 })
    }

    @Test fun renownedWearsARosette() {
        val px = panelOf("renowned"); val raised = raisedOf("renowned")
        assertEquals("the panel starts below the rosette's top", green, px(80f, 4f))
        assertTrue("pleats over the top right corner", px(-17f, 2f) != green)
        assertTrue("darker than the panel", lum(px(-31f, 20f)) < raised - 20)
        assertEquals("nothing over the left corner", green, px(17f, 2f))
        assertTrue("the foot is square", px(2f, -2f) != green && px(-2f, -2f) != green)
    }

    @Test fun lavenderStandsTiedAtTheLeft() {
        val px = panelOf("lavender"); val raised = raisedOf("lavender")
        fun dark(x: IntRange) = x.sumOf { a -> (6..40).count { lum(px(a.toFloat(), it.toFloat())) < raised - 40 } }
        assertTrue("its heads at the left (${dark(2..28)})", dark(2..28) > 60)
        assertEquals("none at the right", 0, dark(132..157))
        assertTrue("the top and the foot are square", px(155f, 3f) != green && px(155f, -3f) != green)
    }

    @Test fun matchaHasPaperPanesAndASill() {
        val px = panelOf("matcha"); val raised = raisedOf("matcha")
        assertTrue("a frame between the panes at the right", (14..18).any { lum(px(-10f, it.toFloat())) < raised - 30 })
        assertTrue("none at the left", (14..18).none { lum(px(10f, it.toFloat())) < raised - 30 })
        assertTrue("a dark sill along the foot", listOf(10f, 80f, 150f).all { lum(px(it, -3f)) < raised - 30 })
        val house = panelOf("")
        assertTrue("the house has none", listOf(20f, 80f, 140f).none { lum(house(it, -3f)) < raisedOf("") - 30 })
    }

    @Test fun theButtons() {
        fun button(id: String): (Float, Float) -> Int {
            val look = Looks.byId(ctx, id); val p = look.palette(false)
            return drawn(160, 48) { Box(Modifier.size(160.dp, 48.dp).lookButton(look, p, p.raised, (12 * look.world.round).dp)) }
        }
        // a small tile has no room for the bundle or the rosette: they would lie on its icon and its switch
        fun marks(px: (Float, Float) -> Int, x: IntRange, y: IntRange, f: Double) = x.sumOf { a -> y.count { abs(lum(px(a.toFloat(), it.toFloat())) - f) > 25 } }
        val lav = button("lavender"); val face = lum(lav(80f, 12f))
        assertEquals("lavender's: no bundle at the left end", 0, marks(lav, 3..30, 6..42, face))
        val sill = button("matcha"); val leaf = lum(sill(80f, 24f))
        assertTrue("matcha's: a dark sill along the foot", listOf(10f, 80f, 150f).all { lum(sill(it, -1.3f)) < leaf - 25 })
        assertTrue("none along the top", (30..100).none { lum(sill(it.toFloat(), 4f)) < leaf - 25 })
        val prize = button("renowned"); val plain = lum(prize(80f, 24f))
        assertEquals("renowned's: no rosette over the switch", 0, marks(prize, 130..156, 6..42, plain))
        assertTrue("its face fills the tile to the top", prize(80f, 1.5f) != green)
    }

    @Test fun matchaSliderIsSiftedPowder() {
        val look = Looks.byId(ctx, "matcha"); val p = look.palette(false)
        val px = drawn(216, 24) { Box(Modifier.size(216.dp, 24.dp).background(p.sunken).lookTrack(look, p) { 0.5f }) }
        val ground = lum(p.sunken.toArgb())
        assertTrue("powder behind the scoop", listOf(30f, 60f, 90f).all { abs(lum(px(it, 15f)) - ground) > 10 })
        assertTrue("a bare tray ahead of it", listOf(140f, 170f, 200f).all { abs(lum(px(it, 12f)) - ground) < 3 })
        val house = Looks.byId(ctx, "")
        val plain = drawn(216, 16) { Box(Modifier.size(216.dp, 16.dp).background(house.palette(false).sunken).lookTrack(house, house.palette(false))) }
        assertEquals("the house's track is plain", 1, (0 until 216).map { plain(it.toFloat(), 8f) }.toSet().size)
    }

    // the next four worlds (Surface.kt lookShape, lookSurface, lookButton, lookTrack), each told apart by its outline at
    // real size: Small-town refill roofed like the gazebo, Phantom roast leaning like a thrown card, Cup and saucer inked
    // with a hard drop, Dalgona game pricked with a needle's dashed line
    @Test fun refillIsRoofedLikeTheGazebo() {
        val px = panelOf("refill")
        assertEquals("the top-left eave is open", green, px(3f, 3f))
        assertEquals("and the top-right", green, px(-3f, 3f))
        assertTrue("the ridge is the top's middle", px(80f, 1.5f) != green)
        assertTrue("the foot keeps its corners", px(1.5f, -1.5f) != green && px(-1.5f, -1.5f) != green)
    }

    @Test fun phantomLeansLikeAThrownCard() {
        val px = panelOf("phantom")
        assertEquals("the top-left is cut", green, px(4f, 3f))
        assertEquals("the foot-right is cut", green, px(-4f, -3f))
        assertTrue("the top-right and the foot-left stand", px(-1.5f, 1.5f) != green && px(1.5f, -1.5f) != green)
    }

    @Test fun cupAndSaucerIsInkedWithAHardDrop() {
        val look = Looks.byId(ctx, "cupsaucer"); val p = look.palette(false); val shape = lookShape(look, (14 * look.world.round).dp)
        val px = drawn(176, 112) { Box(Modifier.size(160.dp, 96.dp).background(p.raised, shape).lookSurface(look, p, shape)) }
        val raised = lum(p.raised.toArgb())
        assertTrue("a thick ink edge down the left", lum(px(1f, 48f)) < raised - 60)
        assertTrue("the drop beside the right edge", lum(px(161.5f, 50f)) < raised - 60)
        assertEquals("and nothing past it", green, px(168f, 50f))
    }

    @Test fun dalgonaIsPrickedInsideItsEdge() {
        val look = Looks.byId(ctx, "dalgona"); val raised = lum(look.palette(false).raised.toArgb())
        val px = panelOf("dalgona")
        // the dashed line runs the border and 3 dp in (Outline.qml: edge + 3): dashes and gaps down the left side
        val side = (20..76).map { lum(px(5f, it.toFloat())) }
        assertTrue("dashes", side.any { it < raised - 20 })
        assertTrue("and gaps", side.any { it > raised - 3 })
    }

    @Test fun theNextFourButtons() {
        fun button(id: String): (Float, Float) -> Int {
            val look = Looks.byId(ctx, id); val p = look.palette(false)
            return drawn(170, 56) { Box(Modifier.size(160.dp, 48.dp).lookButton(look, p, p.raised, (12 * look.world.round).dp)) }
        }
        val ink = button("cupsaucer")
        assertTrue("cup and saucer's inked: its edge", lum(ink(1f, 24f)) < lum(ink(80f, 24f)) - 60)
        assertTrue("and its drop", ink(161.5f, 30f) != green)
        val skew = button("phantom")
        assertEquals("phantom's skewed: its top-left cut", green, skew(3f, 3f))
        assertEquals("and its foot-right", green, skew(157f, 45f))
        assertTrue("its middle filled", skew(80f, 24f) != green)
        val gable = button("refill")
        assertEquals("refill's gable: its eaves open", green, gable(3f, 3f))
        assertTrue("its ridge filled", gable(80f, 1f) != green)
        val prick = button("dalgona"); val mid = lum(prick(80f, 24f))
        assertTrue("dalgona's pricked: a square corner", prick(0.5f, 0.5f) != green)
        assertTrue("a dashed line inside it", (10..150).map { lum(prick(it.toFloat(), 5f)) }.let { r -> r.any { it < mid - 20 } && r.any { it > mid - 3 } })
    }

    // the last four worlds, each told apart by its outline at real size: Ship's cat a riveted hull plate, Macrodata refill
    // an old screen bowed out, Twenty-two minutes taped across two corners, Hollow roast notched round at each corner
    @Test fun shipsCatIsARivetedHullPlate() {
        val px = panelOf("shipscat"); val raised = lum(Looks.byId(ctx, "shipscat").palette(false).raised.toArgb())
        assertEquals("the top-left is chamfered", green, px(3f, 3f))
        assertEquals("and the foot-right", green, px(-3f, -3f))
        assertTrue("the top's middle stands", px(80f, 1.5f) != green)
        assertTrue("a rivet in the corner", lum(px(8.5f, 8.5f)) < raised - 40)
    }

    @Test fun macrodataIsAnOldScreen() {
        val px = panelOf("macrodata")
        assertEquals("a round corner", green, px(2f, 2f))
        assertEquals("the top bows down to its corner", green, px(16f, 2f))
        assertTrue("and out at its middle", px(80f, 1f) != green)
    }

    @Test fun twentyTwoIsTapedAcrossTwoCorners() {
        val px = panelOf("twentytwo")
        assertTrue("tape across the top-right", lum(px(-8f, 8f)) < lum(px(8f, 8f)) - 15)
        assertTrue("and the foot-left", lum(px(8f, -8f)) < lum(px(-8f, -8f)) - 15)
    }

    @Test fun hollowRoastIsNotchedRound() {
        val px = panelOf("hollowroast")
        assertEquals("the top-left notched", green, px(6f, 6f))
        assertEquals("and the foot-right", green, px(-6f, -6f))
        assertTrue("the edge past the notch stands", px(12f, 1f) != green)
    }

    @Test fun theLastFourButtons() {
        fun button(id: String): (Float, Float) -> Int {
            val look = Looks.byId(ctx, id); val p = look.palette(false)
            return drawn(170, 56) { Box(Modifier.size(160.dp, 48.dp).lookButton(look, p, p.raised, (12 * look.world.round).dp)) }
        }
        val hull = button("shipscat")
        assertEquals("ship's cat's hull: a chamfer", green, hull(2f, 2f))
        assertTrue("its middle filled", hull(80f, 24f) != green)
        assertEquals("macrodata's screen: a round corner", green, button("macrodata")(1.5f, 1.5f))
        val tape = button("twentytwo")
        assertTrue("twenty-two's tape on the top-right", lum(tape(154f, 4f)) < lum(tape(80f, 24f)) - 15)
        assertEquals("hollow roast's notch", green, button("hollowroast")(2f, 2f))
    }

    @Test fun cupAndSaucerSliderIsABendyStraw() {
        val look = Looks.byId(ctx, "cupsaucer"); val p = look.palette(false)
        val px = drawn(216, 16) { Box(Modifier.size(216.dp, 16.dp).background(p.sunken).lookTrack(look, p)) }
        val ground = lum(p.sunken.toArgb())
        val row = (0 until 216).map { lum(px(it.toFloat(), 8f)) }
        assertTrue("stripes across it", row.any { it < ground - 10 } && row.any { it > ground - 2 })
    }

    // home's clock card at its page's full width (font 2.0) and at its own: what the outline puts outside it stays on the
    // screen, left and right, in every look (the page keeps homeMargin inside itself: fullBleed)
    // limit: only the clock card, and only text on cut-away edges; a part drawn on top of the card isn't seen here
    @Test fun noLooksClockCardIsCutOffAtTheScreensEdge() {
        val at = mutableStateOf("" to 1f); val seen = ArrayList<String>()
        rule.setContent { androidx.compose.runtime.key(at.value) { val look = Looks.byId(ctx, at.value.first)
            androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides androidx.compose.ui.unit.Density(ctx.resources.displayMetrics.density, at.value.second)) {
                Box(Modifier.size(360.dp, 260.dp).background(Color(0xFF00FF00)).testTag("g")) { Box(Modifier.padding(horizontal = homeMargin)) { Glance(look, look.palette(false), (14 * look.world.round).dp) } }
            } } }
        val d = ctx.resources.displayMetrics.density; var wide = 0 to ""
        for (look in Looks.all(ctx)) for (font in listOf(1f, 2f)) {
            at.value = look.id to font; rule.waitForIdle()
            // the weather and the next event come in on their own and make the card grow: the picture and the lines' places count
            // only together, so a picture the card grew under is taken again
            fun lines() = rule.onAllNodes(androidx.compose.ui.test.hasText("", substring = true), useUnmergedTree = true).fetchSemanticsNodes().map { it.boundsInRoot }
            var rows = lines(); var b = rule.onNodeWithTag("g").captureToImage().asAndroidBitmap()
            var tries = 0; while (true) { val now = lines(); if (now == rows) break; check(++tries <= 10) { "${look.id} at $font: the card never came to rest" }; rows = now; b = rule.onNodeWithTag("g").captureToImage().asAndroidBitmap() }
            val px = IntArray(b.width * b.height).also { b.getPixels(it, 0, b.width, 0, 0, b.width, b.height) }
            // GitHub's software renderer leaves one pixel at the picture's edge 6 steps off the ground: nothing an eye sees
            for (i in px.indices) { val c = px[i]; if ((c shr 16 and 255) <= 8 && (c shr 8 and 255) >= 247 && (c and 255) <= 8) px[i] = green }
            val cols = (0 until b.width).filter { x -> (0 until b.height).any { y -> px[y * b.width + x] != green } }
            val left = (cols.first() / d).toInt(); val right = ((b.width - 1 - cols.last()) / d).toInt()
            if (minOf(left, right) < 2) { seen += "${look.id} at $font: $left dp left, $right dp right, first column ${(0 until b.height).map { y -> px[y * b.width + cols.first()] }.filter { it != green }.let { c -> "${c.size} px, ${c.distinct().take(4).map { Integer.toHexString(it) }}" }}"
                b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, java.io.File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("clock-${look.id}-$font.png").outputStream()) }
            // nor does its edge cut into the card's text: no screen shows inside a line (a slit in a cloth's foot, a broken corner)
            for (r in rows) {
                val cut = (r.top.toInt() + 1 until (r.bottom - 2 * d).toInt()).sumOf { y -> (r.left.toInt() + 1 until r.right.toInt() - 1).count { x -> px.getOrElse(y * b.width + x) { 0 } == green } }
                if (cut > 0) seen += "${look.id} at $font: $cut px of the screen show in a line of text" }
            if (20 - minOf(left, right) > wide.first) wide = (20 - minOf(left, right)) to "${look.id} at $font"
        }
        android.util.Log.i("crema", "widest outline outside its card: ${wide.first} dp, ${wide.second}")
        assertTrue(seen.joinToString("\n"), seen.isEmpty())
    }
}
