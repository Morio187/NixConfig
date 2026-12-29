package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherApps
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
import org.junit.rules.Timeout

// the drawer's own folders: an app's menu puts it in one, it leaves the list, the search still finds it, the folder opens
// as home's; taking it out or deleting the folder brings it back, and the app stays installed throughout
class DrawerFolderTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val prefs get() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private var old: String? = null

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        old = prefs.getString("drawerFolders", null)
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).remove("hidden").remove("blends").remove("drawerFolders").commit()
        DrawerSort.set(ctx, "name")
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { scenario.close(); prefs.edit().apply { if (old == null) remove("drawerFolders") else putString("drawerFolders", old) }.commit() }

    private val mine get() = ctx.getSystemService(LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
    private fun key(a: android.content.pm.LauncherActivityInfo) = a.componentName.flattenToString() + "#" + a.user.hashCode()
    private fun count(m: SemanticsMatcher) = rule.onAllNodes(m, true).fetchSemanticsNodes().size
    private fun menu(on: SemanticsMatcher, item: String) {
        rule.onAllNodes(on, true)[0].performTouchInput { longClick() }
        rule.waitUntil(5000) { rule.onAllNodesWithText(item).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText(item).performClick()
        rule.waitForIdle()
    }

    @Test fun aFolderInTheDrawerKeepsItsApps() {
        rule.onNodeWithTag("home", true).performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitUntil(5000) { count(hasTestTag("drawer-grid")) > 0 }
        val app = mine.minBy { it.label.toString().lowercase() }; val name = app.label.toString()
        val inGrid = hasText(name) and hasAnyAncestor(hasTestTag("drawer-grid")) and !hasAnyAncestor(hasTestTag("folder-tile"))
        menu(inGrid, "Put in a folder")
        rule.onNodeWithText("New folder").performClick()
        rule.waitUntil(5000) { count(hasTestTag("folder-tile")) == 1 }
        assertEquals(listOf(Folder("", listOf(key(app)))), HomePrefs.drawerFolders(ctx))
        assertEquals(0, count(inGrid)) // out of the list, into the folder
        // the search still finds it
        rule.onNodeWithTag("drawer-search", true).performTextInput(name)
        rule.waitUntil(5000) { count(inGrid) > 0 }
        rule.onNodeWithTag("drawer-search", true).performTextClearance()
        rule.waitUntil(5000) { count(inGrid) == 0 }
        // the folder opens as home's, and its menu takes the app out: back in the list, still installed
        rule.onNodeWithTag("folder-tile", true).performClick()
        rule.waitUntil(5000) { count(hasText(name) and hasAnyAncestor(hasTestTag("folder"))) > 0 }
        menu(hasText(name) and hasAnyAncestor(hasTestTag("folder")), "Take out of folder")
        rule.waitUntil(5000) { count(inGrid) > 0 }
        assertEquals(emptyList<Folder>(), HomePrefs.drawerFolders(ctx))
        // put in again, then the folder deleted: back in the list, still installed
        menu(inGrid, "Put in a folder")
        rule.onNodeWithText("New folder").performClick()
        rule.waitUntil(5000) { count(hasTestTag("folder-tile")) == 1 }
        menu(hasTestTag("folder-tile"), "Remove folder, keep its apps")
        rule.waitUntil(5000) { count(inGrid) > 0 && count(hasTestTag("folder-tile")) == 0 }
        assertTrue(mine.any { key(it) == key(app) })
    }
}
