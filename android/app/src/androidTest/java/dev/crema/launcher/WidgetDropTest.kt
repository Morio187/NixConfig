package dev.crema.launcher

import android.appwidget.AppWidgetManager
import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// a widget in cells: carried onto another widget's cells it takes them and that one moves to the nearest free block;
// TalkBack's move names the row and column; Undo after a removal brings back widgets, their cells and the pages
class WidgetDropTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val kept = listOf("pins", "pages", "dock", "widgets", "widgetCells", "cellsBefore").associateWith { prefs.getString(it, null) }
    private var s: ActivityScenario<HomeActivity>? = null
    private var ids = emptyList<Int>()
    private lateinit var apps: List<String>
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    private fun at(id: Int) = Widgets.specs(ctx).first { it.id == id }.let { Triple(it.page, it.x, it.y) }

    @Before fun start() {
        InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("appwidget grantbind --package ${ctx.packageName} --user current").close()
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        apps = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs 9 fake apps", apps.size >= 9)
        Widgets.init(ctx)
        val mgr = AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestListWidget::class.java.name }
        ids = List(2) { Widgets.host.allocateAppWidgetId().also { id -> assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider)) } }
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        // A 2 × 2 top left, B 2 × 2 beside it, eight apps after; a second page with one app
        prefs.edit().putString("look", "").putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("locked").putBoolean("addNew", false)
            .putString("pins", "").putString("dock", "")
            .putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(apps.take(8)), org.json.JSONArray(listOf(apps[8])))).toString())
            .putString("widgets", "${ids[0]}@0:2:2,${ids[1]}@0:2:2").putString("widgetCells", "${ids[0]}@0:0,${ids[1]}@2:0").commit()
        appPagesState.value = null
        s = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("widget-${ids[1]}"), true).fetchSemanticsNodes().isNotEmpty() }
        rule.waitForIdle()
    }
    @After fun stop() {
        s?.close()
        ids.forEach { Widgets.host.deleteAppWidgetId(it) }
        prefs.edit().apply { kept.forEach { (k, v) -> if (v == null) remove(k) else putString(k, v) } }.commit()
        appPagesState.value = null
    }

    @Test fun aWidgetCarriedOntoAnotherTakesItsCellsAndThatOneMovesAside() {
        val a = node("widget-${ids[0]}")
        a.performTouchInput { down(center + Offset(30f, 30f)); advanceEventTime(900); moveBy(Offset(0f, -60f)) } // its lower right cell: that cell goes where the finger lets go
        rule.waitForIdle()
        Thread.sleep(400) // home shrinks while carrying
        val page = node("app-page-0").fetchSemanticsNode().boundsInRoot
        val dst = Offset(page.left + page.width * 3.5f / 4, page.top + page.height * 1.5f / 6) // B's lower right cell
        val from = a.fetchSemanticsNode().positionInRoot
        a.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - from.x - center.x) * (it + 1) / 8f, center.y - 60f + (dst.y - from.y - center.y + 60f) * (it + 1) / 8f)) } }
        rule.waitForIdle()
        d.takeScreenshot(File(ctx.filesDir, "shots/widget-carry.png").apply { parentFile!!.mkdirs() }) // held over B's cells
        // lit: B's whole 2 × 2 block, where A lands; and the carried thing is A at its size, not a plate
        val shown = node("app-page-0").fetchSemanticsNode().boundsInRoot
        val lit = node("widget-block").fetchSemanticsNode().boundsInRoot
        val cw = shown.width / 4; val ch = shown.height / 6
        val inset = 4 * ctx.resources.displayMetrics.density * shown.width / node("app-page-0").fetchSemanticsNode().size.width
        assertEquals("block left", shown.left + 2 * cw + inset, lit.left, 3f); assertEquals("block top", shown.top + inset, lit.top, 3f)
        assertEquals("block width", 2 * cw - 2 * inset, lit.width, 3f); assertEquals("block height", 2 * ch - 2 * inset, lit.height, 3f)
        val ghost = node("carried-widget").fetchSemanticsNode().boundsInRoot
        assertEquals("the ghost is the size of the block it would take", lit.width + 2 * inset, ghost.width, 4f)
        a.performTouchInput { up() }
        rule.waitForIdle()
        Thread.sleep(500)
        d.takeScreenshot(File(ctx.filesDir, "shots/widget-drop.png").apply { parentFile!!.mkdirs() })
        assertEquals("A on B's cells", Triple(0, 2, 0), at(ids[0]))
        assertEquals("B to the nearest free block", Triple(0, 0, 0), at(ids[1]))
        assertEquals("the apps as they were", listOf(apps.take(8), listOf(apps[8])), pages())
    }

    @Test fun talkBacksMoveNamesTheRowAndColumn() {
        val acts = node("widget-${ids[1]}").fetchSemanticsNode().config[androidx.compose.ui.semantics.SemanticsActions.CustomActions]
        val move = acts.first { it.label.startsWith("Move to page 3") }
        assertEquals("Move to page 3, row 1, column 1", move.label)
        InstrumentationRegistry.getInstrumentation().runOnMainSync { move.action() }
        rule.waitForIdle()
        assertEquals(Triple(1, 0, 0), at(ids[1]))
        assertEquals("page 3's app after it", listOf(apps.take(8), listOf(apps[8])), pages())
    }

    @Test fun undoAfterARemovalBringsBackWidgetsCellsAndPages() {
        val was = listOf("widgets", "widgetCells", "pages").associateWith { prefs.getString(it, null) }
        val acts = node("widget-${ids[1]}").fetchSemanticsNode().config[SemanticsActions.CustomActions]
        InstrumentationRegistry.getInstrumentation().runOnMainSync { acts.first { it.label == "Remove" }.action() }
        rule.waitForIdle()
        assertTrue("gone", Widgets.specs(ctx).none { it.id == ids[1] })
        node("undo").performClick()
        rule.waitForIdle()
        assertEquals(was, listOf("widgets", "widgetCells", "pages").associateWith { prefs.getString(it, null) })
        node("widget-${ids[1]}").assertExists()
    }

    // a removal, then a TalkBack move within Undo's 5 s: the move ends the Undo window, so Undo can't take the move back
    @Test fun aMoveAfterARemovalEndsTheUndoWindow() {
        val remove = node("widget-${ids[1]}").fetchSemanticsNode().config[SemanticsActions.CustomActions].first { it.label == "Remove" }
        InstrumentationRegistry.getInstrumentation().runOnMainSync { remove.action() }
        rule.waitForIdle()
        node("undo").assertExists()
        val move = node("widget-${ids[0]}").fetchSemanticsNode().config[SemanticsActions.CustomActions].first { it.label.startsWith("Move to page 3") }
        InstrumentationRegistry.getInstrumentation().runOnMainSync { move.action() }
        rule.waitForIdle()
        rule.waitUntil(3000) { rule.onAllNodes(hasTestTag("undo"), true).fetchSemanticsNodes().isEmpty() }
        assertEquals("the move stands", 1, at(ids[0]).first)
        assertTrue("the removal stands", Widgets.specs(ctx).none { it.id == ids[1] })
    }

    // proof pictures mid-carry: a 4 × 2 and a 2 × 2 each held over the page, its block lit (files/shots/carry-4x2.png, carry-2x2.png)
    @Test fun picturesOfWideAndSquareWidgetsCarried() {
        // on a light and a dark wallpaper: the lit block must read on both
        for ((wall, tone) in listOf("light" to 0xffe8e4dc.toInt(), "dark" to 0xff161616.toInt())) {
        s?.close()
        android.app.WallpaperManager.getInstance(ctx).setBitmap(android.graphics.Bitmap.createBitmap(108, 240, android.graphics.Bitmap.Config.ARGB_8888).apply { eraseColor(tone) }, null, true, android.app.WallpaperManager.FLAG_SYSTEM)
        prefs.edit().putString("widgets", "${ids[0]}@0:2:2,${ids[1]}@0:4:2").putString("widgetCells", "${ids[0]}@0:0,${ids[1]}@0:2").commit()
        appPagesState.value = null
        s = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("widget-${ids[1]}"), true).fetchSemanticsNodes().isNotEmpty() }
        rule.waitForIdle()
        for ((id, name, col, row) in listOf(Quad(ids[1], "carry-4x2-$wall", 1.5f, 4.5f), Quad(ids[0], "carry-2x2-$wall", 2.5f, 4.5f))) {
            val n = node("widget-$id")
            n.performTouchInput { down(Offset(width * 0.25f, height * 0.25f)); advanceEventTime(900); moveBy(Offset(0f, -60f)) }
            rule.waitForIdle(); Thread.sleep(400)
            val page = node("app-page-0").fetchSemanticsNode().boundsInRoot
            val dst = Offset(page.left + page.width * col / 4, page.top + page.height * row / 6)
            val from = n.fetchSemanticsNode().positionInRoot
            n.performTouchInput { val start = currentPosition()!!; repeat(8) { moveTo(start + (dst - from - start) * ((it + 1) / 8f)) } }
            rule.waitForIdle(); Thread.sleep(300)
            node("widget-block").assertExists()
            // only the block is lit: no app ring under the widget
            assertEquals(1, rule.onAllNodes(androidx.compose.ui.test.SemanticsMatcher.expectValue(Landing, true), true).fetchSemanticsNodes().size)
            d.takeScreenshot(File(ctx.filesDir, "shots/$name.png").apply { parentFile!!.mkdirs() })
            n.performTouchInput { up() }
            rule.waitForIdle(); Thread.sleep(500)
        }
        }
    }
    private data class Quad(val a: Int, val b: String, val c: Float, val d: Float)
}
