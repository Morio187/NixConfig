package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// the live icons (LiveIcons.kt), found in the drawer as a person would: the clock's hands, the calendar's date, an
// install's ring, and the minute tick that runs only while home is up
class LiveIconsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { scenario.close() }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun shown(tag: String) = rule.onAllNodesWithTag(tag, true).fetchSemanticsNodes().isNotEmpty()
    private fun apps(): List<LauncherActivityInfo> = ctx.getSystemService(LauncherApps::class.java).let { it.getActivityList(null, android.os.Process.myUserHandle()) }
    private fun find(app: LauncherActivityInfo) {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput(app.label.toString()); rule.waitForIdle()
    }
    private fun ticking(): Boolean { var t = false; scenario.onActivity { t = LiveIcons.ticking }; return t }

    @Test fun theClockWearsLiveHandsAndTicksOnlyWhileHomeIsUp() {
        val clock = apps().firstOrNull { LiveIcons.kind(ctx, it) == LiveIcons.Kind.CLOCK }
        assumeTrue("a clock app is installed", clock != null)
        find(clock!!)
        rule.waitUntil(5000) { shown("live-clock") }
        assertTrue("ticks while home is resumed", ticking())
        scenario.moveToState(Lifecycle.State.STARTED) // paused, as under another app
        assertFalse("no tick while home is away", ticking())
        scenario.moveToState(Lifecycle.State.RESUMED)
        assertTrue("ticks again on return", ticking())
    }

    @Test fun theCalendarShowsToday() {
        val cal = apps().firstOrNull { LiveIcons.kind(ctx, it) == LiveIcons.Kind.CALENDAR }
        assumeTrue("a calendar app is installed", cal != null)
        find(cal!!)
        rule.waitUntil(5000) { shown("live-calendar") }
        val today = java.time.LocalDate.now().dayOfMonth.toString()
        rule.onAllNodesWithTag("live-calendar", true).assertAny(hasContentDescription(today, substring = true)) // page 1 may hold it too
    }

    @Test fun anInstallShowsItsRing() {
        val app = apps().first { LiveIcons.kind(ctx, it) == null && !it.applicationInfo.isArchived && it.componentName.packageName != ctx.packageName }
        find(app)
        rule.waitUntil(5000) { rule.onAllNodesWithText(app.label.toString(), useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        assertFalse("no ring before", shown("live-progress"))
        val k = LiveIcons.sessionKey(app)
        scenario.onActivity { LiveIcons.sessions[k] = mutableFloatStateOf(0.4f) } // as the session callback would
        rule.waitUntil(5000) { shown("live-progress") }
        scenario.onActivity { LiveIcons.sessions.remove(k) }
        rule.waitUntil(5000) { !shown("live-progress") }
    }
}
