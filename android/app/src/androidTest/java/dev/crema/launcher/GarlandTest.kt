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
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.size
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.unit.dp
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
import org.junit.Assert.assertTrue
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

// the dock cat's garland (Garland.kt dockGarland): strung behind the cat, so every pixel of the cat, a hat included,
// is the same with it as without it; one picture bare and one with a hat, for each kind
class DockGarlandTest {
    @get:Rule val rule = androidx.compose.ui.test.junit4.createComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun itHangsBehindTheCatAndItsHat() {
        val hat = """{"head":{"id":"beanie","c":"#d8a030"}}"""
        val kinds = listOf("christmas", "birthday", "halloween")
        val rows = listOf("" to null) + kinds.flatMap { listOf("" to it, hat to it) } + listOf(hat to null)
        rule.setContent {
            androidx.compose.foundation.layout.Column(androidx.compose.ui.Modifier.background(Color(0xff2b2724))) {
                for ((i, r) in rows.withIndex()) {
                    val g = r.second?.let { hung(it, 2026) }
                    SkinPreview("house", false, Color(0x40000000), androidx.compose.ui.Modifier.testTag("row$i")
                        .size(132.dp, 132.dp * 16 / 30).drawBehind { if (g != null) dockGarland(g, 0f) }, r.first)
                }
            }
        }
        rule.waitUntil(10000) { rule.onNodeWithTag("row0").captureToImage().asAndroidBitmap().let { b -> (0 until b.width).any { x -> b.getPixel(x, b.height * 2 / 3) != b.getPixel(0, 0) } } }
        rule.waitForIdle()
        fun px(i: Int) = rule.onNodeWithTag("row$i").captureToImage().asAndroidBitmap()
        val all = rule.onRoot().captureToImage().asAndroidBitmap()
        File(ctx.filesDir, "shots/dock-garland.png").apply { parentFile!!.mkdirs() }.outputStream().use { all.compress(Bitmap.CompressFormat.PNG, 100, it) }
        val bare = px(0); val hatted = px(rows.size - 1)
        val ground = bare.getPixel(0, 0)
        for ((i, r) in rows.withIndex()) if (r.second != null) {
            val with = px(i); val without = if (r.first.isEmpty()) bare else hatted
            var cat = 0; var hidden = 0
            // a colour step or two is the gradients' dither, which follows the row's place on screen; a garland is far more
            fun far(a: Int, b: Int) = listOf(16, 8, 0).any { kotlin.math.abs((a shr it and 0xff) - (b shr it and 0xff)) > 6 }
            // inside the cat's outline: its anti-aliased edge is part see-through by nature, the garland may show there
            fun inside(x: Int, y: Int) = (-1..1).all { dy -> (-1..1).all { dx -> without.getPixel((x + dx).coerceIn(0, with.width - 1), (y + dy).coerceIn(0, with.height - 1)) != ground } }
            for (y in 0 until with.height) for (x in 0 until with.width) if (inside(x, y)) {
                cat++; if (far(with.getPixel(x, y), without.getPixel(x, y))) hidden++
            }
            // behind it, the garland can only show through a pixel the cat leaves part see-through: a stray few at most
            assertTrue("${r.second}${if (r.first.isEmpty()) "" else " with a hat"}: $hidden cat pixels changed (of $cat)", hidden <= 5)
        }
    }
}
