package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherApps
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// the dock's free places hold suggested apps, as the Pixel's: the latest used, ringed, and "Don't suggest this app" in
// their menu takes one out (HomeActivity's dock, DrawerSort's suggestedApps)
class DockIdeasTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val dockBefore = prefs.getString("dock", null)
    private var scenario: ActivityScenario<HomeActivity>? = null
    private fun sh(c: String) = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c).close()

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).remove("hidden").remove("drawerSuggest").remove("unsuggested")
            .putString("dock", "").commit() // an empty dock: five free places
        HomePrefs.dockIdeas(ctx, true) // off by default
        sh("appops set ${ctx.packageName} GET_USAGE_STATS allow")
    }
    @After fun stop() {
        scenario?.close()
        sh("appops set ${ctx.packageName} GET_USAGE_STATS default")
        prefs.edit().putString("dock", dockBefore).remove("unsuggested").remove("drawerSuggest").commit(); HomePrefs.unsuggestedTurn.intValue++
        HomePrefs.dockIdeas(ctx, false); prefs.edit().remove("dockIdeas").commit()
    }

    @Test fun theDocksFreePlacesSuggestAndOneCanBeLeftOut() {
        val settings = ctx.getSystemService(LauncherApps::class.java).getActivityList("com.android.settings", android.os.Process.myUserHandle()).firstOrNull()
        org.junit.Assume.assumeTrue("no Settings app", settings != null)
        sh("am start -W -n ${settings!!.componentName.flattenToShortString()}")
        Thread.sleep(1500)
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        val idea = hasContentDescription(settings.label.toString()) and hasAnyAncestor(hasTestTag("dock-idea-0"))
        rule.waitUntil(8000) { rule.onAllNodes(idea, true).fetchSemanticsNodes().isNotEmpty() }
        rule.onAllNodes(idea, true)[0].performTouchInput { longClick() }
        rule.waitUntil(5000) { rule.onAllNodesWithText("Don't suggest this app").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Don't suggest this app").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasContentDescription(settings.label.toString()) and hasAnyAncestor(hasTestTag("dock")), true).fetchSemanticsNodes().isEmpty() }
        assertTrue("kept", "com.android.settings" in HomePrefs.unsuggested(ctx))
        // with Suggested apps in the dock off, the free places stay empty
        HomePrefs.dockIdeas(ctx, false)
        scenario?.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(5000) { rule.onAllNodesWithTag("dock", true).fetchSemanticsNodes().isNotEmpty() }
        rule.waitForIdle()
        assertTrue(rule.onAllNodesWithTag("dock-idea-0", true).fetchSemanticsNodes().isEmpty())
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).waitForIdle()
    }
}
