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
}
