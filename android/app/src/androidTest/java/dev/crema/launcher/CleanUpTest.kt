package dev.crema.launcher

import android.content.Context
import android.text.format.Formatter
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
import org.junit.rules.Timeout
import java.io.File

// Clean up, from the drawer's search, on a made-up tree in crema's own folder (CleanUp.testRoot): never the user's files.
// Nothing comes ticked; a tick shows the count and the size; a sort files a test file and its undo puts it back
class CleanUpTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val root = File(ctx.getExternalFilesDir(null), "clean-test")
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        root.deleteRecursively()
        File(root, "Download").mkdirs()
        File(root, "Download/report.pdf").writeText("a made-up report")
        File(root, "Download/old.apk").writeBytes(ByteArray(2048))
        File(root, "Leftover/Empty").mkdirs()
        CleanUp.testRoot = root
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", InstrumentationRegistry.getArguments().getString("look", ""))
            .putBoolean("wallFollows", false).putBoolean("systemColors", false).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().size == 1 }
    }
    @After fun stop() { scenario.close(); CleanUp.testRoot = null; root.deleteRecursively() }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun shown(tag: String): SemanticsNodeInteraction {
        rule.onNodeWithTag("clean-up").performScrollToNode(hasTestTag(tag))
        return node(tag)
    }

    @Test fun nothingComesTickedATickCountsAndASortGoesBack() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput("clean up"); rule.waitForIdle()
        node("search-clean").performClick()
        rule.waitUntil(10000) { rule.onAllNodesWithTag("clean-up").fetchSemanticsNodes().isNotEmpty() }
        node("clean-free").assertExists()
        rule.waitUntil(15000) { rule.onAllNodesWithTag("sort-folder-Download", true).fetchSemanticsNodes().isNotEmpty() }

        // nothing is ticked by itself
        shown("sort-tick-Download").assertIsOff()
        shown("clean-item-Leftover"); node("clean-tick-Leftover").assertIsOff()
        shown("clean-item-Download/old.apk"); node("clean-tick-Download/old.apk").assertIsOff()
        shown("clean-go"); rule.onNodeWithTag("clean-go").assertTextContains("Tick what can go")

        // one ticked: how many and how much
        node("clean-tick-Download/old.apk").performClick()
        rule.onNodeWithTag("clean-go").assertTextContains("Move 1 to the trash · ${Formatter.formatShortFileSize(ctx, 2048)}")
        node("clean-tick-Download/old.apk").performClick()
        rule.onNodeWithTag("clean-go").assertTextContains("Tick what can go")
        assertTrue(File(root, "Download/old.apk").exists())

        // the Download folder sorted, on the second tap
        shown("sort-tick-Download").performClick()
        shown("sort-go"); rule.onNodeWithTag("sort-go").assertTextContains("Sort 2 files", substring = true).performClick()
        rule.onNodeWithTag("sort-go").assertTextContains("Tap again", substring = true).performClick()
        rule.waitUntil(10000) { File(root, "Documents/report.pdf").exists() && File(root, "Download/Installers/old.apk").exists() }
        assertFalse(File(root, "Download/report.pdf").exists())
        assertTrue(File(root, "Download/Installers/old.apk").exists())

        // and put back where it was
        rule.waitUntil(10000) { runCatching { shown("sort-undo-0") }.isSuccess && rule.onAllNodesWithTag("sort-undo-0", true).fetchSemanticsNodes().isNotEmpty() }
        node("sort-undo-0").performClick()
        // the undo moves its files back one by one off the main thread: wait for its end, both back, not its first file
        rule.waitUntil(10000) { File(root, "Download/report.pdf").exists() && File(root, "Download/old.apk").exists() }
        assertFalse(File(root, "Documents/report.pdf").exists())
        assertTrue(File(root, "Download/old.apk").exists())
    }

    // a folder untouched for long: why in months and its first names; ticked and confirmed it goes to crema's trash, and
    // comes back from there. Hidden folders and Android/ are never listed, nor anything in them (all made up here)
    @Test fun anUnusedFolderSaysWhyShowsItsNamesAndComesBack() {
        val old = System.currentTimeMillis() - 430 * 86_400_000L // 14 months
        fun made(dir: String, vararg names: String) = File(root, dir).also { d -> d.mkdirs(); for (n in names) File(d, n).apply { writeText(n); setLastModified(old) }; d.setLastModified(old) }
        val trip = made("Trip 2024", "b.jpg", "a.jpg", "c.jpg", "d.jpg", ".thumbs")
        made(".hidden old", "x.txt"); made("Android/data/made.up", "x.txt"); File(root, "Android/data").setLastModified(old); File(root, "Android").setLastModified(old)
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput("clean up"); rule.waitForIdle()
        node("search-clean").performClick()
        rule.waitUntil(10000) { rule.onAllNodesWithTag("clean-up").fetchSemanticsNodes().isNotEmpty() }
        assertTrue("made old", trip.lastModified() <= old + 1000 && File(trip, "a.jpg").lastModified() <= old + 1000)
        rule.waitUntil(15000) { rule.onAllNodesWithTag("sort-folder-Download", true).fetchSemanticsNodes().isNotEmpty() } // the scan is done
        shown("clean-item-Trip 2024")
        val row = hasAnyAncestor(hasTestTag("clean-item-Trip 2024"))
        assertTrue(rule.onAllNodes(row and hasText("Untouched for 14 months", substring = true), true).fetchSemanticsNodes().isNotEmpty())
        assertTrue(rule.onAllNodes(row and hasText("a.jpg, b.jpg, c.jpg…", substring = true), true).fetchSemanticsNodes().isNotEmpty())
        for (never in listOf(".hidden old", "Android", "Android/data", "Android/data/made.up"))
            assertTrue(never, rule.onAllNodesWithTag("clean-item-$never", true).fetchSemanticsNodes().isEmpty())
        // not ticked by itself; ticked, it goes only on the second tap
        node("clean-tick-Trip 2024").assertIsOff().performClick()
        shown("clean-go"); rule.onNodeWithTag("clean-go").performClick()
        assertTrue(trip.exists())
        rule.onNodeWithTag("clean-go").assertTextContains("Tap again", substring = true).performClick()
        rule.waitUntil(10000) { !trip.exists() }
        assertTrue(File(root, ".hidden old/x.txt").exists() && File(root, "Android/data/made.up/x.txt").exists())
        // and back from crema's trash, whole
        rule.waitUntil(10000) { runCatching { shown("trash-restore") }.isSuccess } // the trash's rows, at the page's foot
        val at = rule.onAllNodes(SemanticsMatcher("trash tick") { n -> n.config.getOrElseNullable(androidx.compose.ui.semantics.SemanticsProperties.TestTag) { null }?.startsWith("trash-tick-") == true }, true).fetchSemanticsNodes().single()
            .config[androidx.compose.ui.semantics.SemanticsProperties.TestTag]
        shown(at); node(at).performClick()
        shown("trash-restore"); node("trash-restore").performClick(); node("trash-restore").performClick()
        rule.waitUntil(10000) { File(trip, "d.jpg").exists() && File(trip, ".thumbs").exists() }
        assertTrue(listOf("a.jpg", "b.jpg", "c.jpg").all { File(trip, it).readText() == it })
    }
}
