package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherApps
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// a folder of more than 16 apps opens in pages, 4 × 4, with dots, as the Pixel's (Folder.kt)
class FolderPagesTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val pinsBefore = prefs.getString("pins", null)
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val keys = ctx.getSystemService(LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
        .map { it.componentName.flattenToString() + "#" + it.user.hashCode() }

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).remove("hidden").putBoolean("rotate", false)
            .putString("pins", Folder("Many", keys.take(20)).entry()).commit()
    }
    @After fun stop() { scenario.close(); prefs.edit().putString("pins", pinsBefore).commit() }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)

    @Test fun aBigFolderOpensInPages() {
        org.junit.Assume.assumeTrue("needs 17 apps", keys.size >= 17)
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodesWithTag("folder-tile", true).fetchSemanticsNodes().isNotEmpty() }
        // an earlier test in the same run can leave a folder on a later page: this one is page one's, composed first
        rule.onAllNodesWithTag("folder-tile", true).onFirst().performClick()
        rule.waitUntil(3000) { rule.onAllNodesWithTag("folder-dots", true).fetchSemanticsNodes().isNotEmpty() }
        fun tilesOn(pg: Int) = rule.onAllNodes(hasAnyAncestor(hasTestTag("folder-page-$pg")) and hasTestTag("folder-page-$pg").not() and
            SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsActions.OnLongClick), true).fetchSemanticsNodes().size
        assertEquals(16, tilesOn(0))
        node("folder").performTouchInput { swipeLeft() }
        rule.waitForIdle()
        assertEquals(minOf(keys.size, 20) - 16, tilesOn(1))
    }
}
