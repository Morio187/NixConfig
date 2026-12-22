package dev.crema.launcher

import android.content.ClipboardManager
import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// The drawer's search answers a sum or a measure itself, and a tap copies the answer
class AnswerTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val clip = ctx.getSystemService(ClipboardManager::class.java)
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { clip.clearPrimaryClip(); scenario.close() }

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
}
