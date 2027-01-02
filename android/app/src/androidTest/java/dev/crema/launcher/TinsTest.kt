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
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.assertIsDisplayed
import androidx.test.uiautomator.Until
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// The club's tins, bought and opened as a finger would, on a made-up doc: what is saved is checked in the doc itself
class TinsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(900) // Open all of 1.6 billion tins: well under 10 minutes, timed below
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
        launch()
    }
    private fun launch() {
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(Until.gone(By.pkg("dev.crema.launcher.test")), 5000)
        Thread.sleep(1500) // the doc read on start
    }
    // a font or language set with home closed, applied, then home anew (Settled): set under it, home was relaunched by the
    // system, lost to the scenario, and the next test never went idle
    private fun relaunch(set: () -> Unit) { scenario.close(); set(); launch() }
    // back to 1.0 and the phone's languages with home closed, before the next test starts
    @After fun stop() { scenario.close(); Settled.font("1.0"); Settled.locales(""); doc.delete(); Widgets.save(ctx, emptyList()) }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun there(tag: String) = rule.onAllNodesWithTag(tag, true).fetchSemanticsNodes().isNotEmpty()
    private fun until(tag: String, ms: Long = 5000) = rule.waitUntil(ms) { there(tag) }
    private fun scrollTins(tag: String) = rule.waitUntil(5000) { runCatching { node("club-tins").performScrollToNode(hasTestTag(tag)) }.isSuccess } // its cards come after the list
    private fun gone(tag: String) = rule.waitUntil(5000) { !there(tag) }
    private fun sum(id: String): Long = JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("wardrobe.json:$id").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getLong("n") } }

    private fun shot(name: String) { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("$name.png")) }
    private fun tick(ms: Int) = repeat(ms / 50) { rule.mainClock.advanceTimeBy(50); Thread.sleep(45) }

    private fun openClub(label: String = "Café club") {
        for (i in 1..3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty() } }.isSuccess) break
        }
        rule.onNodeWithText(label).performClick()
        until("club-tab-3"); node("club-tab-3").performScrollTo().performClick(); until("open-main", 25000) // a cold sandbox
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
        tick(600); shot("tins-pop"); tick(500); shot("tins-burst"); tick(1200); shot("tins-reel")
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
        rule.waitUntil(5000) { rule.onAllNodes(androidx.compose.ui.test.hasTestTag("amount-main") and androidx.compose.ui.test.hasText("2"), true).fetchSemanticsNodes().isNotEmpty() }
        shot("tins-two")
        node("open-main").performClick()
        until("tin-haul")
        assertEquals(23L, sum("opened"))
        Thread.sleep(800); shot("tins-haul")
        node("tin-done").performClick(); gone("tin-haul")
    }

    private fun setTins(n: Long) = doc.writeText(JSONObject(doc.readText()).apply {
        getJSONObject("counters").put("wardrobe.json:tins", JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1)))
    }.toString())
    private fun openAllChosen() {
        openClub()
        node("more-main").performClick(); rule.waitForIdle()
        rule.onNodeWithText("Open all").performClick(); rule.waitForIdle()
        node("open-main").performClick()
        until("opening-main", 30000)
    }

    // all 1.6 billion at once: a bar that moves, the haul at the end, every tin counted once; the time and the memory logged
    @Test fun openAllOfBillionsOfTinsShowsABarAndItsHaul() {
        val many = 1_600_000_000L
        setTins(many)
        val t0 = android.os.SystemClock.uptimeMillis()
        openAllChosen()
        val opened = android.os.SystemClock.uptimeMillis()
        Thread.sleep(3000); shot("tins-all-bar")
        var peak = 0L; var seen = 0
        rule.waitUntil(600_000) {
            peak = maxOf(peak, android.os.Debug.getPss()); seen++
            there("tin-haul")
        }
        val took = android.os.SystemClock.uptimeMillis() - opened
        android.util.Log.i("crema-tins-all", "$many tins in $took ms (club open ${opened - t0} ms), peak PSS ${peak / 1024} MB")
        assertTrue("under 10 minutes: $took ms", took < 600_000)
        assertEquals("every tin opened once", 21L + many, sum("opened"))
        assertTrue("none left but what the levels gave", sum("tins") < 1000)
        assertTrue("the diary counts them, past 32 bits", JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("wardrobe.json:months").toString().contains("$many"))
        Thread.sleep(1500); shot("tins-all-haul")
        node("tin-done").performClick(); gone("tin-haul")
    }

    // the page left midway, large font: nothing written, every tin still there, and the club opens them again
    @Test fun openAllLeftMidwayOpensNothing() {
        relaunch { Settled.font("1.3") }
        run {
            val many = 3_000_000_000L
            setTins(many)
            openAllChosen()
            Thread.sleep(1500); shot("tins-all-bar-large")
            scenario.close() // home gone mid walk: the club's work goes with it
            Thread.sleep(2000)
            assertEquals("no tin opened", 21L, sum("opened"))
            assertEquals("every tin still there", many, sum("tins"))
        }
    }

    private fun ask(fn: String) = JSONObject(runBlocking { CatJs.open(ctx)!!.call(fn, doc.readText(), "phone", java.time.LocalDate.now().toString()) })
    private fun missing() = JSONObject(runBlocking { CatJs.open(ctx)!!.call("clubView", doc.readText(), "phone", java.time.LocalDate.now().toString()) }).getJSONArray("missing").let { a -> List(a.length()) { a.getJSONObject(it) } }.filter { !it.getBoolean("secret") }
    private fun owned(): Map<String, Long> = JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("wardrobe.json:owned").let { c ->
        val m = HashMap<String, Long>()
        for (d in c.keys()) c.getJSONObject(d).getJSONObject("n").let { n -> for (k in n.keys()) m[k] = (m[k] ?: 0) + n.getLong(k) }
        m.filterValues { it > 0 }
    }
    private fun wished() = JSONObject(doc.readText()).getJSONObject("fields").getJSONObject("wardrobe.json:wish").getJSONArray("v").let { a -> List(a.length()) { a.getString(it) } }
    private fun give(id: String, n: Int) = JSONObject(doc.readText()).let { o ->
        o.getJSONObject("counters").getJSONObject("wardrobe.json:owned").getJSONObject("laptop").put("n", JSONObject().put("house", 1).put(id, n)); doc.writeText(o.toString())
    }

    @Test fun sparesAreTradedRoastedAndSold() {
        val id = missing().first { it.getString("tier") == "common" }.getString("id")
        give(id, 31) // thirty to spare
        openClub()
        scrollTins("trade-common"); rule.waitForIdle(); shot("trade-tab")
        node("trade-go-common").performClick()
        until("tin-card", 15000); shot("trade-card")
        val after = owned()
        assertEquals("five spares gone", 26L, after[id]); assertEquals("and one new skin of the tier above", 3, after.size)
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); gone("tin-card"); tick(1000)

        // a hold opens the card, a roast there takes ten
        node("club-tab-1").performScrollTo().performClick(); until("skin-$id"); tick(600)
        node("club-collection").performScrollToNode(hasTestTag("skin-$id")); node("skin-$id").performTouchInput { longClick() }
        until("roast"); shot("skin-card")
        val beans = sum("beans"); node("roast").performClick()
        rule.waitUntil(5000) { owned()[id] == 16L }
        until("said"); assert(sum("beans") > beans)
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); gone("skin-card"); node("club").assertExists(); tick(1000)

        // selling asks first: one press sells nothing, nor do two quick ones
        node("club-tab-3").performScrollTo().performClick(); until("club-tins")
        tick(6000); gone("told") // the trade's achievement lies over the list's end for five seconds
        scrollTins("sell-all"); val sale = ask("tradeView").getJSONObject("sale"); val had = sum("beans")
        node("sell-all").performTouchInput { doubleClick() }; tick(500)
        assertEquals("not sold yet", 16L, owned()[id]); shot("sell-ask")
        node("sell-all").performClick(); rule.waitUntil(5000) { owned()[id] == 1L }
        assertEquals("paid what it said", had + sale.getLong("beans"), sum("beans"))
        until("said"); shot("sold")
    }

    private fun shinies(): Map<String, Long> = JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("wardrobe.json:shinies").let { c ->
        val m = HashMap<String, Long>()
        for (d in c.keys()) c.getJSONObject(d).optJSONObject("n")?.let { n -> for (k in n.keys()) m[k] = (m[k] ?: 0) + n.getLong(k) }
        m.filterValues { it > 0 }
    }

    // spare shinies sell for ten times a plain spare, one skin from its card or all from Trade; the plain copies, the first shiny and a wished skin stay
    @Test fun spareShiniesSellForTenTimes() {
        val font = InstrumentationRegistry.getArguments().getString("font", "1.3") // pictures at 1.0 too, with -e font 1.0
        relaunch { Settled.font(font) }
        run {
            val (a, b, w) = missing().filter { it.getString("tier") == "common" }.take(3).map { it.getString("id") }
            JSONObject(doc.readText()).let { o ->
                o.getJSONObject("counters").getJSONObject("wardrobe.json:owned").getJSONObject("laptop").put("n", JSONObject().put("house", 1).put(a, 6).put(b, 3).put(w, 4))
                o.getJSONObject("counters").getJSONObject("wardrobe.json:shinies").put("laptop", JSONObject().put("n", JSONObject().put(a, 4).put(b, 2).put(w, 3)).put("s", 1))
                o.getJSONObject("fields").getJSONObject("wardrobe.json:wish").put("v", JSONArray().put(w)); doc.writeText(o.toString())
            }
            openClub()
            val each = ask("tradeView").getJSONObject("shinySale").let { it.getLong("beans") / it.getLong("n") }
            node("club-tab-1").performScrollTo().performClick(); until("skin-$a"); tick(600)
            node("club-collection").performScrollToNode(hasTestTag("skin-$a")); node("skin-$a").performTouchInput { longClick() }
            until("sell-shiny"); shot("shiny-card-$font")
            // a quick second press, 80 ms after the first in one gesture: it lands even when the first sale has already taken the button away
            val beans = sum("beans"); node("sell-shiny").performTouchInput { click(); advanceEventTime(80); click() }
            rule.waitUntil(5000) { shinies()[a] == 1L }
            until("said"); if (there("sell-shiny")) node("sell-shiny").performClick() // told it sold: a press on what still shows,
            tick(450); if (there("sell-shiny")) node("sell-shiny").performClick() // and one past the double-tap guard
            rule.waitUntil(5000) { !there("sell-shiny") } // the card shows what is left, its sale gone
            rule.onAllNodesWithText("Drawn 3× · shiny 1", useUnmergedTree = true).assertCountEquals(1)
            assertEquals("three shinies gone, the plain two stay", 3L, owned()[a]); assertEquals("ten times a plain spare, paid once", beans + 3 * each, sum("beans"))
            rule.onAllNodesWithText("didn't go through", substring = true, useUnmergedTree = true).assertCountEquals(0); shot("shiny-sold-$font")
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); gone("skin-card"); tick(1000)

            node("club-tab-3").performScrollTo().performClick(); until("club-tins")
            node("club-tins").performScrollToNode(hasTestTag("sell-shinies")); tick(500)
            val sale = ask("tradeView").getJSONObject("shinySale"); assertEquals("only b's spare: a is down to one, w is wished", 1L, sale.getLong("n"))
            val had = sum("beans"); node("sell-shinies").performClick(); tick(500)
            assertEquals("asks first", 2L, shinies()[b]); shot("shinies-ask-$font")
            node("sell-shinies").performClick(); node("sell-shinies").performClick(); tick(450); node("sell-shinies").performClick() // sells, then asked and pressed again on the old card
            rule.waitUntil(5000) { shinies()[b] == 1L }; tick(1500)
            assertEquals("paid once", had + sale.getLong("beans"), sum("beans")); assertEquals(1L, shinies()[b]); assertEquals(2L, owned()[b]); assertEquals("wished stays", 3L, shinies()[w]); assertEquals(4L, owned()[w])
            until("said"); shot("shinies-sold-$font")
        }
    }

    // ---- amounts typed (AmountField): tins to buy and open, spares to sell ----
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun ime() = sh("dumpsys input_method").contains("mInputShown=true")
    private fun typed(tag: String) = node(tag).fetchSemanticsNode().config.getOrElseNullable(androidx.compose.ui.semantics.SemanticsProperties.EditableText) { null }?.text
    // the node whole in the window and above the keyboard: its top read from the root view's insets (the keyboard's
    // accessibility window is not listed to a test, and a check against no keyboard passed with the buttons under it)
    private fun aboveKeys(tag: String) {
        rule.waitForIdle()
        val at = IntArray(2); var keys = 0; var tall = 0
        scenario.onActivity { a ->
            val decor = a.window.decorView; tall = decor.height
            keys = androidx.core.view.ViewCompat.getRootWindowInsets(decor)!!.getInsets(androidx.core.view.WindowInsetsCompat.Type.ime()).bottom
            a.findViewById<android.view.ViewGroup>(android.R.id.content).getChildAt(0).getLocationInWindow(at) // a pan of the window counted in
        }
        assertTrue("the keyboard is up, by the window's insets: $keys", keys > 0)
        // its own extent, not boundsInRoot: that is clipped to the list, whose padded end is the keyboard's top, so a button
        // under the keys read as ending right there and passed
        val sn = node(tag).fetchSemanticsNode(); val y = sn.positionInRoot.y + at[1]; val h = sn.size.height; val top = tall - keys
        assertTrue("$tag in the window: $y", y >= 0)
        assertTrue("$tag above the keyboard: its bottom ${y + h}, the keyboard's top $top", y + h <= top)
        assertEquals("$tag not clipped by its list", h.toFloat(), sn.boundsInRoot.height, 1f)
    }
    private fun beans(n: Long) = change { getJSONObject("counters").getJSONObject("wardrobe.json:beans").getJSONObject("laptop").put("n", n) }
    private fun price() = JSONObject(runBlocking { CatJs.open(ctx)!!.call("tinView", doc.readText(), "phone", java.time.LocalDate.now().toString()) }).getJSONArray("tins").let { a -> List(a.length()) { a.getJSONObject(it) } }.first { it.getString("id") == "main" }.getLong("price")

    // typed: digits only, an empty field stays empty and buys nothing, above a limit shows the most and buys nothing,
    // and a quick double press buys the typed amount once
    @Test fun anAmountOfTinsIsTyped() {
        beans(1000); val price = price()
        openClub()
        node("more-main").performClick(); rule.waitForIdle()
        node("amount-main").performTextClearance(); rule.waitForIdle()
        assertEquals("empty stays empty, not 1", "", typed("amount-main"))
        node("buy-main").assertIsNotEnabled(); node("open-main").assertIsNotEnabled()
        node("amount-main").performTextInput("0"); rule.waitForIdle()
        node("buy-main").assertIsNotEnabled(); node("open-main").assertIsNotEnabled()
        node("amount-main").performTextReplacement("1,0x-"); rule.waitForIdle() // a paste keeps its digits
        assertEquals("10", typed("amount-main"))
        node("amount-main").performTextReplacement("9".repeat(30)); rule.waitForIdle()
        assertEquals("ten digits at most", "9999999999", typed("amount-main"))
        node("buy-main").assertIsNotEnabled(); node("open-main").assertIsNotEnabled()
        rule.onNode(hasTestTag("most-main") and hasText("At most 1 to open · At most ${1000 / price} to buy"), true).assertExists()
        node("amount-main").performTextReplacement("3"); rule.waitForIdle()
        node("open-main").assertIsNotEnabled(); node("buy-main").assertIsEnabled()
        node("buy-main").performTouchInput { doubleClick() }
        rule.waitUntil(5000) { sum("tins") == 4L }
        tick(1000)
        assertEquals("three bought, paid once", 4L to 1000 - 3 * price, sum("tins") to sum("beans"))
        node("amount-main").performTextReplacement("4"); rule.waitForIdle(); node("open-main").assertIsEnabled() // all four
        node("amount-main").performTextReplacement("5"); rule.waitForIdle(); node("open-main").assertIsNotEnabled()
        rule.onNode(hasTestTag("most-main") and hasText("At most 4 to open", substring = true), true).assertExists()
        assertEquals("nothing opened", 21L, sum("opened"))
    }

    // the number pad: up with the field, the field and its buttons above it at the smallest and the largest font, and
    // Done only puts it away: nothing bought, opened or sold
    @Test fun theNumberPadLeavesTheButtonsInViewAndDoneDoesNothing() {
        sh("settings put secure show_ime_with_hard_keyboard 1") // the emulator has a hardware keyboard: without this no soft one shows
        val id = missing().first { it.getString("tier") == "common" }.getString("id")
        give(id, 6); beans(1000)
        change { getJSONObject("counters").getJSONObject("wardrobe.json:shinies").put("laptop", JSONObject().put("n", JSONObject().put(id, 3)).put("s", 1)) } // 2 plain spares, 2 shiny
        run {
            for (font in listOf("0.85", "1.0", "2.0")) {
                relaunch { Settled.font(font) }
                openClub()
                node("more-main").performClick(); rule.waitForIdle()
                node("amount-main").performClick(); rule.waitUntil(5000) { ime() }; Thread.sleep(800) // its slide in
                node("amount-main").performTextReplacement("2"); Thread.sleep(500); rule.waitForIdle()
                aboveKeys("amount-main"); aboveKeys("buy-main"); aboveKeys("open-main"); shot("amount-keys-$font") // the picture after the checks: the state they passed on
                node("amount-main").performImeAction(); rule.waitUntil(5000) { !ime() }
                tick(1000); assertEquals("Done bought nothing", 1L to 1000L, sum("tins") to sum("beans")); assertEquals("nor opened", 21L, sum("opened"))

                scrollTins("sell-all"); rule.waitForIdle()
                node("sell-all-amount").performClick(); rule.waitUntil(5000) { ime() }; Thread.sleep(800)
                node("sell-all-amount").performTextReplacement("2"); Thread.sleep(500); rule.waitForIdle()
                aboveKeys("sell-all-amount"); aboveKeys("sell-all"); shot("sell-keys-$font")
                node("sell-all-amount").performImeAction(); rule.waitUntil(5000) { !ime() }
                tick(1000); assertEquals("Done sold nothing", 6L, owned()[id])
                for (tag in listOf("sell-shinies", "skin")) {
                    if (tag == "skin") { // one skin's shinies, on its card over the club
                        node("club-tab-1").performScrollTo().performClick(); until("skin-$id"); tick(600)
                        node("club-collection").performScrollToNode(hasTestTag("skin-$id")); node("skin-$id").performTouchInput { longClick() }; until("sell-shiny")
                    } else { node("club-tins").performScrollToNode(hasTestTag(tag)); rule.waitForIdle() }
                    val t = if (tag == "skin") "sell-shiny" else tag
                    node("$t-amount").performClick(); rule.waitUntil(5000) { ime() }; Thread.sleep(800)
                    node("$t-amount").performTextReplacement("1"); Thread.sleep(500); rule.waitForIdle()
                    aboveKeys("$t-amount"); aboveKeys(t); shot("$t-keys-$font")
                    node("$t-amount").performImeAction(); rule.waitUntil(5000) { !ime() }
                    tick(1000); assertEquals("Done sold no shiny", 3L, shinies()[id])
                }
                // nothing left up for the next: the card shut, no focus, no keyboard (the next test once never went idle)
                UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); gone("skin-card")
                scenario.onActivity { it.currentFocus?.clearFocus(); androidx.core.view.WindowCompat.getInsetsController(it.window, it.window.decorView).hide(androidx.core.view.WindowInsetsCompat.Type.ime()) }
                rule.waitUntil(5000) { !ime() }; rule.waitForIdle()
            }
        }
    }

    // some of the spares: the beans told first, the commonest tier first and said so, the second press asked again after
    // the amount changes, above the most nothing sold; one skin's shinies by the same field
    @Test fun someSparesAreSold() {
        val (a, b) = missing().filter { it.getString("tier") == "common" }.take(2).map { it.getString("id") }
        val u = missing().first { it.getString("tier") == "uncommon" }.getString("id")
        JSONObject(doc.readText()).let { o ->
            o.getJSONObject("counters").getJSONObject("wardrobe.json:owned").getJSONObject("laptop").put("n", JSONObject().put("house", 1).put(a, 6).put(u, 4).put(b, 5))
            o.getJSONObject("counters").getJSONObject("wardrobe.json:shinies").put("laptop", JSONObject().put("n", JSONObject().put(b, 4)).put("s", 1)); doc.writeText(o.toString())
        }
        openClub()
        scrollTins("sell-all"); rule.waitForIdle()
        assertEquals("everything, as before", "8", typed("sell-all-amount")) // a's 5 and u's 3; b's plain copy and its shinies stay
        node("sell-all-amount").performTextReplacement("6"); rule.waitForIdle()
        rule.onNode(hasTestTag("sell-all-beans") and hasText("7 beans · Commonest tier first"), true).assertExists() // 5 commons at 1, 1 uncommon at 2
        node("sell-all").performClick(); tick(500)
        // a button's words are its own child: they show on its tag in the merged tree only
        rule.onNode(hasTestTag("sell-all") and hasText("Sell 6 spare copies for 7 beans? Press again.", substring = true), false).assertExists(); shot("sell-some-ask")
        node("sell-all-amount").performTextReplacement("5"); rule.waitForIdle() // a changed amount takes the question back
        rule.onNode(hasTestTag("sell-all") and hasText("Sell all duplicates", substring = true), false).assertExists()
        node("sell-all").performClick(); tick(500); assertEquals("asked first", 6L, owned()[a])
        val had = sum("beans")
        node("sell-all").performClick(); node("sell-all").performClick() // the second, and a quick third: paid once
        rule.waitUntil(5000) { owned()[a] == 1L }; tick(1500)
        assertEquals("five commons, the uncommons kept", 4L to had + 5, owned()[u] to sum("beans"))
        assertEquals("the field back at everything", "3", typed("sell-all-amount")); until("said"); shot("sell-some-sold")
        node("sell-all-amount").performTextReplacement("4"); rule.waitForIdle()
        node("sell-all").assertIsNotEnabled(); rule.onNode(hasTestTag("sell-all-beans") and hasText("At most 3 to sell"), true).assertExists()
        node("sell-all-amount").performTextClearance(); rule.waitForIdle(); node("sell-all").assertIsNotEnabled()

        // one skin's shinies, two of its three spare
        node("club-tab-1").performScrollTo().performClick(); until("skin-$b"); tick(600)
        node("club-collection").performScrollToNode(hasTestTag("skin-$b")); node("skin-$b").performTouchInput { longClick() }
        until("sell-shiny"); assertEquals("3", typed("sell-shiny-amount"))
        node("sell-shiny-amount").performTextReplacement("2"); rule.waitForIdle()
        rule.onNode(hasTestTag("sell-shiny") and hasText("Sell 2 shiny → 20 beans"), false).assertExists(); shot("sell-shiny-some")
        val before = sum("beans"); node("sell-shiny").performTouchInput { click(); advanceEventTime(80); click() }
        rule.waitUntil(5000) { shinies()[b] == 2L }; tick(1500)
        assertEquals("two sold, paid once", before + 20, sum("beans")); assertEquals(2L, shinies()[b])
    }

    @Test fun aSkinIsWishedForAndTheListCleared() {
        val id = missing().first().getString("id")
        openClub()
        node("club-tab-1").performScrollTo().performClick(); until("tier-find", 15000)
        node("tier-find").performScrollTo().performClick(); until("skin-$id")
        rule.waitForIdle(); shot("to-find")
        node("skin-$id").performClick(); until("wish"); shot("wish-card")
        node("wish").performClick(); rule.waitUntil(5000) { wished() == listOf(id) }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); gone("skin-card"); until("wish-none"); tick(600)
        shot("wished")
        node("wish-none").performClick(); tick(500); assertEquals("asked first", listOf(id), wished())
        node("wish-none").performClick(); rule.waitUntil(5000) { wished().isEmpty() }
    }

    private fun field(id: String): Any = JSONObject(doc.readText()).getJSONObject("fields").getJSONObject("wardrobe.json:$id").get("v")
    private fun change(edit: JSONObject.() -> Unit) = doc.writeText(JSONObject(doc.readText()).apply(edit).toString())

    @Test fun anAccessoryIsBoughtDyedAndTakenOff() {
        change { getJSONObject("counters").getJSONObject("wardrobe.json:beans").getJSONObject("laptop").put("n", 1000) }
        openClub()
        node("club-tab-4").performScrollTo().performClick(); until("acc-beanie", 15000); tick(600); shot("gear")
        node("acc-go-beanie").performClick(); tick(500); assertEquals("asked first", 1000L, sum("beans"))
        node("acc-go-beanie").performClick(); rule.waitUntil(5000) { sum("beans") == 700L }
        until("dye-2"); tick(600)
        assertEquals("beanie", (field("wearing") as JSONObject).getJSONObject("head").getString("id"))
        node("dye-2").performClick(); rule.waitUntil(5000) { (field("wearing") as JSONObject).getJSONObject("head").getString("c") == "#d8a030" }
        tick(600); shot("gear-worn")
        node("club-tab-0").performScrollTo().performClick(); tick(600); shot("gear-profile")
        node("club-tab-4").performScrollTo().performClick(); until("acc-go-beanie"); tick(600)
        node("slot-mine").performScrollTo().performClick(); until("acc-go-beanie"); tick(300); shot("gear-mine")
        node("acc-go-beanie").performClick(); rule.waitUntil(5000) { (field("wearing") as JSONObject).length() == 0 }
        assertEquals("still owned, paid once", 700L to 1, sum("beans") to (field("accs") as JSONArray).length())
    }

    @Test fun aWonShinyIsWornAndPutAway() {
        change { getJSONObject("counters").getJSONObject("wardrobe.json:shinies").getJSONObject("laptop").put("n", JSONObject().put("house", 1)) }
        openClub()
        node("club-tab-1").performScrollTo().performClick(); until("skin-house", 15000); tick(600)
        node("skin-house").performTouchInput { longClick() }; until("shiny"); shot("shiny-off")
        node("shiny").performClick(); rule.waitUntil(5000) { field("equippedShiny") == true }
        rule.waitUntil(5000) { rule.onAllNodesWithText("Wear it plain").fetchSemanticsNodes().isNotEmpty() }; tick(600); shot("shiny-on")
        node("shiny").performClick(); rule.waitUntil(5000) { field("equippedShiny") == false }
    }

    @Test fun theWeeksQuestsAreShown() {
        val today = java.time.LocalDate.now()
        val monday = today.with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY))
        change {
            val f = getJSONObject("fields")
            for ((k, v) in mapOf("questWeek" to "$monday", "questBase" to JSONObject(), "questPaid" to JSONArray(), "orderId" to "hour", "orderDay" to "$today", "orderBase" to 570, "orderPaid" to false))
                f.put("club.json:$k", JSONObject().put("v", v).put("t", 1).put("d", "laptop"))
        }
        openClub()
        node("club-tab-5").performScrollTo().performClick(); until("quest-hour", 15000)
        rule.onNodeWithText("30 / 60", useUnmergedTree = true).assertExists(); rule.waitForIdle(); shot("quests")
    }

    @Test fun theTinDiaryIsShown() {
        val now = java.time.YearMonth.now()
        change { getJSONObject("counters").put("wardrobe.json:months", JSONObject().put("laptop", JSONObject().put("s", 1).put("n", JSONObject().put("$now", 38).put("${now.minusMonths(1)}", 1204).put("${now.minusMonths(4)}", 310)))) }
        openClub()
        node("club-tab-3").performScrollTo().performClick(); until("club-tins", 15000)
        node("club-tins").performScrollToNode(androidx.compose.ui.test.hasTestTag("tin-diary")); tick(400); shot("diary")
        rule.waitUntil(5000) { runCatching { node("club-tins").performScrollToNode(hasTestTag("tin-diary")) }; rule.onAllNodesWithContentDescription("${now.month.getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH)}: 38", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
    }
    @Test fun theMedalsAreShown() {
        openClub()
        node("club-tab-2").performClick(); rule.waitForIdle()
        until("club-achievements"); tick(600); shot("tins-medals")
    }

    /** The laptop's own engine once gave 16 skins no weight, and their odds read "1 in NaN". */
    @Test fun everySkinHasOddsAndEveryTierAPicture() {
        val v = JSONObject(runBlocking { CatJs.open(ctx)!!.call("clubView", doc.readText(), "phone", java.time.LocalDate.now().toString()) })
        val rows = listOf("skins", "missing").flatMap { k -> v.getJSONArray(k).let { a -> List(a.length()) { a.getJSONObject(it) } } }
        assertEquals("skins without odds", emptyList<String>(), rows.filter { r -> r.optString("odds").let { it.isEmpty() || "NaN" in it || "undefined" in it } }.map { it.getString("id") })
        assertEquals("tiers without a seal", emptyList<String>(), rows.map { it.getString("tier") }.distinct().filter { TinArt.image(ctx, "seal-$it") == null })
        assert(rows.size > 100) { "only ${rows.size} skins" }
    }

    @Test fun theSetsAreShown() {
        openClub()
        node("club-tab-6").performScrollTo().performClick(); until("club-sets", 15000); tick(600); shot("sets")
        node("sets-done").performClick(); rule.waitForIdle()
        rule.onNodeWithText("No set is complete yet.", useUnmergedTree = true).assertExists()
    }

    @Test fun theProfileKeepsBeansNamesAndDays() {
        fun club(id: String) = JSONObject(doc.readText()).getJSONObject("fields").optJSONObject("club.json:$id")?.get("v")?.toString()
        change {
            fun put(id: String, v: Any) = getJSONObject("fields").put("club.json:$id", JSONObject().put("t", 1).put("d", "laptop").put("v", v))
            put("jar", 500); put("jarFresh", 0); put("streakSeen", 12)
            put("receipt", JSONObject().put("from", "2026-12-14").put("to", "2026-12-21").put("opened", 1234).put("interest", 21))
        }
        openClub()
        node("club-tab-0").performScrollTo().performClick(); until("club-profile")
        val see = { tag: String -> node("club-profile").performScrollToNode(androidx.compose.ui.test.hasTestTag(tag)); node(tag).performScrollTo() }
        see("jar-take"); shot("jar")
        rule.onNodeWithText("+5 tomorrow", useUnmergedTree = true).assertExists()
        node("jar-all").performClick(); rule.waitUntil(8000) { club("jar") == "560" }; assertEquals(0L, sum("beans"))
        rule.waitUntil(15000) { rule.onAllNodesWithText("560 beans in the jar", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        node("jar-take").performTouchInput { doubleClick() }; rule.waitUntil(8000) { club("jar") == "0" }; tick(1000)
        assertEquals("taken out once", 560L, sum("beans")); assertEquals("and not earned again", 300L, sum("earned"))
        see("birthday-set").performClick(); see("birthday-save"); shot("birthday")
        node("birthday-save").performClick(); rule.waitUntil(8000) { club("birthday") == java.time.MonthDay.now().toString().drop(2) }
        see("receipt"); shot("receipt"); rule.onNodeWithText("1,234", useUnmergedTree = true).assertExists()
        see("cat-name"); node("cat-name").performTextReplacement("Mochi"); gone("told") // the birthday's achievement waits while the keyboard is up
        node("cat-name-save").performClick()
        rule.waitUntil(8000) { club("catName") == "Mochi" }
    }

    /** The laptop's loyalty card and badges come through sync: 23 stamps are 3 on the card and 2 full ones; Regular stays
     *  earned once told, though another laptop's best of 4 won. */
    @Test fun theLoyaltyCardShowsStampsAndBadges() {
        val font = InstrumentationRegistry.getArguments().getString("font", "1.3") // pictures at 1.0 too, with -e font 1.0
        relaunch { Settled.font(font) }
        loyalty(font)
    }
    private fun loyalty(font: String) {
        change {
            fun count(id: String, n: Int) = getJSONObject("counters").put(id, JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1)))
            fun put(id: String, v: Any) = getJSONObject("fields").put("badges.json:$id", JSONObject().put("t", 1).put("d", "laptop").put("v", v))
            count("loyalty:stamps", 23); count("badges.json:poured", 101)
            put("best", 4); put("streak", 2); put("rollback", false); put("told", JSONArray().put("poured").put("regular"))
        }
        openClub()
        node("club-tab-0").performScrollTo().performClick(); until("club-profile")
        node("club-profile").performScrollToNode(androidx.compose.ui.test.hasTestTag("loyalty")); node("loyalty").performScrollTo(); tick(400); shot("loyalty-$font-${InstrumentationRegistry.getArguments().getString("look", "")}")
        rule.onNodeWithContentDescription("3 of 10 stamps", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("2 full cards · the laptop's bar cup pours a swan", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("100 windows brewed on the laptop", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Open 7 days in a row on the laptop", useUnmergedTree = true).assertExists() // earned: not "best 4"
        node("badge-rollback").assert(androidx.compose.ui.test.SemanticsMatcher.expectValue(androidx.compose.ui.semantics.SemanticsProperties.StateDescription, "not yet"))
        node("badge-regular").assert(androidx.compose.ui.test.SemanticsMatcher.expectValue(androidx.compose.ui.semantics.SemanticsProperties.StateDescription, "earned"))
    }

    /** The counter from the club's Profile, one station at a time: an espresso made by the laptop's hands (hold to
     *  grind, tamp, pull) is served and paid once; a latte under way at the milk station for the pictures; a cup in hand
     *  is never swapped for a new one (a group's waits); back comes to Profile. Font and look by argument. */
    // the coffee game in German: the counter's fixed names (cup, milk, the heat, a syrup) show German on screen, while the
    // order in the line stays as Counter.js words it, in English
    @Test fun theCounterNamesItsIngredientsInGerman() {
        val de = ctx.createConfigurationContext(android.content.res.Configuration(ctx.resources.configuration).apply { setLocale(java.util.Locale.GERMAN) })
        val o = JSONObject().put("drink", "latte").put("size", "M").put("ware", "glass").put("shots", 1).put("liquid", "oat").put("syrup", "vanilla").put("topping", "")
            .put("decaf", false).put("tea", "").put("note", "").put("pastry", "croissant")
        val line = JSONArray().put(JSONObject().put("id", 1).put("kind", "rabbit").put("vip", "").put("made", JSONArray()).put("orders", JSONArray().put(o)))
        val here = ctx.getSharedPreferences("crema-counter", Context.MODE_PRIVATE)
        here.edit().putString("here", JSONObject().put("line", line).put("arriveAt", System.currentTimeMillis()).put("next", 2).put("bank", 0).toString()).commit()
        change {
            fun count(id: String, n: Any) = getJSONObject("counters").put("counter.json:$id", JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1)))
            count("served", 40); count("byHand", 40); count("earned", 500); count("lv", JSONObject()); count("gens", JSONObject().put("apprentice", 3))
            getJSONObject("fields").put("counter.json:perks", JSONObject().put("t", 1).put("d", "laptop").put("v", JSONArray()))
        }
        relaunch { Settled.locales("de") } // home anew, in German; back to the phone's languages in stop()
        run {
            openClub(de.getString(R.string.w_menu_club))
            node("club-tab-0").performScrollTo().performClick(); until("serve-counter")
            node("club-profile").performScrollToNode(hasTestTag("serve-counter")); node("serve-counter").performClick()
            until("ticket", 15000); until("take-glass-M", 15000)
            fun says(t: String) = rule.waitUntil(5000) { rule.onAllNodesWithText(t, substring = true, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
            says("Mittleres Glas · Latte"); says("Hafermilch · auf "); says("° gedämpft, "); says("Vanille"); says("mit einem Croissant")
            says("Nimm: mittleres Glas.")
            node("take-glass-M").performClick(); tick(200)
            node("step-3").performClick(); until("station-3")
            rule.onNode(hasText("Hafermilch") and hasAnyAncestor(hasTestTag("station-3")), true).assertExists()
            node("milk-oat").performClick(); tick(200)
            rule.onNode(hasText("Hafermilch ·", substring = true) and hasTestTag("milk-says"), true).assertExists()
            assertTrue("no English name left on the ticket", rule.onAllNodesWithText("oat milk", substring = true, useUnmergedTree = true).fetchSemanticsNodes().isEmpty())
            val kept = JSONObject(here.getString("here", "")!!).getJSONArray("line").getJSONObject(0).getJSONArray("orders").getJSONObject(0)
            assertEquals("the order stays as synced", "oat", kept.getString("liquid")); assertEquals("vanilla", kept.getString("syrup"))
        }
    }

    @Test fun theCounterServesByHand() {
        val font = InstrumentationRegistry.getArguments().getString("font", "1.3")
        relaunch { Settled.font(font) }
        counter(font)
    }
    private fun counter(font: String) {
        fun cafe(id: String): Long = JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("counter.json:$id").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getLong("n") } }
        val now = System.currentTimeMillis()
        fun o(drink: String, ware: String, size: String, liquid: String) = JSONObject().put("drink", drink).put("size", size).put("ware", ware).put("shots", 1).put("liquid", liquid)
            .put("syrup", "").put("topping", "").put("decaf", false).put("tea", "").put("note", "").put("pastry", "")
        val line = JSONArray().put(JSONObject().put("id", 1).put("kind", "squirrel").put("vip", "").put("made", JSONArray()).put("orders", JSONArray().put(o("espresso", "demitasse", "S", ""))))
            .put(JSONObject().put("id", 2).put("kind", "rabbit").put("vip", "").put("made", JSONArray()).put("orders", JSONArray().put(o("latte", "glass", "M", "oat"))))
            .put(JSONObject().put("id", 3).put("kind", "duck").put("vip", "").put("made", JSONArray()).put("orders", JSONArray().put(o("espresso", "demitasse", "S", "")).put(o("espresso", "demitasse", "S", ""))))
        ctx.getSharedPreferences("crema-counter", Context.MODE_PRIVATE).edit().putString("here", JSONObject().put("line", line).put("arriveAt", now).put("next", 3).put("bank", 0).toString()).commit()
        change {
            fun count(id: String, n: Any) = getJSONObject("counters").put("counter.json:$id", JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1)))
            count("served", 40); count("byHand", 40); count("earned", 500); count("lv", JSONObject()); count("gens", JSONObject().put("apprentice", 3))
            getJSONObject("fields").put("counter.json:perks", JSONObject().put("t", 1).put("d", "laptop").put("v", JSONArray()))
        }
        openClub()
        node("club-tab-0").performScrollTo().performClick(); until("serve-counter")
        if (font == "1.0") node("serve-counter").assertIsDisplayed() // in sight without scrolling
        node("club-profile").performScrollToNode(androidx.compose.ui.test.hasTestTag("serve-counter")); node("serve-counter").performClick()
        until("ticket", 15000); until("take-demitasse-S", 15000)
        val look = InstrumentationRegistry.getArguments().getString("look", "")
        tick(400); shot("counter-$font-$look")
        val beans = sum("beans")
        fun says(t: String) = rule.waitUntil(5000) { rule.onAllNodesWithText(t, substring = true, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        // a hold runs a frame loop until the finger lifts: the clock goes by hand meanwhile, or the test waits for an idle that never comes
        fun hold(tag: String, ms: Int) {
            rule.mainClock.autoAdvance = false
            try { node(tag).performTouchInput { down(center) }; repeat(ms / 16) { rule.mainClock.advanceTimeBy(16); Thread.sleep(16) }; node(tag).performTouchInput { up() }; rule.mainClock.advanceTimeBy(100) }
            finally { rule.mainClock.autoAdvance = true }
            tick(200)
        }
        node("take-demitasse-S").performClick(); tick(200)
        node("step-1").performClick(); until("station-1")
        hold("grind", 1550); hold("tamp", 300)
        node("lock").performClick(); until("station-2") // locking in goes on to the pull
        hold("pull", 1120); says("1 of 1 shots"); says("Ready: tap Serve.")
        node("serve").assertIsDisplayed(); node("bin").assertIsDisplayed() // above the gesture bar
        node("serve").performClick()
        rule.waitUntil(8000) { cafe("served") == 41L }
        tick(600)
        assert(sum("beans") > beans) { "paid" }
        assertEquals("the customer has gone from the phone's line", 2, JSONObject(ctx.getSharedPreferences("crema-counter", Context.MODE_PRIVATE).getString("here", "")!!).getJSONArray("line").length())
        node("serve").performClick(); tick(1000) // no cup in hand: nothing more
        assertEquals("served once", 41L, cafe("served")); assertEquals("byHand once", 41L, cafe("byHand"))
        // the latte under way, for the pictures: a glass, oat milk in the pitcher, foamed a little
        until("station-0"); node("take-glass-M").performClick(); tick(200)
        // the espresso's puck is spent and the latte's shot still to come: grind is not done, and the hint says so
        fun step(i: Int, st: String) = node("step-$i").assert(androidx.compose.ui.test.SemanticsMatcher.expectValue(androidx.compose.ui.semantics.SemanticsProperties.StateDescription, st))
        step(1, "this order needs it"); says("Knock out the puck and grind again.")
        node("step-3").performClick(); until("station-3")
        node("milk-oat").performClick(); tick(200)
        hold("foam", 1500)
        rule.waitUntil(5000) { rule.onAllNodesWithText("foam 0% of", substring = true, useUnmergedTree = true).fetchSemanticsNodes().isEmpty() } // the wand foamed it
        says("° of ")
        node("pour-pitcher").performClick(); tick(200)
        step(3, "done"); says("In the cup: ") // poured: the milk station says it is the cup's now
        rule.waitForIdle(); tick(400); shot("counter-milk-$font-$look")
        // the ducks' pair: the latte in hand stays; taking their cup says why it can't
        node("customer-3").performScrollTo().performClick(); tick(300)
        node("step-0").performClick(); until("station-0")
        node("take-demitasse-S").performClick(); says("Serve this cup or tap Bin first.")
        rule.onNodeWithContentDescription("Cup 0% full", useUnmergedTree = true).assertDoesNotExist()
        node("bin").performClick(); tick(200); node("take-demitasse-S").performClick(); tick(200)
        rule.onNodeWithContentDescription("Cup 0% full", useUnmergedTree = true).assertExists()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); tick(600)
        gone("counter"); until("club-profile")
    }

    @Test fun theBackRoomFishesAndFurnishes() {
        fun club(id: String) = JSONObject(doc.readText()).getJSONObject("fields").optJSONObject("club.json:$id")?.get("v")?.toString()
        change {
            fun put(id: String, v: Any) = getJSONObject("fields").put("club.json:$id", JSONObject().put("t", 1).put("d", "laptop").put("v", v))
            put("regulars", JSONObject().put("bird", 23)); put("furniture", JSONArray(listOf("yarn", "lantern"))); put("shelf", JSONArray())
            getJSONObject("counters").getJSONObject("wardrobe.json:beans").put("laptop", JSONObject().put("n", 400).put("s", 1))
        }
        openClub()
        node("club-tab-8").performScrollTo().performClick(); until("fish", 15000); tick(400); shot("room")
        val see = { tag: String -> node("club-room").performScrollToNode(androidx.compose.ui.test.hasTestTag(tag)); node(tag).performScrollTo() }
        val had = sum("beans"); val tins = sum("tins")
        node("fish").performClick()
        rule.waitUntil(15000) { rule.onAllNodesWithText("Reel in", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        node("fish").performClick(); rule.waitUntil(8000) { sum("beans") > had || sum("tins") > tins }
        until("told", 8000); rule.onNodeWithText("Achievement · First bite", useUnmergedTree = true).assertExists(); shot("told") // the first fish ever
        rule.waitUntil(15000) { rule.onAllNodesWithText("The next cast in 60 min", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }; shot("fished")
        see("room-all").performClick(); rule.waitUntil(8000) { club("shelf") == "[\"yarn\",\"lantern\"]" }; tick(1500)
        see("piece-go-yarn").performClick(); rule.waitUntil(8000) { club("shelf") == "[\"lantern\"]" }; tick(1500)
        rule.onNodeWithText("Reeling in…", useUnmergedTree = true).assertDoesNotExist() // the catch stays on the card after other orders
        node("club-room").performScrollToNode(androidx.compose.ui.test.hasTestTag("fish")); shot("pieces")
        see("room-buy").performClick(); see("piece-go-box"); shot("room-buy"); val before = sum("beans")
        node("piece-go-box").performClick(); tick(600); node("piece-go-box").performClick()
        rule.waitUntil(8000) { club("furniture")!!.contains("box") }; assertEquals(before - 300, sum("beans"))
        see("regular-bird"); shot("regulars")
        rule.onNodeWithText("a heart and 150 beans at 30", substring = true, useUnmergedTree = true).assertExists()
        see("room-star").assertIsNotEnabled(); shot("star")
    }

    @Test fun aThemeIsBoughtOnceAndThenPicked() {
        fun themes() = JSONObject(doc.readText()).getJSONObject("fields").getJSONObject("club.json:themes").getJSONArray("v").toString()
        fun look() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", null)
        fun onLaptop() = JSONObject(doc.readText()).getJSONObject("fields").optJSONObject("prefs.json:cafeTheme")?.getString("v")
        fun says(tag: String, word: String) = rule.onAllNodes(androidx.compose.ui.test.hasText(word) and androidx.compose.ui.test.hasAnyAncestor(androidx.compose.ui.test.hasTestTag(tag)), useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()
        change { getJSONObject("counters").getJSONObject("wardrobe.json:beans").getJSONObject("laptop").put("n", 1000) }
        org.junit.Assert.assertTrue("shut in the picker before", Looks.locked(Sync.looks(ctx), "matcha"))
        val worn = look(); val laptop = onLaptop()
        openClub()
        node("club-tab-9").performScrollTo().performClick(); until("theme-go-matcha", 15000); tick(600); shot("themes")
        node("theme-go-earlgrey").assertIsNotEnabled() // 1,100 beans, 1,000 there
        node("theme-go-matcha").performClick(); tick(500); assertEquals("asked first", 1000L, sum("beans"))
        node("theme-go-matcha").performClick(); rule.waitUntil(8000) { sum("beans") == 200L }
        rule.waitUntil(8000) { themes() == "[\"matcha\"]" && says("theme-go-matcha", "Wear") }; tick(1500); shot("themes-bought")
        assertEquals("the look you have on stays on", worn, look()); assertEquals("on the laptop too", laptop, onLaptop())
        node("theme-go-matcha").assertIsEnabled()
        org.junit.Assert.assertTrue("open in the picker now", !Looks.locked(Sync.looks(ctx), "matcha"))
        node("theme-go-matcha").performClick() // and a tap of its own puts it on (the laptop hears of it only when paired, which this test is not)
        rule.waitUntil(8000) { look() == "matcha" && says("theme-go-matcha", "Wearing") }; tick(600); shot("themes-worn")
        assertEquals("paid once", 200L, sum("beans"))
    }

    // a locked look the club sells says so in the picker, and a tap there opens the club on its Themes tab, scrolled to
    // that look (the last in the list, so the page has to move) and ringed for a moment; nothing is bought by it
    @Test fun aLockedLookLeadsToTheClubsThemes() {
        org.junit.Assert.assertTrue("shut in the picker", Looks.locked(Sync.looks(ctx), "rapture"))
        val beans = sum("beans")
        for (i in 1..3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText("Looks").fetchSemanticsNodes().isNotEmpty() } }.isSuccess) break
        }
        rule.onNodeWithText("Looks").performClick(); until("looks")
        node("looks").performScrollToNode(androidx.compose.ui.test.hasTestTag("look-rapture"))
        rule.onNode(androidx.compose.ui.test.hasText("In the club: ${grouped(2000)} beans") and androidx.compose.ui.test.hasAnyAncestor(androidx.compose.ui.test.hasTestTag("look-rapture")), useUnmergedTree = true).assertExists(); shot("look-locked")
        node("look-rapture").performClick(); until("theme-go-rapture", 15000); shot("look-to-themes")
        node("theme-rapture").assertIsDisplayed()
        org.junit.Assert.assertTrue("the first look scrolled away", !there("theme-matcha"))
        org.junit.Assert.assertTrue("the picker closed", !there("looks"))
        assertEquals("nothing bought", beans, sum("beans"))
    }

    // 2.954.798.500 beans ran out of their box, and the cat's fan tail over its name
    @Test fun aLongBeanTotalStaysInItsBox() {
        change { getJSONObject("counters").getJSONObject("wardrobe.json:beans").getJSONObject("laptop").put("n", 2954798500L) }
        openClub()
        node("club-tab-0").performScrollTo().performClick(); until("total-Beans", 15000); tick(400); shot("profile")
        val laid = mutableListOf<androidx.compose.ui.text.TextLayoutResult>()
        node("total-Beans").performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.GetTextLayoutResult) { it(laid) }
        assertEquals("the whole number", grouped(2954798500L), laid[0].layoutInput.text.text)
        assertEquals("cut off", false, laid[0].hasVisualOverflow)
    }

    @Test fun thePostIsShown() {
        change {
            val letters = JSONArray().put(JSONObject().put("i", 0).put("day", "2026-12-01").put("read", true)).put(JSONObject().put("i", 1).put("day", "2026-12-14").put("read", false))
            getJSONObject("fields").put("club.json:letters", JSONObject().put("t", 1).put("d", "laptop").put("v", letters)).put("club.json:gifts", JSONObject().put("t", 1).put("d", "laptop").put("v", JSONObject().put("g0", 3).put("g1", 1)))
        }
        openClub()
        node("club-tab-7").performScrollTo().performClick(); until("letter-1", 15000); tick(400); shot("letters")
        node("post-gifts").performClick(); until("gift-luck"); tick(400); shot("gifts")
    }

    // every one of the thousand gifts taken: each boost's card shows its hundred drawings and the list still reaches its end
    @Test fun aFullGiftShelfIsDrawn() {
        change { getJSONObject("fields").put("club.json:gifts", JSONObject().put("t", 1).put("d", "laptop").put("v", JSONObject().apply { for (i in 0 until 1000) put("g$i", 1 + i % 3) })) }
        openClub()
        node("club-tab-7").performScrollTo().performClick(); until("post-gifts", 15000)
        node("post-gifts").performClick(); until("gift-luck", 15000)
        rule.waitUntil(15000) { ToyArts["gift:ring:#f0a985"] != null }
        tick(400); shot("gifts-full")
        node("club-post").performScrollToNode(androidx.compose.ui.test.hasTestTag("gift-weather"))
        rule.waitUntil(15000) { ToyArts["gift:paper boat:#f0a985"] != null }
        tick(400); node("gift-weather").assertIsDisplayed(); shot("gifts-full-end")
    }
}
