package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// the control centre's commute: off until turned on, its switch names the receiver; only the typed stop numbers are
// asked for, here from a fake receiver (no real network); no answer gives one calm line
class CommuteBoardTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private fun clear() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("commuteOn").remove("commuteStops").commit()
    private val asked = java.util.Collections.synchronizedList(mutableListOf<String>())
    @Before fun start() { clear(); fetchForTests = { u -> if ("bvg" !in u) throw java.io.IOException("not in this test") else { asked.add(u); answer } } }
    @After fun stop() { fetchForTests = null; clear() }
    private fun has(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().isNotEmpty()
    private val answer = """{"departures":[{"plannedWhen":"2026-12-29T07:54:00+01:00","delay":240,"direction":"S Wannsee Bhf","line":{"name":"S5"},"stop":{"name":"S Griebnitzsee Bhf"}}]}"""

    @Test fun offUntilTurnedOnThenOnlyStopNumbersGoOut() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("More")).fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("More").performClick()
            rule.waitUntil(5000) { rule.onAllNodes(hasText("Control centre")).fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Control centre").performClick()
            rule.waitUntil(5000) { has("centre") }
            rule.onNodeWithTag("commute-on", true).performScrollTo().assertIsOff()
                .assert(hasAnyDescendant(hasText("v6.bvg.transport.rest", substring = true)))
            assertTrue(!has("commute-stops")); assertTrue(asked.isEmpty())
            rule.onNodeWithTag("commute-on", true).performClick().assertIsOn()
            rule.onNodeWithTag("commute-stops", true).performScrollTo().performTextInput("900230999, Griebnitzsee")
            rule.waitUntil(8000) { has("commute-board-0") }
            rule.onNodeWithTag("commute-board-0", true).performScrollTo().assert(hasAnyDescendant(hasText("Griebnitzsee")))
            assertTrue(asked.toList().all { it == Commute.url("900230999") })
            // no answer: one calm line, no error
            fetchForTests = { throw java.io.IOException("no answer") }
            rule.onNodeWithTag("commute-stops", true).performTextClearance()
            rule.onNodeWithTag("commute-stops", true).performTextInput("900100003")
            rule.waitUntil(8000) { has("commute-calm") }
            assertTrue(!has("commute-board-0"))
            rule.onNodeWithTag("commute-on", true).performScrollTo().performClick().assertIsOff()
            rule.waitUntil(3000) { !has("commute-stops") && !has("commute-calm") }
        }
    }
}
