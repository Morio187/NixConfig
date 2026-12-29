package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// an app opening out of its icon (openFrom) and home's swipes down: the shade, the drawer's search, quick settings (Gestures.kt)
class OpenMotionTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val dev get() = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).remove("swipeDown")
            .putString("pages", "[[]]").putBoolean("addNew", false) // empty home under the long press: an earlier test's pages or new apps would take it
            .putStringSet("known", ctx.getSystemService(android.content.pm.LauncherApps::class.java).let { la ->
                la.profiles.flatMap { la.getActivityList(null, it) } }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }.toSet()).commit()
        appPagesState.value = null
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("swipeDown").remove("addNew").remove("drawerKeyboard").putString("pages", pagesBefore).commit(); appPagesState.value = null; scenario.close() }
    private val pagesBefore = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("pages", null)

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun drawerOpen() = rule.onAllNodesWithTag("drawer-grid", true).fetchSemanticsNodes().isNotEmpty() &&
        runCatching { node("drawer-grid").assertIsDisplayed() }.isSuccess
    // the shade (or quick settings) over home takes the window's focus from it
    private fun homeFocused(): Boolean { var f = true; scenario.onActivity { f = it.hasWindowFocus() }; return f }
    private fun swipeDown() = node("home").performTouchInput { swipeDown(startY = top + height * 0.3f, endY = top + height * 0.7f, durationMillis = 200) }
    private fun shadeCame() {
        rule.waitUntil(3000) { !homeFocused() }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).executeShellCommand("cmd statusbar collapse") // the shade goes; home stays (Back leaves full quick settings up)
        rule.waitUntil(3000) { homeFocused() }
    }

    // the options say "scale up from here", here being the icon on screen; the same box goes to the app as its sourceBounds
    @Test fun openFromCarriesTheIconsBounds() {
        scenario.onActivity { a ->
            val v = a.findViewById<android.view.View>(android.R.id.content)
            val (onScreen, opts) = openFrom(v, Rect(40.4f, 300.6f, 172f, 431f))
            val at = IntArray(2).also { v.getLocationOnScreen(it) }
            assertEquals(android.graphics.Rect(40 + at[0], 301 + at[1], 172 + at[0], 431 + at[1]), onScreen)
            assertEquals(2, opts.getInt("android:activity.animType")) // ActivityOptions.ANIM_SCALE_UP
            assertEquals(onScreen.left, opts.getInt("android:activity.animStartX"))
            assertEquals(onScreen.top, opts.getInt("android:activity.animStartY"))
            assertEquals(onScreen.width(), opts.getInt("android:activity.animWidth"))
            assertEquals(onScreen.height(), opts.getInt("android:activity.animHeight"))
        }
    }

    @Test fun swipeDownOpensTheShadeByDefault() {
        swipeDown()
        shadeCame()
        assertFalse("the drawer stays shut", drawerOpen())
    }

    // picked in Home settings, a swipe down opens the drawer, not the shade, and its search takes the keyboard once at rest
    @Test fun searchChoiceOpensTheDrawerWithItsSearchFocused() {
        node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(3000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Home settings").performClick()
        node("settings").performScrollToNode(hasTestTag("swipe-down-search"))
        node("swipe-down-search").performClick()
        assertEquals("search", HomePrefs.swipeDown(ctx))
        dev.pressBack(); rule.waitForIdle()
        swipeDown()
        runCatching { rule.waitUntil(3000) { drawerOpen() } }.onFailure {
            dev.takeScreenshot(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("search-swipe.png")); throw it }
        rule.waitUntil(3000) { runCatching { node("drawer-search").assertIsFocused() }.isSuccess }
        assertTrue("no shade came over home", homeFocused())
        // with Home settings' "Keyboard with the drawer" off, the swipe down to search still asks for the search
        dev.pressBack(); rule.waitUntil(3000) { !drawerOpen() }
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("drawerKeyboard", false).commit()
        swipeDown()
        rule.waitUntil(3000) { runCatching { node("drawer-search").assertIsFocused() }.isSuccess }
    }

    // two fingers down: quick settings, even with Search picked for one
    @Test fun twoFingersDownOpenQuickSettingsNotSearch() {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("swipeDown", "search").commit()
        node("home").performTouchInput {
            down(0, Offset(width * 0.4f, height * 0.3f)); down(1, Offset(width * 0.6f, height * 0.3f))
            repeat(10) { moveBy(0, Offset(0f, height * 0.04f)); moveBy(1, Offset(0f, height * 0.04f)) }
            up(0); up(1)
        }
        shadeCame()
        assertFalse("two fingers don't open the drawer", drawerOpen())
    }

    // Home settings → Search bar on home: off at first (home as it was), on it sits under the dock and a tap opens the
    // drawer with its search focused; off again, it goes
    @Test fun theHomeSearchBarIsAnOptionAndOpensTheSearch() {
        try {
            node("home-search").assertDoesNotExist()
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            rule.waitUntil(3000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            node("settings").performScrollToNode(hasTestTag("search-bar"))
            node("search-bar").performClick()
            assertTrue(HomePrefs.searchBar(ctx))
            dev.pressBack(); rule.waitForIdle()
            node("home-search").assertIsDisplayed().performClick()
            rule.waitUntil(3000) { drawerOpen() }
            rule.waitUntil(3000) { runCatching { node("drawer-search").assertIsFocused() }.isSuccess }
            dev.pressBack(); rule.waitUntil(3000) { !drawerOpen() }
            HomePrefs.searchBar(ctx, false); rule.waitForIdle()
            node("home-search").assertDoesNotExist()
        } finally { HomePrefs.searchBar(ctx, false) }
    }
}
