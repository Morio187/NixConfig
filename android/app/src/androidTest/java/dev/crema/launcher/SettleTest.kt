package dev.crema.launcher

import android.appwidget.AppWidgetManager
import android.content.Context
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

// two widgets kept from before cells (a 2 × 2 and a 4 × 2, no place) over a full page of apps: they take the top rows,
// the apps follow in their order, the ones without room go to the front of the next page, none lost, none twice; page 1
// stays as it was. Pictures of page 1 and the app pages: files/shots/settle-*.png
class SettleTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    private fun shot(name: String) { rule.waitForIdle(); d.takeScreenshot(File(ctx.filesDir, "shots/settle-$name.png").apply { parentFile!!.mkdirs() }) }

    @Test fun oldWidgetsTakeTheTopRowsAndAppsFlowAfter() {
        InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("appwidget grantbind --package ${ctx.packageName} --user current").close()
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val k = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs 30 fake apps", k.size >= 30)
        val before = listOf("pins", "pages", "dock", "widgets", "widgetCells", "cellsBefore").associateWith { prefs.getString(it, null) }
        var s: ActivityScenario<HomeActivity>? = null
        var ids = emptyList<Int>()
        try {
            Widgets.init(ctx)
            val mgr = AppWidgetManager.getInstance(ctx)
            val info = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestListWidget::class.java.name }
            ids = List(2) { Widgets.host.allocateAppWidgetId().also { id -> assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider)) } }
            val pins = k.take(4)
            val page = k.subList(4, 28) // a full page
            ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
            // as kept before cells: sizes, no places
            prefs.edit().putString("look", "").putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("locked").putBoolean("addNew", false)
                .putString("pins", pins.joinToString("\n")).putString("dock", "")
                .putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(page), org.json.JSONArray(k.subList(28, 30)))).toString())
                .putString("widgets", "${ids[0]}@0:2:2,${ids[1]}@0:4:2").remove("widgetCells").remove("cellsBefore").commit()
            appPagesState.value = null
            s = ActivityScenario.launch(HomeActivity::class.java)
            rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
            d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
            shot("page1")
            node("pager").performTouchInput { swipeLeft() }
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("widget-${ids[1]}"), true).fetchSemanticsNodes().isNotEmpty() }
            Thread.sleep(1500) // the widgets draw their lists
            shot("page2")
            node("pager").performTouchInput { swipeLeft() }
            shot("page3")
            rule.waitUntil(5000) { Widgets.specs(ctx).all { it.x >= 0 } }
            val specs = Widgets.specs(ctx)
            assertEquals(listOf(ids[0] to (0 to 0), ids[1] to (0 to 2)), specs.map { it.id to (it.x to it.y) })
            val after = pages()
            assertEquals("page 1 as it was", pins, prefs.getString("pins", "")!!.split("\n"))
            // 24 cells less 4 + 8 covered: 12 stay, 12 go to the next page's front, before its own two
            assertEquals(page.take(12), after[0])
            assertEquals(page.drop(12) + k.subList(28, 30), after[1])
            assertTrue("the old three kept", prefs.getString("cellsBefore", null)!!.contains("@0:4:2"))
        } finally {
            s?.close()
            ids.forEach { Widgets.host.deleteAppWidgetId(it) }
            prefs.edit().apply { before.forEach { (key, v) -> if (v == null) remove(key) else putString(key, v) } }.commit()
            appPagesState.value = null
        }
    }
}
