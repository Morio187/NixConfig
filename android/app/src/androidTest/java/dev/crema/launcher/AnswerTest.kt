package dev.crema.launcher

import android.content.ClipboardManager
import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import androidx.compose.ui.semantics.SemanticsProperties
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// The drawer's search answers a sum or a measure itself, and a tap copies the answer
class AnswerTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val clip = ctx.getSystemService(ClipboardManager::class.java)
    private lateinit var scenario: ActivityScenario<HomeActivity>

    // the drawer's own folders, kept and put back: on a real phone they are the user's
    private var keptFolders: String? = null
    @Before fun start() {
        keptFolders = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("drawerFolders", null)
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("drawerFolders").putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { clip.clearPrimaryClip(); scenario.close()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().apply { keptFolders?.let { putString("drawerFolders", it) } ?: remove("drawerFolders") }.commit()
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)

    @Test fun drawerSearchAnswersAndCopies() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput("(2+4)*6"); rule.waitForIdle()
        rule.onNodeWithTag("answer").assertTextContains("36")
        val top = { t: String -> node(t).fetchSemanticsNode().boundsInRoot.top }
        assertTrue("the answer is above the web", top("answer") < top("web"))
        node("answer").performClick()
        rule.waitUntil(3000) { clip.primaryClip?.getItemAt(0)?.text?.toString() == "36" }
        // an app's name is not a sum
        node("drawer-search").performTextReplacement("settings"); rule.waitForIdle()
        node("answer").assertDoesNotExist()
        node("web").assertExists()
    }

    // a search starts at its top, its apps, even when the drawer was scrolled down: the grid kept following its old first
    // app, and the hits before it sat out of view above (the user, 2026-12-25)
    @Test fun aSearchStartsAtItsApps() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        repeat(3) { node("drawer-grid").performTouchInput { swipeUp(startY = bottom * 0.9f, endY = top + height * 0.4f, durationMillis = 300) }; rule.waitForIdle() }
        val gridTop = node("drawer-grid").fetchSemanticsNode().boundsInRoot.top
        fun firstShown() = rule.onAllNodes(hasAnyAncestor(hasTestTag("drawer-grid")) and SemanticsMatcher.keyIsDefined(SemanticsProperties.Text), true).fetchSemanticsNodes()
            .filter { it.boundsInRoot.top >= gridTop }.minWith(compareBy({ it.positionInRoot.y }, { it.positionInRoot.x })).config[SemanticsProperties.Text].joinToString()
        fun scrolled() = node("drawer-grid").fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].value()
        assertTrue("the drawer is scrolled down first", scrolled() > 0f)
        // a letter of the app now at the top: the search still holds that app, with others before it
        val k = firstShown().lowercase()
        val before = ctx.getSystemService(android.content.pm.LauncherApps::class.java).profiles.flatMap { ctx.getSystemService(android.content.pm.LauncherApps::class.java).getActivityList(null, it) }
            .map { it.label.toString().lowercase() }.filter { it < k }
        val c = k.filter { it.isLetter() }.maxBy { ch -> before.count { ch in it } }
        assertTrue("apps before '$k' share '$c'", before.count { c in it } >= 6)
        node("drawer-search").performTextInput(c.toString()); rule.waitForIdle()
        assertEquals("the search starts at its top (its apps)", 0f, scrolled())
    }

    // a row whose page the phone doesn't have would do nothing on a tap
    @Test fun everySettingsRowHasItsPage() {
        val none = Search.pages.filter { ctx.packageManager.resolveActivity(android.content.Intent(it.third), 0) == null }.map { it.first }
        assertTrue("no page for $none", none.isEmpty())
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput("bluetooth"); rule.waitForIdle()
        node("setting-Bluetooth").performClick()
        val ui = androidx.test.uiautomator.UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        assertTrue("Settings opened", ui.wait(androidx.test.uiautomator.Until.hasObject(androidx.test.uiautomator.By.pkg("com.android.settings")), 8000))
        ui.pressHome()
    }

    @Test fun theQuickSettingsTileOpensTheLooks() {
        val ui = androidx.test.uiautomator.UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()); val tile = "dev.crema.launcher/dev.crema.launcher.CremaTile"
        ui.executeShellCommand("cmd statusbar add-tile $tile")
        try {
            ui.executeShellCommand("cmd statusbar expand-settings"); Thread.sleep(2500) // the tile is bound while the shade is open
            ui.executeShellCommand("cmd statusbar click-tile $tile")
            rule.waitUntil(8000) { rule.onAllNodesWithTag("looks", true).fetchSemanticsNodes().isNotEmpty() }
        } finally { ui.executeShellCommand("cmd statusbar collapse"); ui.executeShellCommand("cmd statusbar remove-tile $tile") }
    }

    // on the phone, not in the JVM tests: the JDK they run on has no Character.isEmojiPresentation
    @Test fun emojiAreFoundByNameAndCopied() {
        assertTrue(Search.emoji("emoji cat")[0].second.startsWith("cat"))
        assertTrue(Search.emoji("Emoji hot bev").single().first == "\u2615")
        assertTrue(Search.emoji("cat").isEmpty() && Search.emoji("emoji ").isEmpty())
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput("emoji hot bev"); rule.waitForIdle()
        node("emoji-hot beverage").performClick()
        rule.waitUntil(3000) { clip.primaryClip?.getItemAt(0)?.text?.toString() == "\u2615" }
    }

    @Test fun theSearchOpensTheWallpapers() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput("wallp"); rule.waitForIdle()
        node("search-wall").performClick()
        rule.waitUntil(5000) { rule.onAllNodesWithTag("wallpaper", true).fetchSemanticsNodes().isNotEmpty() }
    }

    // files by name, newest first, a picture with its thumbnail; without All files access a row to allow it. Two made-up
    // files of crema's own in Download, removed again; the access is the tests' switch (CleanUp.testRoot), not the phone's
    @Test fun theSearchFindsFilesByName() {
        val stem = "crema-taste-" + System.nanoTime() % 100000
        val r = ctx.contentResolver; val col = android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI
        fun put(name: String, mime: String, write: (java.io.OutputStream) -> Unit) = r.insert(col, android.content.ContentValues().apply {
            put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name); put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime)
            put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, "Download/")
        })!!.also { u -> r.openOutputStream(u)!!.use(write) }
        val made = listOf(put("$stem-notes.txt", "text/plain") { it.write("a note".toByteArray()) },
            put("$stem-photo.png", "image/png") { android.graphics.Bitmap.createBitmap(64, 64, android.graphics.Bitmap.Config.ARGB_8888).apply { eraseColor(0xff8a5a3c.toInt()) }.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) })
        try {
            node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
            rule.waitForIdle()
            if (!android.os.Environment.isExternalStorageManager()) {
                node("drawer-search").performTextInput(stem); rule.waitForIdle()
                rule.waitUntil(3000) { rule.onAllNodesWithTag("ask-files", true).fetchSemanticsNodes().isNotEmpty() }
                node("file-0").assertDoesNotExist()
                node("drawer-search").performTextClearance(); rule.waitForIdle()
            }
            CleanUp.testRoot = ctx.cacheDir
            node("drawer-search").performTextInput(stem); rule.waitForIdle()
            rule.waitUntil(5000) { rule.onAllNodesWithTag("file-1", true).fetchSemanticsNodes().isNotEmpty() }
            for (n in listOf("$stem-photo.png", "$stem-notes.txt")) assertTrue(n, rule.onAllNodesWithText(n, useUnmergedTree = true).fetchSemanticsNodes().size == 1)
            assertTrue("each under its folder", rule.onAllNodesWithText("Download", useUnmergedTree = true).fetchSemanticsNodes().size >= 2); node("ask-files").assertDoesNotExist()
            val top = { t: String -> node(t).fetchSemanticsNode().boundsInRoot.top }
            assertTrue("files above the web", top("file-1") < top("web"))
            Thread.sleep(800)
            InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { b ->
                java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "search-files.png").outputStream().use { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) } }
        } finally { CleanUp.testRoot = null; for (u in made) r.delete(u, null, null) }
    }

    // a currency: the ECB's whole day's table is fetched once, by its fixed address (nothing typed goes with it), then
    // answers from the kept table; the services' answers are the test's own (fetchForTests)
    private val ecb = """<gesmes:Envelope><Cube><Cube time='2026-12-24'><Cube currency='USD' rate='1.2500'/><Cube currency='GBP' rate='0.8000'/></Cube></Cube></gesmes:Envelope>"""
    private fun freshRates() { java.io.File(ctx.filesDir, "ecb-rates.xml").delete(); Rates.table.value = null; Rates.triedAt = 0L }
    private var open = false
    private fun ask(q: String) {
        if (!open) { node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }; rule.waitForIdle(); open = true }
        node("drawer-search").performTextReplacement(q); rule.waitForIdle()
    }
    @Test fun aCurrencyIsConvertedFromTheDaysTable() {
        freshRates()
        val asked = java.util.Collections.synchronizedList(mutableListOf<String>())
        fetchForTests = { url -> asked.add(url); if (url == Rates.URL) ecb else throw java.io.IOException("not this one") }
        try {
            ask("20 usd in eur")
            rule.waitUntil(5000) { runCatching { rule.onNodeWithTag("answer").assertTextContains("16", substring = true) }.isSuccess }
            rule.onNodeWithTag("answer").assertTextContains("16.00 EUR", substring = true).assertTextContains("ECB rates of", substring = true)
            ask("20 $ in €"); rule.waitUntil(3000) { runCatching { rule.onNodeWithTag("answer").assertTextContains("16.00 EUR", substring = true) }.isSuccess }
            ask("25 dollar in pound"); rule.waitUntil(3000) { runCatching { rule.onNodeWithTag("answer").assertTextContains("16.00 GBP", substring = true) }.isSuccess }
            assertEquals("one fetch, of the table alone", listOf(Rates.URL), asked.toList())
            node("answer").performClick()
            rule.waitUntil(3000) { clip.primaryClip?.getItemAt(0)?.text?.toString() == "16.00 GBP" }
        } finally { fetchForTests = null; freshRates() }
    }
    @Test fun withoutTheNetworkTheKeptTableAnswersOrItSaysSo() {
        freshRates()
        fetchForTests = { throw java.io.IOException("no network") }
        try {
            ask("20 usd in eur")
            rule.waitUntil(5000) { runCatching { rule.onNodeWithTag("answer").assertTextContains("No exchange rates yet", substring = true) }.isSuccess }
            // a table kept from two days ago answers offline, with its date
            freshRates()
            java.io.File(ctx.filesDir, "ecb-rates.xml").apply { writeText(ecb); setLastModified(System.currentTimeMillis() - 2 * 24 * 3600_000L) }
            Rates.load(ctx)
            ask("20 usd in euro")
            rule.waitUntil(5000) { runCatching { rule.onNodeWithTag("answer").assertTextContains("16.00 EUR", substring = true) }.isSuccess }
            rule.onNodeWithTag("answer").assertTextContains("2026", substring = true)
        } finally { fetchForTests = null; freshRates() }
    }
}
