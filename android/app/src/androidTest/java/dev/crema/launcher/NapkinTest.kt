package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import java.io.File

// the napkin: opened from home's long-press menu, kept as it is typed, put away by back
class NapkinTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val before = prefs.getString("napkin", null)

    @Before fun clear() { prefs.edit().remove("napkin").commit() }
    @After fun back() { prefs.edit().putString("napkin", before).commit() }

    private fun open() {
        rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
        rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("More")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasText("Napkin")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Napkin").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("napkin")).fetchSemanticsNodes().size == 1 }
    }
    private fun shut() {
        // the first back may only put the keyboard away
        repeat(2) { if (rule.onAllNodes(hasTestTag("napkin")).fetchSemanticsNodes().isNotEmpty()) { d.pressBack(); rule.mainClock.advanceTimeBy(600); rule.waitForIdle() } }
        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("napkin")).fetchSemanticsNodes().isEmpty() }
    }

    @Test fun aNoteIsStillThereNextTime() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            rule.onNodeWithTag("napkin").performTextInput("oat milk\nfilters")
            rule.waitForIdle()
            d.takeScreenshot(File(ctx.filesDir, "shots/napkin.png").apply { parentFile!!.mkdirs() })
            shut()
        }
        assertEquals("oat milk\nfilters", prefs.getString("napkin", null))
        ActivityScenario.launch(HomeActivity::class.java).use {
            open(); rule.onNodeWithTag("napkin").assertTextContains("oat milk\nfilters"); shut()
        }
    }
}
