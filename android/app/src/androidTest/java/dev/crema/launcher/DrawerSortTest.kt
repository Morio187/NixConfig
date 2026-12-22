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
import org.junit.Assume.assumeFalse
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// the drawer's sort, the new-app dot and the long-press menu's facts (DrawerSort.kt)
class DrawerSortTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        DrawerSort.set(ctx, "name")
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { DrawerSort.set(ctx, "name"); scenario.close() }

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
}
