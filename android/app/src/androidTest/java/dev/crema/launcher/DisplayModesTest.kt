package dev.crema.launcher

import android.app.LocaleManager
import android.content.Context
import android.content.pm.LauncherApps
import android.os.LocaleList
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// home right to left and sideways: the pages turn the other way and Today comes from the right; sideways (rotation
// allowed) the pages, the dock and the drawer still work. Large text and display size: PagesTest's
// aFullPageKeepsItsLastRowAtALargeDisplaySize; reduced motion: CalmTest
class DisplayModesTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val pagesBefore = prefs.getString("pages", null)
    private val dev get() = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private var scenario: ActivityScenario<HomeActivity>? = null

    @Before fun start() {
        val keys = ctx.getSystemService(LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
            .map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putBoolean("rotate", false).putBoolean("addNew", false)
            .putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(keys.take(1)))).toString()).commit()
        appPagesState.value = null
    }
    @After fun stop() {
        scenario?.close()
        InstrumentationRegistry.getInstrumentation().runOnMainSync { ctx.getSystemService(LocaleManager::class.java).applicationLocales = LocaleList.getEmptyLocaleList() }
        runCatching { dev.setOrientationNatural(); dev.unfreezeRotation() }
        prefs.edit().putString("pages", pagesBefore).putBoolean("rotate", false).remove("addNew").commit(); appPagesState.value = null
    }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun launch() {
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().size == 1 }
        rule.waitForIdle()
    }
    private fun pageShown() = runCatching { node("app-page-0").assertIsDisplayed() }.isSuccess
    private fun todayShown() = rule.onAllNodesWithTag("today", true).fetchSemanticsNodes().isNotEmpty()

    @Test fun rightToLeftTurnsThePagesTheOtherWay() {
        InstrumentationRegistry.getInstrumentation().runOnMainSync { ctx.getSystemService(LocaleManager::class.java).applicationLocales = LocaleList.forLanguageTags("ar") }
        launch()
        node("pager").performTouchInput { swipeRight(startX = left + width * 0.2f, endX = right * 0.85f) } // the next page lies to the left
        rule.waitUntil(3000) { pageShown() }
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitUntil(3000) { !pageShown() }
        assertTrue("back on page 1, Today still shut", !todayShown())
        node("pager").performTouchInput { swipeLeft(startX = right * 0.85f, endX = left + width * 0.1f, durationMillis = 300) } // past page 1, toward the start
        rule.waitUntil(3000) { todayShown() }
    }

    @Test fun sidewaysHomeStillWorks() {
        prefs.edit().putBoolean("rotate", true).commit()
        launch()
        dev.setOrientationLandscape(); dev.waitForIdle()
        rule.waitUntil(5000) { scenario!!.let { s -> var w = false; s.onActivity { w = it.resources.configuration.orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE }; w } }
        rule.waitForIdle()
        node("dock").assertIsDisplayed()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitUntil(3000) { pageShown() }
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.2f, durationMillis = 200) }
        rule.waitUntil(3000) { runCatching { node("drawer-grid").assertIsDisplayed() }.isSuccess }
    }
}
