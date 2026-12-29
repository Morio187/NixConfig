package dev.crema.launcher

import android.content.Context
import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// the house family's page markers beside the laptop bar's (Pages.kt, PropPip.qml): for each look, home with three app
// pages (the focused one, one with apps, an empty one) and the counter, the page indicator saved to shots/parity-<look>.png
class PagesParityTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(300)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val before = listOf("pins", "pages", "look").associateWith { prefs.getString(it, null) }

    @After fun stop() {
        prefs.edit().apply { before.forEach { (k, v) -> if (v == null) remove(k) else putString(k, v) } }.commit()
        appPagesState.value = null
    }

    @Test fun eachHouseFamilyLookShowsItsOwnMarkers() {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val k = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", k.size >= 2)
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: every look open
        val pages = org.json.JSONArray(listOf(listOf(k[0]), listOf(k[1]), listOf(Grid.ADDED)).map { org.json.JSONArray(it) })
        for (look in listOf("donutyellow", "cherrypie", "breakfast", "littlechef", "spice", "pride", "orangecouch", "papercompany")) {
            prefs.edit().putString("look", look).putBoolean("wallFollows", false).putBoolean("systemColors", false)
                .putString("pins", "").putString("pages", pages.toString()).commit()
            appPagesState.value = null
            ActivityScenario.launch(HomeActivity::class.java).use {
                rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 && Pens.kit != null }
                rule.onNodeWithTag("pager", true).performTouchInput { swipeLeft() } // app page 1 focused
                rule.waitForIdle()
                Thread.sleep(600) // the pop's spring settles
                val shot = rule.onNodeWithTag("page-selector", true).captureToImage().asAndroidBitmap()
                File(ctx.filesDir, "shots/parity-$look.png").apply { parentFile!!.mkdirs() }.outputStream().use { shot.compress(Bitmap.CompressFormat.PNG, 100, it) }
            }
        }
    }
}
