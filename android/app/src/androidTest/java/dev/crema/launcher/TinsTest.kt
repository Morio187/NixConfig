package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// The club's tins, bought and opened as a finger would, on a made-up doc: what is saved is checked in the doc itself
class TinsTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val doc = File(ctx.filesDir, "sync-doc.json")
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: nothing is sent
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        val fields = JSONObject(); val counters = JSONObject()
        fun field(id: String, v: Any) = fields.put(id, JSONObject().put("v", v).put("t", 1).put("d", "laptop"))
        fun counter(id: String, n: Any) = counters.put(id, JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1)))
        for (k in listOf("themes", "told", "letters", "furniture")) field("club.json:$k", JSONArray())
        for (k in listOf("regulars", "gifts")) field("club.json:$k", JSONObject())
        for (k in listOf("second", "birthday")) field("club.json:$k", "")
        field("club.json:stars", 0); field("club.json:catName", "Pip"); field("club.json:mood", 70)
        for (k in listOf("worn", "accs", "wish")) field("wardrobe.json:$k", JSONArray())
        field("wardrobe.json:gotOn", JSONObject()); field("wardrobe.json:equipped", "house"); field("wardrobe.json:equippedShiny", false)
        counter("club.json:xp", 5000); counter("club.json:catXp", 900); counter("club.json:stats", JSONObject().put("deskMin", 600))
        counter("wardrobe.json:beans", 60); counter("wardrobe.json:tins", 1); counter("wardrobe.json:opened", 21); counter("wardrobe.json:earned", 300)
        counter("wardrobe.json:owned", JSONObject().put("house", 1))
        for (k in listOf("shinies", "kinds", "months")) counter("wardrobe.json:$k", JSONObject())
        doc.writeText(JSONObject().put("fields", fields).put("counters", counters).toString())
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(Until.gone(By.pkg("dev.crema.launcher.test")), 5000)
        Thread.sleep(1500) // the doc read on start
    }
    @After fun stop() { scenario.close(); doc.delete(); Widgets.save(ctx, emptyList()) }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun there(tag: String) = rule.onAllNodesWithTag(tag, true).fetchSemanticsNodes().isNotEmpty()
    private fun until(tag: String, ms: Long = 5000) = rule.waitUntil(ms) { there(tag) }
    private fun gone(tag: String) = rule.waitUntil(5000) { !there(tag) }
    private fun sum(id: String): Long = JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("wardrobe.json:$id").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getLong("n") } }

    private fun shot(name: String) { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("$name.png")) }
    private fun tick(ms: Int) = repeat(ms / 50) { rule.mainClock.advanceTimeBy(50); Thread.sleep(45) }

    private fun openClub() {
        for (i in 1..3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText("Café club").fetchSemanticsNodes().isNotEmpty() } }.isSuccess) break
        }
        rule.onNodeWithText("Café club").performClick()
        until("club-tab-3"); node("club-tab-3").performClick(); until("open-main", 25000) // a cold sandbox
    }

    @Test fun aTinIsBoughtAndOpenedOnce() {
        val price = JSONObject(runBlocking { CatJs.open(ctx)!!.call("tinView", doc.readText(), "phone", java.time.LocalDate.now().toString()) }).getJSONArray("tins").let { a -> List(a.length()) { a.getJSONObject(it) } }.first { it.getString("id") == "main" }.getLong("price")
        openClub()
        // two quick taps buy one tin
        node("buy-main").performTouchInput { doubleClick() }
        rule.waitUntil(5000) { sum("tins") == 2L }
        tick(1000) // the club's own delays run on the test's clock, which a plain sleep leaves standing
        assertEquals("one tin bought", 2L, sum("tins")); assertEquals("and paid once", 60 - price, sum("beans"))

        // one opened: saved while the strip still rolls, a tap skips it
        rule.mainClock.autoAdvance = false // by hand, or the wait for a quiet screen would run the strip to its end
        node("open-main").performClick()
        for (i in 1..200) { if (there("tin-reel")) break; tick(50) }
        node("tin-reel").assertExists()
        tick(600); shot("tins-reel")
        assertEquals("opened before it is shown", 22L, sum("opened"))
        tick(1200); node("tin-reel").performClick()
        tick(1000); shot("tins-card"); node("tin-card").assertExists() // the strip alone takes 5 s
        rule.mainClock.autoAdvance = true
        // back closes what the tin gave, and the club stays
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        gone("tin-card"); node("club").assertExists()
        assertEquals("opened once", 22L, sum("opened"))
    }

    @Test fun severalTinsShowTheirHaul() {
        openClub()
        shot("tins-tab")
        node("more-main").performClick(); rule.waitForIdle()
        node("buy-main").performClick() // amount 1
        rule.waitUntil(5000) { sum("tins") == 2L }
        tick(1000) // the club's own delays run on the test's clock, which a plain sleep leaves standing
        rule.onNodeWithContentDescription("One more").performClick(); rule.waitForIdle()
        node("open-main").performClick()
        until("tin-haul")
        assertEquals(23L, sum("opened"))
        Thread.sleep(800); shot("tins-haul")
        node("tin-done").performClick(); gone("tin-haul")
    }
}
