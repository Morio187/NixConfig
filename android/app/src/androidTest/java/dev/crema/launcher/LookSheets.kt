package dev.crema.launcher

import android.content.Context
import android.graphics.Bitmap
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test

// Proof, not a check: every look's seven surfaces (page 1, a folder open, an app page, the drawer, Home settings, the
// widget picker, the looks), and its control centre (8-centre, 9-toggles scrolled down, for the looks' greyscale
// review), as small frames in files/sheets/<n>-<look>/, for tools/look-sheets.sh to lay out. Runs only
// when asked (`-e sheets <from>-<to>`, indices into the looks), so the suite skips it.
class LookSheets {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private var scenario: ActivityScenario<HomeActivity>? = null

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun launch() {
        scenario?.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        dev.wait(Until.gone(By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }
    private fun frame(dir: java.io.File, name: String) {
        rule.waitForIdle(); dev.waitForIdle(); Thread.sleep(400) // sheets fade in
        val b = InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot() ?: return
        val pct = InstrumentationRegistry.getArguments().getString("scale")?.toIntOrNull() ?: 30 // `-e scale 60` for a closer look
        Bitmap.createScaledBitmap(b, b.width * pct / 100, b.height * pct / 100, true)
            .compress(Bitmap.CompressFormat.JPEG, 88, java.io.File(dir, "$name.jpg").outputStream())
    }
    private fun back() { dev.pressBack(); rule.waitForIdle() }
    private fun menu(item: String) {
        repeat(3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText(item).fetchSemanticsNodes().isNotEmpty() } }.isSuccess &&
                runCatching { rule.onNodeWithText(item).performClick() }.isSuccess) return rule.waitForIdle()
        }
        throw AssertionError("home menu did not open")
    }

    @Test fun everyLooksSurfaces() {
        val range = InstrumentationRegistry.getArguments().getString("sheets")
        assumeTrue(range != null)
        val (from, to) = range!!.split("-").map { it.toInt() }
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val keep = listOf("look", "pins", "pages").associateWith { prefs.getString(it, null) }
        val mine = ctx.getSystemService(android.content.pm.LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
        fun k(pkg: String) = mine.firstOrNull { it.componentName.packageName == pkg }?.let { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        val pins = listOf(Folder("", listOfNotNull(k("com.google.android.apps.maps"), k("com.google.android.gm"), k("com.google.android.calendar"))).entry()) +
            listOfNotNull(k("com.google.android.youtube"), k("com.android.chrome"), k("com.google.android.deskclock"))
        val root = java.io.File(ctx.filesDir, "sheets").apply { mkdirs() }
        try {
            Looks.all(ctx).withIndex().filter { it.index in from..to }.forEach { (i, l) ->
                val dir = java.io.File(root, "%02d-%s".format(i, l.id.ifEmpty { "house" })).apply { deleteRecursively(); mkdirs() }
                java.io.File(dir, "name.txt").writeText(l.name)
                prefs.edit().putString("look", l.id).putString("pins", pins.joinToString("\n")).remove("pages").putBoolean("wallFollows", false)
                    .putBoolean("systemColors", false).commit()
                launch()
                Thread.sleep(1200) // the live wallpaper turns to the look
                frame(dir, "1-home")
                rule.onNode(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag("grid:0")), true).performClick()
                frame(dir, "2-folder"); back()
                node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
                frame(dir, "3-page")
                node("pager").performTouchInput { swipeRight(startX = left + width * 0.2f, endX = right * 0.85f) }
                rule.waitForIdle()
                node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
                frame(dir, "4-drawer"); back()
                menu("Home settings"); frame(dir, "5-settings"); back()
                menu("Widgets"); frame(dir, "6-widgets"); back()
                menu("Looks"); frame(dir, "7-looks"); back()
                menu("More"); rule.waitUntil(5000) { rule.onAllNodesWithText("Control centre").fetchSemanticsNodes().isNotEmpty() }
                rule.onNodeWithText("Control centre").performClick(); rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("centre"), true).fetchSemanticsNodes().isNotEmpty() }
                frame(dir, "8-centre")
                rule.onNode(hasTestTag("centre"), true).performTouchInput { swipeUp(startY = bottom * 0.9f, endY = top + height * 0.1f) }
                frame(dir, "9-toggles"); back()
            }
        } finally {
            prefs.edit().apply { keep.forEach { (k, v) -> if (v == null) remove(k) else putString(k, v) } }.commit()
            scenario?.close()
        }
    }
}
