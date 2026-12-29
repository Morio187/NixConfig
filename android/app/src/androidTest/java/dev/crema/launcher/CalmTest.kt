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

// "Less motion": the switch is kept, home comes back with settings still open, and off gives the motion back
class CalmTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    @Before fun clear() { prefs.edit().remove("still").commit() }
    @After fun back() { prefs.edit().remove("still").commit() }

    private fun there(tag: String) = rule.waitUntil(8000) { rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size == 1 }
    private fun flip() { there("settings"); rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("less-motion")); rule.onNodeWithTag("less-motion").performClick() }

    @Test fun theSwitchHoldsAndHomeComesBack() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            there("home")
            rule.onNodeWithTag("home").performTouchInput { longClick(androidx.compose.ui.geometry.Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            flip()
            there("settings"); rule.onNodeWithTag("less-motion").assertIsOn()
            assertTrue(Calm.still(ctx))
            it.onActivity { a -> assertTrue(Calm.recomposer(a) != null) }
            flip()
            there("settings"); rule.onNodeWithTag("less-motion").assertIsOff()
            assertFalse(Calm.on(ctx))
        }
    }
}
