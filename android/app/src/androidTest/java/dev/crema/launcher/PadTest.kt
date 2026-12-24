package dev.crema.launcher

import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.provider.MediaStore
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import java.io.File

// the order pad: drawn on, put away and still there, wiped, and kept as a picture with the ink on it
class PadTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val old = napkins()

    @Before fun clear() { PadInk.strokes.clear() }
    @After fun back() { PadInk.strokes.clear(); (napkins() - old).forEach { ctx.contentResolver.delete(it, null, null) } }

    // only the pictures crema itself saved: without a permission it sees no others
    private fun napkins(): Set<Uri> = ctx.contentResolver.query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, arrayOf("_id"), "relative_path = 'Pictures/Napkins/'", null, null)!!.use { c ->
        buildSet { while (c.moveToNext()) add(Uri.withAppendedPath(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, c.getString(0))) }
    }
    private fun there(tag: String) = rule.onAllNodes(hasTestTag(tag)).fetchSemanticsNodes().isNotEmpty()
    private fun open() {
        rule.waitUntil(8000) { there("home") }
        rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("More")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasText("Order pad")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Order pad").performClick()
        rule.waitUntil(5000) { there("pad") }
    }
    private fun line() = rule.onNodeWithTag("pad").performTouchInput { swipe(Offset(width * 0.2f, height * 0.3f), Offset(width * 0.8f, height * 0.7f), 300) }

    @Test fun aDrawingStaysIsWipedAndIsKept() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            rule.onNodeWithText("Keep").assertIsNotEnabled()
            line()
            rule.waitForIdle()
            d.takeScreenshot(File(ctx.filesDir, "shots/pad.png").apply { parentFile!!.mkdirs() })
            d.click(d.displayWidth / 2, d.displayHeight / 12) // beside it: stays
            rule.waitForIdle(); assertTrue("a tap beside it put the pad away", there("pad"))
            d.pressBack(); rule.waitUntil(5000) { !there("pad") }
            open(); assertEquals("back lost the drawing", 1, PadInk.strokes.size)
            rule.onNodeWithText("Throw away").performClick(); rule.waitForIdle()
            assertEquals(0, PadInk.strokes.size)
            line(); rule.waitForIdle()
            rule.onNodeWithText("Keep").performClick()
            rule.waitUntil(8000) { !there("pad") }
        }
        val new = napkins() - old
        assertEquals(1, new.size)
        val b = ctx.contentResolver.openInputStream(new.first())!!.use { BitmapFactory.decodeStream(it) }
        b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, File(ctx.filesDir, "shots/kept.png").outputStream())
        assertEquals("the paper is see-through", 255, Color.alpha(b.getPixel(b.width / 2, b.height / 10)))
        fun light(x: Float, y: Float) = Color.luminance(b.getPixel((b.width * x).toInt(), (b.height * y).toInt()))
        assertTrue("no ink in the picture", kotlin.math.abs(light(0.5f, 0.5f) - light(0.5f, 0.1f)) > 0.2f)
    }
}
