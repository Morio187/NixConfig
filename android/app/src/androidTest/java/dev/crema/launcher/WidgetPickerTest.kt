package dev.crema.launcher

import android.appwidget.AppWidgetManager
import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// The widget picker: its search finds the test APK's own widget (TestListWidget, "Test list") and nothing for
// nonsense; a hold on it carried onto home's first app page drops it there; and a drop onto another widget places
// the new one just before it.
class WidgetPickerTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val mgr = AppWidgetManager.getInstance(ctx)
    private val testWidget = TestListWidget::class.java.name
    private var scenario: ActivityScenario<HomeActivity>? = null

    @Before fun start() {
        // bind without the system's dialog, as interact.sh grants it
        InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("appwidget grantbind --package ${ctx.packageName} --user current").close()
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false)
            .putInt("columns", 4).remove("hidden").putBoolean("rotate", false).putString("pages", "[[]]") // one empty app page: somewhere to drop
            // and it stays empty: apps an earlier test left looking new (disabled and back, a work profile paused) would join it
            // and take the long press (the full suite, 2026-12-22)
            .putBoolean("addNew", false).putStringSet("known", ctx.getSystemService(android.content.pm.LauncherApps::class.java).let { la ->
                la.profiles.flatMap { la.getActivityList(null, it) } }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }.toSet()).commit()
        appPagesState.value = null // the app pages are kept for the process: an earlier test's would fill the empty page
        Widgets.init(ctx)
        Widgets.specs(ctx).forEach { Widgets.host.deleteAppWidgetId(it.id) }
        Widgets.save(ctx, emptyList())
    }
    @After fun stop() {
        scenario?.close()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("addNew").commit()
        appPagesState.value = null
        Widgets.specs(ctx).forEach { Widgets.host.deleteAppWidgetId(it.id) }
        Widgets.save(ctx, emptyList())
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun launch() {
        scenario?.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(Until.gone(By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }
    private fun openPicker() {
        repeat(3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText("Widgets").fetchSemanticsNodes().isNotEmpty() } }.isSuccess &&
                runCatching { rule.onNodeWithText("Widgets").performClick() }.isSuccess) { rule.waitUntil(3000) { rule.onAllNodesWithTag("widget-search", true).fetchSemanticsNodes().isNotEmpty() }; return }
        }
        val dir = java.io.File(ctx.filesDir, "shots").apply { mkdirs() }
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, java.io.File(dir, "picker-no-menu.png").outputStream())
        throw AssertionError("home menu did not open; page holds ${ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("pages", null)}; menu items: ${rule.onAllNodes(hasClickAction(), true).fetchSemanticsNodes().mapNotNull { it.config.getOrNull(androidx.compose.ui.semantics.SemanticsProperties.Text)?.joinToString() }.take(8)}")
    }

    private fun keyboard() = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("dumpsys input_method")
        .let { android.os.ParcelFileDescriptor.AutoCloseInputStream(it).bufferedReader().readText() }.contains("mInputShown=true")
    @Test fun searchThenDragOntoAnAppPage() {
        launch()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) } // home's first app page
        rule.waitForIdle()
        openPicker()

        node("widget-search").performTextInput("zzzz no such widget")
        rule.waitForIdle()
        rule.onNodeWithText("No widgets match").assertExists()
        assertEquals(0, rule.onAllNodesWithTag("widget-pick-$testWidget", true).fetchSemanticsNodes().size)

        node("widget-search").performTextClearance()
        node("widget-search").performTextInput("test LIST") // a search ignores case
        rule.waitForIdle()
        node("widget-pick-$testWidget").assertExists()

        // hold, lift (the picker puts the keyboard away), then carry to the middle of home (the empty app page's grid) and
        // let go: home as it is once the keyboard is gone, as a hand's carry sees it (one let go in the same instant
        // dropped onto the page as laid out under the keyboard, which ends above the middle at a large display size)
        node("widget-pick-$testWidget").performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(1000); rule.waitForIdle() // the hold's timer runs on the clock, not on the events' times
        node("widget-pick-$testWidget").performTouchInput { moveBy(Offset(0f, 40f)) }
        rule.waitUntil(5000) { !keyboard() }; rule.mainClock.advanceTimeBy(500); rule.waitForIdle()
        val row = node("widget-pick-$testWidget").fetchSemanticsNode().boundsInRoot
        val to = node("home").fetchSemanticsNode().boundsInRoot.center - row.topLeft
        node("widget-pick-$testWidget").performTouchInput { val from = currentPosition()!!; for (i in 1..12) moveTo(from + (to - from) * (i / 12f)) }
        rule.waitForIdle()
        // a proof picture mid-carry: the provider's preview at its size, and the block it would take lit
        androidx.test.uiautomator.UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
            .takeScreenshot(java.io.File(ctx.filesDir, "shots/widget-picker-carry.png").apply { parentFile!!.mkdirs() })
        node("carried-widget").assertExists()
        node("widget-pick-$testWidget").performTouchInput { up() }
        rule.waitUntil(5000) { Widgets.specs(ctx).isNotEmpty() }
        val spec = Widgets.specs(ctx).single()
        assertEquals("dropped on the first app page", 0, spec.page)
        assertEquals(testWidget, mgr.getAppWidgetInfo(spec.id)?.provider?.className)
        rule.waitUntil(3000) { rule.onAllNodesWithTag("widgets", true).fetchSemanticsNodes().isEmpty() } // the picker closed
    }

    // a widget from the picker let go with no page or widget under the finger lands on the app page in view: over the
    // page selector, over the dock, and in the same instant as the lift, home still laid out under the search's keyboard
    @Test fun aWidgetLetGoOffThePageLandsOnThePageInView() {
        fun drop(where: String, instant: Boolean, to: () -> Offset) {
            Widgets.specs(ctx).forEach { Widgets.host.deleteAppWidgetId(it.id) }; Widgets.save(ctx, emptyList())
            launch()
            node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
            rule.waitForIdle()
            openPicker()
            node("widget-search").performTextInput("test LIST"); rule.waitForIdle() // its row to the top, under the keyboard
            val pick = node("widget-pick-$testWidget")
            pick.performTouchInput { down(center) }
            rule.mainClock.advanceTimeBy(1000); rule.waitForIdle()
            if (instant) { val d = to() - pick.fetchSemanticsNode().boundsInRoot.topLeft
                pick.performTouchInput { for (i in 1..12) moveTo(center + (d - center) * (i / 12f)); up() } }
            else {
                pick.performTouchInput { moveBy(Offset(0f, 40f)) }
                rule.waitUntil(5000) { !keyboard() }; rule.mainClock.advanceTimeBy(500); rule.waitForIdle()
                val d = to() - pick.fetchSemanticsNode().boundsInRoot.topLeft
                pick.performTouchInput { val from = currentPosition()!!; for (i in 1..12) moveTo(from + (d - from) * (i / 12f)) }
                rule.waitForIdle()
                pick.performTouchInput { up() }
            }
            try { rule.waitUntil(5000) { Widgets.specs(ctx).isNotEmpty() } } catch (e: Throwable) { throw AssertionError("$where: dropped nowhere", e) }
            assertEquals("$where: on the app page in view", 0, Widgets.specs(ctx).single().page)
        }
        drop("over the selector", false) { node("pager").fetchSemanticsNode().boundsInRoot.let { Offset(it.center.x, it.bottom + with(rule.density) { 20.dp.toPx() }) } }
        drop("over the dock", false) { node("dock").fetchSemanticsNode().boundsInRoot.center }
        drop("right after the lift", true) { node("home").fetchSemanticsNode().boundsInRoot.center }
    }

    // the drop's place among a page's widgets (ids here are only numbers: nothing is bound)
    @Test fun aDropOntoAWidgetGoesBeforeIt() {
        Widgets.save(ctx, listOf(Widgets.Spec(901, 0), Widgets.Spec(902, 0), Widgets.Spec(903, 1)))
        assertTrue(Widgets.place(ctx, Widgets.Spec(904), "widget:902"))
        assertEquals(listOf(901, 904, 902, 903), Widgets.specs(ctx).map { it.id })
        assertTrue(Widgets.place(ctx, Widgets.Spec(904), "cell:1:0")) // onto page 2's grid: last among its widgets
        assertEquals(listOf(901, 902, 903, 904), Widgets.specs(ctx).map { it.id })
        assertEquals(1, Widgets.specs(ctx).last().page)
        assertTrue(!Widgets.place(ctx, Widgets.Spec(904), "grid:0")) // page 1 stays as it is
        assertTrue(!Widgets.place(ctx, Widgets.Spec(904), null))
        Widgets.save(ctx, emptyList())
    }

    // an app asks to pin one of its widgets (here crema's own clock, crema being home): the look's confirm sheet, Add to
    // home, and the widget is bound and joins home's first app page
    @Test fun aWidgetAnAppPinsJoinsHome() {
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        try {
            dev.executeShellCommand("cmd package set-home-activity dev.crema.launcher/.HomeActivity") // only the default home confirms pins
            launch()
            rule.waitUntil(5000) { mgr.isRequestPinAppWidgetSupported } // the home role moves a moment later
            assertTrue(mgr.requestPinAppWidget(android.content.ComponentName(ctx, ClockWidget::class.java), null, null))
            rule.waitUntil(5000) { rule.onAllNodesWithTag("confirm-widget-pin", true).fetchSemanticsNodes().isNotEmpty() }
            node("confirm-widget-add").performClick()
            rule.waitUntil(5000) { Widgets.specs(ctx).isNotEmpty() }
            val spec = Widgets.specs(ctx).single()
            assertEquals(ClockWidget::class.java.name, mgr.getAppWidgetInfo(spec.id)?.provider?.className)
            assertEquals("on home's first app page", 0, spec.page)
        } finally {
            dev.executeShellCommand("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
        }
    }

    // the picker's suggested widgets lead it while nothing is searched: crema's own are among them; a search hides them
    @Test fun suggestedWidgetsLeadThePicker() {
        launch(); openPicker()
        rule.waitUntil(3000) { rule.onAllNodesWithTag("widget-suggest-${ClockWidget::class.java.name}", true).fetchSemanticsNodes().isNotEmpty() }
        node("widget-search").performTextInput("clock"); rule.waitForIdle()
        assertEquals(0, rule.onAllNodesWithTag("widget-suggest-${ClockWidget::class.java.name}", true).fetchSemanticsNodes().size)
    }
}
