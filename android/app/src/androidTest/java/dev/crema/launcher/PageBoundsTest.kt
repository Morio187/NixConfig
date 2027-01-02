package dev.crema.launcher

import android.content.Context
import androidx.activity.BackEventCompat
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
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

// Every full-screen page over home fills the screen edge to edge, its content sits centred, and nothing to tap lies under
// the status bar, the cutout or the gesture bar. Each page is closed with a predictive back swipe: one of those once left
// every later page shrunk and off to one side (HomeActivity's back preview kept its last progress)
// The cards in their own windows (the control centre, the napkin, the order pad, the to-dos) sit centred inside the safe area
class PageBoundsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(600) // some thirty pages a run
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val doc = File(ctx.filesDir, "sync-doc.json")
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val dp = ctx.resources.displayMetrics.density

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: nothing is sent
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", InstrumentationRegistry.getArguments().getString("look", "")).putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        // a synced club, as TinsTest's, so the menu has the Café club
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
        // or a full café's doc, put in the app's own external files by adb (-e doc <name>): the pages with real lists
        InstrumentationRegistry.getArguments().getString("doc")?.let { File(ctx.getExternalFilesDir(null), it).copyTo(doc, true) }
        // and the laptop's café synced, as TinsTest's, with the longest ticket there is at the counter: a catering
        // order of eight birthday lattes, each with every extra, and a regular behind it
        doc.writeText(JSONObject(doc.readText()).apply {
            fun count(id: String, n: Any) = getJSONObject("counters").put("counter.json:$id", JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1)))
            count("served", 40); count("byHand", 40); count("earned", 500); count("lv", JSONObject()); count("gens", JSONObject().put("apprentice", 3))
            getJSONObject("fields").put("counter.json:perks", JSONObject().put("t", 1).put("d", "laptop").put("v", JSONArray()))
        }.toString())
        val longest = JSONObject().put("drink", "birthday").put("size", "L").put("ware", "paper").put("shots", 2).put("liquid", "almond").put("syrup", "cake")
            .put("topping", "shavings").put("decaf", true).put("tea", "").put("note", "extra foam").put("pastry", "cake")
        val line = JSONArray().put(JSONObject().put("id", 1).put("kind", "rabbit").put("vip", "catering").put("made", JSONArray()).put("orders", JSONArray().apply { repeat(8) { put(longest) } }))
            .put(JSONObject().put("id", 2).put("kind", "squirrel").put("vip", "").put("made", JSONArray()).put("orders", JSONArray().put(longest)))
        ctx.getSharedPreferences("crema-counter", Context.MODE_PRIVATE).edit()
            .putString("here", JSONObject().put("line", line).put("arriveAt", System.currentTimeMillis()).put("next", 3).put("bank", 0).toString()).commit()
        // in German (-e lang de), as Android's per-app language sets it
        InstrumentationRegistry.getArguments().getString("lang")?.let { Settled.locales(it) } // applied before home starts
        launch()
    }
    private fun launch() {
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(Until.gone(By.pkg("dev.crema.launcher.test")), 5000)
        Thread.sleep(1500) // the doc read on start
    }
    @After fun stop() {
        scenario.close(); doc.delete(); Widgets.save(ctx, emptyList())
        ctx.getSharedPreferences("crema-counter", Context.MODE_PRIVATE).edit().clear().commit()
        Settled.locales("") // home closed above; applied before the next test's starts
    }
    private fun word(en: String) = Words.of(ctx.createConfigurationContext(android.content.res.Configuration(ctx.resources.configuration).apply {
        setLocales(ctx.getSystemService(android.app.LocaleManager::class.java).applicationLocales.takeIf { !it.isEmpty } ?: android.os.LocaleList.getDefault()) }), en)

    // what a page gets wrong in its looks, gathered over the whole walk and told at its end, every page at once
    private val problems = mutableListOf<String>()
    private val scrollsDown = SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange)
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun there(tag: String) = rule.onAllNodesWithTag(tag, true).fetchSemanticsNodes().isNotEmpty()

    // long-press an empty spot of home and pick from its menu (More stays open for its second list)
    private fun menu(vararg english: String) {
        val items = english.map { word(it) }
        for (i in 1..3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText(items[0]).fetchSemanticsNodes().isNotEmpty() } }.isSuccess) break
        }
        for (item in items) { // the menu's row, not a word the glance may also show
            val row = hasText(item) and hasClickAction()
            rule.waitUntil(3000) { rule.onAllNodes(row).fetchSemanticsNodes().isNotEmpty() }; rule.onNode(row).performClick(); rule.waitForIdle()
        }
    }

    // the predictive back swipe as the Pixel sends it: started, most of the way, let go
    private fun swipeBack() {
        scenario.onActivity { a ->
            val d = a.onBackPressedDispatcher
            d.dispatchOnBackStarted(BackEventCompat(0f, 1000f, 0f, BackEventCompat.EDGE_LEFT))
            d.dispatchOnBackProgressed(BackEventCompat(300f, 1000f, 0.8f, BackEventCompat.EDGE_LEFT))
            d.onBackPressed()
        }
        rule.waitForIdle(); Thread.sleep(400) // past the sheets' fade out
    }

    // the page's root spans the window; its widest row has equal margins; every tappable node is inside the safe area
    private fun check(tag: String, centred: Boolean = true) {
        rule.waitUntil(5000) { there(tag) }; rule.waitForIdle(); Thread.sleep(300) // the page's own fade or slide in
        var w = 0; var h = 0; lateinit var safe: androidx.core.graphics.Insets
        scenario.onActivity { a -> val v = a.window.decorView; w = v.width; h = v.height
            safe = ViewCompat.getRootWindowInsets(v)!!.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()) }
        val one = 1 * dp; val two = 2 * dp
        val root = node(tag).fetchSemanticsNode().boundsInWindow
        assertEquals("$tag left", 0f, root.left, one); assertEquals("$tag top", 0f, root.top, one)
        assertEquals("$tag right", w.toFloat(), root.right, one); assertEquals("$tag bottom", h.toFloat(), root.bottom, one)
        if (centred) {
            val widest = node(tag).fetchSemanticsNode().children.map { it.boundsInWindow }.filter { it.width > 0f }.maxBy { it.width }
            if (kotlin.math.abs(widest.left - (w - widest.right)) > two) problems += "$tag centred (left ${widest.left}, right margin ${w - widest.right})"
        }
        // no text squeezed into breaking inside a word ("nebeneinande / r", a tin's name beside a count of billions), and none
        // cut short, by "…" or clipped ("×4.000.000.00"), but a name the user or an app gave (marked Supplied)
        val squeezed = mutableListOf<String>()
        // a button's text never breaks inside a word, not even at a German hyphen
        val button = SemanticsMatcher.expectValue(SemanticsProperties.Role, androidx.compose.ui.semantics.Role.Button)
        val onButtons = rule.onAllNodes(hasAnyAncestor(hasTestTag(tag)) and (button or hasAnyAncestor(button)), true).fetchSemanticsNodes().map { it.id }.toSet()
        for (n in rule.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsActions.GetTextLayoutResult) and hasAnyAncestor(hasTestTag(tag)), true).fetchSemanticsNodes()) {
            if (n.boundsInWindow.width <= 0f || n.boundsInWindow.height <= 0f) continue
            if (n.config.getOrElseNullable(Supplied) { null } == true) continue
            if (n.boundsInWindow.width < n.size.width - 1) continue // part scrolled out of sight (a row of chips running on): not cut
            val got = mutableListOf<androidx.compose.ui.text.TextLayoutResult>()
            n.config[SemanticsActions.GetTextLayoutResult].action?.invoke(got)
            for (t in got) {
                val text = t.layoutInput.text.text
                // a line drawn past the text's own box (clipped), more lines than it may have, or a "…" (the layout's own
                // width is the wrap width, not the words': each line's drawn extent is what counts)
                val wide = (0 until t.lineCount).maxOfOrNull { t.getLineRight(it) - t.getLineLeft(it) } ?: 0f
                // a "…" text by its "…" alone: the layout a test is handed of one may be measured wider than the screen draws it
                val clipped = t.layoutInput.overflow != androidx.compose.ui.text.style.TextOverflow.Ellipsis && (wide > t.size.width + 1 || t.multiParagraph.didExceedMaxLines)
                if (clipped || (0 until t.lineCount).any { t.isLineEllipsized(it) } || t.getLineEnd(t.lineCount - 1) < text.length)
                    squeezed += "cut short: \"$text\" (lines ${t.lineCount}, widest ${wide} in ${t.size.width}, more lines than allowed ${t.multiParagraph.didExceedMaxLines})"
                // a line may end between words ("100 / hineinlegen"); one that ends inside a word is squeezed, unless German's
                // hyphenation broke it at a syllable (a hyphen drawn, nothing in the text), which leaves 3 letters or more a side
                val hyphenated = t.layoutInput.style.hyphens == androidx.compose.ui.text.style.Hyphens.Auto && n.id !in onButtons
                for (l in 0 until t.lineCount - 1) {
                    val start = t.getLineStart(l); val end = t.getLineEnd(l)
                    if (end <= start || end >= text.length || !text[end - 1].isLetterOrDigit() || !text[end].isLetterOrDigit()) continue
                    val before = text.substring(start, end).takeLastWhile { it.isLetterOrDigit() }.length
                    val after = text.substring(end).takeWhile { it.isLetterOrDigit() }.length
                    if (!hyphenated || before < 3 || after < 3) squeezed += "\"${text.substring(start, end)}|${text.substring(end).take(12)}\""
                }
            }
        }
        if (squeezed.isNotEmpty()) problems += "$tag: text broken inside a word (line|next) or cut short: $squeezed"
        // a list runs on under the gesture bar: its rows there scroll clear of it (reach checks the end), so only the bottom is theirs
        val listed = rule.onAllNodes(hasClickAction() and hasAnyAncestor(hasTestTag(tag)) and hasAnyAncestor(scrollsDown), true).fetchSemanticsNodes().map { it.id }.toSet()
        for (n in rule.onAllNodes(hasClickAction() and hasAnyAncestor(hasTestTag(tag)), true).fetchSemanticsNodes()) {
            val b = n.boundsInWindow
            if (b.width <= 0f || b.height <= 0f) continue // scrolled out of sight
            assertTrue("$tag: a tappable node at $b is under the bars ($safe, ${w}x$h)",
                b.left >= safe.left - one && b.top >= safe.top - one && b.right <= w - safe.right + one && (n.id in listed || b.bottom <= h - safe.bottom + one))
        }
    }

    // a page's list runs down to the screen's bottom edge, under the gesture bar; scrolled to its end, its last row stops
    // above the bar (its content padding is the bar's inset and 16 dp)
    private fun reach(tag: String) {
        var h = 0; var bar = 0
        scenario.onActivity { a -> val v = a.window.decorView; h = v.height
            bar = ViewCompat.getRootWindowInsets(v)!!.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()).bottom }
        val id = rule.onAllNodes((hasTestTag(tag) or hasAnyAncestor(hasTestTag(tag))) and scrollsDown, true).fetchSemanticsNodes().firstOrNull()?.id ?: return // no list: a room, a card
        val list = rule.onNode(SemanticsMatcher("the page's list") { it.id == id }, true)
        assertEquals("$tag: its list stops short of the screen's bottom", h.toFloat(), list.fetchSemanticsNode().boundsInWindow.bottom, 1 * dp)
        val range = { list.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange] }
        // a lazy list learns its full length as it goes: to its last row first, then on until it no longer moves
        val rows = list.fetchSemanticsNode().config.getOrElseNullable(SemanticsProperties.CollectionInfo) { null }?.rowCount ?: -1
        if (rows > 0 && SemanticsActions.ScrollToIndex in list.fetchSemanticsNode().config) { list.performScrollToIndex(rows - 1); rule.waitForIdle() }
        for (i in 1..10) {
            val was = range().value()
            list.performSemanticsAction(SemanticsActions.ScrollBy) { it(0f, 100000f) }; rule.waitForIdle()
            if (range().value() == was) break
        }
        repeat(2) { list.performTouchInput { swipeUp() }; rule.waitForIdle() } // and a finger's fling, which settles at the very end
        // a grid whose last rows only now laid out (two-line names at a large font) has grown under the fling: on to its new end
        for (i in 1..10) {
            val was = range().value()
            list.performSemanticsAction(SemanticsActions.ScrollBy) { it(0f, 100000f) }; rule.waitForIdle()
            if (range().value() == was) break
        }
        // at its end. Where its last row then stops is left to the pictures: after a fling a lazy list's rows report places
        // from before it (rows from the middle of the list, while the screen shows its end)
        assertEquals("$tag: its list scrolls to its end", range().maxValue(), range().value(), 1f)
        shot("pages-end-" + (list.fetchSemanticsNode().config.getOrElseNullable(SemanticsProperties.TestTag) { null } ?: tag))
    }

    // a card in its own window (a dialog): centred across the screen, and all of it inside the safe area
    private fun card(tag: String) {
        rule.waitUntil(5000) { there(tag) }; rule.waitForIdle(); Thread.sleep(300)
        var w = 0; var h = 0; lateinit var safe: androidx.core.graphics.Insets
        scenario.onActivity { a -> val v = a.window.decorView; w = v.width; h = v.height
            safe = ViewCompat.getRootWindowInsets(v)!!.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()) }
        val n = node(tag).fetchSemanticsNode(); val at = n.positionOnScreen // its window is not home's: screen, not window, coordinates
        val l = at.x; val t = at.y; val r = at.x + n.size.width; val b = at.y + n.size.height
        val one = 1 * dp
        assertTrue("$tag fills the screen (${n.size} of ${w}x$h): a card is wanted", n.size.width < w - one || n.size.height < h - one)
        assertEquals("$tag centred (left $l, right margin ${w - r})", l, w - r, 2 * dp)
        assertTrue("$tag at ($l, $t, $r, $b) is under the bars ($safe, ${w}x$h)",
            l >= safe.left - one && t >= safe.top - one && r <= w - safe.right + one && b <= h - safe.bottom + one)
    }

    // a dialog closes by the system's back (a dialog's window takes it, not home's dispatcher); a first back may only drop the keyboard
    private fun closeCard(tag: String) {
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        for (i in 1..3) { if (!there(tag)) break; d.pressBack(); runCatching { rule.waitUntil(1000) { !there(tag) } }; rule.waitForIdle() }
        assertTrue("$tag still open after three backs", !there(tag))
    }

    private fun plainBack() { scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }; rule.waitForIdle(); Thread.sleep(400) }
    private fun shot(name: String) { androidx.test.uiautomator.UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("$name.png")) }

    // every page in turn, each closed the way `close` does; `seen` names their pictures
    private fun all(seen: String, close: () -> Unit) {
        fun see(tag: String, centred: Boolean = true, name: String = tag, list: Boolean = true) { rule.waitUntil(5000) { there(tag) }; rule.waitForIdle(); Thread.sleep(300); shot("pages-$seen-$name"); check(tag, centred); if (list) reach(tag) }
        fun page(tag: String, centred: Boolean = true) { see(tag, centred); close() }
        fun dialog(tag: String) { rule.waitUntil(5000) { there(tag) }; rule.waitForIdle(); Thread.sleep(300); shot("pages-$seen-$tag"); card(tag); closeCard(tag) }
        menu("Home settings"); page("settings")
        // Home settings' own pages: each opens over the settings, the first close goes back to them, the second home
        val subs = listOf("app-pages", "hidden-apps", "uninstall-apps", "sync-row") + if (DrawerSort.canUsage(ctx)) listOf("screen-time") else emptyList() // without usage access it opens the system's screen
        for (row in subs) {
            menu("Home settings"); rule.waitUntil(5000) { there("settings") }
            node("settings").performScrollToNode(hasTestTag(row)); node(row).performClick(); rule.waitForIdle()
            see("settings", name = "settings-$row"); close(); close()
        }
        menu("Looks"); page("looks")
        menu("Wallpaper"); page("wallpaper")
        menu("Widgets"); page("widgets")
        // the club and each of its tabs (a tab still waiting for the laptop's sync shows a line, not a list)
        menu("Café club"); see("club")
        // the profile's three totals: cards of one height, their numbers on one line, whatever size each shrank to
        if (there("total-Beans")) {
            val totals = listOf("Beans", "Tins", "Opened").map { node("total-$it").fetchSemanticsNode().boundsInWindow }
            if (totals.map { it.top }.distinct().size > 1 || totals.map { it.height }.distinct().size > 1) problems += "club: the totals stand at different heights: $totals"
        }
        listOf("collection", "achievements", "tins", "gear", "quests", "sets", "post", "back-room", "themes").forEachIndexed { i, name ->
            node("club-tab-${i + 1}").performScrollTo().performClick(); rule.waitForIdle(); see("club", name = "club-$name")
        }
        // the coffee game, from the profile, where the café has a counter
        node("club-tab-0").performScrollTo().performClick(); rule.waitForIdle()
        if (there("club-profile") && runCatching { node("club-profile").performScrollToNode(hasTestTag("serve-counter")) }.isSuccess) {
            node("serve-counter").performClick(); rule.waitUntil(15000) { there("ticket") }; see("counter", name = "counter", list = false) // no page list: only its ticket scrolls, inside its card
            for (i in 0..4) { node("step-$i").assertIsDisplayed().performClick(); rule.waitUntil(5000) { there("station-$i") }; // the steps stay in sight under the longest ticket
                 see("counter", name = "counter-station-$i", list = false)
                // the cup is the game: under the longest ticket and the tallest station it keeps a readable size
                val cup = rule.onAllNodes(hasTestTag("cup-room") or hasTestTag("cup"), true).fetchSemanticsNodes().maxOf { it.size.height } / dp // the room, or the drawing filling it
                if (cup < 160f) problems += "counter, station $i: the cup is ${cup.toInt()} dp tall, under 160"
                // the five step names at one size, the one the longest needs
                val sizes = (0..4).map { k -> rule.onAllNodes(hasAnyAncestor(hasTestTag("step-$k")) or hasTestTag("step-$k"), true).fetchSemanticsNodes()
                    .firstNotNullOfOrNull { n -> n.config.getOrElseNullable(SemanticsActions.GetTextLayoutResult) { null }?.action?.let { a -> mutableListOf<androidx.compose.ui.text.TextLayoutResult>().also { a(it) }.firstOrNull()?.layoutInput?.style?.fontSize } } }
                if (sizes.distinct().size > 1) problems += "counter: the step names at different sizes $sizes"
            }
            close()
        }
        close()
        menu("The cat's place"); page("cat-place", centred = false) // a room: its signs sit top left on purpose
        menu("More", "Today"); page("today")
        menu("More", "House guide"); page("guide")
        // the cards in their own windows: centred, inside the safe area, never full-screen
        menu("More", "Napkin"); dialog("napkin")
        menu("More", "Order pad"); dialog("pad")
        menu("More", "To-dos"); dialog("spike-list")
        // Clean up, from the control centre's storage jar (the centre itself is a card in its own window)
        menu("More", "Control centre"); rule.waitUntil(5000) { there("centre") }; rule.waitForIdle(); Thread.sleep(300); shot("pages-$seen-centre"); card("centre")
        // its volume sliders start at one line, whatever their labels' lengths
        val starts = listOf("media", "ring", "alarm").filter { there("volume-$it") }.map { node("volume-$it").fetchSemanticsNode().positionOnScreen.x }
        if (starts.distinct().size > 1) problems += "centre: the volume sliders start at $starts"
        rule.waitUntil(5000) { there("gauge-storage") }; node("gauge-storage").performClick(); page("clean-up")
        assertTrue("pages that don't fit (${problems.size}):\n" + problems.joinToString("\n"), problems.isEmpty())
    }

    // a back swipe shrinks the page as it goes: the next page opens whole again
    @Test fun pagesFillTheScreenCentred() = all("swiped", ::swipeBack)

    // each page on its own merits, after a plain back that shrinks nothing
    @Test fun pagesOpenedFreshFillTheScreenCentred() = all("fresh", ::plainBack)

    // the same at a large font (1.3), set and put back as the other large-font tests do (PensCentreTest); home opens again at it
    @Test fun pagesAtALargeFontFillTheScreenCentred() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val font = sh("settings get system font_scale").trim()
        try {
            // home closed first, the font applied, home anew: changed under home, the system relaunches it, lost to the scenario
            scenario.close(); Settled.font(InstrumentationRegistry.getArguments().getString("font", "1.3")) // the largest is 2.0
            launch()
            all("large", ::plainBack)
        } finally {
            scenario.close(); Settled.font(font.takeIf { it.toFloatOrNull() != null } ?: "1.0"); launch() // stop() closes it again
        }
    }
}
