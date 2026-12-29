package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.assertIsNotEnabled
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
import androidx.compose.ui.test.click
import androidx.compose.ui.test.swipe
import org.junit.Assert.assertTrue
import androidx.compose.ui.unit.dp

// The club's toys in the cat's place, played with as a finger would, on a made-up doc: what counts is checked in the doc
class CatToysTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val doc = File(ctx.filesDir, "sync-doc.json")
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: nothing is sent
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", InstrumentationRegistry.getArguments().getString("look", "")).putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        val fields = JSONObject(); val counters = JSONObject()
        fun field(id: String, v: Any) = fields.put(id, JSONObject().put("v", v).put("t", 1).put("d", "laptop"))
        fun counter(id: String, n: Any) = counters.put(id, JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1)))
        field("club.json:furniture", JSONArray(TOYS)); for (k in listOf("themes", "told", "letters")) field("club.json:$k", JSONArray())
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

    private fun shot(name: String) { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("$name.png")) }
    private fun tick(ms: Int) = repeat(ms / 50) { rule.mainClock.advanceTimeBy(50); Thread.sleep(45) }

    private val TOYS get() = listOf("yarn", "box", "balloon", "crown", "mug", "sun", "ladybird", "rabbit", "wand")
    private fun stat(k: String): Long = JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("club.json:stats").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getJSONObject("n").optLong(k) } }
    private fun away() = JSONObject(doc.readText()).getJSONObject("fields").optJSONObject("club.json:toysAway")?.optBoolean("v") == true

    private fun openPlace() {
        for (i in 1..3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText("The cat's place").fetchSemanticsNodes().isNotEmpty() } }.isSuccess) break
        }
        rule.onNodeWithText("The cat's place").performClick()
        rule.waitUntil(25000) { rule.onAllNodes(androidx.compose.ui.test.hasContentDescription("The cat on its rug"), true).fetchSemanticsNodes().isNotEmpty() }
    }

    @Test fun toysArePlayedWithCountedAndPutAway() {
        val order = JSONObject(runBlocking { CatJs.open(ctx)!!.call("placeToys", doc.readText()) }).getJSONArray("toys").let { a -> List(a.length()) { a.getJSONObject(it).getString("id") } }
        assertEquals(TOYS.toSet(), order.toSet())
        openPlace()
        val room = rule.onNodeWithContentDescription("The cat on its rug", useUnmergedTree = true)
        tick(1000); shot("toys-out")
        val box = TOY_SPOTS[order.indexOf("box").also { assertTrue("the box is on the floor", it in TOY_SPOTS.indices) }]
        fun androidx.compose.ui.test.TouchInjectionScope.at(s: Triple<Float, Float, Float>) = Offset(width * s.first, height * (0.78f + 0.22f * s.second) - 2 * width / 86f)
        room.performTouchInput { click(at(box)) }
        tick(2200); shot("toys-play")
        val other = TOY_SPOTS[order.indices.first { it != order.indexOf("box") && TOY_SPOTS[it].first < 0.4f }]
        val flights = PlaceSeen["flight"]; val hops = PlaceSeen["basket"]
        room.performTouchInput { swipe(at(other), at(other) + Offset(width * 0.3f, -height * 0.05f), 150) }
        tick(1800); shot("toys-fling")
        rule.waitUntil(10000) { rule.mainClock.advanceTimeBy(50); PlaceSeen["flight"] == flights + 1 } // it flew ToyArt.js's arc
        rule.waitUntil(20000) { rule.mainClock.advanceTimeBy(50); stat("flings") == 1L } // written once it is quiet
        assertEquals(1L, stat("toyPlays")); assertEquals(1L, stat("placeVisits"))
        room.performTouchInput { click(Offset(16.dp.toPx() + 13 * width / 86f, height * 0.78f - 6 * width / 86f)) }
        rule.waitUntil(10000) { rule.mainClock.advanceTimeBy(50); away() }
        rule.waitUntil(5000) { rule.mainClock.advanceTimeBy(50); PlaceSeen["basket"] == hops + 1 } // and the basket hopped
        tick(2500); shot("toys-away")
        // in the basket nothing on the floor answers any more
        room.performTouchInput { click(at(box)) }
        tick(4500); assertEquals(1L, stat("toyPlays"))
    }

    // the room's own (ToyArt.js lampPose, postPose): a tap on the lamp tugs its chain, the cat's scratch swings the post's
    // pompom; under Less motion the lamp only switches
    @Test fun theLampIsTuggedAndThePompomSwings() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        openPlace()
        val room = rule.onNodeWithContentDescription("The cat on its rug", useUnmergedTree = true)
        val k = { w: Float -> w / 86f }
        val lamp = PlaceSeen["lamp"]; val post = PlaceSeen["post"]
        room.performTouchInput { click(Offset(16.dp.toPx() + 8 * k(width.toFloat()), height * 0.55f - 20 * k(width.toFloat()))) }
        rule.waitUntil(5000) { rule.mainClock.advanceTimeBy(50); PlaceSeen["lamp"] == lamp + 1 }
        tick(300); shot("room-lamp")
        room.performTouchInput { click(Offset(width - 16.dp.toPx() - 7 * k(width.toFloat()), height * 0.78f - 30 * k(width.toFloat()))) }
        rule.waitUntil(15000) { rule.mainClock.advanceTimeBy(50); PlaceSeen["post"] == post + 1 } // once its claws are in
        tick(300); shot("room-pompom")
        val calm = prefs.getBoolean("still", false)
        try {
            prefs.edit().putBoolean("still", true).commit()
            room.performTouchInput { click(Offset(16.dp.toPx() + 8 * k(width.toFloat()), height * 0.55f - 20 * k(width.toFloat()))) }
            tick(1500); assertEquals(lamp + 1, PlaceSeen["lamp"])
        } finally { prefs.edit().putBoolean("still", calm).commit() }
    }

    // while it rains, drops run down the window (CatRoom.qml's Drift), and go when it stops
    @Test fun dropsRunDownTheGlassWhileItRains() {
        openPlace()
        val was = Sky.kind
        try {
            rule.runOnIdle { Sky.kind = "rain" }
            rule.waitUntil(10000) { rule.mainClock.advanceTimeBy(50); "drop:5" in PlaceSeen.drift }
            tick(1500); shot("room-drops")
            rule.runOnIdle { Sky.kind = "clear" }
            rule.waitUntil(5000) { rule.mainClock.advanceTimeBy(50); "drop" !in PlaceSeen.drift }
        } finally { rule.runOnIdle { Sky.kind = was } }
    }

    // the laptop's cat left a gift today (a made-up one, in this test's own doc): it sits on the rug, and a tap has the
    // cat nose it, its lid come off and the club count it, as Club.qml takeGift
    @Test fun theGiftOnTheRugIsTaken() {
        val o = JSONObject(doc.readText()); val f = o.getJSONObject("fields")
        for ((k, v) in listOf("gift" to "g0", "giftDay" to java.time.LocalDate.now().toString())) f.put("club.json:$k", JSONObject().put("v", v).put("t", 1).put("d", "laptop"))
        doc.writeText(o.toString())
        openPlace()
        rule.waitUntil(10000) { rule.onAllNodesWithTag("place-gift", true).fetchSemanticsNodes().isNotEmpty() }
        node("place-gift").assertContentDescriptionEquals("A gift from Pip · Rusty feather")
        tick(1000); shot("gift-on-rug")
        // the lid is open for 420 ms only: with the clock running on its own an idle wait passes it whole, so it steps here
        rule.mainClock.autoAdvance = false
        try {
            rule.onNodeWithContentDescription("The cat on its rug", useUnmergedTree = true).performTouchInput { click(Offset(width * 0.38f, height * (0.78f + 0.22f * 0.16f) - 4 * width / 86f)) }
            rule.waitUntil(15000) { rule.mainClock.advanceTimeBy(50); rule.onAllNodes(hasContentDescription("opening", substring = true), true).fetchSemanticsNodes().isNotEmpty() }
            shot("gift-opening")
        } finally { rule.mainClock.autoAdvance = true }
        rule.waitUntil(15000) { rule.mainClock.advanceTimeBy(50); stat("gifts") == 1L }
        rule.waitUntil(5000) { rule.mainClock.advanceTimeBy(50); rule.onAllNodesWithTag("place-gift", true).fetchSemanticsNodes().isEmpty() }
        val d = JSONObject(doc.readText()); val fields = d.getJSONObject("fields")
        fun v(k: String) = fields.getJSONObject("club.json:$k").get("v")
        assertEquals("", v("gift")); assertEquals(1, (v("gifts") as JSONObject).getInt("g0")); assertEquals(73, (v("mood") as Number).toInt())
        val xp = d.getJSONObject("counters").getJSONObject("club.json:catXp").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getLong("n") } }
        assertEquals(905L, xp); assertEquals(5L, stat("catXpGained")); assertEquals(0L, stat("joy")) // mood 73: the happy cat's 3 × 1.5
        tick(1000)
        assertEquals(1L, stat("gifts")) // a second tap finds nothing to take
        rule.onNodeWithContentDescription("The cat on its rug", useUnmergedTree = true).performTouchInput { click(Offset(width * 0.38f, height * (0.78f + 0.22f * 0.16f) - 4 * width / 86f)) }
        tick(4000); assertEquals(1L, stat("gifts"))
    }

    // the sandbox goes while the cat is on its way to a treat: the call at the walk's end had no engine and took home down
    @Test fun theSandboxLostMidWalkLeavesTheRoomOpen() {
        openPlace()
        rule.mainClock.autoAdvance = false
        node("place-treat").performClick()
        tick(500) // it landed (280 ms) and the cat is walking
        val lost = CatJs.lost.intValue
        CatJs.kill(); CatJs.off = true
        try {
            runBlocking { runCatching { CatJs.open(ctx)!!.call("catRest") } } // the first call to notice
            assertTrue("the loss was noticed", CatJs.lost.intValue > lost)
            tick(4000)
            node("cat-place").assertExists()
        } finally { CatJs.off = false; rule.mainClock.autoAdvance = true }
    }
}
