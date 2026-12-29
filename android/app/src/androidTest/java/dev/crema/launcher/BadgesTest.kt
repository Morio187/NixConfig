package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// profile badges (Badges.kt) and the icon options of Home settings (IconPrefs): the defaults draw home as it was
class BadgesTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var scenario: ActivityScenario<HomeActivity>

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        IconPrefs.set(ctx, scale = 1f, shape = "look", labels = true, lines = 1)
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { IconPrefs.set(ctx, scale = 1f, shape = "look", labels = true, lines = 1); scenario.close() }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun set(f: () -> Unit) { scenario.onActivity { f() }; rule.waitForIdle() }

    @Test fun theOwnersAppsWearNoBadge() {
        val me = android.os.Process.myUserHandle()
        assertNull(Badges.mark(ctx, me))
        assertEquals(0, rule.onAllNodesWithTag("profile-badge", true).fetchSemanticsNodes().size)
    }

    @Test fun iconSizeGrowsTheDockAndComesBack() {
        node("dock-0").assertWidthIsEqualTo(52.dp) // the default: exactly as before
        set { IconPrefs.set(ctx, scale = 1.15f) }
        node("dock-0").assertWidthIsEqualTo(52.dp * 1.15f)
        set { IconPrefs.set(ctx, scale = 1f) }
        node("dock-0").assertWidthIsEqualTo(52.dp)
    }

    @Test fun namesGoAndComeBack() {
        val a = ctx.getSystemService(android.content.pm.LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
            .first { it.componentName.packageName.startsWith("dev.crema.fake") } // a name nothing else in the drawer carries
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput(a.label.toString()); rule.waitForIdle()
        // the drawer's own tile only: the app may sit on an app page too, and every page stays composed
        fun names() = rule.onAllNodes(hasText(a.label.toString()) and hasAnyAncestor(hasTestTag("drawer-grid")), useUnmergedTree = true).fetchSemanticsNodes().size
        fun expect(n: Int, what: String) = try { rule.waitUntil(5000) { names() == n } } catch (e: Throwable) { throw AssertionError("$what: ${names()} names of ${a.label}, not $n", e) }
        expect(1, "searched")
        set { IconPrefs.set(ctx, labels = false) }
        expect(0, "names off")
        set { IconPrefs.set(ctx, labels = true) }
        expect(1, "names on")
    }

    // a long name: one line ending in "…" by default; two when Home settings → Long names says 2, and one again
    @Test fun aLongNameTakesTwoLinesWhenAsked() {
        val a = ctx.getSystemService(android.content.pm.LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
            .filter { it.componentName.packageName != ctx.packageName }.maxBy { it.label.length }
        val name = a.label.toString()
        org.junit.Assume.assumeTrue("a name longer than a tile is wide", name.length >= 16)
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        node("drawer-search").performTextInput(name); rule.waitForIdle()
        fun label() = rule.onAllNodes(hasText(name) and hasAnyAncestor(hasTestTag("drawer-grid")), useUnmergedTree = true).fetchSemanticsNodes()
        rule.waitUntil(5000) { label().isNotEmpty() }
        fun h() = label().first().size.height
        val one = h()
        set { IconPrefs.set(ctx, lines = 2) }
        rule.waitUntil(5000) { h() > one * 1.5f }
        set { IconPrefs.set(ctx, lines = 1) }
        rule.waitUntil(5000) { h() == one }
    }
}
