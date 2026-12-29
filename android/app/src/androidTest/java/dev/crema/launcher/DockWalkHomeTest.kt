package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// The dock cat's walk on the real page 1 (HomeActivity): it stands on the row's top, the apps under it still open and
// hold while it is up there, and page 1's row keeps its place before, during and after. Picture: files/shots/home-walk.png
class DockWalkHomeTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val before = listOf("pins", "pages", "dock").associateWith { prefs.getString(it, null) }
    private val calm = prefs.contains("still"); private val calmWas = prefs.getBoolean("still", false)

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 7)
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden")
            .putBoolean("rotate", false).remove("locked").remove("addNew").putBoolean("still", false)
            .putString("pins", fakes.take(4).joinToString("\n")).putString("dock", fakes.drop(4).take(3).joinToString("\n")).putString("pages", "[]").commit()
        appPagesState.value = null
        Widgets.save(ctx, emptyList())
        CatWalks.every = 1500
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(androidx.compose.ui.test.hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }
    @After fun stop() {
        CatWalks.every = 0
        scenario.close()
        prefs.edit().apply { before.forEach { (k, v) -> putString(k, v) }; if (calm) putBoolean("still", calmWas) else remove("still") }.commit()
        appPagesState.value = null
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun row() = (0..3).map { node("grid:$it").fetchSemanticsNode().boundsInRoot }
    // the held clock in small steps, with real time between them for the cat's sandbox to answer (InteractionTest.tick)
    private fun tick(ms: Int) = repeat(ms / 50) { rule.mainClock.advanceTimeBy(50); Thread.sleep(45) }
    private fun hold(n: SemanticsNodeInteraction) {
        n.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        n.performTouchInput { up() }
        rule.waitForIdle()
    }

    @Test fun theCatWalksPageOnesRowAndItsAppsStillWork() {
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        val first = row()
        val start = CatWalks.count
        rule.waitUntil(20000) { CatWalks.count > start }
        rule.mainClock.autoAdvance = false
        tick(2600) // up and along
        // on the real row: its soles (unit 16 standing) on the top of the row's glass, which is 12 dp above its apps
        val cat = node("dock-cat").fetchSemanticsNode().boundsInRoot
        val k = cat.width / 30f
        val glassTop = first[0].top - 12 * ctx.resources.displayMetrics.density
        assertEquals("the row's top, in cat units", (glassTop - cat.top) / k - 16, CatWalks.row!![2], 0.5f)
        val shot = node("home").captureToImage().asAndroidBitmap()
        File(File(ctx.filesDir, "shots").apply { mkdirs() }, "home-walk.png").outputStream().use { shot.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        assertTrue("still out", CatWalks.out)
        assertEquals("the row in its place during the walk", first, row())
        rule.mainClock.autoAdvance = true
        // a hold on the app under it opens its menu
        hold(node("grid:0"))
        dev.pressBack(); rule.waitForIdle()
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isEmpty() }
        // and back home after it
        rule.waitUntil(30000) { !CatWalks.out }
        rule.waitForIdle()
        assertEquals("the row in its place after the walk", first, row())
        // the next walk: a tap on the app under it opens the app
        val n = CatWalks.count
        rule.waitUntil(20000) { CatWalks.count > n }
        rule.mainClock.autoAdvance = false
        tick(2600)
        assertTrue("out on the row", CatWalks.out)
        rule.mainClock.autoAdvance = true
        node("grid:1").performClick()
        rule.waitUntil(8000) { dev.currentPackageName?.startsWith("dev.crema.fake") == true }
    }
}
