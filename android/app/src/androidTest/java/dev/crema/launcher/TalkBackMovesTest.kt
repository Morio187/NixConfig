package dev.crema.launcher

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.pm.LauncherApps
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// TalkBack's custom actions (Moves.kt): an app moves to another page or the dock, a widget to another page and a cell
// wider, each as a carry would; a tile reads as one that opens on a double tap
class TalkBackMovesTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val before = listOf("pages", "pins", "dock").associateWith { prefs.getString(it, null) }
    private var scenario: ActivityScenario<HomeActivity>? = null
    private val keys = ctx.getSystemService(LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
        .map { it.componentName.flattenToString() + "#" + it.user.hashCode() }

    @Before fun start() {
        InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("appwidget grantbind --package ${ctx.packageName} --user current").close()
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden")
            .putBoolean("rotate", false).putBoolean("addNew", false).putBoolean("locked", false).putString("pins", "").putString("dock", "")
            .putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(keys.take(2)), org.json.JSONArray(keys.drop(2).take(1)))).toString()).commit()
        appPagesState.value = null
        Widgets.init(ctx); Widgets.specs(ctx).forEach { Widgets.host.deleteAppWidgetId(it.id) }; Widgets.save(ctx, emptyList())
    }
    @After fun stop() {
        scenario?.close()
        Widgets.specs(ctx).forEach { Widgets.host.deleteAppWidgetId(it.id) }; Widgets.save(ctx, emptyList())
        prefs.edit().apply { before.forEach { (k, v) -> putString(k, v) } }.remove("addNew").commit(); appPagesState.value = null
    }
    private fun launch() {
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().size == 1 }
    }
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a -> (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    // what TalkBack runs for the action of that name
    private fun act(on: SemanticsMatcher, label: String) {
        val node = rule.onNode(on, true).fetchSemanticsNode()
        rule.runOnUiThread { node.config[SemanticsActions.CustomActions].first { it.label == label || it.label.startsWith("$label, ") }.action() } // a widget's names its free block too (Moves.ofWidget)
        rule.waitForIdle()
    }
    private fun tileIn(tag: String) = SemanticsMatcher.keyIsDefined(SemanticsActions.CustomActions) and hasAnyAncestor(hasTestTag(tag))

    @Test fun anAppMovesToAnotherPageAndTheDock() {
        org.junit.Assume.assumeTrue("needs three apps", keys.size >= 3)
        launch()
        rule.onNode(tileIn("cell:0:0"), true).assert(SemanticsMatcher.keyIsDefined(SemanticsActions.OnClick)) // TalkBack's double tap opens it
        act(tileIn("cell:0:0"), "Move to page 3")
        rule.waitUntil(3000) { pages().getOrNull(1)?.contains(keys[0]) == true }
        assertEquals("its place on page 2 stays a gap", listOf("~", keys[1]), pages()[0])
        act(tileIn("cell:0:1"), "Add to the dock")
        rule.waitUntil(3000) { prefs.getString("dock", "")!!.split("\n").contains(keys[1]) }
    }

    @Test fun aWidgetMovesAndGrows() {
        val mgr = AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).firstOrNull { it.provider.className == TestListWidget::class.java.name }
        org.junit.Assume.assumeTrue("the test widget", info != null)
        val id = Widgets.host.allocateAppWidgetId()
        assertTrue(mgr.bindAppWidgetIdIfAllowed(id, info!!.provider))
        Widgets.save(ctx, listOf(Widgets.Spec(id, 0, 2, 2)))
        launch()
        val widget = hasTestTag("widget-$id")
        rule.waitUntil(5000) { rule.onAllNodes(widget, true).fetchSemanticsNodes().isNotEmpty() }
        act(widget, "Wider")
        rule.waitUntil(3000) { Widgets.specs(ctx).single().w == 3 }
        act(widget, "Move to page 3")
        rule.waitUntil(3000) { Widgets.specs(ctx).single().page == 1 }
    }
}
