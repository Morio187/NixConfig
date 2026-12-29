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
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// The Pixel Launcher's moments, each with its one feel (Haptics.kt): an icon held, a folder opened, the page edge
// reached with a carried app, a drop, the drawer carried past its open point. Heard through Haptics.heard; each
// moment must sound exactly once, as a double buzz is as wrong as none. Setup as InteractionTest's
class HapticsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs get() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val heard = mutableListOf<String>()
    private var pinsBefore: String? = null; private var pagesBefore: String? = null; private var dockBefore: String? = null

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        pinsBefore = prefs.getString("pins", null); pagesBefore = prefs.getString("pages", null); dockBefore = prefs.getString("dock", null)
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        // its own dock: the holds take dock-0, and an earlier run may have left the dock empty
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val one = la.getActivityList(null, android.os.Process.myUserHandle()).firstOrNull { it.componentName.packageName != ctx.packageName }
        org.junit.Assume.assumeTrue("needs an app", one != null)
        prefs.edit().putString("dock", one!!.componentName.flattenToString() + "#" + one.user.hashCode()).commit()
        appPagesState.value = null
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
        Haptics.heard = heard
    }
    @After fun stop() {
        Haptics.heard = null
        scenario.close()
        prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).putString("dock", dockBefore).commit()
        appPagesState.value = null
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun count(name: String) = synchronized(heard) { heard.count { it == name } }
    private fun back() { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle() }
    // a real hold: the finger stays down until the app's menu says it took
    private fun hold(n: SemanticsNodeInteraction) {
        n.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
    }
    // the held finger to a point of the root, in steps (the node's own coordinates are what performTouchInput takes)
    private fun fingerTo(n: SemanticsNodeInteraction, to: Offset) {
        val at = n.fetchSemanticsNode().positionInRoot
        n.performTouchInput { val from = currentPosition()!!; repeat(8) { moveTo(from + (to - at - from) * ((it + 1) / 8f)) } }
        rule.waitForIdle()
    }

    @Test fun holdingAnIconSoundsOnce() {
        hold(node("dock-0"))
        node("dock-0").performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(1, count("hold"))
        back()
    }

    // let go on its own dock place: a drop that lands (and changes nothing)
    @Test fun aDropSoundsOnce() {
        val n = node("dock-0")
        hold(n)
        n.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        fingerTo(n, n.fetchSemanticsNode().boundsInRoot.center)
        n.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(1, count("drop"))
        assertEquals(0, count("drop-nowhere"))
    }

    // a carried app held at the screen's edge turns the page with a tick; taken back from the edge, no second one
    @Test fun thePageEdgeTicksOnce() {
        val n = node("dock-0")
        hold(n)
        n.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        val home = node("home").fetchSemanticsNode().boundsInRoot
        fingerTo(n, Offset(home.right - 8f, home.center.y))
        rule.waitUntil(5000) { count("page") >= 1 }
        fingerTo(n, home.center)
        Thread.sleep(1000) // longer than the edge's hold: a finger still there would have ticked again
        n.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(1, count("page"))
    }

    @Test fun openingAFolderSoundsOnce() {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val two = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName != ctx.packageName }.take(2)
            .map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs two apps", two.size == 2)
        prefs.edit().putString("pins", Folder("", two).entry()).remove("pages").commit()
        appPagesState.value = null
        scenario.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag("grid:0")), true).fetchSemanticsNodes().size == 1 }
        heard.clear()
        rule.onNode(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag("grid:0")), true).performClick()
        rule.waitUntil(5000) { rule.onAllNodesWithTag("folder", true).fetchSemanticsNodes().isNotEmpty() }
        assertEquals(1, count("folder"))
        back()
    }

    // one swipe up through the drawer's open point: one tick, none for the settle that follows
    @Test fun theDrawerTicksOnceAtItsOpenPoint() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        assertEquals(1, count("drawer"))
        back()
        assertEquals("closing makes no tick", 1, count("drawer"))
    }
}
