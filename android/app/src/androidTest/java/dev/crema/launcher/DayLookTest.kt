package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// "Another look at night": each side keeps its own look, home changes with the phone's theme, a seen laptop look stays seen
class DayLookTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val was = prefs.getString("look", "")
    private val wasDark = ctx.resources.configuration.isNightModeActive
    private val keys = listOf("lookByDay", "lookDark", "lookDay", "lookNight", "lookSeen")
    private fun shell(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(
        InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).use { it.readBytes() }
    private fun night(on: Boolean) = shell("cmd uimode night ${if (on) "yes" else "no"}")
    private fun clear() { prefs.edit().apply { keys.forEach { remove(it) }; putString("look", was) }.commit() }
    @Before fun start() = clear()
    @After fun back() { night(wasDark); clear() }

    @Test fun eachSideKeepsItsLook() {
        prefs.edit().putString("look", "reef").commit()
        assertEquals("off: nothing changes", null, DayLook.turn(ctx, true, "reef"))
        DayLook.switch(ctx, true, dark = false)
        assertEquals("the first night keeps the day's", null, DayLook.turn(ctx, true, "reef"))
        assertEquals("a pick at night is the night's", null, DayLook.turn(ctx, true, "matcha"))
        assertEquals("reef", DayLook.turn(ctx, false, "matcha"))
        assertEquals("matcha", DayLook.turn(ctx, true, "reef"))
        assertEquals("matcha", prefs.getString("look", null))
        DayLook.seen(ctx, "reef")
        assertFalse(DayLook.news(ctx, "reef")); assertTrue(DayLook.news(ctx, "gold"))
    }

    @Test fun homeChangesWithThePhonesTheme() {
        night(false)
        prefs.edit().putString("look", "reef").putBoolean("lookByDay", true).putBoolean("lookDark", false)
            .putString("lookDay", "reef").putString("lookNight", "matcha").commit()
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
            night(true)
            rule.waitUntil(10000) { prefs.getString("look", "") == "matcha" }
            night(false)
            rule.waitUntil(10000) { prefs.getString("look", "") == "reef" }
        }
    }
}
