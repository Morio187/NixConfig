package dev.crema.launcher

import android.appwidget.AppWidgetHostView
import android.appwidget.AppWidgetManager
import android.content.Context
import android.view.View
import android.view.ViewGroup
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// A vertical drag on a list widget scrolls the list, as the Pixel Launcher's does; off the widget it still opens the
// drawer. Needs a widget provider with a list on the device (Gmail, a calendar agenda) and bind granted (interact.sh):
// without one it is skipped, not passed.
class WidgetScrollTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private var scenario: ActivityScenario<HomeActivity>? = null

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).putString("pages", "").commit()
    }
    @After fun stop() { scenario?.close(); Widgets.save(ctx, emptyList()) }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun drawerOpen() = rule.onAllNodesWithTag("drawer-grid", true).fetchSemanticsNodes().isNotEmpty() &&
        runCatching { node("drawer-grid").assertIsDisplayed() }.isSuccess

    private fun launch() {
        scenario?.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(Until.gone(By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }

    // the first view in the tree whose content can scroll in dir
    private fun scroller(v: View, dir: Int): View? = if (v.canScrollVertically(dir)) v
        else (v as? ViewGroup)?.let { g -> (0 until g.childCount).firstNotNullOfOrNull { scroller(g.getChildAt(it), dir) } }
    private fun hostView(v: View): AppWidgetHostView? = v as? AppWidgetHostView
        ?: (v as? ViewGroup)?.let { g -> (0 until g.childCount).firstNotNullOfOrNull { hostView(g.getChildAt(it)) } }
    // whether the placed widget's list can scroll in dir (on the main thread, where views are read)
    private fun canScroll(dir: Int): Boolean {
        var can = false
        scenario!!.onActivity { a -> can = hostView(a.window.decorView)?.let { scroller(it, dir) } != null }
        return can
    }

    // places the test list widget, 4 x 4 cells on home's second page, and waits for its list to fill; null if it
    // never shows one
    private fun placeScrollable(): Int? {
        Widgets.init(ctx)
        val mgr = AppWidgetManager.getInstance(ctx)
        // the test APK's own list widget (TestListWidget): the emulator's list widgets start empty
        for (info in mgr.getInstalledProvidersForProfile(null).filter { it.provider.className == TestListWidget::class.java.name }) {
            val id = Widgets.host.allocateAppWidgetId()
            if (!mgr.bindAppWidgetIdIfAllowed(id, info.provider)) { Widgets.host.deleteAppWidgetId(id); continue }
            Widgets.save(ctx, listOf(Widgets.Spec(id, 0, 4, 4)))
            launch()
            node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
            rule.waitForIdle()
            // a list fills in from its provider's service: give it time
            if (runCatching { rule.waitUntil(5000) { canScroll(1) } }.isSuccess) return id
            Widgets.host.deleteAppWidgetId(id)
        }
        return null
    }

    @Test fun dragOnAListWidgetScrollsItAndNotTheDrawer() {
        val id = placeScrollable()
        assertTrue("the test list widget showed no list", id != null)
        assumeTrue("the list starts at its top", !canScroll(-1))
        node("widget-$id").performTouchInput { swipeUp(startY = bottom * 0.8f, endY = top + height * 0.2f, durationMillis = 400) }
        rule.waitForIdle()
        assertTrue("drawer stayed shut", !drawerOpen())
        assertTrue("the list scrolled", canScroll(-1))
        // and back down: the drag down scrolls the list too, not the shade
        node("widget-$id").performTouchInput { swipeDown(startY = top + height * 0.2f, endY = bottom * 0.8f, durationMillis = 400) }
        rule.waitForIdle()
        assertTrue("drawer stayed shut", !drawerOpen())
        assertTrue("the list scrolled back", runCatching { rule.waitUntil(3000) { !canScroll(-1) } }.isSuccess)
        // off the widget, home's swipe still opens the drawer
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 250) }
        rule.waitForIdle()
        assertTrue("drawer opened from off the widget", drawerOpen())
    }
}
