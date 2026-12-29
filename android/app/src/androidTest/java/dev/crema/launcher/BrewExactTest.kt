package dev.crema.launcher

import android.app.Notification
import android.app.NotificationManager
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeFalse
import org.junit.Rule
import org.junit.Test

// the brew timer's countdown notification exists only while something brews, and without exact alarms the timer still
// runs on the inexact one and the control centre says so in one line
class BrewExactTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val nm get() = ctx.getSystemService(NotificationManager::class.java)
    private fun counting() = nm.activeNotifications.firstOrNull { it.id == Brew.BREWING }
    private fun has(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().isNotEmpty()
    // the stop kept before the run ends (Brew saves with apply), or the next run's centre finds a brew still going
    @After fun tidy() { Brew.stop(ctx); nm.cancel(7); ctx.getSharedPreferences("crema", android.content.Context.MODE_PRIVATE).edit().putLong("brewEnd", 0).commit() }
    // the system posts and takes notifications away a moment after the call: wait for the end state
    private fun until(what: String, ok: () -> Boolean) { val t = System.currentTimeMillis() + 5000; while (!ok()) { assertTrue(what, System.currentTimeMillis() < t); Thread.sleep(50) } }

    @Test fun theCountdownShowsOnlyWhileItBrews() {
        d.executeShellCommand("pm grant ${ctx.packageName} android.permission.POST_NOTIFICATIONS") // for the test only
        Brew.start(ctx, 5)
        until("the countdown shows") { counting() != null }
        val n = counting()!!.notification
        assertTrue(n.flags and Notification.FLAG_ONGOING_EVENT != 0)
        assertTrue(n.extras.getBoolean(Notification.EXTRA_SHOW_CHRONOMETER))
        assertTrue(n.extras.getBoolean(Notification.EXTRA_CHRONOMETER_COUNT_DOWN))
        assertEquals(Brew.end, n.`when`)
        Brew.stop(ctx)
        until("stopped, the countdown goes") { counting() == null }
        Brew.start(ctx, 5)
        until("the countdown shows again") { counting() != null }
        Brew.ring(ctx, Brew.end) // it ends: the ticket comes, the countdown goes
        until("ended, the countdown goes and the ticket comes") { counting() == null && nm.activeNotifications.any { it.id == 7 } }
        Brew.start(ctx, 25, pomo = true)
        Brew.ring(ctx, Brew.end) // a pomodoro round ends: the break counts down
        assertTrue(Brew.resting)
        until("the break counts down") { counting()?.notification?.`when` == Brew.end }
    }

    @Test fun withoutExactAlarmsItStillRunsAndSaysSo() {
        assumeFalse("exact alarms allowed here", Brew.exact(ctx)) // Android's default for a new install
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("More")).fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("More").performClick()
            rule.waitUntil(5000) { rule.onAllNodes(hasText("Control centre")).fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Control centre").performClick()
            rule.waitUntil(5000) { has("centre") }
            rule.onNodeWithTag("brew-inexact", true).performScrollTo().assertTextEquals("Without exact alarms the end may come a little late; tap to allow them")
            Brew.start(ctx, 5) // the inexact alarm, as before
            rule.waitUntil(5000) { has("brew-left") }
            assertTrue(Brew.running())
            assertTrue(has("brew-inexact"))
            d.pressBack(); rule.waitUntil(3000) { !has("centre") }
        }
    }
}
