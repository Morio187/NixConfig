package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// the control centre's commute: off until turned on, its switch names the receiver; a stop is found by name, the name
// sent only on pressing search (the button or the keyboard's key), never while typing; found stops show by name with a
// remove button, their numbers never shown; only the picked stops' numbers are asked for, here from a fake receiver
// (no real network); no answer gives one calm line
class CommuteBoardTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private fun clear() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("commuteOn").remove("commuteStops").remove("commutePicked").commit()
    private val asked = java.util.Collections.synchronizedList(mutableListOf<String>())
    @Volatile private var departures: () -> String = { answer }
    @Before fun start() { clear(); fetchForTests = { u -> if ("bvg" !in u) throw java.io.IOException("not in this test") else { asked.add(u); if ("/locations" in u) found(u) else departures() } } }
    @After fun stop() { fetchForTests = null; clear() }
    private fun has(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().isNotEmpty()
    private val answer = """{"departures":[{"plannedWhen":"2026-12-29T07:54:00+01:00","delay":240,"direction":"S Wannsee Bhf","line":{"name":"S5"},"stop":{"name":"S Griebnitzsee Bhf"}}]}"""
    private fun found(u: String) = when {
        "Griebnitzsee" in u -> """[{"type":"stop","id":"900230003","name":"S Griebnitzsee Bhf"},{"type":"location","id":"1","name":"a street"}]"""
        "Wannsee" in u -> """[{"type":"stop","id":"900053301","name":"S Wannsee Bhf"}]"""
        else -> "[]"
    }

    @Test fun offUntilTurnedOnThenStopsAreFoundByNameOnlyOnSearch() {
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
                .assert(hasAnyDescendant(hasText("when you press search", substring = true)))
            assertTrue(!has("commute-find")); assertTrue(asked.isEmpty())
            rule.onNodeWithTag("commute-on", true).performClick().assertIsOn()
            // typing sends nothing
            rule.onNodeWithTag("commute-find", true).performScrollTo().performTextInput("Griebnitzsee")
            rule.waitForIdle()
            assertTrue(asked.isEmpty())
            rule.onNodeWithTag("commute-search", true).performScrollTo().performClick()
            rule.waitUntil(8000) { has("commute-found-0") }
            assertEquals(listOf(Commute.searchUrl("Griebnitzsee")), asked.toList())
            assertTrue(!has("commute-found-1")) // the street is no stop
            rule.onNodeWithTag("commute-found-0", true).performScrollTo().assertTextEquals("S Griebnitzsee Bhf").performClick()
            rule.waitUntil(8000) { rule.onAllNodes(hasText("S5 → Wannsee", substring = true), true).fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithTag("commute-board-0", true).performScrollTo().assert(hasAnyDescendant(hasText("S Griebnitzsee Bhf")))
            assertTrue(!has("commute-found-0"))
            assertTrue(asked.drop(1).all { it == Commute.url("900230003") })
            assertTrue(rule.onAllNodes(hasText("9002", substring = true), true).fetchSemanticsNodes().isEmpty()) // the number stays inside
            // the keyboard's search key sends too; no answer for the boards: one calm line, no error
            departures = { throw java.io.IOException("no answer") }
            rule.onNodeWithTag("commute-find", true).performScrollTo().performTextInput("Wannsee")
            rule.onNodeWithTag("commute-find", true).performImeAction()
            rule.waitUntil(8000) { has("commute-found-0") }
            assertTrue(Commute.searchUrl("Wannsee") in asked)
            rule.onNodeWithTag("commute-found-0", true).performScrollTo().performClick()
            rule.waitUntil(8000) { has("commute-calm") }
            rule.onNodeWithTag("commute-board-1", true).performScrollTo().assert(hasAnyDescendant(hasText("S Wannsee Bhf")))
            // the picks are kept, by number
            assertEquals(listOf("900230003", "900053301"), Commute.picked(ctx).map { it.id })
            rule.onNodeWithTag("commute-remove-1", true).performScrollTo().performClick()
            rule.onNodeWithTag("commute-remove-0", true).performScrollTo().performClick()
            rule.waitUntil(3000) { !has("commute-board-0") && !has("commute-calm") }
            assertTrue(Commute.picked(ctx).isEmpty())
            // nothing found: one calm line
            rule.onNodeWithTag("commute-find", true).performScrollTo().performTextInput("Nowhere")
            rule.onNodeWithTag("commute-search", true).performScrollTo().performClick()
            rule.waitUntil(8000) { has("commute-none") }
            rule.onNodeWithTag("commute-on", true).performScrollTo().performClick().assertIsOff()
            rule.waitUntil(3000) { !has("commute-find") && !has("commute-none") }
        }
    }
}
