package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import java.io.File

// the looks picker's search, stars and "Surprise me"
class LookPickerTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val before = prefs.getString("look", null)
    private val last = Looks.all(ctx).last()

    @Before fun clear() { prefs.edit().remove("starLooks").commit() }
    @After fun back() { prefs.edit().remove("starLooks").putString("look", before).commit() }

    private fun open(body: () -> Unit) = ActivityScenario.launch<HomeActivity>(android.content.Intent(ctx, HomeActivity::class.java).putExtra("looks", true)).use {
        rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("look-search"), true).fetchSemanticsNodes().size == 1 }
        body()
    }

    @Test fun searchFindsOneLookAndSaysWhenThereIsNone() = open {
        rule.onNodeWithTag("look-search").performTextInput(last.name.uppercase())
        rule.onNodeWithTag("star-${last.id}").assertExists()
        rule.onNodeWithTag("star-${Looks.all(ctx).first().id}").assertDoesNotExist()
        rule.onNodeWithTag("look-search").performTextReplacement("zzzz")
        rule.onNodeWithText("No looks match").assertExists()
        rule.onNodeWithTag("look-random").assertIsNotEnabled()
    }

    @Test fun aStarredLookComesFirstNextTime() {
        open {
            rule.onNodeWithTag("looks").performScrollToNode(hasTestTag("star-${last.id}"))
            rule.onNodeWithTag("star-${last.id}").assertIsOff().performClick().assertIsOn()
        }
        assertEquals(setOf(last.id), prefs.getStringSet("starLooks", null))
        open {
            val first = Looks.all(ctx).first().id
            assertTrue(rule.onNodeWithTag("star-${last.id}").assertIsOn().getBoundsInRoot().top < rule.onNodeWithTag("star-$first").getBoundsInRoot().top)
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(File(ctx.filesDir, "shots/looks.png").apply { parentFile!!.mkdirs() })
        }
    }

    @Test fun surpriseMePicksAnotherLook() {
        val worn = Looks.byId(ctx, before ?: "").id
        open {
            rule.onNodeWithTag("look-random").performClick()
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("looks"), true).fetchSemanticsNodes().isEmpty() }
        }
        assertNotEquals(worn, prefs.getString("look", null))
    }

    @Test fun onlyLooksUnlockedOnTheLaptopCanBeWorn() {
        val doc = File(ctx.filesDir, "sync-doc.json"); val was = if (doc.exists()) doc.readText() else null
        val (worn, mine, shut) = listOf("", "matcha", "renowned") // renowned: not sold in the club, so the laptop alone opens it
        fun put(id: String) = prefs.edit().putString("look", id).commit()
        try {
            doc.writeText("""{"fields":{"club.json:themes":{"v":["$mine"],"t":1,"d":"laptop"}},"counters":{}}""")
            put(worn)
            open {
                rule.onNodeWithTag("looks").performScrollToNode(hasTestTag("look-$shut"))
                rule.onNodeWithTag("look-$shut").assertIsNotEnabled().assertTextContains("Unlock it on the laptop", substring = true).performClick()
                rule.waitForIdle()
                UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(File(ctx.filesDir, "shots/looks-shut.png").apply { parentFile!!.mkdirs() })
                assertEquals(worn, prefs.getString("look", null))
                rule.onNodeWithTag("looks").performScrollToNode(hasTestTag("look-random"))
                rule.onNodeWithTag("look-random").performClick() // the only other one that is open
                rule.waitUntil(8000) { prefs.getString("look", null) == mine }
            }
            // the house look is always open; with no club synced, all are
            assertTrue(Looks.locked(Sync.looks(ctx), shut)); assertTrue(!Looks.locked(Sync.looks(ctx), ""))
            doc.delete()
            assertTrue(!Looks.locked(Sync.looks(ctx), shut))
        } finally { if (was == null) doc.delete() else doc.writeText(was) }
    }
}
