package dev.crema.launcher

import android.app.LocaleManager
import android.content.Context
import android.os.LocaleList
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// crema in German (Settings → Apps → crema → Language, as Android's per-app language sets it): home's menu and Home
// settings speak German where words.xml has the word (Words.kt)
class GermanTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val locales = ctx.getSystemService(LocaleManager::class.java)
    private var scenario: ActivityScenario<HomeActivity>? = null

    @After fun stop() { scenario?.close(); InstrumentationRegistry.getInstrumentation().runOnMainSync { locales.applicationLocales = LocaleList.getEmptyLocaleList() } }

    @Test fun homeSpeaksGerman() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        InstrumentationRegistry.getInstrumentation().runOnMainSync { locales.applicationLocales = LocaleList.forLanguageTags("de") }
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().size == 1 }
        rule.onNodeWithTag("home", true).performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(5000) { rule.onAllNodesWithText("Hintergrund").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Startbildschirm-Einstellungen").performClick()
        rule.waitUntil(5000) { rule.onAllNodesWithText("App-Raster", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        rule.onAllNodesWithText("App grid", useUnmergedTree = true).assertCountEquals(0)
    }
}
