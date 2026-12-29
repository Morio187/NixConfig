package dev.crema.launcher

import android.content.Context
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.provider.ContactsContract
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// Home settings choose the glance's lines; the charging line stands in for all six
class GlanceLinesTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private fun sh(c: String) = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).executeShellCommand(c)
    private fun clear() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("glance-charge").commit()
    @Before fun start() { clear(); sh("dumpsys battery set ac 1"); sh("dumpsys battery set status 2") }
    @After fun stop() { sh("dumpsys battery reset"); clear() }
    private fun count(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size

    @Test fun aLineSwitchedOffLeavesTheGlance() {
        ActivityScenario.launch(HomeActivity::class.java).use { home ->
            rule.waitUntil(8000) { count("glance-charge") == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            rule.waitUntil(8000) { count("settings") == 1 }
            rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("glance-on-charge"))
            rule.onNodeWithTag("glance-on-charge").assertIsOn().performClick().assertIsOff()
            rule.waitUntil(5000) { count("glance-charge") == 0 }
            rule.onNodeWithTag("glance-on-charge").performClick().assertIsOn()
            rule.waitUntil(5000) { count("glance-charge") == 1 }
            home.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        }
    }

    @Test fun aFlashlightLeftOnShowsAndATapTurnsItOff() {
        val cams = ctx.getSystemService(CameraManager::class.java)
        val id = cams.cameraIdList.first { cams.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
        try {
            ActivityScenario.launch(HomeActivity::class.java).use {
                rule.waitUntil(8000) { count("glance-clock") == 1 }
                check(count("glance-torch") == 0)
                cams.setTorchMode(id, true)
                rule.waitUntil(5000) { count("glance-torch") == 1 }
                rule.onNodeWithTag("glance-torch", true).performClick()
                rule.waitUntil(5000) { count("glance-torch") == 0 }
            }
        } finally { runCatching { cams.setTorchMode(id, false) } }
    }

    @Test fun aRunningTimerShowsWhenItRings() {
        val dots = "dev.crema.launcher/dev.crema.launcher.Dots"
        val had = "Dots" in sh("settings get secure enabled_notification_listeners")
        sh("pm clear com.google.android.deskclock") // no timer from before
        sh("pm grant com.google.android.deskclock android.permission.POST_NOTIFICATIONS")
        sh("cmd notification allow_listener $dots")
        try {
            ActivityScenario.launch(HomeActivity::class.java).use {
                sh("am start -a android.intent.action.SET_TIMER --ei android.intent.extra.alarm.LENGTH 600 --ez android.intent.extra.alarm.SKIP_UI true")
                // the Clock's timer handler takes the front a moment (home stopped, no compose root): not yet, rather than a throw
                rule.waitUntil(15000) { runCatching { count("glance-timer") == 1 }.getOrDefault(false) }
                val at = Dots.timer.value!! - System.currentTimeMillis()
                check(at in 540_000..605_000) { "rings in $at ms" }
            }
        } finally {
            sh("pm clear com.google.android.deskclock")
            if (!had) sh("cmd notification disallow_listener $dots")
        }
    }

    @Test fun theClockOpensTheClockApp() {
        listOf("ACCESS_COARSE_LOCATION", "READ_CALENDAR").forEach { sh("pm grant dev.crema.launcher android.permission.$it") }
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { count("glance-clock") == 1 }
            rule.onNodeWithTag("glance-clock", true).performClick()
            rule.waitUntil(8000) { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).currentPackageName == "com.google.android.deskclock" }
        }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressHome()
    }

    // a media session playing "Slow Drip" while the body runs; play puts its notification up, stop takes it down
    private fun playing(body: (play: () -> Unit, stop: () -> Unit) -> Unit) {
        val dots = "dev.crema.launcher/dev.crema.launcher.Dots"
        val had = "Dots" in sh("settings get secure enabled_notification_listeners")
        sh("pm grant dev.crema.launcher android.permission.POST_NOTIFICATIONS")
        sh("cmd notification allow_listener $dots")
        val told = ctx.getSystemService(android.app.NotificationManager::class.java)
        told.createNotificationChannel(android.app.NotificationChannel("test-music", "Test", android.app.NotificationManager.IMPORTANCE_LOW))
        val music = android.media.session.MediaSession(ctx, "test-music")
        try {
            music.setMetadata(android.media.MediaMetadata.Builder().putString(android.media.MediaMetadata.METADATA_KEY_TITLE, "Slow Drip")
                .putString(android.media.MediaMetadata.METADATA_KEY_ARTIST, "The Baristas").build())
            music.setPlaybackState(android.media.session.PlaybackState.Builder().setState(android.media.session.PlaybackState.STATE_PLAYING, 0, 1f).build())
            music.isActive = true
            body({ told.notify(77, android.app.Notification.Builder(ctx, "test-music").setSmallIcon(android.R.drawable.ic_media_play)
                .setStyle(android.app.Notification.MediaStyle().setMediaSession(music.sessionToken)).build()) }, { told.cancel(77) })
        } finally {
            told.cancel(77); told.deleteNotificationChannel("test-music"); music.release()
            if (!had) sh("cmd notification disallow_listener $dots")
        }
    }

    @Test fun whatPlaysShowsUntilItStops() = playing { play, stop ->
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { count("glance-clock") == 1 }
            play()
            rule.waitUntil(8000) { count("glance-playing") == 1 }
            rule.onNodeWithTag("glance-playing", true).assertTextContains("Slow Drip", substring = true, ignoreCase = true)
                .assertTextContains("The Baristas", substring = true, ignoreCase = true)
            look("glance-playing")
            stop()
            rule.waitUntil(8000) { count("glance-playing") == 0 }
        }
    }

    // the six wisps in the line's last 40 dp (Glance.kt steam): each wisp's foot is ink, 3 dp to its right the glass shows
    private fun line() = rule.onNodeWithTag("glance-playing", true).captureToImage().asAndroidBitmap()
    private fun wisps(b: android.graphics.Bitmap): Int {
        val dp = ctx.resources.displayMetrics.density
        val y = (b.height / 2 + 7.5f * dp).toInt().coerceAtMost(b.height - 1) // 1.5 dp above the foot
        fun far(a: Int, c: Int) = listOf(16, 8, 0).sumOf { kotlin.math.abs((a shr it and 0xff) - (c shr it and 0xff)) } > 40
        return (0 until 6).count { i ->
            val x = (b.width - (34 - i * 6) * dp).toInt()
            (x - 1..x + 1).any { far(b.getPixel(it, y), b.getPixel((x + 3 * dp).toInt(), y)) }
        }
    }

    // steam by the Playing line while something plays, gone with the line when it stops, and resting under Less motion
    @Test fun steamRisesByWhatPlays() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val calm = prefs.contains("still"); val calmWas = prefs.getBoolean("still", false)
        try {
            prefs.edit().putBoolean("still", false).commit()
            playing { play, stop ->
                ActivityScenario.launch(HomeActivity::class.java).use {
                    rule.waitUntil(8000) { count("glance-clock") == 1 }
                    play()
                    rule.waitUntil(8000) { count("glance-playing") == 1 }
                    rule.waitUntil(3000) { wisps(line()) == 6 }
                }
                prefs.edit().putBoolean("still", true).commit()
                ActivityScenario.launch(HomeActivity::class.java).use {
                    rule.waitUntil(8000) { count("glance-playing") == 1 }
                    rule.waitUntil(3000) { wisps(line()) == 6 } // still drawn, only not moving
                    val a = line(); Thread.sleep(900); val b = line() // past a third of the 2.4 s loop
                    check(a.sameAs(b)) { "the steam moves under Less motion" }
                    stop()
                    rule.waitUntil(8000) { count("glance-playing") == 0 } // the steam is drawn on the line: gone with it
                }
            }
        } finally { prefs.edit().apply { if (calm) putBoolean("still", calmWas) else remove("still") }.commit() }
    }

    @Test fun aBirthdayTodayIsNamed() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        sh("pm grant dev.crema.launcher android.permission.READ_CONTACTS")
        ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CONTACTS, android.Manifest.permission.READ_CONTACTS)
        val cr = ctx.contentResolver
        val raw = cr.insert(ContactsContract.RawContacts.CONTENT_URI, android.content.ContentValues())!!
        fun data(mime: String, vararg kv: Pair<String, String>) = cr.insert(ContactsContract.Data.CONTENT_URI, android.content.ContentValues().apply {
            put(ContactsContract.Data.RAW_CONTACT_ID, android.content.ContentUris.parseId(raw)); put(ContactsContract.Data.MIMETYPE, mime); kv.forEach { (k, v) -> put(k, v) } })
        try {
            data(ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE, ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME to "Zelda Brewer")
            data(ContactsContract.CommonDataKinds.Event.CONTENT_ITEM_TYPE, ContactsContract.CommonDataKinds.Event.START_DATE to java.time.LocalDate.now().withYear(1992).toString(),
                ContactsContract.CommonDataKinds.Event.TYPE to "${ContactsContract.CommonDataKinds.Event.TYPE_BIRTHDAY}")
            ui.dropShellPermissionIdentity()
            ActivityScenario.launch(HomeActivity::class.java).use {
                rule.waitUntil(8000) { count("glance-birthday") == 1 }
                rule.onNodeWithTag("glance-birthday", true).assertTextEquals("Birthday today: Zelda Brewer")
                look("glance-birthday")
            }
        } finally {
            ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CONTACTS)
            cr.delete(raw, null, null)
            ui.dropShellPermissionIdentity()
        }
    }

    // a picture of the whole screen, to look at by eye
    private fun look(name: String) {
        val dir = java.io.File(ctx.filesDir, "shots").apply { mkdirs() }
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot().let { b -> java.io.File(dir, "$name.png").outputStream().use { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) } }
    }
}
