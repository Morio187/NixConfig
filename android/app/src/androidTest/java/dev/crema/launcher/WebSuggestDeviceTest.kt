package dev.crema.launcher

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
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

// web suggestions in the drawer's search: when DuckDuckGo is asked, and when it is not. The answers are the test's own
class WebSuggestDeviceTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val clip = ctx.getSystemService(ClipboardManager::class.java)
    private val asked = java.util.concurrent.CopyOnWriteArrayList<String>()
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).remove("recentSearches").commit()
        fetchForTests = { u -> if ("duckduckgo.com" !in u) throw java.io.IOException("not in this test")
            val q = java.net.URLDecoder.decode(u.substringAfter("q="), "UTF-8"); asked += q
            if (q == "broken") throw java.io.IOException("no net"); """["$q",["$q","$q one","$q two","$q three","$q four"]]""" }
        rule.runOnUiThread { WebSuggest.switch(ctx, true) }
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(8000) { shown("home") }
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }; rule.waitForIdle()
    }
    @After fun stop() { fetchForTests = null; rule.runOnUiThread { WebSuggest.switch(ctx, false) }; clip.clearPrimaryClip(); scenario.close() }

    private fun shown(tag: String) = rule.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun type(q: String) { node("drawer-search").performTextReplacement(q); rule.waitForIdle() }
    // time passing for the hand and for the search: its pause runs on the test's clock, which sleeping alone does not move
    private fun pause(ms: Long) { repeat((ms / 10).toInt()) { rule.mainClock.advanceTimeBy(10, ignoreFrameDuration = true); Thread.sleep(10) }; rule.waitForIdle() }
    private fun quiet() = pause(WebSuggest.PAUSE + 600) // long enough for a request that should not come

    @Test fun aPauseAsksOnceAndShowsThreeUnderTheWeb() {
        type("esp"); type("espre"); type("espresso") // no pause between: one request
        rule.waitUntil(5000) { shown("web-suggest-2") }
        assertEquals(listOf("espresso"), asked.toList())
        rule.onNodeWithText("espresso one", useUnmergedTree = true).assertExists()
        assertTrue("four shown", !shown("web-suggest-3"))
        val top = { t: String -> node(t).fetchSemanticsNode().boundsInRoot.top }
        assertTrue("above the web row", top("web-suggest-0") > top("web"))
        type("latte"); rule.waitUntil(5000) { asked.size == 2 }
        type("espresso"); rule.waitUntil(5000) { shown("web-suggest-0") }; quiet()
        assertEquals("an answer already here asked again", 2, asked.size)
    }

    @Test fun offSumsCommandsAndPastedTextAskNothing() {
        for (q in listOf("12*3 cm", "20 usd in eur", "translate good morning", "why is it brown?", "es")) { type(q); quiet() }
        assertEquals(emptyList<String>(), asked.toList())
        type(""); rule.runOnUiThread { clip.setPrimaryClip(ClipData.newPlainText("t", "flat white")) }
        rule.waitUntil(5000) { shown("search-paste") }
        node("search-paste").performClick(); quiet()
        assertEquals("a pasted text", emptyList<String>(), asked.toList())
        type("flat whites"); rule.waitUntil(5000) { asked.size == 1 } // edited: now it is typed
        rule.runOnUiThread { WebSuggest.switch(ctx, false) }
        type("cortado"); quiet()
        assertEquals("switched off", 1, asked.size)
        assertTrue(!shown("web-suggest-0"))
    }

    @Test fun aFailureShowsNothingAndTheAppsStay() {
        type("broken"); rule.waitUntil(5000) { asked.size == 1 }; quiet()
        assertTrue(!shown("web-suggest-0")); assertTrue(shown("web"))
    }

    // ten searches typed letter by letter as a hand does (180 ms a letter, 450 ms after a word): how many requests each makes
    @Test fun tenTypedSearchesStayUnderThreeRequestsEach() {
        val ten = listOf("weather potsdam", "pasta recipe", "bvg strike", "how to descale", "cat asleep all day", "cinema berlin", "usb c cable", "train to leipzig", "python list sort", "oat milk")
        rule.mainClock.autoAdvance = false // only the hand's own pauses pass: waiting for idle runs the clock on while the list settles
        val each = ten.map { q ->
            val before = asked.size; type("")
            for (i in 1..q.length) { type(q.take(i)); pause(if (q[i - 1] == ' ') 450 else 180) }
            quiet(); asked.size - before
        }
        android.util.Log.i("crema-count", "requests for ten searches: $each $asked")
        assertTrue("every search asks: $each", each.all { it > 0 })
        assertTrue("requests each: $each", each.average() <= 3.0)
    }
}
