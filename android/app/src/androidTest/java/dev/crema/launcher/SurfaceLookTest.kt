package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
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
}
