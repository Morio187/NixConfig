package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherApps
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeFalse
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// the drawer's sort, the new-app dot and the long-press menu's facts (DrawerSort.kt)
class DrawerSortTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var scenario: ActivityScenario<HomeActivity>

    // the drawer's own folders, kept and put back: on a real phone they are the user's
    private var keptFolders: String? = null
    @Before fun start() {
        keptFolders = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("drawerFolders", null)
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("drawerFolders").putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("drawerSuggest").commit()
        DrawerSort.set(ctx, "name")
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { DrawerSort.set(ctx, "name"); scenario.close()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().apply { keptFolders?.let { putString("drawerFolders", it) } ?: remove("drawerFolders") }.commit()
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun openDrawer() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
    }
    private val mine get() = ctx.getSystemService(LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
    // the drawer's first name, top left
    private fun first(): String = rule.onAllNodes(hasAnyAncestor(hasTestTag("drawer-grid")) and SemanticsMatcher.keyIsDefined(SemanticsProperties.Text), true).fetchSemanticsNodes()
        .minWith(compareBy({ it.positionInRoot.y }, { it.positionInRoot.x })).config[SemanticsProperties.Text].joinToString()

    @Test fun byNameThenNewestInstallFirst() {
        openDrawer()
        assertEquals(mine.minBy { it.label.toString().lowercase() }.label.toString(), first())
        scenario.onActivity { DrawerSort.set(ctx, "installed") }
        val newest = mine.maxWith(compareBy<android.content.pm.LauncherActivityInfo> { DrawerSort.installTime(ctx, it.componentName.packageName) }
            .thenByDescending { it.label.toString().lowercase() })
        try { rule.waitUntil(5000) { first() == newest.label.toString() } }
        catch (e: Throwable) { throw AssertionError("first is ${first()}, newest ${newest.label} (${newest.componentName.packageName}) at ${DrawerSort.installTime(ctx, newest.componentName.packageName)}; drawer times: ${DrawerSort.installed.entries.sortedByDescending { it.value }.take(3)}", e) }
    }

    @Test fun byKindPutsAShelfPerKind() {
        scenario.onActivity { DrawerSort.set(ctx, "kind") }
        openDrawer()
        val kinds = mine.map { Folder.kind(it) }.distinct().sortedWith(compareBy({ it == Orders.OTHER }, { it }))
        rule.waitUntil(5000) { first() == kinds.first() }
        for (k in kinds) node("drawer-grid").performScrollToNode(hasTestTag("shelf-$k"))
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot().compress(android.graphics.Bitmap.CompressFormat.PNG, 90,
            java.io.File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("kinds.png").outputStream())
    }

    @Test fun lastUseWithoutAccessStaysByName() {
        assumeFalse("usage access is already granted", DrawerSort.canUsage(ctx))
        scenario.onActivity { DrawerSort.set(ctx, "used") } // set directly: the settings row would open the system's screen
        openDrawer()
        assertEquals(mine.minBy { it.label.toString().lowercase() }.label.toString(), first())
    }

    @Test fun newDotsShowOnceThenClear() {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putLong("drawerSeen", 0L).commit() // every app is new since then
        openDrawer()
        rule.waitUntil(5000) { rule.onAllNodesWithTag("new-dot", true).fetchSemanticsNodes().isNotEmpty() }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        rule.waitUntil(5000) { !drawerShown() }
        openDrawer()
        rule.waitUntil(5000) { rule.onAllNodesWithTag("new-dot", true).fetchSemanticsNodes().isEmpty() }
    }
    private fun drawerShown() = runCatching { node("drawer-grid").assertIsDisplayed() }.isSuccess

    @Test fun theMenuSaysWhenItWasInstalled() {
        openDrawer()
        val a = mine.minBy { it.label.toString().lowercase() }
        rule.onAllNodes(hasText(a.label.toString()) and hasAnyAncestor(hasTestTag("drawer-grid")), true).onFirst().performTouchInput { longClick() }
        rule.waitUntil(5000) { rule.onAllNodesWithTag("app-facts", true).fetchSemanticsNodes().isNotEmpty() }
        node("app-facts").assert(hasText("Installed", substring = true))
        // without usage access the size is left out, and nothing breaks (the user turns access on in Android's settings)
        if (!DrawerSort.canUsage(ctx)) node("app-facts").assert(!hasText(" · ", substring = true)) // date only: no size after it
    }

    // usage access granted by the shell (the system's screen grants it for real), Settings just used: it leads the row
    @Test fun theSuggestedRowShowsTheLatestUsed() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = ui.executeShellCommand(c).close()
        sh("appops set ${ctx.packageName} GET_USAGE_STATS allow")
        try {
            val settings = mine.firstOrNull { it.componentName.packageName == "com.android.settings" }
            org.junit.Assume.assumeTrue("no Settings app in the drawer", settings != null)
            sh("am start -W -n ${settings!!.componentName.flattenToShortString()}")
            Thread.sleep(1500)
            val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
            dev.executeShellCommand("am start -W -n ${ctx.packageName}/.HomeActivity") // not the Home key: the emulator's home app is another launcher
            rule.waitForIdle()
            openDrawer()
            rule.waitUntil(5000) { rule.onAllNodes(hasText(settings.label.toString()) and hasAnyAncestor(hasTestTag("drawer-suggested")), true).fetchSemanticsNodes().isNotEmpty() }
            dev.pressBack()
            rule.waitUntil(5000) { !drawerShown() }
            ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("drawerSuggest", false).commit()
            openDrawer()
            rule.waitUntil(5000) { drawerShown() }
            rule.waitForIdle()
            assertEquals(0, rule.onAllNodesWithTag("drawer-suggested", true).fetchSemanticsNodes().size)
        } finally {
            sh("appops set ${ctx.packageName} GET_USAGE_STATS default")
            ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("drawerSuggest").commit()
        }
    }

    // an app's menu puts it on the shelf above the list and takes it off again; a sixth is refused, a gone app leaves no gap
    @Test fun theShelfKeepsUpToFiveApps() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val old = prefs.getString("blends", null)
        fun key(a: android.content.pm.LauncherActivityInfo) = a.componentName.flattenToString() + "#" + a.user.hashCode()
        try {
            HomePrefs.setBlends(ctx, listOf("gone.app/gone.app.Main#0"))
            openDrawer()
            assertEquals(0, rule.onAllNodesWithTag("drawer-blends", true).fetchSemanticsNodes().size)
            val name = first()
            val app = mine.first { it.label.toString() == name }
            val inGrid = hasText(name) and hasAnyAncestor(hasTestTag("drawer-grid"))
            val onShelf = hasText(name) and hasAnyAncestor(hasTestTag("drawer-blends"))
            fun menu(on: SemanticsMatcher, item: String) {
                rule.onAllNodes(on, true)[0].performTouchInput { longClick() }
                rule.waitUntil(5000) { rule.onAllNodesWithText(item).fetchSemanticsNodes().isNotEmpty() }
                rule.onNodeWithText(item).performClick()
                rule.waitForIdle()
            }
            menu(inGrid, "Keep on the shelf")
            rule.waitUntil(5000) { rule.onAllNodes(onShelf, true).fetchSemanticsNodes().isNotEmpty() }
            assertEquals(listOf(key(app)), HomePrefs.blends(ctx))
            menu(onShelf, "Take off the shelf")
            rule.waitUntil(5000) { rule.onAllNodesWithTag("drawer-blends", true).fetchSemanticsNodes().isEmpty() }
            val five = mine.filter { key(it) != key(app) }.take(5).map(::key)
            scenario.onActivity { HomePrefs.setBlends(ctx, five) }
            rule.waitUntil(5000) { rule.onAllNodesWithTag("drawer-blends", true).fetchSemanticsNodes().isNotEmpty() }
            menu(inGrid, "Keep on the shelf")
            assertEquals(five, HomePrefs.blends(ctx))
        } finally {
            prefs.edit().apply { if (old == null) remove("blends") else putString("blends", old) }.commit()
        }
    }

    // an app in the suggested row: its menu's "Don't suggest this app" takes it out of the row at once, and it stays out
    @Test fun aSuggestedAppCanBeLeftOut() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = ui.executeShellCommand(c).close()
        sh("appops set ${ctx.packageName} GET_USAGE_STATS allow")
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        try {
            val settings = mine.firstOrNull { it.componentName.packageName == "com.android.settings" }
            org.junit.Assume.assumeTrue("no Settings app in the drawer", settings != null)
            sh("am start -W -n ${settings!!.componentName.flattenToShortString()}")
            Thread.sleep(1500)
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).executeShellCommand("am start -W -n ${ctx.packageName}/.HomeActivity")
            rule.waitForIdle()
            openDrawer()
            val inRow = hasText(settings.label.toString()) and hasAnyAncestor(hasTestTag("drawer-suggested"))
            rule.waitUntil(5000) { rule.onAllNodes(inRow, true).fetchSemanticsNodes().isNotEmpty() }
            rule.onAllNodes(inRow, true)[0].performTouchInput { longClick() }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Don't suggest this app").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Don't suggest this app").performClick()
            rule.waitUntil(5000) { rule.onAllNodes(inRow, true).fetchSemanticsNodes().isEmpty() }
            assertTrue("kept", "com.android.settings" in HomePrefs.unsuggested(ctx))
            // the way back: Home settings shows a row while something is left out, and its tap suggests all again
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
            rule.waitUntil(5000) { !drawerShown() }
            node("home").performTouchInput { longClick(androidx.compose.ui.geometry.Offset(width / 2f, height * 0.42f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick(); rule.waitForIdle()
            node("settings").performScrollToNode(hasTestTag("suggest-again"))
            node("suggest-again").performClick(); rule.waitForIdle()
            assertTrue("suggested again", HomePrefs.unsuggested(ctx).isEmpty())
            node("settings").assert(!hasAnyDescendant(hasTestTag("suggest-again")))
        } finally {
            sh("appops set ${ctx.packageName} GET_USAGE_STATS default")
            prefs.edit().remove("unsuggested").commit(); HomePrefs.unsuggestedTurn.intValue++
        }
    }
}
