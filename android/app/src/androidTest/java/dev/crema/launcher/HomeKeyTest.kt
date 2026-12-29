package dev.crema.launcher

import android.content.Context
import android.content.Intent
import android.content.pm.LauncherApps
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// The audit's rows 12, 13, 16 and 17: the Home key, launches that can't open, an away app's dock place, a pin confirmed
// while home was not up. Setup and helpers as InteractionTest's; the fake apps are tools/fakeapps.sh's
class HomeKeyTest {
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
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { scenario.close() }

    private fun relaunch() {
        scenario.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun homeMenu(item: String) {
        rule.waitUntil(5000) { rule.onAllNodesWithTag("home").fetchSemanticsNodes().size == 1 }
        repeat(3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            val shown = runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText(item).fetchSemanticsNodes().isNotEmpty() } }.isSuccess
            if (shown && runCatching { rule.onNodeWithText(item).performClick() }.isSuccess) return rule.waitForIdle()
        }
        throw AssertionError("home menu did not open three times")
    }
    // what the system sends home on the Home key or gesture (the suite runs with the stock home as home)
    private fun homeKey() {
        ctx.startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).setClass(ctx, HomeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        rule.waitForIdle(); Thread.sleep(800); rule.waitForIdle() // the pager's scroll to page 1, if any
    }
    private fun pageAt() = node("pager").fetchSemanticsNode().config[SemanticsProperties.HorizontalScrollAxisRange].value()
    private fun toPage(n: Int) { repeat(n) { node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }; rule.waitForIdle() } }
    private fun fakeKeys(): Pair<List<android.content.pm.LauncherActivityInfo>, List<String>> {
        val la = ctx.getSystemService(LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 6)
        return fakes to fakes.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
    }
    private fun layout(pins: List<String>, pages: List<List<String>>) {
        prefs.edit().putString("pins", pins.joinToString("\n")).putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString()).commit()
        appPagesState.value = null
        relaunch()
    }
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    private fun <T> keepingLayout(body: () -> T): T {
        val pinsBefore = prefs.getString("pins", null); val pagesBefore = prefs.getString("pages", null); val dockBefore = prefs.getString("dock", null)
        try { return body() } finally { prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).putString("dock", dockBefore).commit(); appPagesState.value = null }
    }
    private fun carry(from: SemanticsNodeInteraction, to: String) {
        from.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        from.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).waitForIdle()
        val dst = node(to).fetchSemanticsNode().boundsInRoot.center
        val at = from.fetchSemanticsNode().positionInRoot
        from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x - center.x) * (it + 1) / 8f, center.y - 40f + (dst.y - at.y - center.y + 40f) * (it + 1) / 8f)) } }
        rule.waitForIdle()
        from.performTouchInput { up() }
        rule.waitForIdle()
    }
    private fun away(pkg: String, gone: Boolean) {
        sh("pm ${if (gone) "disable-user --user 0" else "enable"} $pkg")
        Thread.sleep(2000); rule.waitForIdle()
    }

    // 12a: Home closes the sheets over home too, as the drawer and the pickers
    @Test fun homeClosesSettingsTheClubAndThePlace() {
        homeMenu("Home settings"); node("settings").assertExists()
        homeKey(); node("settings").assertDoesNotExist()
        homeMenu("The cat's place"); node("cat-place").assertExists()
        homeKey(); rule.waitUntil(3000) { rule.onAllNodesWithTag("cat-place", true).fetchSemanticsNodes().isEmpty() }
    }

    // 12b: back from an app opened on page 3, home is still on page 3; Home pressed on home then goes to page 1
    @Test fun aReturnFromAnAppKeepsItsPage() = keepingLayout {
        val (fakes, k) = fakeKeys()
        layout(emptyList(), listOf(listOf(k[0]), listOf(k[1])))
        val first = pageAt()
        toPage(2)
        val third = pageAt()
        assertNotEquals(first, third)
        rule.onNode(hasText(fakes[1].label.toString()) and hasAnyAncestor(hasTestTag("cell:1:0")), true).performClick()
        rule.waitUntil(8000) { sh("dumpsys window").lines().any { "mCurrentFocus" in it && fakes[1].componentName.packageName in it } }
        homeKey()
        assertEquals("back from the app, still on page 3", third, pageAt())
        homeKey()
        assertEquals("Home on home goes to page 1", first, pageAt())
    }

    // 12c: a recreate (a look switch) does not replay the last Home press
    @Test fun aRecreateIsNoHomePress() = keepingLayout {
        val (_, k) = fakeKeys()
        layout(emptyList(), listOf(listOf(k[0]), listOf(k[1])))
        homeKey() // a press on page 1: the count is now above 0
        toPage(2)
        val third = pageAt()
        scenario.recreate()
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        rule.waitForIdle(); Thread.sleep(800); rule.waitForIdle()
        assertEquals("still on page 3", third, pageAt())
    }

    // 13: a pinned shortcut its app disabled, opened from an app's menu, fails with a note, not a crash (crema's own
    // shortcut: the fake apps have none). Needs crema as the home app, for shortcuts
    @Test fun aDisabledShortcutDoesNotCrashHome() = keepingLayout {
        val la = ctx.getSystemService(LauncherApps::class.java)
        val sm = ctx.getSystemService(android.content.pm.ShortcutManager::class.java)
        val me = android.os.Process.myUserHandle()
        try {
            sh("cmd package set-home-activity dev.crema.launcher/.HomeActivity")
            // the home role moves a moment later: shortcuts are only a home app's (failed 1 run in 5: SecurityException on the pin)
            val until = System.currentTimeMillis() + 5000
            while (!la.hasShortcutHostPermission() && System.currentTimeMillis() < until) Thread.sleep(100)
            assertTrue("crema became home", la.hasShortcutHostPermission())
            val mine = la.getActivityList(ctx.packageName, me).first() // crema in the drawer: its menu lists the shortcut
            sm.addDynamicShortcuts(listOf(android.content.pm.ShortcutInfo.Builder(ctx, "audit13").setShortLabel("Audit 13").setActivity(mine.componentName)
                .setIntent(Intent(Intent.ACTION_MAIN).setClass(ctx, HomeActivity::class.java)).build()))
            la.pinShortcuts(ctx.packageName, listOf("audit13"), me)
            val s = la.getShortcuts(LauncherApps.ShortcutQuery().setPackage(ctx.packageName).setShortcutIds(listOf("audit13"))
                .setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_PINNED), me)!!.single()
            layout(emptyList(), listOf(listOf(Shortcuts.entry(ctx, s)))) // on home, so home's sync keeps the pin
            sm.disableShortcuts(listOf("audit13"))
            val label = mine.label.toString()
            node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
            rule.waitForIdle()
            node("drawer-grid").performScrollToNode(hasText(label)); rule.waitForIdle()
            val tile = rule.onAllNodes(hasText(label) and hasAnyAncestor(hasTestTag("drawer-grid")), true).onFirst()
            tile.performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
            tile.performTouchInput { up() }; rule.waitForIdle()
            node("shortcut-audit13").performClick()
            Thread.sleep(1000); rule.waitForIdle()
            assertEquals(androidx.lifecycle.Lifecycle.State.RESUMED, scenario.state)
            assertTrue("no crash noted", !ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).contains("crashAt"))
        } finally {
            // a cleanup that throws would hide the test's own failure
            runCatching { la.pinShortcuts(ctx.packageName, emptyList(), me) }
            sm.removeAllDynamicShortcuts()
            sh("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
        }
    }

    // 16: an app that is away (as a paused work profile's: disabled stands in, the emulator has no work profile) keeps
    // its own dock slot through a drop, and a dock the drop fills sends it to the pages, never past the fifth slot
    @Test fun anAwayAppKeepsItsDockSlot() = keepingLayout {
        val (fakes, k) = fakeKeys()
        fun dock() = prefs.getString("dock", "")!!.split("\n").filter { it.isNotEmpty() }
        try {
            prefs.edit().putString("dock", listOf(k[0], k[5], k[1]).joinToString("\n")).commit()
            layout(emptyList(), listOf(listOf(k[2])))
            away(fakes[5].componentName.packageName, true)
            carry(node("dock-0"), "dock-1")
            assertEquals("the away app in its own slot", listOf(k[1], k[5], k[0]), dock())
            prefs.edit().putString("dock", listOf(k[0], k[5], k[1], k[3], k[4]).joinToString("\n")).commit()
            layout(emptyList(), listOf(listOf(k[2])))
            toPage(1)
            carry(rule.onNode(hasText(fakes[2].label.toString()) and hasAnyAncestor(hasTestTag("cell:0:0")), true), "dock-4") // the free place
            assertTrue("the away app is still on home: ${dock()} ${pages()}", k[5] in dock().take(5) || k[5] in pages().flatten())
            assertTrue("five at most: ${dock()}", dock().size <= 5)
        } finally { away(fakes[5].componentName.packageName, false) }
    }

    // 17: a pin confirmed while home was not up survives a sync that runs before home takes it from the queue
    @Test fun aQueuedPinSurvivesAnEarlySync() {
        val la = ctx.getSystemService(LauncherApps::class.java)
        val sm = ctx.getSystemService(android.content.pm.ShortcutManager::class.java)
        val me = android.os.Process.myUserHandle()
        try {
            sh("cmd package set-home-activity dev.crema.launcher/.HomeActivity")
            scenario.close() // home not up, as when an app asks to pin from its own screen
            prefs.edit().remove("pinQueue").commit()
            sm.addDynamicShortcuts(listOf(android.content.pm.ShortcutInfo.Builder(ctx, "audit17").setShortLabel("Audit 17")
                .setIntent(Intent(Intent.ACTION_MAIN).setClass(ctx, HomeActivity::class.java)).build()))
            val s = la.getShortcuts(LauncherApps.ShortcutQuery().setPackage(ctx.packageName).setShortcutIds(listOf("audit17"))
                .setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_DYNAMIC), me)!!.single()
            la.pinShortcuts(ctx.packageName, listOf("audit17"), me) // what ConfirmPin's accept() does
            Shortcuts.add(ctx, s, alreadyPinned = true)
            val e = Shortcuts.entry(ctx, s)
            Shortcuts.sync(ctx, emptyList()) // home's first sync, before its drain
            assertTrue("still pinned", e in Shortcuts.pinned(ctx))
            assertTrue("still queued", e in Shortcuts.drain(ctx))
            Shortcuts.sync(ctx, listOf(e)) // home has it now: it leaves the queue
            assertTrue("taken off the queue", e !in Shortcuts.drain(ctx))
            assertTrue("still pinned on home", e in Shortcuts.pinned(ctx))
        } finally {
            prefs.edit().remove("pinQueue").commit()
            la.pinShortcuts(ctx.packageName, emptyList(), me); sm.removeAllDynamicShortcuts()
            sh("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
            scenario = ActivityScenario.launch(HomeActivity::class.java) // for stop()
        }
    }

    // an app's shortcut shows in the drawer's search under the apps, with its app's name; a tap opens it
    @Test fun aShortcutShowsInTheSearch() {
        val la = ctx.getSystemService(LauncherApps::class.java)
        val sm = ctx.getSystemService(android.content.pm.ShortcutManager::class.java)
        val me = android.os.Process.myUserHandle()
        try {
            sh("cmd package set-home-activity dev.crema.launcher/.HomeActivity")
            val until = System.currentTimeMillis() + 5000
            while (!la.hasShortcutHostPermission() && System.currentTimeMillis() < until) Thread.sleep(100)
            assertTrue("crema became home", la.hasShortcutHostPermission())
            val mine = la.getActivityList(ctx.packageName, me).first()
            sm.addDynamicShortcuts(listOf(android.content.pm.ShortcutInfo.Builder(ctx, "brewlog").setShortLabel("Brew log").setActivity(mine.componentName)
                .setIntent(Intent(Intent.ACTION_MAIN).setClass(ctx, HomeActivity::class.java)).build()))
            fun search() {
                node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
                rule.waitForIdle()
                node("drawer-search").performTextInput("brew lo")
            }
            // crema hidden from the drawer: its shortcut stays out of the search too
            prefs.edit().putStringSet("hidden", setOf(mine.componentName.flattenToString() + "#" + mine.user.hashCode())).commit()
            relaunch(); search()
            rule.onAllNodesWithTag("drawer-search", true).onFirst().assertExists(); Thread.sleep(1500); rule.waitForIdle() // the shortcuts are read on IO: give them time
            assertEquals(0, rule.onAllNodesWithTag("sc-${ctx.packageName}-brewlog", true).fetchSemanticsNodes().size)
            prefs.edit().remove("hidden").commit()
            relaunch(); search()
            rule.waitUntil(5000) { rule.onAllNodesWithTag("sc-${ctx.packageName}-brewlog", true).fetchSemanticsNodes().isNotEmpty() }
            rule.onNode(hasText(mine.label.toString()) and hasAnyAncestor(hasTestTag("sc-${ctx.packageName}-brewlog")), true).assertExists() // its app's name under it
            node("sc-${ctx.packageName}-brewlog").performClick()
            Thread.sleep(1000); rule.waitForIdle()
            assertTrue("no crash noted", !ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).contains("crashAt"))
        } finally {
            prefs.edit().remove("hidden").commit()
            sm.removeAllDynamicShortcuts()
            sh("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
        }
    }
}
