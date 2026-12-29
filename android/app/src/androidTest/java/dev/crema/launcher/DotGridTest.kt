package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.unit.dp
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

// Moving an app on home (DragDrop.target): free places show as dots, the place it would land in is lit, and a release
// anywhere on home lands on the lit place, the nearest one when nothing is under the finger
class DotGridTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val before = listOf("pins", "pages", "dock").associateWith { prefs.getString(it, null) }

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden")
            .putBoolean("rotate", false).remove("locked").remove("addNew").commit()
        Widgets.save(ctx, emptyList())
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    private val scaleBefore = prefs.getFloat("iconScale", 1f)
    @After fun stop() {
        scenario.close()
        InstrumentationRegistry.getInstrumentation().runOnMainSync { IconPrefs.set(ctx, scale = scaleBefore) }
        prefs.edit().apply { before.forEach { (k, v) -> putString(k, v) } }.commit()
        appPagesState.value = null
    }

    private fun relaunch() {
        scenario.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun keys(): List<String> {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 8)
        return fakes.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
    }
    private fun layout(pins: List<String>, pages: List<List<String>>, dock: List<String> = emptyList()) {
        prefs.edit().putString("pins", pins.joinToString("\n")).putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString())
            .putString("dock", dock.joinToString("\n")).commit()
        appPagesState.value = null
        relaunch()
    }
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    private fun pins() = prefs.getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
    private fun toPage2() { node("pager").performTouchInput { swipeLeft() }; rule.waitForIdle() }
    private fun bounds(tag: String) = node(tag).fetchSemanticsNode().boundsInRoot
    private fun lit() = rule.onAllNodes(SemanticsMatcher.expectValue(Landing, true), true).fetchSemanticsNodes().map { it.boundsInRoot }

    // held, lifted, carried to `to` (root coordinates) in steps; `atEnd` runs while it is still held there
    private fun carry(tag: String, to: () -> Offset, atEnd: () -> Unit = {}) {
        val from = node(tag)
        from.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        from.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        val at = from.fetchSemanticsNode().positionInRoot
        val dst = to()
        from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x - center.x) * (it + 1) / 8f, center.y - 40f + (dst.y - at.y - center.y + 40f) * (it + 1) / 8f)) } }
        rule.waitForIdle()
        atEnd()
        from.performTouchInput { up() }
        rule.waitForIdle()
    }

    // between two free places, nearer the right one: that one is lit, and the app lands exactly there
    @Test fun aReleaseBetweenTwoPlacesLandsOnTheLitOne() {
        val k = keys()
        layout(emptyList(), listOf(k.take(4)))
        toPage2()
        // row 2's first two places are free: the finger between their plates, a little nearer the second (the places
        // themselves meet: their shared edge would leave the side to rounding)
        lateinit var a: Rect; lateinit var b: Rect
        carry("cell:0:0", {
            a = bounds("cell:0:4"); b = bounds("cell:0:5")
            Offset(a.center.x + (b.center.x - a.center.x) * 0.6f, a.center.y)
        }) {
            assertEquals("one place lit, the nearer one", listOf(b.center), lit().map { it.center })
        }
        assertEquals(listOf(listOf("~") + k.subList(1, 4) + listOf("~", k[0])), pages())
    }

    // a free dot further down: the app stays exactly at that place, also after a relaunch
    @Test fun aReleaseAtAFreeDotStaysThere() {
        val k = keys()
        layout(emptyList(), listOf(k.take(2)))
        toPage2()
        carry("cell:0:0", { bounds("cell:0:9").center })
        val want = listOf(listOf("~", k[1]) + List(7) { "~" } + k[0])
        assertEquals(want, pages())
        relaunch(); toPage2()
        assertEquals(want, pages())
        assertTrue("shown at its place", node("cell:0:9").fetchSemanticsNode().boundsInRoot.width > 0f)
    }

    // over the page selector (no place under the finger): it still lands, on the place nearest the finger
    @Test fun aReleaseOverThePageSelectorStillLands() {
        val k = keys()
        layout(emptyList(), listOf(k.take(3)))
        toPage2()
        carry("cell:0:0", { val p = bounds("pager"); Offset(p.center.x, p.bottom + with(rule.density) { 20.dp.toPx() }) })
        assertTrue("moved from its place", pages().firstOrNull()?.firstOrNull() != k[0])
        assertTrue("still on home", k[0] in pages().flatten() + pins() + prefs.getString("dock", "")!!.split("\n"))
    }

    // over the glance on page 1: it lands in page 1's row
    @Test fun aReleaseOverTheGlanceStillLands() {
        val k = keys()
        layout(k.take(3), listOf(listOf(k[5])))
        carry("grid:0", { val p = bounds("pager"); Offset(p.center.x, p.top + with(rule.density) { 60.dp.toPx() }) })
        assertTrue("moved: it landed, not dropped on nothing", pins() != k.take(3))
        assertTrue("still on page 1, once", pins().count { it == k[0] } == 1 && pins().size == 3)
    }

    // nothing moves when a carry starts: the other apps keep their places while it is held
    @Test fun appsStayPutWhenACarryStarts() {
        val k = keys()
        layout(emptyList(), listOf(listOf(k[0], "~", k[1], k[2])))
        toPage2()
        // home shrinks while something is carried: each place as a share of the pager's width and height
        fun at(tag: String) = bounds("pager").let { p -> bounds(tag).let { r -> listOf((r.left - p.left) / p.width, (r.top - p.top) / p.height) } }
        val was = listOf("cell:0:2", "cell:0:3").map(::at)
        carry("cell:0:0", { bounds("cell:0:0").center }) {
            listOf("cell:0:2", "cell:0:3").map(::at).zip(was).forEach { (now, then) -> now.zip(then).forEach { (a, b) -> assertEquals(b, a, 0.01f) } }
        }
        assertEquals(listOf(listOf(k[0], "~", k[1], k[2])), pages())
    }

    private fun label(k: String) = ctx.getSystemService(android.content.pm.LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
        .first { it.componentName.flattenToString() + "#" + it.user.hashCode() == k }.label.toString()
    // an app's plate centre (its glyph sits in the plate's middle), the one shown inside `within`
    private fun plate(k: String, within: Rect) = rule.onAllNodes(hasContentDescription(label(k)), true).fetchSemanticsNodes()
        .map { it.boundsInRoot.center }.single { within.contains(it) }

    // the lit outline is drawn round the plate the app lands as: same centre, within a pixel, on an app page, page 1's
    // row and the dock, at two icon sizes
    @Test fun theLitOutlineIsWhereThePlateLands() {
        val k = keys()
        for (scale in listOf(1f, 1.3f)) {
            InstrumentationRegistry.getInstrumentation().runOnMainSync { IconPrefs.set(ctx, scale = scale) }
            fun check(where: String, ref: String, from: String, to: () -> Offset) {
                var was = Offset.Zero
                carry(from, to) {
                    val refCarry = bounds(ref); val n = rule.onAllNodes(SemanticsMatcher.expectValue(Landing, true), true).fetchSemanticsNodes().single(); val r = n.boundsInRoot
                    val shrunk = refCarry.width / node(ref).fetchSemanticsNode().size.width
                    val side = with(rule.density) { 52.dp.toPx() } * scale * shrunk
                    val top = n.config.getOrElse(LandingTop) { 0f } * shrunk // the ring below the place's top: a tile centred in its row
                    // home is shrunk while carrying: as a share of the region, then in its own pixels once it is back
                    was = Offset((r.center.x - refCarry.left) / refCarry.width, (r.top + top + side / 2 - refCarry.top) / refCarry.height)
                }
                rule.waitForIdle()
                val rest = bounds(ref); val p = plate(k[0], rest)
                val at = Offset(rest.left + was.x * rest.width, rest.top + was.y * rest.height)
                assertEquals("$where at $scale: x", at.x, p.x, 1f); assertEquals("$where at $scale: y", at.y, p.y, 1f)
            }
            layout(emptyList(), listOf(k.take(3)))
            toPage2()
            check("an app page", "pager", "cell:0:0") { bounds("cell:0:6").center }
            layout(k.take(6), listOf(listOf(k[7])))
            check("page 1's row", "pager", "grid:0") { bounds("grid:3").let { Offset(it.left + it.width * 0.1f, it.center.y) } }
            layout(k.take(6), emptyList(), listOf(k[6]))
            check("the dock", "dock", "grid:0") { bounds("dock-2").center }
        }
    }

    // however far the first move goes, the plate keeps the point it was touched at under the finger
    @Test fun theCarriedPlateKeepsTheTouchedPointUnderTheFinger() {
        val k = keys()
        layout(emptyList(), listOf(k.take(3)))
        toPage2()
        val c = plate(k[0], bounds("pager")); val touch = c + Offset(-15f, -12f)
        val from = node("cell:0:0")
        val o = from.fetchSemanticsNode().positionInRoot
        from.performTouchInput { down(touch - o) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        val finger = touch + Offset(300f, 400f)
        from.performTouchInput { moveTo(finger - o) } // one long first move, as a quick flick's first event
        rule.waitForIdle()
        val ghost = node("carried").fetchSemanticsNode().boundsInRoot.center
        from.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals("x", (c - touch).x, (ghost - finger).x, 1.5f); assertEquals("y", (c - touch).y, (ghost - finger).y, 1.5f)
    }

    // on a full page, an app carried toward the end: the apps between close up toward the place it left, it lands on the
    // lit place, and every app stays on the page (the last one went to a new page, the old place stayed a gap)
    @Test fun aMoveOnAFullPageKeepsEveryAppOnIt() {
        val k = keys(); org.junit.Assume.assumeTrue("needs 24 fake apps", k.size >= 24)
        val page = k.take(24)
        for ((from, to) in listOf(18 to 23, 0 to 23, 23 to 18)) {
            layout(emptyList(), listOf(page))
            toPage2()
            // at the place's edge, clear of its middle (that would make a folder)
            carry("cell:0:$from", { bounds("cell:0:$to").let { Offset(it.left + it.width * 0.08f, it.center.y) } }) {
                assertEquals("$from to $to: the lit place", bounds("cell:0:$to").center.x, lit().single().center.x, 1f)
            }
            assertEquals("$from to $to", listOf(page.toMutableList().apply { add(to, removeAt(from)) }), pages())
        }
    }

    // Android takes the touch away mid-carry (a cancel, as the system's gestures send): nothing moves, nothing stays lifted.
    // Real events through the window (Compose's own test cancel skips the activity), over a free place and over the dock
    @Test fun aCancelledCarryPutsEverythingBack() {
        val k = keys()
        fun sh(c: String) = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)
            .let { android.os.ParcelFileDescriptor.AutoCloseInputStream(it).readBytes() }
        fun cancelled(from: String, to: () -> Offset) {
            val a = bounds(from).center
            sh("input motionevent DOWN ${a.x.toInt()} ${a.y.toInt()}")
            rule.mainClock.advanceTimeBy(1000); rule.waitForIdle() // the hold's timer runs on the test's clock
            for (i in 1..4) { sh("input motionevent MOVE ${a.x.toInt()} ${(a.y + 30 * i).toInt()}"); Thread.sleep(100) }
            rule.waitForIdle()
            val b = to()
            for (i in 1..6) { val p = Offset(a.x + (b.x - a.x) * i / 6f, a.y + 120 + (b.y - a.y - 120) * i / 6f); sh("input motionevent MOVE ${p.x.toInt()} ${p.y.toInt()}"); Thread.sleep(80) }
            Thread.sleep(500); rule.waitForIdle()
            assertTrue("$from: carried", rule.onAllNodesWithTag("carried", true).fetchSemanticsNodes().isNotEmpty())
            sh("input motionevent CANCEL ${b.x.toInt()} ${b.y.toInt()}"); Thread.sleep(500); rule.waitForIdle()
            assertTrue("$from: nothing lifted", rule.onAllNodesWithTag("carried", true).fetchSemanticsNodes().isEmpty())
        }
        layout(listOf(k[5], k[6]), listOf(k.take(3)), listOf(k[7]))
        val was = Triple(pins(), pages(), prefs.getString("dock", ""))
        toPage2()
        cancelled("cell:0:0") { bounds("cell:0:9").center }
        assertEquals("an app page: as it was", was, Triple(pins(), pages(), prefs.getString("dock", "")))
        relaunch()
        cancelled("grid:0") { bounds("dock-3").center }
        assertEquals("page 1 over the dock: as it was", was, Triple(pins(), pages(), prefs.getString("dock", "")))
    }
}
