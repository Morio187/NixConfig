package dev.crema.launcher

import android.appwidget.AppWidgetManager
import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.test.*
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

// a widget beside apps on one page: a widget carried over apps moves them aside while it is held, an app carried over a
// widget's cells moves that widget aside (or is refused when it has no room), nothing is saved until the drop, and the
// page comes back the same after a restart. Layout: widget A 2 × 2 at column 0, row 2 (cells 8, 9, 12, 13) of app page
// 0, eight apps in the free cells 0 to 7; app page 1 holds one more
class WidgetBesideAppsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val keys = listOf("pins", "pages", "dock", "widgets", "widgetCells", "cellsBefore")
    private val kept = keys.associateWith { prefs.getString(it, null) }
    private var s: ActivityScenario<HomeActivity>? = null
    private var ids = emptyList<Int>()
    private lateinit var apps: List<String>
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun bounds(tag: String) = node(tag).fetchSemanticsNode().boundsInRoot
    private fun lit() = rule.onAllNodes(SemanticsMatcher.expectValue(Landing, true), true).fetchSemanticsNodes().map { it.boundsInRoot }
    private fun saved() = keys.associateWith { prefs.getString(it, null) }
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    private fun at(id: Int) = Widgets.specs(ctx).first { it.id == id }.let { Triple(it.page, it.x, it.y) }
    // the middle of cell (col, row) of app page 0 as it is drawn now
    private fun cell(col: Int, row: Int) = bounds("app-page-0").let { Offset(it.left + it.width * (col + 0.5f) / 4, it.top + it.height * (row + 0.5f) / 6) }
    private fun cellRect(col: Int, row: Int) = bounds("app-page-0").let { val w = it.width / 4; val h = it.height / 6; Rect(it.left + col * w, it.top + row * h, it.left + (col + 1) * w, it.top + (row + 1) * h) }

    @Before fun start() {
        InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("appwidget grantbind --package ${ctx.packageName} --user current").close()
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        apps = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs 9 fake apps", apps.size >= 9)
        Widgets.init(ctx)
        val mgr = AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestListWidget::class.java.name }
        ids = List(4) { Widgets.host.allocateAppWidgetId().also { id -> org.junit.Assert.assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider)) } }
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("locked").putBoolean("addNew", false).commit()
        launch(listOf(apps.take(8), listOf(apps[8])), "${ids[0]}@0:2:2", "${ids[0]}@0:2")
    }
    @After fun stop() {
        s?.close()
        ids.forEach { Widgets.host.deleteAppWidgetId(it) }
        prefs.edit().apply { kept.forEach { (k, v) -> if (v == null) remove(k) else putString(k, v) } }.commit()
        appPagesState.value = null
    }
    private fun launch(pages: List<List<String>>, widgets: String, cells: String, dock: String = "") {
        s?.close()
        prefs.edit().putString("pins", "").putString("dock", dock).remove("cellsBefore")
            .putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString())
            .putString("widgets", widgets).putString("widgetCells", cells).commit()
        relaunch()
    }
    private fun relaunch() {
        s?.close()
        appPagesState.value = null
        s = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("widget-${ids[0]}"), true).fetchSemanticsNodes().isNotEmpty() }
        rule.waitForIdle()
    }
    // an app tile held till its menu shows, lifted, carried to `to` in steps; `atEnd` runs while it is still held there
    private fun carryApp(tag: String, to: () -> Offset, atEnd: () -> Unit) {
        val from = node(tag)
        from.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        from.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        val at = from.fetchSemanticsNode().positionInRoot
        val dst = to()
        from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x - center.x) * (it + 1) / 8f, center.y - 40f + (dst.y - at.y - center.y + 40f) * (it + 1) / 8f)) } }
        rule.waitForIdle(); Thread.sleep(300)
        atEnd()
        from.performTouchInput { up() }
        rule.waitForIdle(); Thread.sleep(500)
    }
    // A held by its lower right cell and carried so that cell is over cell (3, 2): its block's top left at (2, 1), cells
    // 6, 7, 10, 11, where apps 6 and 7 sit; `atEnd` runs while it is still held there
    private fun carryA(atEnd: () -> Unit) {
        val a = node("widget-${ids[0]}")
        a.performTouchInput { down(Offset(width * 0.75f, height * 0.75f)); advanceEventTime(900); moveBy(Offset(0f, -60f)) }
        rule.waitForIdle(); Thread.sleep(400) // home shrinks while carrying
        val dst = cell(3, 2)
        val from = a.fetchSemanticsNode().positionInRoot
        a.performTouchInput { val start = currentPosition()!!; repeat(8) { moveTo(start + (dst - from - start) * ((it + 1) / 8f)) } }
        rule.waitForIdle(); Thread.sleep(300)
        atEnd()
        a.performTouchInput { up() }
        rule.waitForIdle(); Thread.sleep(500)
    }

    @Test fun aWidgetCarriedOverAppsMovesThemAsideAndTheyStayOnDrop() {
        val was = saved()
        carryA {
            assertEquals("nothing saved while it is carried", was, saved())
            val block = bounds("widget-block")
            for (i in 0 until 8) assertFalse("app $i moved out of the lit block", bounds("cell:0:$i").overlaps(block))
            // A's own cells are free while it is carried: apps 6 and 7 flow into its first two
            assertEquals("app 6 into A's cell (0, 2)", cellRect(0, 2).center.x, bounds("cell:0:6").center.x, 2f)
            assertEquals(cellRect(0, 2).center.y, bounds("cell:0:6").center.y, 2f)
            assertEquals("app 7 into A's cell (1, 2)", cellRect(1, 2).center.x, bounds("cell:0:7").center.x, 2f)
            d.takeScreenshot(File(ctx.filesDir, "shots/widget-over-apps.png").apply { parentFile!!.mkdirs() })
        }
        assertEquals("A where it was let go", Triple(0, 2, 1), at(ids[0]))
        assertEquals("the apps as they were, in order", listOf(apps.take(8), listOf(apps[8])), pages())
        // settled as shown while carried: apps 6 and 7 in A's old cells, none under A
        assertEquals(cellRect(0, 2).center.x, bounds("cell:0:6").center.x, 2f)
        assertEquals(cellRect(0, 2).center.y, bounds("cell:0:6").center.y, 2f)
        val a = bounds("widget-${ids[0]}")
        for (i in 0 until 8) assertFalse("app $i beside A", bounds("cell:0:$i").overlaps(a.deflate(2f)))
    }

    @Test fun anAppCarriedOverAWidgetMovesItAsideAndTakesTheCell() {
        val was = saved()
        val a0 = bounds("widget-${ids[0]}")
        carryApp("cell:0:7", { cell(0, 2) }) {
            assertEquals("nothing saved while it is carried", was, saved())
            // A moved one cell to the right (the nearest block that leaves cell (0, 2) free), the place there lit
            assertEquals("A moved aside", cellRect(1, 2).left, bounds("widget-${ids[0]}").left, 2f)
            assertEquals(cellRect(0, 2).center.x, lit().single().center.x, 2f)
            assertEquals(cellRect(0, 2).center.y, lit().single().center.y, 2f)
            d.takeScreenshot(File(ctx.filesDir, "shots/app-over-widget.png").apply { parentFile!!.mkdirs() })
        }
        assertEquals("A stays where it moved aside to", Triple(0, 1, 2), at(ids[0]))
        assertEquals("the app in the place A left, a gap where it was", listOf(apps.take(7) + "~" + apps[7], listOf(apps[8])), pages())
        assertEquals(cellRect(0, 2).center.x, bounds("cell:0:8").center.x, 2f)
        assertEquals(a0.width, bounds("widget-${ids[0]}").width, 2f)
    }

    // a page of widgets only: A has nowhere to go, so an app carried from the dock over it is refused and goes back
    @Test fun anAppOverAWidgetWithNoRoomIsRefused() {
        launch(listOf(emptyList(), listOf(apps[8])), "${ids[1]}@0:2:2,${ids[0]}@0:2:2,${ids[2]}@0:2:2,${ids[3]}@0:2:6",
            "${ids[1]}@0:0,${ids[0]}@0:2,${ids[2]}@0:4,${ids[3]}@2:0", dock = apps[0])
        val was = saved()
        // home shrinks while an app is carried: A is measured against the page, not the screen
        fun rel() = bounds("app-page-0").let { pg -> bounds("widget-${ids[0]}").let { Offset((it.left - pg.left) / pg.width, (it.top - pg.top) / pg.height) } }
        val a0 = rel()
        carryApp("dock-0", { cell(0, 2) }) {
            val a1 = rel()
            assertEquals("A stays", a0.x, a1.x, 0.01f); assertEquals("A stays", a0.y, a1.y, 0.01f)
            assertEquals("no place lit", 0, lit().size)
        }
        assertEquals("all as it was", was, saved())
        assertTrue("the app back in the dock", rule.onAllNodes(hasTestTag("dock-0"), true).fetchSemanticsNodes().isNotEmpty())
    }

    @Test fun aWidgetBesideAppsSurvivesARestart() {
        carryA {}
        val was = saved()
        val tiles = (0 until 8).map { bounds("cell:0:$it") } + bounds("widget-${ids[0]}")
        relaunch()
        assertEquals("loaded as saved, nothing settled again", was, saved())
        val again = (0 until 8).map { bounds("cell:0:$it") } + bounds("widget-${ids[0]}")
        tiles.zip(again).forEachIndexed { i, (t, n) -> assertEquals("$i left", t.left, n.left, 1f); assertEquals("$i top", t.top, n.top, 1f) }
        assertEquals(Triple(0, 2, 1), at(ids[0]))
    }
}
