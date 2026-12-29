package dev.crema.launcher

import android.content.Context
import android.content.Intent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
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

// to-dos: opened from home's long-press menu, added, done, undone, cleared, and still there next time
class SpikeTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val before = prefs.getString("spike", null)

    @Before fun clear() { prefs.edit().remove("spike").commit() }
    @After fun back() { prefs.edit().putString("spike", before).commit() }

    private fun open() {
        rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
        rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("More")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasText("To-dos")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("To-dos").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("spike-new")).fetchSemanticsNodes().size == 1 }
    }
    private fun shut() {
        // the first back may only put the keyboard away
        repeat(2) { if (rule.onAllNodes(hasTestTag("spike-new")).fetchSemanticsNodes().isNotEmpty()) { d.pressBack(); rule.mainClock.advanceTimeBy(600); rule.waitForIdle() } }
        rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("spike-new")).fetchSemanticsNodes().isEmpty() }
    }

    private fun add(what: String) {
        rule.onNodeWithTag("spike-new").performTextInput(what)
        rule.onNodeWithText("Add").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasText(what)).fetchSemanticsNodes().size == 1 }
    }

    @Test fun ordersAreAddedDoneAndCleared() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            add("Buy oat milk"); add("Call the roaster")
            rule.onNodeWithTag("order-0").assertIsOff().performClick().assertIsOn()
            rule.onNodeWithTag("order-1").performClick().assertIsOn().performClick().assertIsOff() // done by mistake
            d.takeScreenshot(File(ctx.filesDir, "shots/spike.png").apply { parentFile!!.mkdirs() })
            rule.onNodeWithTag("spike-new").performTextInput("Water the plant") // typed, never added: closing keeps it
            shut()
        }
        assertEquals("xBuy oat milk\n-Call the roaster\n-Water the plant", prefs.getString("spike", null))
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            rule.onNodeWithText("Clear the done ones").performClick()
            rule.waitUntil(5000) { rule.onAllNodes(hasText("Buy oat milk")).fetchSemanticsNodes().isEmpty() }
            rule.onNodeWithTag("spike-new").performTextInput("Ring Mum")
            it.onActivity { a -> a.startActivity(Intent(a, HomeActivity::class.java).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)) } // Home
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("spike-new")).fetchSemanticsNodes().isEmpty() }
        }
        assertEquals("-Call the roaster\n-Water the plant\n-Ring Mum", prefs.getString("spike", null))
    }
}
