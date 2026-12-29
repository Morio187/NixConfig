package dev.crema.launcher

import android.appwidget.AppWidgetManager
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

// held and let go in place, an app or a widget stays where it was: in row 1 (under where Remove comes in while home
// shrinks) and row 3, not moved, wobbled under the touch slop, and lifted then let go next to where it was lifted; at
// the usual display size and the largest (540 dpi, font 2.0). Pages, dock and widgets are the same after
class PutBackTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(420)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private val keys = listOf("pins", "pages", "dock", "widgets", "widgetCells")
    private fun state() = keys.associateWith { prefs.getString(it, null) }

    @Test fun heldAndLetGoInPlaceNothingMoves() {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val apps = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs 12 fake apps", apps.size >= 12)
        sh("appwidget grantbind --package ${ctx.packageName} --user current")
        Widgets.init(ctx)
        val mgr = AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestListWidget::class.java.name }
        val ids = List(2) { Widgets.host.allocateAppWidgetId().also { id -> assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider)) } }
        val kept = state() + ("look" to prefs.getString("look", null))
        val font = sh("settings get system font_scale").trim()
        val slop = android.view.ViewConfiguration.get(ctx).scaledTouchSlop
        var s: ActivityScenario<HomeActivity>? = null
        val faults = mutableListOf<String>()
        try {
            for (big in listOf(false, true)) {
                s?.close() // home closed before the font changes: changed under it, it is relaunched and lost to the scenario
                if (big) { sh("wm size 1080x2410"); sh("wm density 540"); Settled.font("2.0") }
                else { sh("wm size 1080x2400"); sh("wm density 420"); Settled.font("1.0") }
                // A 2 × 2 in rows 1-2, B 2 × 2 in rows 3-4, both at the left; apps in the right half and the last two rows
                for (what in listOf("app:0", "app:4", "widget:0", "widget:1")) for (how in listOf("still", "wobble", "lift")) {
                    s?.close()
                    ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
                    prefs.edit().putString("look", "").putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("locked").putBoolean("addNew", false)
                        .putString("pins", "").putString("dock", "")
                        .putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(apps.take(12)))).toString())
                        .putString("widgets", "${ids[0]}@0:2:2,${ids[1]}@0:2:2").putString("widgetCells", "${ids[0]}@0:0,${ids[1]}@0:8").commit()
                    appPagesState.value = null
                    s = ActivityScenario.launch(HomeActivity::class.java)
                    rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
                    d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
                    rule.waitForIdle()
                    node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
                    rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("widget-${ids[1]}"), true).fetchSemanticsNodes().isNotEmpty() }
                    rule.waitForIdle()
                    val before = state()
                    val tag = if (what.startsWith("app")) "cell:0:${what.substringAfter(":")}" else "widget-${ids[what.substringAfter(":").toInt()]}"
                    val n = node(tag)
                    val bounds = n.fetchSemanticsNode().boundsInRoot
                    val remove0 = rule.onAllNodes(hasTestTag("remove"), true).fetchSemanticsNodes().firstOrNull()?.boundsInRoot
                    // in one input batch, as the other carry tests: the hold's time passes between the events
                    when (how) {
                        "still" -> n.performTouchInput { down(center); advanceEventTime(900) }
                        "wobble" -> n.performTouchInput { down(center); advanceEventTime(900); moveBy(Offset(slop * 0.4f, 0f)); moveBy(Offset(-slop * 0.7f, slop * 0.3f)) }
                        // lifted just past the slop, then let go a little back toward where it was taken
                        else -> n.performTouchInput { down(center); advanceEventTime(900); moveBy(Offset(0f, -(slop + 6f))); advanceEventTime(300); moveBy(Offset(0f, slop * 0.5f)) }
                    }
                    rule.waitForIdle(); Thread.sleep(400) // home shrinks while carrying
                    val removeNow = rule.onAllNodes(hasTestTag("remove"), true).fetchSemanticsNodes().firstOrNull()?.boundsInRoot
                    val cellNow = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().firstOrNull()?.boundsInRoot
                    val ghost = if (what.startsWith("app")) "carried" else "carried-widget"
                    if (how == "lift" && rule.onAllNodes(hasTestTag(ghost), true).fetchSemanticsNodes().isEmpty()) faults += "${if (big) "540" else "420"} $what lift: not lifted, no $ghost"
                    n.performTouchInput { up() }
                    rule.waitForIdle(); Thread.sleep(600)
                    d.pressBack(); rule.waitForIdle() // a menu left open by a still hold
                    val after = state()
                    if (after != before) faults += "${if (big) "540" else "420"} $what $how: at $bounds, after the shrink $cellNow; remove $remove0 -> $removeNow\n" +
                        keys.filter { before[it] != after[it] }.joinToString("\n") { "  $it: ${before[it]} -> ${after[it]}" }
                }
            }
            assertEquals("held and let go in place, nothing moves:\n" + faults.joinToString("\n"), 0, faults.size)
            // a deliberate drag onto Remove, just past the slop, still removes: row 1's app taken straight up to it
            s?.close()
            prefs.edit().putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(apps.take(12)))).toString())
                .putString("widgets", "${ids[0]}@0:2:2,${ids[1]}@0:2:2").putString("widgetCells", "${ids[0]}@0:0,${ids[1]}@0:8").commit()
            appPagesState.value = null
            s = ActivityScenario.launch(HomeActivity::class.java)
            rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
            d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
            rule.waitForIdle()
            node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cell:0:0"), true).fetchSemanticsNodes().isNotEmpty() }
            rule.waitForIdle()
            val a = node("cell:0:0")
            a.performTouchInput { down(center); advanceEventTime(900); moveBy(Offset(0f, -(slop + 6f))) }
            rule.waitForIdle(); Thread.sleep(400)
            val rm = node("remove").fetchSemanticsNode().boundsInRoot.center
            val at = a.fetchSemanticsNode().positionInRoot
            a.performTouchInput { val st = currentPosition()!!; repeat(6) { moveTo(st + (rm - at - st) * ((it + 1) / 6f)) } }
            rule.waitForIdle()
            a.performTouchInput { up() }
            rule.waitForIdle(); Thread.sleep(600)
            val left = org.json.JSONArray(prefs.getString("pages", "[]")).getJSONArray(0).let { l -> (0 until l.length()).map { l.getString(it) } }
            assertTrue("dragged onto Remove, it went: $left", apps[0] !in left)
        } finally {
            s?.close()
            sh("wm size reset"); sh("wm density reset")
            Settled.font(font.takeIf { it.toFloatOrNull() != null } ?: "1.0")
            ids.forEach { Widgets.host.deleteAppWidgetId(it) }
            prefs.edit().apply { kept.forEach { (k, v) -> if (v == null) remove(k) else putString(k, v) } }.commit()
            appPagesState.value = null
        }
    }
}
