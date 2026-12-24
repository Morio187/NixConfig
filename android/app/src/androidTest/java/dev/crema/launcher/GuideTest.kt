package dev.crema.launcher

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTouchInput
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.Rule
import org.junit.Test
import java.io.File

// the house guide: opened from home's long-press menu, jumps to an area, finds a feature by what it does, and goes with back
class GuideTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private fun shown(text: String) = rule.onAllNodes(hasText(text)).fetchSemanticsNodes().isNotEmpty()
    private fun up() = rule.onAllNodes(hasTestTag("guide-search")).fetchSemanticsNodes().isNotEmpty()

    @Test fun theGuideFindsAFeature() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            rule.waitUntil(5000) { shown("More") }
            rule.onNodeWithText("More").performClick()
            rule.waitUntil(5000) { shown("House guide") }
            rule.onNodeWithText("House guide").performClick()
            rule.waitUntil(5000) { up() }
            rule.onNodeWithText("Pages").assertIsDisplayed()
            Thread.sleep(700) // the window fades in on the system's clock, not the test's
            d.takeScreenshot(File(ctx.filesDir, "shots/guide.png").apply { parentFile!!.mkdirs() })
            rule.onNodeWithText("Papers").performScrollTo().performClick() // the area's button; its heading isn't composed yet
            rule.waitUntil(5000) { shown("Napkin") }
            rule.onNodeWithTag("guide-search").performTextInput("undone carry") // two words from one feature's text
            rule.waitUntil(5000) { shown("Remove or uninstall") && !shown("Napkin") }
            rule.onNodeWithTag("guide-search").performTextReplacement("qqq")
            rule.waitUntil(5000) { shown("Nothing in the guide matches") }
            // the first back may only put the keyboard away
            repeat(2) { if (up()) { d.pressBack(); rule.mainClock.advanceTimeBy(600); rule.waitForIdle() } }
            rule.waitUntil(5000) { !up() }
        }
    }
}
