package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// a measure, not a rule: at the Pixel's screen (1080 x 2410, 420 dpi), at font 1.0 and 2.0 and at the largest display
// size (540 dpi: the 320 dp smallest width), an app tile's own height, today's row pitch on a full page, and the page's
// height (the fixed grid's row is a sixth of it). Written to files/shots/rows.txt, with a picture of page 1 and the full page
class RowHeightTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(400)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private val before = listOf("pins", "pages", "dock").associateWith { prefs.getString(it, null) }

    private fun show(pages: List<List<String>>): ActivityScenario<HomeActivity> {
        prefs.edit().putString("pins", "").putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString()).commit()
        appPagesState.value = null
        val s = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
        return s
    }

    @Test fun rowsAtThePixelsSizes() {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val k = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs 24 fake apps", k.size >= 24)
        val font = sh("settings get system font_scale").trim()
        val out = StringBuilder()
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        Widgets.save(ctx, emptyList())
        try {
            sh("wm size 1080x2410")
            for ((dpi, scale) in listOf(420 to "1.0", 420 to "2.0", 540 to "1.0", 540 to "2.0")) {
                sh("wm density $dpi"); Settled.font(scale) // home is closed here (each show() is closed); applied before the next
                val dp = dpi / 160f
                val name = "$dpi-$scale"
                // one row: the tile at its own size
                var s = show(listOf(k.take(4)))
                d.takeScreenshot(File(ctx.filesDir, "shots/rows-$name-page1.png").apply { parentFile!!.mkdirs() })
                node("pager").performTouchInput { swipeLeft() }
                rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cell:0:0"), true).fetchSemanticsNodes().isNotEmpty() }
                rule.waitForIdle()
                val tile = node("cell:0:0").fetchSemanticsNode().boundsInRoot.height / dp
                val page = node("app-page-0").fetchSemanticsNode().boundsInRoot.height / dp
                s.close()
                val row = page / 6
                // a full page: today's pitch (it may fail to lay out at all: said, not thrown)
                val today = runCatching {
                    s = show(listOf(k.take(24)))
                    try {
                        node("pager").performTouchInput { swipeLeft() }
                        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cell:0:23"), true).fetchSemanticsNodes().isNotEmpty() }
                        rule.waitForIdle()
                        val first = node("cell:0:0").fetchSemanticsNode().boundsInRoot
                        val pitch = (node("cell:0:20").fetchSemanticsNode().boundsInRoot.top - first.top) / 5 / dp
                        d.takeScreenshot(File(ctx.filesDir, "shots/rows-$name-full.png"))
                        "pitch %.1f dp, tile drawn %.1f dp".format(pitch, first.height / dp)
                    } finally { s.close() }
                }.getOrElse { "a full page failed to lay out (${it.javaClass.simpleName})" }
                out.append("%s dpi font %s: tile %.1f dp; today: %s; page %.1f dp, new row %.1f dp; fits at full size: %s, else scale %.2f\n"
                    .format(dpi.toString(), scale, tile, today, page, row, tile <= row, row / tile))
            }
        } finally {
            sh("wm size reset"); sh("wm density reset")
            Settled.font(font.takeIf { it.toFloatOrNull() != null } ?: "1.0")
            prefs.edit().apply { before.forEach { (key, v) -> putString(key, v) } }.commit()
            appPagesState.value = null
            File(ctx.filesDir, "shots/rows.txt").writeText(out.toString())
        }
    }
}
