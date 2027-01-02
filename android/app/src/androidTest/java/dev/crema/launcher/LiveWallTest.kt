package dev.crema.launcher

import android.app.KeyguardManager
import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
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

// crema's moving wallpaper set for real, with the cat on it (LiveCat): what its switch does to the lock screen's own
// picture, and that nothing is drawn while it is hidden. Runs on the emulator only: it sets the device's wallpaper.
class LiveWallTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot()
    @get:Rule val timeout: Timeout = Timeout.seconds(240)
    private val inst = InstrumentationRegistry.getInstrumentation()
    private val ctx: Context = inst.targetContext
    private val wm = WallpaperManager.getInstance(ctx)
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val device = UiDevice.getInstance(inst)
    private val made = mutableListOf<File>()
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private lateinit var lockAfter: String // ms from sleep to the lock screen, 5 s where unset
    private var lockOff = false // test images come with the lock screen turned off

    private fun lock() = wm.getWallpaperId(WallpaperManager.FLAG_LOCK)
    private fun until(what: String, ok: () -> Boolean) {
        val end = System.currentTimeMillis() + 15_000
        while (!ok()) { assertTrue(what, System.currentTimeMillis() < end); Thread.sleep(50) }
    }

    @Before fun start() {
        lockAfter = device.executeShellCommand("settings get secure lock_screen_lock_after_timeout").trim()
        device.executeShellCommand("settings put secure lock_screen_lock_after_timeout 0")
        lockOff = device.executeShellCommand("locksettings get-disabled").trim() == "true"
        if (lockOff) device.executeShellCommand("locksettings set-disabled false")
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        // the house look's stills, where the laptop never pushed them
        for (mode in listOf("latte", "espresso")) File(ctx.getExternalFilesDir("walls"), "house-$mode.webp").takeIf { !it.exists() }?.let { f ->
            f.outputStream().use { Bitmap.createBitmap(64, 128, Bitmap.Config.ARGB_8888).apply { eraseColor(0xff4a7a3a.toInt()) }.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
            made += f
        }
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).remove("wallOwn").remove("wallSet").remove("wallLockId").putBoolean("systemColors", false).putBoolean("liveCat", false).commit()
        wm.clear(WallpaperManager.FLAG_LOCK)
        inst.uiAutomation.adoptShellPermissionIdentity("android.permission.SET_WALLPAPER_COMPONENT")
        try { WallpaperManager::class.java.getMethod("setWallpaperComponent", ComponentName::class.java).invoke(wm, ComponentName(ctx, LiveWall::class.java)) }
        finally { inst.uiAutomation.dropShellPermissionIdentity() }
        until("crema's moving wallpaper is set") { LiveCat.lives(ctx) }
        scenario = ActivityScenario.launch(HomeActivity::class.java)
    }
    @After fun stop() {
        LiveCat.every = 0
        device.wakeUp()
        device.executeShellCommand("wm dismiss-keyguard")
        device.executeShellCommand(if (lockAfter == "null") "settings delete secure lock_screen_lock_after_timeout" else "settings put secure lock_screen_lock_after_timeout $lockAfter")
        if (lockOff) device.executeShellCommand("locksettings set-disabled true")
        scenario.close()
        wm.clear(WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK)
        made.forEach { it.delete() }
    }
    private fun switch(on: Boolean) = inst.runOnMainSync { LiveCat.set(ctx, on) }

    // the one hard rule: a lock picture crema can't prove it set is never taken away or set over
    @Test fun aForeignLockPhotoStaysThroughTheSwitch() {
        val photo = photo()
        prefs.edit().putBoolean("wallFollows", true).commit()
        switch(true)
        until("home has followed") { !prefs.getString("wallSet", "").isNullOrEmpty() }
        assertEquals("on: the photo stays", photo, lock())
        switch(false)
        Thread.sleep(3000) // nothing may come: no state to wait for
        assertEquals("off: the photo stays", photo, lock())
    }

    private fun photo(): Int {
        wm.setBitmap(Bitmap.createBitmap(108, 240, Bitmap.Config.ARGB_8888).apply { eraseColor(0xffc0306a.toInt()) }, null, true, WallpaperManager.FLAG_LOCK)
        return lock().also { assertTrue("the lock screen has its own photo", it >= 0) }
    }
    private fun lookChange() { // another look's still is due
        prefs.edit().putBoolean("wallFollows", true).putString("wallSet", "matcha-latte.webp:1:1").commit()
        inst.runOnMainSync { Walls.imported.intValue++ }
        until("home has followed") { prefs.getString("wallSet", "")!!.startsWith("house-") }
    }

    @Test fun aForeignLockPhotoStaysThroughALookChange() {
        prefs.edit().putInt("wallLockId", 1).commit() // crema set one once, and the photo came after it
        val photo = photo()
        lookChange()
        assertEquals(photo, lock())
        // following turned on again is the user giving the photo up (Wallpaper, or the first switch in Looks)
        inst.runOnMainSync { Walls.follows(ctx, false); Walls.follows(ctx, true) }
        until("the look's still is back on the lock screen") { lock().let { it >= 0 && it != photo && it == prefs.getInt("wallLockId", -1) } }
    }

    // an install from before the ids were kept: its stills go on following, and the id is kept from then on
    @Test fun theFirstLookChangeAfterTheUpdateStoresTheId() {
        val before = photo()
        assertTrue(!prefs.contains("wallLockId"))
        lookChange()
        assertTrue("the look's still is set", lock() != before)
        assertEquals("its id is kept", lock(), prefs.getInt("wallLockId", -1))
    }

    @Test fun cremasOwnStillMakesRoomAndComesBack() {
        prefs.edit().putBoolean("wallFollows", true).commit()
        inst.runOnMainSync { Walls.again(ctx) }
        until("the look's still is on the lock screen") { lock() >= 0 && prefs.getInt("wallLockId", -1) == lock() }
        switch(true)
        until("the moving wallpaper is on the lock screen too") { lock() < 0 }
        switch(false)
        until("the still is back") { lock() >= 0 && prefs.getInt("wallLockId", -1) == lock() }
    }

    @Test fun theCatIsDrawnOnTheLockScreenOnlyAndNeverHidden() {
        val locked = ctx.getSystemService(KeyguardManager::class.java)
        LiveCat.every = 1000
        switch(true)
        Thread.sleep(1500)
        val home = LiveCat.paints
        Thread.sleep(3000)
        assertEquals("no cat behind crema's own home", home, LiveCat.paints)
        repeat(20) { i ->
            device.sleep()
            until("$i: home is hidden") { LiveCat.home.value == 0 && !device.isScreenOn }
            val screen = ctx.getSystemService(android.hardware.display.DisplayManager::class.java).getDisplay(0)
            until("$i: the screen is off") { screen.state == android.view.Display.STATE_OFF } // its fade, seconds on a slow machine
            Thread.sleep(1000)
            val frames = LiveWall.frames; val paints = LiveCat.paints
            Thread.sleep(1500)
            assertEquals("$i: a frame while the screen is off", frames, LiveWall.frames)
            assertEquals("$i: a picture while the screen is off", paints, LiveCat.paints)
            device.wakeUp()
            until("$i: locked") { locked.isKeyguardLocked }
            until("$i: the cat is on the lock screen") { LiveCat.paints > paints && LiveWall.frames > frames }
        }
        val moves = LiveCat.moves
        until("it stirs by itself") { LiveCat.moves > moves }
    }
}
