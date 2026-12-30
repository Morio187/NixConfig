package dev.crema.launcher

import android.app.Activity
import android.app.Instrumentation
import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.PersistableBundle
import android.speech.RecognizerIntent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.SemanticsProperties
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

// Text handed to another app and taken from one (HandOff.kt), only ever on a tap. The other apps are fakes of this test
// APK (its manifest's FakeHandOff), and every start is caught before it leaves crema
class HandOffTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val ctx: Context = ins.targetContext
    private val clip = ctx.getSystemService(ClipboardManager::class.java)
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val caught = java.util.concurrent.CopyOnWriteArrayList<Intent>()
    private val away = setOf(Intent.ACTION_SEND, Intent.ACTION_CHOOSER, Intent.ACTION_TRANSLATE, Intent.ACTION_PROCESS_TEXT, RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
    private val monitor = object : Instrumentation.ActivityMonitor() {
        override fun onStartActivity(i: Intent): Instrumentation.ActivityResult? {
            if (i.action !in away) return null
            caught += i
            return Instrumentation.ActivityResult(Activity.RESULT_OK, Intent().putStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS, arrayListOf("oat milk")))
        }
    }
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val claude = HandOff.claude

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).remove("napkin").remove("spike").remove("recentSearches").commit()
        ins.addMonitor(monitor)
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(8000) { shown("home") }
    }
    @After fun stop() { ins.removeMonitor(monitor); HandOff.claude = claude; clip.clearPrimaryClip(); scenario.close() }

    private fun shown(tag: String) = rule.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun typed(tag: String) = node(tag).fetchSemanticsNode().config[SemanticsProperties.EditableText].text
    private fun drawer() { node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }; rule.waitForIdle() }

    @Test fun aQuestionGoesToTheClaudeAppOnlyOnATap() {
        HandOff.claude = "dev.crema.launcher.test"
        drawer()
        node("drawer-search").performTextInput("ask why is crema brown")
        rule.waitUntil(5000) { shown("ask-barista") }
        assertTrue("nothing leaves while typing: $caught", caught.isEmpty())
        node("ask-barista").performClick()
        rule.waitUntil(5000) { caught.size == 1 }
        val i = caught[0]
        assertEquals(Intent.ACTION_SEND, i.action); assertEquals("dev.crema.launcher.test", i.`package`)
        assertEquals("why is crema brown", i.getStringExtra(Intent.EXTRA_TEXT))
    }

    @Test fun withoutTheClaudeAppTheUserPicksOne() {
        HandOff.claude = "dev.crema.none"
        drawer()
        node("drawer-search").performTextInput("why is crema brown?")
        rule.waitUntil(5000) { shown("ask-barista") }
        node("ask-barista").performClick()
        rule.waitUntil(5000) { caught.size == 1 }
        assertEquals(Intent.ACTION_CHOOSER, caught[0].action)
        assertEquals("why is crema brown?", caught[0].getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)!!.getStringExtra(Intent.EXTRA_TEXT))
    }

    @Test fun wordsGoToATranslatorOnlyOnATap() {
        drawer()
        node("drawer-search").performTextInput("translate good morning")
        rule.waitUntil(5000) { shown("translate") }
        assertTrue("nothing leaves while typing: $caught", caught.isEmpty())
        node("translate").performClick()
        rule.waitUntil(5000) { caught.size == 1 }
        assertTrue("$caught", "good morning" in listOf(caught[0].getStringExtra(Intent.EXTRA_TEXT), caught[0].getStringExtra(Intent.EXTRA_PROCESS_TEXT)))
        node("drawer-search").performTextReplacement("settings"); rule.waitForIdle()
        node("translate").assertDoesNotExist(); node("ask-barista").assertDoesNotExist()
    }

    // the chip comes with something copied and the focus, and types it in; not for a clip marked sensitive
    @Test fun pasteTypesTheClipButNeverOffersASensitiveOne() {
        drawer()
        node("drawer-search").performClick(); rule.waitForIdle()
        rule.runOnUiThread { clip.setPrimaryClip(ClipData.newPlainText("t", "flat white")) }
        rule.waitUntil(5000) { shown("search-paste") }
        rule.runOnUiThread { clip.setPrimaryClip(ClipData.newPlainText("t", "secret").apply { description.extras = PersistableBundle().apply { putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true) } }) }
        rule.waitUntil(5000) { !shown("search-paste") }
        rule.runOnUiThread { clip.setPrimaryClip(ClipData.newPlainText("t", "flat white")) }
        rule.waitUntil(5000) { shown("search-paste") }
        node("search-paste").performClick()
        rule.waitUntil(5000) { typed("drawer-search") == "flat white" }
        node("search-paste").assertDoesNotExist()
    }

    private fun more(name: String, tag: String) {
        rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(5000) { rule.onAllNodesWithText("More").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(5000) { rule.onAllNodesWithText(name).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText(name).performClick()
        rule.waitUntil(5000) { shown(tag) }
    }

    @Test fun spokenWordsLandOnTheNapkin() {
        more("Napkin", "napkin")
        node("napkin").performTextInput("buy"); rule.waitForIdle()
        node("dictate").performClick()
        rule.waitUntil(5000) { typed("napkin") == "buy oat milk" }
        assertEquals("buy oat milk", prefs.getString("napkin", null))
        assertEquals(RecognizerIntent.ACTION_RECOGNIZE_SPEECH, caught.single().action)
    }

    @Test fun spokenWordsWaitInTheNewToDo() {
        more("To-dos", "spike-new")
        node("dictate").performClick()
        rule.waitUntil(5000) { typed("spike-new") == "oat milk" }
        assertEquals("not added before Add", "", prefs.getString("spike", "").orEmpty())
        rule.onNodeWithText("Add").performClick()
        rule.waitUntil(5000) { prefs.getString("spike", "") == "-oat milk" }
    }
}
