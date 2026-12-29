package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// the largest display size (540 dpi at the Pixel's 1080 x 2410) with the largest font (2.0): a full page still shows its
// six rows, each app inside the page and tappable, and an app carried into the last row lands there. The screen's size,
// density and font go back after, also when it fails
class BigPageTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(240)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }

    @Test fun aFullPageAtTheLargestSizesShowsSixRows() {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val k = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs 24 fake apps", k.size >= 24)
        val before = listOf("pins", "pages", "dock").associateWith { prefs.getString(it, null) }
        val font = sh("settings get system font_scale").trim()
        var s: ActivityScenario<HomeActivity>? = null
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("locked").commit()
        Widgets.save(ctx, emptyList())
        try {
            sh("wm size 1080x2410"); sh("wm density 540"); Settled.font("2.0") // before home starts: a font change under it relaunches it, lost to the scenario
            // 23 apps and a free last place: the carried app goes there
            val page = k.take(23) + "~"
            prefs.edit().putString("pins", "").putString("dock", "").putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(page))).toString()).commit()
            appPagesState.value = null
            s = ActivityScenario.launch(HomeActivity::class.java)
            rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
            d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
            rule.waitForIdle()
            node("pager").performTouchInput { swipeLeft() }
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cell:0:22"), true).fetchSemanticsNodes().isNotEmpty() }
            rule.waitForIdle()
            d.takeScreenshot(File(ctx.filesDir, "shots/big-page.png").apply { parentFile!!.mkdirs() })
            val box = node("app-page-0").fetchSemanticsNode().boundsInRoot
            // each row's first app: inside the page, one row below the last
            // (bounds in root are cut by the page's clip: a row cut off shows as a shorter one)
            val rows = (0 until 6).map { r -> node("cell:0:${r * 4}").fetchSemanticsNode().boundsInRoot }
            rows.forEachIndexed { r, it -> assertTrue("row ${r + 1} inside the page and whole: $it in $box, row 1 ${rows[0]}",
                it.top >= box.top - 1 && it.bottom <= box.bottom + 1 && it.height >= rows[0].height - 2) }
            val tops = rows.map { it.top }
            assertTrue("six rows, each lower: $tops", tops.zipWithNext().all { (a, b) -> b > a + 10 })
            // each row takes a tap: an app's own long press opens its menu there
            for (r in 0 until 6) {
                node("cell:0:${r * 4 + 1}").performTouchInput { longClick() }
                rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
                d.pressBack(); rule.waitForIdle()
                rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isEmpty() }
            }
            // the first app carried into the last row's free place lands there
            // held at its plate's drawn middle (the page draws its tiles smaller here), the lifted plate starts where the
            // plate is drawn: its middle stays under the finger
            val from = node("cell:0:0")
            val cell = from.fetchSemanticsNode().boundsInRoot
            val tile = from.onChildAt(0).fetchSemanticsNode().boundsInRoot
            val f = (cell.height / tile.height).coerceIn(0.75f, 1f)
            assertTrue("drawn smaller here: $f", f < 0.99f)
            val side = 52 * ctx.resources.displayMetrics.density * prefs.getFloat("iconScale", 1f)
            val pivot = Offset(cell.center.x, cell.top)
            val drawn = pivot + (Offset(cell.center.x, tile.top + side / 2) - pivot) * f
            from.performTouchInput { down(drawn - cell.topLeft) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
            from.performTouchInput { moveBy(Offset(0f, -40f)) }
            rule.waitForIdle()
            val ghost = node("carried").fetchSemanticsNode().boundsInRoot.center
            assertEquals("x under the finger", drawn.x, ghost.x, 4f); assertEquals("y under the finger", drawn.y - 40f, ghost.y, 4f)
            val at = from.fetchSemanticsNode().positionInRoot
            val dst = node("cell:0:23").fetchSemanticsNode().boundsInRoot.center
            from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x - center.x) * (it + 1) / 8f, center.y - 40f + (dst.y - at.y - center.y + 40f) * (it + 1) / 8f)) } }
            rule.waitForIdle()
            from.performTouchInput { up() }
            rule.waitForIdle()
            val after = pages()[0]
            assertEquals("it sits in the last place: $after", 23, after.indexOf(k[0]))
            assertEquals(k.take(23).toSet(), after.filter { it != "~" }.toSet())
        } finally {
            s?.close()
            sh("wm size reset"); sh("wm density reset")
            Settled.font(font.takeIf { it.toFloatOrNull() != null } ?: "1.0")
            prefs.edit().apply { before.forEach { (key, v) -> putString(key, v) } }.commit()
            appPagesState.value = null
        }
    }
}
