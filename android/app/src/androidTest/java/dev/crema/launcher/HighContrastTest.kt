package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// "High contrast": untouched it follows the phone's high-contrast text; Home settings' switch turns it on and off and
// is kept (the palettes themselves: ContrastTest)
class HighContrastTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val ctx = ins.targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val phone = Contrast.system(ctx)
    private fun phone(on: Boolean) = ins.uiAutomation.executeShellCommand("settings put secure high_text_contrast_enabled ${if (on) 1 else 0}").close()
    @Before fun clear() { prefs.edit().remove("contrast").putString("look", "").commit(); Contrast.state.value = null }
    @After fun back() { prefs.edit().remove("contrast").commit(); Contrast.state.value = null; phone(phone) }

    private fun there(tag: String) = rule.waitUntil(8000) { rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size == 1 }
    private fun flip() { there("settings"); rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("high-contrast")); rule.onNodeWithTag("high-contrast").performClick() }

    @Test fun followsThePhoneUntilTouched() {
        phone(true); rule.waitUntil(3000) { Contrast.system(ctx) }
        assertTrue(Contrast.on(ctx))
        Contrast.state.value = null; phone(false); rule.waitUntil(3000) { !Contrast.system(ctx) }
        assertFalse(Contrast.on(ctx))
        Contrast.state.value = null; phone(true); rule.waitUntil(3000) { Contrast.system(ctx) }
        prefs.edit().putBoolean("contrast", false).commit()
        assertFalse("crema's own switch wins", Contrast.on(ctx))
    }

    @Test fun theSwitchTurnsItOnAndOff() {
        phone(false); rule.waitUntil(3000) { !Contrast.system(ctx) }
        ActivityScenario.launch(HomeActivity::class.java).use {
            there("home")
            rule.onNodeWithTag("home").performTouchInput { longClick(androidx.compose.ui.geometry.Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            flip()
            there("settings"); rule.onNodeWithTag("high-contrast").assertIsOn()
            assertTrue(Contrast.on(ctx)); assertTrue(prefs.getBoolean("contrast", false))
            flip()
            there("settings"); rule.onNodeWithTag("high-contrast").assertIsOff()
            assertFalse(Contrast.on(ctx))
        }
    }
}
