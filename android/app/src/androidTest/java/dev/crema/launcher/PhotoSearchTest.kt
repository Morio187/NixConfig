package dev.crema.launcher

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.net.Uri
import android.provider.MediaStore
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// Search text in photos: off until turned on; a made-up photo (the test's own, drawn here, deleted after) is read by
// Tesseract, its word found in the drawer's search, and the delete button empties the whole index
class PhotoSearchTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(240)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private var photo: Uri? = null
    private val more = mutableListOf<Uri>()

    @Before fun start() { PhotoText.switch(ctx, false) }
    @After fun stop() { PhotoText.switch(ctx, false); photo?.let { ctx.contentResolver.delete(it, null, null) }; more.forEach { ctx.contentResolver.delete(it, null, null) } }

    private fun count(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size
    private fun settings(home: ActivityScenario<HomeActivity>, tag: String) {
        rule.waitUntil(10000) { count("glance-clock") == 1 }
        rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.45f)) }
        rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Home settings").performClick()
        rule.waitUntil(8000) { count("settings") == 1 }
        rule.onNodeWithTag("settings").performScrollToNode(hasTestTag(tag))
    }

    @Test fun theSwitchIsOffByDefault() {
        assertFalse(PhotoText.on(ctx))
        ActivityScenario.launch(HomeActivity::class.java).use { home ->
            settings(home, "photo-text")
            rule.onNodeWithTag("photo-text").assertIsOff()
            rule.onNodeWithText("Asks for your photos; read on the phone while it charges, never sent").assertExists()
        }
    }

    private fun madePhoto(name: String): Uri {
        val bmp = Bitmap.createBitmap(1400, 420, Bitmap.Config.ARGB_8888)
        Canvas(bmp).apply {
            drawColor(Color.WHITE)
            val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.BLACK; textSize = 110f; typeface = Typeface.DEFAULT_BOLD }
            drawText("Kaffeebohne", 60f, 170f, ink); drawText("Espresso 4711", 60f, 330f, ink)
        }
        val v = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, name); put(MediaStore.Images.Media.MIME_TYPE, "image/png")
            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/crema-test"); put(MediaStore.Images.Media.IS_PENDING, 1)
        }
        val uri = ctx.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v)!!; photo = uri
        ctx.contentResolver.openOutputStream(uri)!!.use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        ctx.contentResolver.update(uri, ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }, null, null)
        return uri
    }

    @Test fun aWordInAPhotoIsFoundAndDeleteEmptiesTheIndex() {
        val name = "crema-photo-text-${System.currentTimeMillis()}.png"
        madePhoto(name)

        // on, and read now: the job itself waits for charging and rest
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("photoText", true).commit()
        PhotoText.index(ctx) { false }
        val hits = PhotoText.find(ctx, "kaffeebohne")
        assertTrue("found: ${hits.map { it.name to it.where }}", hits.any { it.name == name && it.where.contains("Kaffeebohne", true) })

        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(10000) { count("home") == 1 }
            rule.onNodeWithTag("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
            rule.waitForIdle()
            rule.onNodeWithTag("drawer-search").performTextInput("kaffeebohne")
            rule.waitUntil(10000) { rule.onAllNodesWithText(name, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        }
        ActivityScenario.launch(HomeActivity::class.java).use { home ->
            settings(home, "photo-text-delete")
            rule.onNodeWithTag("photo-text").assertIsOn()
            assertTrue(PhotoText.count(ctx) > 0)
            rule.onNodeWithTag("photo-text-delete").performClick()
            rule.waitForIdle()
            assertEquals(0, PhotoText.count(ctx))
            assertTrue(PhotoText.find(ctx, "kaffeebohne").isEmpty())
        }
    }

    // a photo gone from the phone (or no longer picked) never shows as a dead hit, even before the next run forgets it
    @Test fun aPhotoNoLongerThereIsNotFound() {
        val name = "crema-photo-gone-${System.currentTimeMillis()}.png"
        val uri = madePhoto(name)
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("photoText", true).commit()
        PhotoText.index(ctx) { false }
        assertTrue(PhotoText.find(ctx, "kaffeebohne").any { it.name == name })
        val before = PhotoText.count(ctx)
        ctx.contentResolver.delete(uri, null, null); photo = null
        assertEquals("still in the index until the next run", before, PhotoText.count(ctx))
        assertTrue(PhotoText.find(ctx, "kaffeebohne").none { it.name == name })
    }

    // a run Android cuts off (the phone off the charger, or used) keeps what it has read; the next run reads only the rest
    @Test fun aRunCutOffKeepsWhatItReadAndTheNextReadsOnlyTheRest() {
        repeat(4) { more += madePhoto("crema-photo-cut-$it-${System.currentTimeMillis()}.png") }; photo = null
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("photoText", true).commit()
        var asked = 0
        PhotoText.index(ctx) { asked++ >= 2 } // asked before each photo: two are read, then the stop
        assertEquals(2, PhotoText.count(ctx))
        var read = 0
        PhotoText.index(ctx) { read++; false }
        val all = PhotoText.count(ctx)
        assertTrue("all four in: $all", all >= 4 && more.all { u -> PhotoText.text(ctx, u.lastPathSegment!!.toLong()) != null })
        assertEquals("the two read before are not read again", all - 2, read)
    }
}
