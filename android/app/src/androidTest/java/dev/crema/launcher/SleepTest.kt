package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// Double tap to sleep (Sleep.kt): off by default, a double tap on home's empty area does nothing; turned on, the row
// sends the user to the system's accessibility page for crema's service; with the service on, a double tap locks
class SleepTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    // a test's UiAutomation turns other accessibility services off while connected unless asked not to: crema's would never bind
    private val keep = android.app.UiAutomation.FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES
    init { androidx.test.uiautomator.Configurator.getInstance().uiAutomationFlags = keep }
    private val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private var servicesBefore = ""
    private var pagesBefore: String? = null
    private val me get() = android.content.ComponentName(ctx, SleepService::class.java).flattenToString()
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().getUiAutomation(keep).executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun awake() = ctx.getSystemService(android.os.PowerManager::class.java).isInteractive

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        servicesBefore = sh("settings get secure enabled_accessibility_services").trim().takeIf { it != "null" }.orEmpty()
        services(servicesBefore.split(":").filter { it.isNotEmpty() && it != me }) // starts with the service off
        HomePrefs.sleep(ctx, false)
        pagesBefore = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("pages", null)
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("pages", "[[]]").putBoolean("addNew", false) // empty home under the long press: an earlier test's pages or new apps would take it
            .putStringSet("known", ctx.getSystemService(android.content.pm.LauncherApps::class.java).let { la ->
                la.profiles.flatMap { la.getActivityList(null, it) } }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }.toSet()).commit()
        appPagesState.value = null
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() {
        scenario.close()
        HomePrefs.sleep(ctx, false)
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("addNew").putString("pages", pagesBefore).commit()
        appPagesState.value = null
        services(servicesBefore.split(":").filter { it.isNotEmpty() })
        if (!awake()) { sh("input keyevent KEYCODE_WAKEUP"); sh("wm dismiss-keyguard") }
    }
    private fun services(l: List<String>) {
        if (l.isEmpty()) sh("settings delete secure enabled_accessibility_services") else sh("settings put secure enabled_accessibility_services ${l.joinToString(":")}")
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    // the empty spot InteractionTest's home menu is opened from
    private fun doubleTapHome() { node("home").performTouchInput { doubleClick(Offset(width / 2f, height * 0.42f)) }; rule.waitForIdle() }

    @Test fun offByDefaultADoubleTapLeavesTheScreenOn() {
        assertFalse(HomePrefs.sleeps(ctx))
        services(listOf(me)) // even with the service on: the option is what decides
        rule.waitUntil(5000) { SleepService.on(ctx) }
        doubleTapHome()
        Thread.sleep(1500)
        assertTrue(awake())
    }

    @Test fun turningItOnWithoutTheServiceOpensItsAccessibilityPage() {
        node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(3000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Home settings").performClick(); rule.waitForIdle()
        node("settings").performScrollToNode(hasTestTag("sleep")) // a lazy list: at a large font the row is not composed until scrolled to
        node("sleep").performClick()
        assertTrue("the system's settings opened", dev.wait(Until.hasObject(By.pkg("com.android.settings")), 5000))
        assertTrue(HomePrefs.sleeps(ctx))
        dev.pressBack()
        rule.waitUntil(5000) { rule.onAllNodesWithText("Needs crema's accessibility service", substring = true, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
    }

    @Test fun withTheServiceOnADoubleTapLocks() {
        HomePrefs.sleep(ctx, true)
        services(listOf(me))
        rule.waitUntil(5000) { SleepService.on(ctx) }
        Thread.sleep(500) // bound a moment after it shows as enabled
        rule.waitForIdle()
        doubleTapHome()
        rule.waitUntil(5000) { !awake() }
    }
}
