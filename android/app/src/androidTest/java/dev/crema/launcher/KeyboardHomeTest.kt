package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherApps
import android.view.KeyEvent
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertNotEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// a hardware keyboard on home (Keys.kt), its keys sent through the instrumentation as a real keyboard's: the arrows bring
// a ring and move it, Tab goes to the dock and the search bar, Menu and Shift+F10 show an app's menu, Enter opens
class KeyboardHomeTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val ctx: Context = ins.targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val before = listOf("pages", "pins", "dock").associateWith { prefs.getString(it, null) }
    private var scenario: ActivityScenario<HomeActivity>? = null
    private val keys = ctx.getSystemService(LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
        .map { it.componentName.flattenToString() + "#" + it.user.hashCode() }

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden")
            .putBoolean("rotate", false).putBoolean("addNew", false).putBoolean("locked", false)
            .putString("pins", keys.take(2).joinToString("\n")).putString("dock", keys.drop(2).take(2).joinToString("\n")).putString("pages", "[[]]").commit()
        appPagesState.value = null
        HomePrefs.searchBar(ctx, true)
    }
    @After fun stop() {
        scenario?.close(); HomePrefs.searchBar(ctx, false)
        prefs.edit().apply { before.forEach { (k, v) -> putString(k, v) } }.remove("addNew").commit(); appPagesState.value = null
    }

    private fun key(code: Int, meta: Int = 0) {
        val t = android.os.SystemClock.uptimeMillis()
        ins.sendKeySync(KeyEvent(t, t, KeyEvent.ACTION_DOWN, code, 0, meta))
        ins.sendKeySync(KeyEvent(t, t, KeyEvent.ACTION_UP, code, 0, meta))
        rule.waitForIdle()
    }
    private val ring = SemanticsMatcher.expectValue(KeyRing, true)
    private fun ringed() = rule.onAllNodes(ring, true).fetchSemanticsNodes()
    private fun ringIn(tag: String) = rule.onAllNodes(ring and (hasTestTag(tag) or hasAnyAncestor(hasTestTag(tag))), true).fetchSemanticsNodes().size == 1
    private fun menuShows() = rule.onAllNodesWithText("App info").fetchSemanticsNodes().isNotEmpty()

    @Test fun keysMoveARingOpenAndShowTheMenu() {
        org.junit.Assume.assumeTrue("needs four apps", keys.size >= 4)
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().size == 1 }
        // the first arrows take the window out of touch mode and into home's tiles
        repeat(8) { if (ringed().isEmpty()) key(KeyEvent.KEYCODE_DPAD_DOWN) }
        rule.waitUntil(3000) { ringed().size == 1 }
        // Tab: on to the dock (from wherever the arrows put it), tile by tile only with the arrows
        repeat(3) { if (!ringIn("dock")) key(KeyEvent.KEYCODE_TAB) }
        rule.waitUntil(3000) { ringIn("dock") }
        val first = ringed().single().id
        key(KeyEvent.KEYCODE_DPAD_RIGHT)
        rule.waitUntil(3000) { ringIn("dock") && ringed().single().id != first }
        assertNotEquals(first, ringed().single().id)
        // Menu, then Shift+F10: the app's menu, as a hold
        key(KeyEvent.KEYCODE_MENU); rule.waitUntil(3000) { menuShows() }
        key(KeyEvent.KEYCODE_BACK); rule.waitUntil(3000) { !menuShows() }
        key(KeyEvent.KEYCODE_F10, KeyEvent.META_SHIFT_ON or KeyEvent.META_SHIFT_LEFT_ON); rule.waitUntil(3000) { menuShows() }
        key(KeyEvent.KEYCODE_BACK); rule.waitUntil(3000) { !menuShows() }
        // Tab from the dock: the search bar; Enter there opens the drawer's search
        rule.waitUntil(3000) { ringIn("dock") }
        key(KeyEvent.KEYCODE_TAB); rule.waitUntil(3000) { ringIn("home-search") }
        key(KeyEvent.KEYCODE_ENTER)
        rule.waitUntil(3000) { runCatching { rule.onNodeWithTag("drawer-grid", true).assertIsDisplayed() }.isSuccess }
        // Back closes the drawer
        key(KeyEvent.KEYCODE_BACK); key(KeyEvent.KEYCODE_BACK)
        rule.waitUntil(3000) { rule.onAllNodesWithTag("drawer-grid", true).fetchSemanticsNodes().isEmpty() || runCatching { rule.onNodeWithTag("drawer-grid", true).assertIsNotDisplayed() }.isSuccess }
    }
}
