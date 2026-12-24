package dev.crema.launcher

import android.graphics.Bitmap
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Rule
import org.junit.Test
import java.io.File
import java.time.LocalDate

// what hangs over the cat's window: the laptop's own dates, a drawing for each, and the room with today's
class GarlandTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private fun shot(name: String) = File(ctx.filesDir, "shots/$name.png").apply { parentFile!!.mkdirs() }

    @Test fun eachHolidayHangsItsOwn() = runBlocking {
        val js = CatJs.awaitOpen(ctx)!!
        val doc = """{"fields":{"club.json:birthday":{"v":"03-09"}}}"""
        suspend fun on(y: Int, m: Int, d: Int, doc: String? = null) = holidays(js, doc, LocalDate.of(y, m, d)).map { it.kind to it.colors.first() }
        fun of(id: String) = hung(id, 2026)!!.let { it.kind to it.colors.first() }
        assertEquals(listOf(of("christmas")), on(2026, 12, 24))
        assertEquals(listOf(of("midsummer")), on(2026, 6, 21))
        assertEquals(listOf(of("halloween")), on(2026, 10, 31))
        assertEquals("a plain day", emptyList<Any>(), on(2026, 9, 9))
        assertEquals("no birthday known", emptyList<Any>(), on(2026, 3, 9))
        assertEquals(listOf(of("birthday")), on(2026, 3, 9, doc))
        assertEquals("the coming year's name", "HAPPY 2027", holidays(js, null, LocalDate.of(2026, 12, 30)).last().text)
        for (id in js.call("(function () { return JSON.stringify(S.holidays.map(function (h) { return h.id; })); })").let { a -> org.json.JSONArray(a).let { j -> List(j.length()) { j.getString(it) } } }) assertNotNull("$id has a garland", hung(id, 2026))
    }

    @Test fun theyAreDrawn() {
        val ids = listOf("halloween", "christmas", "valentine", "easter", "newyear", "lunar", "midsummer", "birthday")
        val img = ImageBitmap(1000, 260 * ids.size)
        CanvasDrawScope().draw(Density(3f), LayoutDirection.Ltr, Canvas(img), Size(1000f, 260f * ids.size)) {
            drawRect(Color(0xFF6A7F96))
            ids.forEachIndexed { i, id -> translate(0f, i * 260f) { garland(hung(id, 2027)!!, Rect(110f, 40f, 890f, 240f), 0.4f) } }
        }
        shot("garlands").outputStream().use { img.asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test fun theRoomShowsToday() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("The cat's place")).fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("The cat's place").performClick()
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cat-place")).fetchSemanticsNodes().isNotEmpty() }
            Thread.sleep(6000); rule.mainClock.advanceTimeBy(600) // a cold sandbox answers first
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(shot("garland-room"))
        }
    }
}
