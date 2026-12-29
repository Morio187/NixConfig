package dev.crema.launcher

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertNull
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// The wallpaper as home moves it and as the user sets it (WallPick.kt, Walls.kt). Same setup as InteractionTest.
// Runs on the emulator only: it sets the device's wallpaper to a flat test colour.
class WallpaperTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val made = mutableListOf<File>() // stand-in look stills this test wrote, removed after

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").putBoolean("wallFollows", false).remove("wallOwn").putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").putBoolean("rotate", false).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() {
        scenario.close()
        made.forEach { it.delete() }
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("wallFollows", false).remove("wallOwn").remove("wallSet").commit()
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }
    // what the window manager last passed to the wallpaper (WallpaperController's dump); null where a build prints none
    private fun dumped(field: String) = Regex("$field=([-0-9.]+)").find(sh("dumpsys window"))?.groupValues?.get(1)?.toFloat()

    private fun homeMenu(item: String) {
        rule.waitUntil(5000) { rule.onAllNodesWithTag("home").fetchSemanticsNodes().size == 1 }
        repeat(3) {
            node("home").performTouchInput { longClick(androidx.compose.ui.geometry.Offset(width / 2f, height * 0.42f)) }
            val shown = runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText(item).fetchSemanticsNodes().isNotEmpty() } }.isSuccess
            if (shown && runCatching { rule.onNodeWithText(item).performClick() }.isSuccess) return rule.waitForIdle()
        }
        throw AssertionError("home menu did not open three times")
    }

    // the user's photo, then a look picked with a wallpaper of its own on the phone: the photo stays, home and lock
    @Test fun ownPhotoSurvivesALookPick() {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("wallFollows", true).commit() // the default
        val l = Looks.all(ctx).first { it.id == "matcha" }
        // matcha's stills, if the laptop never pushed them: a follow would set one of these over the photo
        for (mode in listOf("latte", "espresso")) File(ctx.getExternalFilesDir("walls"), "matcha-$mode.webp").takeIf { !it.exists() }?.let { f ->
            f.outputStream().use { Bitmap.createBitmap(64, 128, Bitmap.Config.ARGB_8888).apply { eraseColor(0xff4a7a3a.toInt()) }.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
            made += f
        }
        val mine = Bitmap.createBitmap(108, 240, Bitmap.Config.ARGB_8888).apply { eraseColor(0xffc0306a.toInt()) }
        runBlocking { Walls.setOwn(ctx, mine, WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK) }
        assertFalse("following turned off", Walls.on(ctx))
        assertTrue("the photo is the user's", Walls.own(ctx))
        val wm = WallpaperManager.getInstance(ctx)
        val home = wm.getWallpaperId(WallpaperManager.FLAG_SYSTEM)
        val lock = wm.getWallpaperId(WallpaperManager.FLAG_LOCK)

        homeMenu("Looks")
        node("wall-own").assertExists() // the picker says the photo stays
        val name = if (l.world.caps) l.name.uppercase() else l.name
        node("looks").performScrollToNode(hasText(name))
        rule.onNodeWithText(name).performClick()
        // waited for on the pref, not on Compose's idle: the pick can make the system recreate home, and waitForIdle then
        // waits on frames of a home that is gone (the hang phoneColours had)
        rule.waitUntil(10_000) { ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", null) == l.id }
        assertEquals("picked", l.id, ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", null))
        Thread.sleep(2000) // a follow runs on IO: give one time to land, if it wrongly would
        assertEquals("home keeps the photo", home, wm.getWallpaperId(WallpaperManager.FLAG_SYSTEM))
        assertEquals("lock keeps the photo", lock, wm.getWallpaperId(WallpaperManager.FLAG_LOCK))
        assertTrue("still the user's", Walls.own(ctx) && !Walls.on(ctx))
    }

    // a look picked while the wallpaper follows: home draws the look's still itself at once (the system takes a second or
    // more to put it up, with a black frame between), then hands over to the system's wallpaper once it is up
    @Test fun aLookChangeShowsItsStillAtOnce() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        prefs.edit().putBoolean("wallFollows", true).remove("wallOwn").remove("wallSet").commit()
        for (mode in listOf("latte", "espresso")) File(ctx.getExternalFilesDir("walls"), "matcha-$mode.webp").takeIf { !it.exists() }?.let { f ->
            f.outputStream().use { Bitmap.createBitmap(108, 240, Bitmap.Config.ARGB_8888).apply { eraseColor(0xff4a7a3a.toInt()) }.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
            made += f
        }
        val wm = WallpaperManager.getInstance(ctx)
        val before = wm.getWallpaperId(WallpaperManager.FLAG_SYSTEM)
        fun bridged() = runCatching { rule.onAllNodes(androidx.compose.ui.test.SemanticsMatcher.expectValue(WallBridge, true), true).fetchSemanticsNodes().isNotEmpty() }.getOrDefault(false)
        val t0 = System.currentTimeMillis()
        ctx.startActivity(android.content.Intent(ctx, HomeActivity::class.java).putExtra("look", "matcha").addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK))
        rule.waitUntil(3000) { bridged() }
        val shown = System.currentTimeMillis() - t0
        assertTrue("the still drawn by home within a second of the pick: $shown ms", shown < 1000)
        rule.waitUntil(8000) { !bridged() }
        assertTrue("the system has the look's still now", wm.getWallpaperId(WallpaperManager.FLAG_SYSTEM) != before)
        assertTrue("set once, and kept as set", prefs.getString("wallSet", "")!!.startsWith("matcha-"))
    }

    // a swipe to page 2 moves the wallpaper right, and back to page 1 brings it home to the left edge
    @Test fun pagesScrollTheWallpaper() {
        rule.waitUntil(5000) { WallMotion.x == 0f } // page 1 of several
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitForIdle()
        val moved = WallMotion.x
        assertTrue("offset moved with the page: $moved", moved > 0f)
        dumped("mLastWallpaperX")?.let { assertEquals("the window manager has it", moved, it, 0.01f) }
        node("pager").performTouchInput { swipeRight(startX = left + width * 0.2f, endX = right * 0.85f) }
        rule.waitForIdle()
        assertEquals("back on page 1", 0f, WallMotion.x, 0.001f)
        dumped("mLastWallpaperX")?.let { assertEquals(0f, it, 0.01f) }
    }

    // a photo that can't be read ends in "Couldn't open that photo", not a crash (the review, 2026-12-22)
    @Test fun anUnreadablePhotoIsNoCrash() {
        val junk = java.io.File(ctx.cacheDir, "not-a-photo.jpg").apply { writeBytes(ByteArray(4096) { (it * 31).toByte() }) }
        try { assertNull(kotlinx.coroutines.runBlocking { decode(ctx, android.net.Uri.fromFile(junk), androidx.compose.ui.unit.IntSize(1080, 2400)) }) }
        finally { junk.delete() }
    }

    // Wallpaper → Darken behind home: the slider sets the dim, it is kept, and home's first panel is judged on the darker ground
    @Test fun theDimSliderDarkensHomeAndIsKept() {
        val before = WallDim.amount
        try {
            homeMenu("Wallpaper")
            node("wall-dim-slider").performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.SetProgress) { it(0.4f) }
            rule.waitForIdle()
            assertEquals(0.4f, WallDim.amount, 0.01f)
            assertEquals("kept for the next start", 0.4f, ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getFloat("wallDim", 0f), 0.01f)
        } finally { WallDim.set(ctx, before) }
    }
}
