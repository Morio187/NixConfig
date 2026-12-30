package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// the left-most page (Today.kt): a pull right past page 1 or home's menu opens it, with the open to-dos; Close, Back and
// Home close it
class TodayPageTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val spikeBefore = prefs.getString("spike", null)
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putBoolean("rotate", false)
            .putString("spike", "-buy beans\nxdone already").commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().size == 1 }
    }
    @After fun stop() { scenario.close(); prefs.edit().putString("spike", spikeBefore).commit() }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun shown() = rule.onAllNodesWithTag("today", true).fetchSemanticsNodes().isNotEmpty()

    @Test fun aPullPastPageOneOpensTodayAndItCloses() {
        node("pager").performTouchInput { swipeRight(startX = left + width * 0.15f, endX = right * 0.9f, durationMillis = 300) }
        rule.waitUntil(3000) { shown() }
        rule.onNode(hasText("•  buy beans", substring = true), true).assertExists()
        rule.onAllNodes(hasText("done already", substring = true), true).assertCountEquals(0)
        node("today").performScrollToNode(hasTestTag("today-close"))
        node("today-close").performClick()
        rule.waitUntil(3000) { !shown() }
        // from home's menu; Back closes it
        node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(3000) { rule.onAllNodesWithText("More").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(3000) { rule.onAllNodesWithText("Today").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Today").performClick()
        rule.waitUntil(3000) { shown() }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        rule.waitUntil(3000) { !shown() }
    }

    // the Mensa's menu: nothing shown or asked until it is turned on, then asked once a day, however often the page opens
    @Test fun theMensaMenuIsOffUntilTurnedOnAndAskedOnceADay() {
        val asked = java.util.concurrent.CopyOnWriteArrayList<String>()
        val day = java.time.LocalDate.now().plusDays(1)
        fetchForTests = { u -> asked.add(u); if (u == Mensa.URL) """[{"date":"$day","closed":false,"meals":[{"name":"Test pasta, salad","category":"Angebot 1","prices":{"students":2.5}}]}]""" else throw java.io.IOException("not in this test") }
        fun open() { node("pager").performTouchInput { swipeRight(startX = left + width * 0.15f, endX = right * 0.9f, durationMillis = 300) }; rule.waitUntil(3000) { shown() } }
        fun shut() { node("today-close").performClick(); rule.waitUntil(3000) { !shown() } }
        try {
            prefs.edit().remove("mensaDay").remove("mensaDays").commit(); rule.runOnUiThread { Mensa.switch(ctx, false) }
            open(); rule.onAllNodesWithTag("today-mensa", true).assertCountEquals(0); shut()
            org.junit.Assert.assertFalse("off, yet asked: $asked", Mensa.URL in asked)
            rule.runOnUiThread { Mensa.switch(ctx, true) }
            open(); rule.waitUntil(5000) { rule.onAllNodesWithText("Test pasta", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("2,50", useUnmergedTree = true).assertExists(); shut()
            open(); rule.waitUntil(5000) { rule.onAllNodesWithText("Test pasta", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
            org.junit.Assert.assertEquals("asked once a day", 1, asked.count { it == Mensa.URL })
        } finally { fetchForTests = null; rule.runOnUiThread { Mensa.switch(ctx, false) } }
    }

    // a swipe left from page 1 still goes to the app pages, never to Today
    @Test fun aSwipeLeftStillTurnsThePage() {
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitForIdle()
        org.junit.Assert.assertFalse("Today stayed shut", shown())
    }
}
