package dev.crema.launcher

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// The Licences row at the end of Home settings opens a licence (apart from TasteSpoonTest: under its queueing dispatcher the
// settings page only came to rest at full minutes, 215 s in place of 3)
class LicencesTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(240)
    private fun count(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size

    @Test fun theLicencesRowOpensALicenceText() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(10000) { count("glance-clock") == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            rule.waitUntil(8000) { count("settings") == 1 }
            rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("licences"))
            rule.onNodeWithTag("licences").performClick()
            rule.waitUntil(5000) { count("licence-0") == 1 }
            rule.onNodeWithText("Tesseract", useUnmergedTree = true).performClick()
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("licence-text") and hasText("Apache License", substring = true), true).fetchSemanticsNodes().isNotEmpty() }
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
            rule.waitUntil(5000) { count("licence-0") == 1 && count("licence-text") == 0 }
        }
    }
}
