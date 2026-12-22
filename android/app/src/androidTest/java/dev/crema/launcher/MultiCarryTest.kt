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

// Carrying several apps at once, as the Pixel Launcher does: hold one and move it, tap others with a second finger, and
// the stack lands together, in the places after the first, into one folder, or off home by Remove.
class MultiCarryTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs get() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private var before: Triple<String?, String?, String?> = Triple(null, null, null)

    @Before fun start() {
        before = Triple(prefs.getString("pins", null), prefs.getString("pages", null), prefs.getString("dock", null))
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() {
        scenario.close()
        prefs.edit().putString("pins", before.first).putString("pages", before.second).putString("dock", before.third).commit()
        appPagesState.value = null
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun keys(): List<String> {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 5)
        return fakes.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
    }
    // home as given, then on the first app page
    private fun layout(pins: List<String>, pages: List<List<String>>) {
        prefs.edit().putString("pins", pins.joinToString("\n")).putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString()).commit()
        appPagesState.value = null // the app pages are kept for the process: read them again
        scenario.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitForIdle()
    }
    private fun pins() = prefs.getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    // a place's middle, in home's own coordinates: every finger goes through home, so two can be down at once
    private fun at(tag: String) = node(tag).fetchSemanticsNode().boundsInRoot.center - node("home").fetchSemanticsNode().positionInRoot

    // hold `from` until its menu says it took, lift it, tap each of `taps` with a second finger, carry to `to` and let go
    private fun carryStack(from: String, taps: List<String>, to: () -> Offset, whileCarried: () -> Unit = {}) {
        val start = at(from); val lifted = start + Offset(0f, -40f)
        node("home").performTouchInput { down(0, start) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        node("home").performTouchInput { moveTo(0, lifted) }
        rule.waitForIdle()
        for (t in taps) { val p = at(t); node("home").performTouchInput { down(1, p); move(); up(1) }; rule.waitForIdle() }
        whileCarried()
        val dst = to()
        node("home").performTouchInput { repeat(8) { moveTo(0, lifted + (dst - lifted) * ((it + 1) / 8f)) } }
        rule.waitForIdle()
        node("home").performTouchInput { up(0) }
        rule.waitForIdle()
    }

    // let go below the row: the first takes the next place, the one taken along the place after it, in the order tapped
    @Test fun aStackFillsPlacesInOrder() {
        val k = keys()
        layout(listOf(k[0]), listOf(listOf(k[1], k[2], k[3])))
        carryStack("cell:0:1", listOf("cell:0:2"), to = {
            val r = node("pager").fetchSemanticsNode().boundsInRoot
            Offset(r.center.x, r.bottom - r.height * 0.2f) - node("home").fetchSemanticsNode().positionInRoot })
        assertEquals(listOf(k[1], "~", "~", k[2], k[3]), pages()[0])
        assertEquals("page 1 untouched", listOf(k[0]), pins())
    }

    // onto an app's middle: one folder of it and the whole stack; the count under the finger says how many are carried
    @Test fun aStackJoinsOneFolder() {
        val k = keys()
        layout(listOf(k[0]), listOf(listOf(k[1], k[2], k[3], k[4])))
        carryStack("cell:0:0", listOf("cell:0:1", "cell:0:2"), to = { at("cell:0:3") }, whileCarried = {
            rule.onNode(hasTestTag("stack-count"), true).assert(hasAnyDescendant(hasText("3")))
        })
        assertEquals(listOf("~", "~", "~", Folder("", listOf(k[4], k[1], k[2], k[3])).entry()), pages()[0])
    }

    // onto Remove: every app of the stack leaves home, the rest stay in their places
    @Test fun aStackLeavesHomeTogether() {
        val k = keys()
        layout(listOf(k[0]), listOf(listOf(k[1], k[2], k[3], k[4])))
        carryStack("cell:0:0", listOf("cell:0:2"), to = { at("remove") })
        assertEquals(listOf("~", k[2], "~", k[4]), pages()[0])
        assertEquals(listOf(k[0]), pins())
    }

    // where each next app of a stack is sent, as home's drop reads it
    @Test fun eachNextAppGoesAfterTheOneBefore() {
        assertEquals("cell:1:4", stackNext("cell:1:3", "a"))
        assertEquals("grid:2", stackNext("grid:1", "a"))
        assertEquals("remove", stackNext("remove", "a"))
        assertEquals(null, stackNext("dock:2", "a"))
        assertEquals(null, stackNext(null, "a"))
        assertEquals("home:cell:0:3|" + Folder("", listOf("b", "a")).entry(), stackNext("home:cell:0:3|b", "a"))
        assertEquals("home:grid:0|" + Folder("Mail", listOf("b", "c", "a")).entry(), stackNext("home:grid:0|" + Folder("Mail", listOf("b", "c")).entry(), "a"))
    }
}
