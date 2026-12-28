package dev.crema.launcher

import android.appwidget.AppWidgetManager
import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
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

// widget stacks: a widget let go on another's middle joins it; a vertical swipe goes through the stack, its dots show
// only while it moves; the frame and TalkBack reorder, take out and remove (Undo brings it back); a stack resizes as one,
// keeps through a restart, and takes its block of the grid like any widget. Single widgets stay single
class WidgetStackTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(240)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val kept = listOf("pins", "pages", "dock", "widgets", "widgetCells", "widgetStacks", "cellsBefore", "look").associateWith { prefs.getString(it, null) }
    private var s: ActivityScenario<HomeActivity>? = null
    private var ids = emptyList<Int>()
    private lateinit var apps: List<String>
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun has(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().isNotEmpty()
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    private fun at(id: Int) = Widgets.specs(ctx).first { it.id == id }.let { Triple(it.page, it.x, it.y) }
    private fun said(id: Int) = node("widget-$id").fetchSemanticsNode().config.getOrElse(SemanticsProperties.StateDescription) { "" }
    private fun act(id: Int, label: String) {
        val a = node("widget-$id").fetchSemanticsNode().config[SemanticsActions.CustomActions].first { it.label == label }
        InstrumentationRegistry.getInstrumentation().runOnMainSync { a.action() }
        rule.waitForIdle()
    }
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }

    // A, B, C: 2 × 2 each, A top left, B beside it, C under A; eight apps in the free cells, a second page with one app
    @Before fun start() {
        InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("appwidget grantbind --package ${ctx.packageName} --user current").close()
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        apps = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs 9 fake apps", apps.size >= 9)
        Widgets.init(ctx)
        val mgr = AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestListWidget::class.java.name }
        ids = List(3) { Widgets.host.allocateAppWidgetId().also { id -> assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider)) } }
        // D: a widget without a list (TestSettingsWidget), kept off home until a test places it
        val plain = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestSettingsWidget::class.java.name }
        ids = ids + Widgets.host.allocateAppWidgetId().also { id -> assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, plain.provider)) }
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("locked").putBoolean("addNew", false)
            .putString("pins", "").putString("dock", "")
            .putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(apps.take(8)), org.json.JSONArray(listOf(apps[8])))).toString())
            .putString("widgets", "${ids[0]}@0:2:2,${ids[1]}@0:2:2,${ids[2]}@0:2:2").putString("widgetCells", "${ids[0]}@0:0,${ids[1]}@2:0,${ids[2]}@0:2")
            .remove("widgetStacks").commit()
        launch()
    }
    private fun launch(first: Int = ids[1]) {
        appPagesState.value = null
        s = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        d.wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitUntil(5000) { has("widget-$first") }
        rule.waitForIdle()
    }
    // B with A behind it (or the stack given, its first in B's place), as a drop leaves them; C at (cx, cy); home opened again
    private fun stacked(stack: List<Int> = listOf(ids[1], ids[0]), cy: Int = 2) {
        s?.close()
        prefs.edit().putString("widgets", "${stack[0]}@0:2:2,${ids[2]}@0:2:2").putString("widgetCells", "${stack[0]}@2:0,${ids[2]}@0:$cy")
            .putString("widgetStacks", stack.joinToString("|")).commit()
        launch(stack[0])
    }
    private fun labels(id: Int) = node("widget-$id").fetchSemanticsNode().config[SemanticsActions.CustomActions].map { it.label }
    // a pull down from the widget's upper part (a list at its top can't go that way: the stack moves)
    private fun pullDown(id: Int) = node("widget-$id").performTouchInput { swipeDown(startY = height * 0.2f, endY = height * 0.85f, durationMillis = 250) }
    private fun screenRect(tag: String) = node(tag).fetchSemanticsNode().let { androidx.compose.ui.geometry.Rect(it.positionOnScreen, androidx.compose.ui.geometry.Size(it.size.width.toFloat(), it.size.height.toFloat())) }
    @After fun stop() {
        s?.close()
        ids.forEach { Widgets.host.deleteAppWidgetId(it) }
        prefs.edit().apply { kept.forEach { (k, v) -> if (v == null) remove(k) else putString(k, v) } }.commit()
        appPagesState.value = null
    }
    // A carried by its middle to `col`, `row` (in cells, on the first app page)
    private fun carryA(col: Float, row: Float, hold: () -> Unit = {}) {
        val a = node("widget-${ids[0]}")
        a.performTouchInput { down(center); advanceEventTime(900); moveBy(Offset(0f, -60f)) }
        rule.waitForIdle(); Thread.sleep(400) // home shrinks while carrying
        val page = node("app-page-0").fetchSemanticsNode().boundsInRoot
        val dst = Offset(page.left + page.width * col / 4, page.top + page.height * row / 6)
        val from = a.fetchSemanticsNode().positionInRoot
        a.performTouchInput { val start = currentPosition()!!; repeat(8) { moveTo(start + (dst - from - start) * ((it + 1) / 8f)) } }
        rule.waitForIdle(); Thread.sleep(300)
        hold()
        a.performTouchInput { up() }
        rule.waitForIdle(); Thread.sleep(500)
    }

    @Test fun aWidgetLetGoOnAnothersMiddleMakesAStackThatSwipesWithDotsOnlyThen() {
        assertTrue("no stack before the user makes one", Widgets.stacks(ctx).isEmpty())
        carryA(3f, 1f) { // B's middle: B is ringed, no block is lit and nothing moves aside
            node("stack-hot").assertExists()
            assertFalse("no block", has("widget-block"))
            d.takeScreenshot(File(ctx.filesDir, "shots/stack-join.png").apply { parentFile!!.mkdirs() })
        }
        assertEquals("A behind B", mapOf(ids[1] to listOf(ids[1], ids[0])), Widgets.stacks(ctx))
        assertEquals("one place for the stack, B's", Triple(0, 2, 0), at(ids[1]))
        assertEquals("A has no place of its own", listOf(ids[1], ids[2]), Widgets.specs(ctx).map { it.id })
        assertEquals("C stays", Triple(0, 0, 2), at(ids[2]))
        assertEquals("the apps as they were", listOf(apps.take(8), listOf(apps[8])), pages())
        assertEquals("page 1 as it was", "", prefs.getString("pins", null))
        assertFalse(has("widget-${ids[0]}"))
        // the dots grid: the free cells are the page's less the stack's and C's blocks, and no app sits under the stack
        assertEquals(24 - 8, Grid.free(4, Widgets.specs(ctx)).size)
        val st = node("widget-${ids[1]}").fetchSemanticsNode().boundsInRoot
        rule.onAllNodes(hasTestTagStartingWith("cell:0:"), true).fetchSemanticsNodes().forEach { assertFalse("an app under the stack", it.boundsInRoot.overlaps(st.deflate(4f))) }
        assertEquals("Widget 1 of 2", said(ids[1]))
        assertFalse("no dots at rest", has("stack-dots"))
        // a pull down (B's list is at its top): the dots while the finger moves, then round to the last, the drawer and
        // the shade shut, the dots gone
        node("widget-${ids[1]}").performTouchInput { down(Offset(center.x, height * 0.2f)); repeat(6) { moveBy(Offset(0f, height * 0.08f)); advanceEventTime(16) } }
        rule.waitForIdle()
        assertTrue("dots while it moves", has("stack-dots"))
        d.takeScreenshot(File(ctx.filesDir, "shots/stack-swipe.png"))
        node("widget-${ids[1]}").performTouchInput { up() }
        rule.waitUntil(3000) { said(ids[1]) == "Widget 2 of 2" }
        rule.waitUntil(3000) { !has("stack-dots") }
        assertFalse("the drawer stays shut", has("drawer-grid") && runCatching { node("drawer-grid").assertIsDisplayed() }.isSuccess) // as WidgetScrollTest
        node("stack-page-${ids[0]}").assertIsDisplayed()
        // and on round
        pullDown(ids[1])
        rule.waitUntil(3000) { said(ids[1]) == "Widget 1 of 2" }
    }

    @Test fun aWidgetLetGoOnAnothersEdgeStillMovesIt() {
        carryA(3.5f, 1.5f) // B's lower right cell: a move, as before stacks
        assertTrue(Widgets.stacks(ctx).isEmpty())
        assertEquals("A on B's cells", Triple(0, 2, 0), at(ids[0]))
    }

    @Test fun aStackReordersRemovesWithUndoAndLetsOneOut() {
        stacked()
        act(ids[1], "Move later")
        assertEquals(listOf(ids[0], ids[1]), Widgets.stacks(ctx)[ids[1]])
        rule.waitUntil(3000) { said(ids[1]) == "Widget 2 of 2" } // the stack follows the widget moved
        act(ids[1], "Move earlier")
        assertEquals(listOf(ids[1], ids[0]), Widgets.stacks(ctx)[ids[1]])
        rule.waitUntil(3000) { said(ids[1]) == "Widget 1 of 2" }
        // Remove takes the one shown, here B, whose place A then holds; Undo brings the stack back as it was
        val was = listOf("widgets", "widgetCells", "widgetStacks", "pages").associateWith { prefs.getString(it, null) }
        act(ids[1], "Remove")
        assertTrue(Widgets.stacks(ctx).isEmpty())
        assertEquals("A where the stack was", Triple(0, 2, 0), at(ids[0]))
        assertTrue(Widgets.specs(ctx).none { it.id == ids[1] })
        node("undo").performClick()
        rule.waitForIdle()
        assertEquals(was, listOf("widgets", "widgetCells", "widgetStacks", "pages").associateWith { prefs.getString(it, null) })
        rule.waitUntil(3000) { has("stack-page-${ids[1]}") }
        // the frame, by a hold: its chips are the stack's
        node("widget-${ids[1]}").performTouchInput { longClick(center) }
        rule.waitForIdle()
        for (c in listOf("Remove", "Move later", "Take out of stack", "Done")) rule.onNodeWithText(c).assertExists()
        d.takeScreenshot(File(ctx.filesDir, "shots/stack-frame.png"))
        rule.onNodeWithText("Done").performClick()
        // out: B onto the page at the stack's size, in the first free block (A's old one); A keeps the place
        act(ids[1], "Take out of stack")
        assertTrue(Widgets.stacks(ctx).isEmpty())
        assertEquals(Triple(0, 2, 0), at(ids[0]))
        assertEquals(Triple(0, 0, 0), at(ids[1]))
        assertEquals("the apps as they were", listOf(apps.take(8), listOf(apps[8])), pages())
        rule.waitUntil(3000) { has("widget-${ids[1]}") && has("widget-${ids[0]}") }
    }

    @Test fun aStackResizesAsOneAndKeepsThroughARestart() {
        stacked()
        act(ids[1], "Taller")
        assertEquals(3, Widgets.specs(ctx).first { it.id == ids[1] }.h)
        rule.waitForIdle()
        val page = node("app-page-0").fetchSemanticsNode().boundsInRoot
        assertEquals("the stack three cells tall", page.height / 2, node("widget-${ids[1]}").fetchSemanticsNode().boundsInRoot.height, 3f)
        act(ids[1], "Move later")
        // a restart: the stack, its order and its size as they were
        s?.close()
        launch()
        assertEquals(listOf(ids[0], ids[1]), Widgets.stacks(ctx)[ids[1]])
        assertEquals(3, Widgets.specs(ctx).first { it.id == ids[1] }.h)
        assertEquals("Widget 1 of 2", said(ids[1]))
        node("stack-page-${ids[0]}").assertIsDisplayed()
    }

    // the buttons fit the widget shown: the first only later, a middle both ways, the last only earlier
    @Test fun theButtonsFitTheFirstAMiddleAndTheLastWidget() {
        stacked(listOf(ids[1], ids[0], ids[3]))
        assertEquals("Widget 1 of 3", said(ids[1]))
        assertTrue("first: later", "Move later" in labels(ids[1])); assertFalse("first: not earlier", "Move earlier" in labels(ids[1]))
        pullDown(ids[1]) // round to the last
        rule.waitUntil(3000) { said(ids[1]) == "Widget 3 of 3" }
        assertTrue("last: earlier", "Move earlier" in labels(ids[1])); assertFalse("last: not later", "Move later" in labels(ids[1]))
        pullDown(ids[1])
        rule.waitUntil(3000) { said(ids[1]) == "Widget 2 of 3" }
        assertTrue("middle: both", "Move earlier" in labels(ids[1]) && "Move later" in labels(ids[1]))
        // and so on the frame's card
        node("widget-${ids[1]}").performTouchInput { longClick(center) }
        rule.waitUntil(3000) { has("widget-chips") }
        rule.onNodeWithText("Move earlier").assertExists(); rule.onNodeWithText("Move later").assertExists()
    }

    // a widget with a long list in a stack: the list scrolls first; at its end the stack moves, round to the first; a
    // pull down at a list's top goes round to the last
    @Test fun aListScrollsFirstThenTheStackGoesRound() {
        stacked()
        pullDown(ids[1])
        rule.waitUntil(3000) { said(ids[1]) == "Widget 2 of 2" }
        var swipes = 0
        while (said(ids[1]) == "Widget 2 of 2" && swipes < 40) {
            node("widget-${ids[1]}").performTouchInput { swipeUp(startY = height * 0.8f, endY = height * 0.3f, durationMillis = 300) }
            rule.waitForIdle(); Thread.sleep(600); swipes++
        }
        assertEquals("round to the first once A's 40 rows were through", "Widget 1 of 2", said(ids[1]))
        assertTrue("the list scrolled first ($swipes swipes)", swipes > 3)
    }

    // a stack of widgets without a list moves at the first swipe, either way
    @Test fun aStackWithoutAListMovesStraightAway() {
        stacked(listOf(ids[3], ids[1]))
        node("widget-${ids[3]}").performTouchInput { swipeUp(startY = height * 0.8f, endY = height * 0.3f, durationMillis = 250) }
        rule.waitUntil(3000) { said(ids[3]) == "Widget 2 of 2" }
    }

    // the frame's buttons on one card off the widget, inside the screen, never on the widget or a handle: a stack at the
    // top and a single widget at the bottom, in English at 1.0 and German at 2.0
    @Test fun theFramesCardStaysOffTheWidgetAndItsHandles() {
        val font = sh("settings get system font_scale").trim()
        try {
            for ((lang, scale) in listOf("en" to "1.0", "de" to "2.0")) {
                sh("settings put system font_scale $scale")
                InstrumentationRegistry.getInstrumentation().runOnMainSync {
                    ctx.getSystemService(android.app.LocaleManager::class.java).applicationLocales = android.os.LocaleList.forLanguageTags(lang) }
                stacked(cy = 4)
                for (id in listOf(ids[1], ids[2])) {
                    node("widget-$id").performTouchInput { longClick(center) }
                    rule.waitUntil(3000) { has("widget-chips") }
                    rule.waitForIdle()
                    val card = screenRect("widget-chips"); val w = screenRect("widget-$id")
                    assertFalse("$lang $scale: the card on widget $id", card.overlaps(w))
                    for (h in listOf("handle-left", "handle-right", "handle-top", "handle-bottom")) if (has(h)) assertFalse("$lang $scale: the card on $h", card.overlaps(screenRect(h)))
                    assertTrue("$lang $scale: the card inside the screen ($card)", card.left >= 0f && card.top >= 0f && card.right <= d.displayWidth && card.bottom <= d.displayHeight)
                    d.takeScreenshot(File(ctx.filesDir, "shots/card-$lang-$scale-$id.png").apply { parentFile!!.mkdirs() })
                    node("chip-done").performClick()
                    rule.waitUntil(3000) { !has("widget-chips") }
                }
            }
        } finally {
            sh("settings put system font_scale ${font.takeIf { it.toFloatOrNull() != null } ?: "1.0"}")
            InstrumentationRegistry.getInstrumentation().runOnMainSync {
                ctx.getSystemService(android.app.LocaleManager::class.java).applicationLocales = android.os.LocaleList.getEmptyLocaleList() }
        }
    }

    // the sheet: one look light, one dark, each at rest, framed and mid-swipe (files/shots/stack-<look>-*.png); run with
    // -e lang de -e font 2.0 for German at the largest font
    @Test fun picturesOfAStack() {
        val font = sh("settings get system font_scale").trim()
        val args = InstrumentationRegistry.getArguments()
        try {
            args.getString("font")?.let { sh("settings put system font_scale $it") }
            args.getString("lang")?.let { l -> InstrumentationRegistry.getInstrumentation().runOnMainSync {
                ctx.getSystemService(android.app.LocaleManager::class.java).applicationLocales = android.os.LocaleList.forLanguageTags(l) } }
            for ((look, night) in listOf("" to false, "reef" to true)) {
                sh("cmd uimode night ${if (night) "yes" else "no"}")
                prefs.edit().putString("look", look).commit()
                stacked()
                val name = look.ifEmpty { "house" } + (if (night) "-dark" else "-light")
                d.takeScreenshot(File(ctx.filesDir, "shots/stack-$name-rest.png").apply { parentFile!!.mkdirs() })
                node("widget-${ids[1]}").performTouchInput { down(Offset(center.x, height * 0.2f)); repeat(5) { moveBy(Offset(0f, height * 0.07f)); advanceEventTime(16) } }
                rule.waitForIdle()
                d.takeScreenshot(File(ctx.filesDir, "shots/stack-$name-swipe.png"))
                node("widget-${ids[1]}").performTouchInput { up() }
                rule.waitUntil(3000) { !has("stack-dots") }
                node("widget-${ids[1]}").performTouchInput { longClick(center) }
                rule.waitUntil(3000) { has("widget-chips") }
                rule.waitForIdle()
                d.takeScreenshot(File(ctx.filesDir, "shots/stack-$name-frame.png"))
            }
        } finally {
            sh("cmd uimode night no")
            sh("settings put system font_scale ${font.takeIf { it.toFloatOrNull() != null } ?: "1.0"}")
            if (args.getString("lang") != null) InstrumentationRegistry.getInstrumentation().runOnMainSync {
                ctx.getSystemService(android.app.LocaleManager::class.java).applicationLocales = android.os.LocaleList.getEmptyLocaleList() }
        }
    }

    private fun hasTestTagStartingWith(p: String) = SemanticsMatcher("tag starts with $p") { it.config.getOrElse(SemanticsProperties.TestTag) { "" }.startsWith(p) }
}
