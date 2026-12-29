package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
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

// FEATURES-TODO 1: Undo after a removal (the layout exactly as before, a widget's id kept until the bar goes), and the
// Remove and Uninstall targets while an app is carried. Setup and helpers as InteractionTest's; tools/fakeapps.sh's apps
class UndoTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs get() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        Undo.settle()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { scenario.close(); Undo.settle(); Widgets.save(ctx, emptyList()) }

    private fun relaunch() {
        scenario.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun toPage(n: Int) { repeat(n) { node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }; rule.waitForIdle() } }
    private fun fakeKeys(): Pair<List<android.content.pm.LauncherActivityInfo>, List<String>> {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 6)
        return fakes to fakes.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
    }
    private fun layout(pins: List<String>, pages: List<List<String>>, dock: List<String>) {
        prefs.edit().putString("pins", pins.joinToString("\n")).putString("dock", dock.joinToString("\n"))
            .putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString()).commit()
        appPagesState.value = null
        relaunch()
    }
    private fun saved() = listOf("pins", "pages", "dock").map { prefs.getString(it, null) }
    private fun <T> keepingLayout(body: () -> T): T {
        val pinsBefore = prefs.getString("pins", null); val pagesBefore = prefs.getString("pages", null); val dockBefore = prefs.getString("dock", null)
        try { return body() } finally { prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).putString("dock", dockBefore).commit(); appPagesState.value = null }
    }
    private fun carry(from: SemanticsNodeInteraction, to: String, during: () -> Unit = {}) {
        from.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        from.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).waitForIdle()
        during()
        val dst = node(to).fetchSemanticsNode().boundsInRoot.center
        val at = from.fetchSemanticsNode().positionInRoot
        from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x - center.x) * (it + 1) / 8f, center.y - 40f + (dst.y - at.y - center.y + 40f) * (it + 1) / 8f)) } }
        rule.waitForIdle()
        from.performTouchInput { up() }
        rule.waitForIdle()
    }
    private fun onPage(label: String, cell: String) = rule.onNode(hasText(label) and hasAnyAncestor(hasTestTag(cell)), true)
    // the bar's five seconds: on the rule's clock, and in real time too
    private fun barGoes() {
        rule.mainClock.advanceTimeBy(6000)
        rule.waitUntil(8000) { rule.onAllNodesWithTag("undo-bar", true).fetchSemanticsNodes().isEmpty() }
    }
    private fun placeWidget(): Int {
        Widgets.init(ctx)
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.configure == null }
        val id = Widgets.host.allocateAppWidgetId()
        assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider))
        Widgets.save(ctx, listOf(Widgets.Spec(id, 0, 2, 2)))
        prefs.edit().putString("pages", "").commit()
        appPagesState.value = null
        relaunch()
        toPage(1)
        node("widget-$id").assertIsDisplayed()
        return id
    }
    private fun carryWidget(id: Int) {
        node("widget-$id").performTouchInput { down(center); advanceEventTime(900); moveBy(Offset(0f, -60f)) }
        rule.waitForIdle()
        val zone = node("remove").fetchSemanticsNode().boundsInRoot.center
        val at = node("widget-$id").fetchSemanticsNode().positionInRoot
        node("widget-$id").performTouchInput {
            repeat(10) { moveTo(Offset(center.x + (zone.x - at.x - center.x) * (it + 1) / 10f, center.y - 60f + (zone.y - at.y - center.y + 60f) * (it + 1) / 10f)) }
            up()
        }
        rule.waitForIdle()
    }

    // while something is carried home steps down and Remove / Uninstall sit in the strip it frees, as on the Pixel: they
    // cover no row (the user: "the remove when moving apps covers the top lane"), and a drop on the top row lands there
    @Test fun theTargetsLeaveTheTopRowFree() = keepingLayout {
        val (fakes, k) = fakeKeys()
        val look = InstrumentationRegistry.getArguments().getString("look") ?: "" // the house; `-e look matcha` for another
        prefs.edit().putInt("columns", 4).putString("look", look).commit()
        layout(emptyList(), listOf(listOf("~", k[1], "~", "~", k[4])), listOf(k[5]))
        toPage(1)
        val rest = node("cell:0:0").fetchSemanticsNode().boundsInRoot
        carry(onPage(fakes[4].label.toString(), "cell:0:4"), "cell:0:0") {
            val dir = java.io.File(ctx.filesDir, "shots").apply { mkdirs() }
            InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()
                ?.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, java.io.File(dir, "carry-${look.ifEmpty { "house" }}.png").outputStream())
            val row = (0..3).map { node("cell:0:$it").fetchSemanticsNode().boundsInRoot }
            for (t in listOf("remove", "uninstall")) rule.onAllNodesWithTag(t, true).fetchSemanticsNodes().also { assertTrue("$t shown", it.isNotEmpty()) }
                .forEach { n -> row.forEachIndexed { i, c -> assertTrue("$t over the top row's place $i: ${n.boundsInRoot} / $c", !n.boundsInRoot.overlaps(c)) } }
        }
        val first = org.json.JSONArray(prefs.getString("pages", "[]")).getJSONArray(0)
        assertEquals("let go on the top row's first place", k[4], first.getString(0))
        carry(onPage(fakes[1].label.toString(), "cell:0:1"), "remove")
        assertTrue("Remove still removes", k[1] !in prefs.getString("pages", "")!!.replace("\\/", "/"))
        rule.mainClock.advanceTimeBy(1000); rule.waitForIdle()
        assertEquals("home springs back", rest.top, node("cell:0:0").fetchSemanticsNode().boundsInRoot.top, 1f)
    }

    // an app let go on Remove comes back with Undo: pins, pages and dock exactly as before, the app in its own place
    @Test fun undoBringsBackARemovedApp() = keepingLayout {
        val (fakes, k) = fakeKeys()
        layout(listOf(k[3]), listOf(listOf(k[0], k[1]), listOf(k[2])), listOf(k[4], k[5]))
        val before = saved()
        toPage(1)
        carry(onPage(fakes[0].label.toString(), "cell:0:0"), "remove")
        assertTrue("removed", k[0] !in prefs.getString("pages", "")!!.replace("\\/", "/"))
        node("undo").performClick(); rule.waitForIdle()
        assertEquals(before, saved())
        onPage(fakes[0].label.toString(), "cell:0:0").assertExists()
        node("undo-bar").assertDoesNotExist()
    }

    // without Undo the removal stands once the bar has gone
    @Test fun aRemovalStandsAfterTheBar() = keepingLayout {
        val (fakes, k) = fakeKeys()
        layout(emptyList(), listOf(listOf(k[0], k[1])), listOf(k[4]))
        toPage(1)
        carry(onPage(fakes[0].label.toString(), "cell:0:0"), "remove")
        node("undo-bar").assertExists()
        barGoes()
        assertTrue("still removed", k[0] !in prefs.getString("pages", "")!!.replace("\\/", "/"))
    }

    // a removed widget keeps its id with the host while Undo is offered; Undo brings it back to its page and size
    @Test fun undoBringsBackARemovedWidget() {
        val id = placeWidget()
        val spec = Widgets.specs(ctx).single { it.id == id }
        carryWidget(id)
        assertTrue("off home", Widgets.specs(ctx).none { it.id == id })
        assertTrue("its id kept meanwhile", id in Widgets.host.appWidgetIds)
        node("undo").performClick(); rule.waitForIdle()
        assertEquals(spec.entry(), Widgets.specs(ctx).single { it.id == id }.entry())
        node("widget-$id").assertExists()
    }

    // once the bar goes, the removed widget's id is let go
    @Test fun aRemovedWidgetsIdGoesWithTheBar() {
        val id = placeWidget()
        carryWidget(id)
        barGoes()
        assertTrue("its id let go", id !in Widgets.host.appWidgetIds)
    }

    // while an app is carried, Uninstall shows at the top (Remove too: the other tests drop there); Uninstall opens the system's dialog, Cancel keeps
    // the app, and home's layout is untouched
    @Test fun uninstallTargetWhileCarrying() = keepingLayout {
        val (fakes, k) = fakeKeys()
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        layout(emptyList(), listOf(listOf(k[0], k[1])), listOf(k[4]))
        val before = saved()
        toPage(1)
        carry(onPage(fakes[1].label.toString(), "cell:0:1"), "uninstall") // the carry finds the zone, or fails
        val asked = dev.wait(androidx.test.uiautomator.Until.hasObject(androidx.test.uiautomator.By.pkg(java.util.regex.Pattern.compile(".*packageinstaller.*"))), 5000)
        dev.findObject(androidx.test.uiautomator.By.text(java.util.regex.Pattern.compile("(?i)cancel")))?.click(); dev.waitForIdle()
        assertTrue("the system's uninstall dialog showed", asked == true)
        assertTrue("Cancel keeps the app", ctx.packageManager.getLaunchIntentForPackage(fakes[1].componentName.packageName) != null)
        assertEquals("home as it was", before, saved())
    }
}
