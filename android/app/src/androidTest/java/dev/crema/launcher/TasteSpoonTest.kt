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
import androidx.compose.ui.unit.dp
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

// The taste spoon: a made-up photo (its words read by photo text search), text file and PDF in Download, the test's own
// and deleted after, each tasted from the drawer's search; back puts the paper away and the search stays as it was. The
// file search's access is the tests' switch (CleanUp.testRoot), not the phone's. And the Licences row opens a licence
class TasteSpoonTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(240)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
    private val stem = "crema-spoon-" + System.nanoTime() % 100000
    private val made = mutableListOf<Uri>()
    private var font = ""

    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun count(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size
    private fun put(name: String, mime: String, write: (java.io.OutputStream) -> Unit) = ctx.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, name); put(MediaStore.MediaColumns.MIME_TYPE, mime); put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/")
    })!!.also { u -> made += u; ctx.contentResolver.openOutputStream(u)!!.use(write) }

    @Before fun start() { PhotoText.switch(ctx, false); CleanUp.testRoot = ctx.cacheDir }
    @After fun stop() {
        CleanUp.testRoot = null; PhotoText.switch(ctx, false)
        for (u in made) ctx.contentResolver.delete(u, null, null)
        if (font.isNotEmpty()) sh("settings put system font_scale $font")
    }

    private fun photo() = put("$stem-photo.png", "image/png") {
        Bitmap.createBitmap(1400, 420, Bitmap.Config.ARGB_8888).apply {
            Canvas(this).apply {
                drawColor(Color.WHITE)
                val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.BLACK; textSize = 110f; typeface = Typeface.DEFAULT_BOLD }
                drawText("Kaffeebohne", 60f, 170f, ink); drawText("Espresso 4711", 60f, 330f, ink)
            }
        }.compress(Bitmap.CompressFormat.PNG, 100, it)
    }
    private fun readPhotos() {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("photoText", true).commit()
        PhotoText.index(ctx) { false } // now: the job itself waits for charging and rest
    }
    private fun search() {
        rule.waitUntil(10000) { count("home") == 1 }
        rule.onNodeWithTag("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        rule.onNodeWithTag("drawer-search").performTextInput(stem)
    }
    // the spoon at the end of the hit named [name]
    private fun taste(name: String) {
        rule.waitUntil(10000) { rule.onAllNodesWithText(name, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        val i = (0..4).first { rule.onAllNodes(hasTestTag("file-$it") and hasAnyDescendant(hasText(name)), true).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithTag("file-$i-taste", true).performScrollTo().performClick() // back from the paper, the keyboard may come up over the hits
        // a rare miss (about 1 in 28, cause not found yet): say what was there, so the raw holds the evidence
        var seen = -1
        runCatching { rule.waitUntil(10000) { count("taste").also { seen = it } == 1 } }.onFailure {
            throw AssertionError("the paper for $name did not show: $seen \"taste\" nodes, ${count("taste-details")} details, " +
                "${rule.onAllNodesWithText(name, useUnmergedTree = true).fetchSemanticsNodes().size} nodes named $name", it)
        }
        rule.waitUntil(10000) { count("taste-details") == 1 && rule.onAllNodesWithText("Reading…", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
    }
    private fun back() { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitUntil(5000) { count("taste") == 0 } }

    @Test fun thePaperShowsThePictureThePageAndTheLinesAndBackKeepsTheSearch() {
        photo()
        put("$stem-notes.txt", "text/plain") { it.write("Shopping list\nbeans\nmilk\n".toByteArray()) }
        put("$stem-menu.pdf", "application/pdf") { out ->
            android.graphics.pdf.PdfDocument().apply {
                val pg = startPage(android.graphics.pdf.PdfDocument.PageInfo.Builder(300, 400, 1).create())
                pg.canvas.drawText("Menu of the day", 30f, 60f, Paint().apply { textSize = 20f }); finishPage(pg); writeTo(out); close()
            }
        }
        readPhotos()
        ActivityScenario.launch(HomeActivity::class.java).use {
            search()
            rule.waitUntil(5000) { count("file-2") == 1 }
            // Copy text brings up Android's own clipboard preview over the screen; the next file's paper must still open after it
            taste("$stem-photo.png")
            rule.onNodeWithTag("taste-picture", true).assertExists()
            rule.onNode(hasTestTag("taste-text") and hasText("Kaffeebohne", substring = true, ignoreCase = true), true).assertExists()
            rule.onNode(hasTestTag("taste-details") and hasAnyDescendant(hasText("Download")), true).assertExists()
            rule.onNodeWithTag("taste-copy", true).performScrollTo().performClick()
            rule.waitForIdle()
            val clip = ctx.getSystemService(android.content.ClipboardManager::class.java).primaryClip?.getItemAt(0)?.text?.toString() ?: ""
            assertTrue("copied: $clip", clip.contains("Kaffeebohne", true))
            rule.onNodeWithTag("taste-share", true).assertExists(); rule.onNodeWithTag("taste-open", true).assertExists()
            back()
            rule.onNodeWithTag("drawer-search").assert(hasText(stem))

            taste("$stem-notes.txt")
            rule.onNode(hasTestTag("taste-lines") and hasText("Shopping list", substring = true), true).assertExists()
            assertEquals(0, count("taste-text-off") + count("taste-copy")) // words are a photo's only
            // no empty strip under the buttons: the paper ends at its 20 dp edge (the fold sits in that edge)
            val paper = rule.onNodeWithTag("taste", true).getBoundsInRoot().bottom
            val open = rule.onNodeWithTag("taste-open", true).getBoundsInRoot().bottom
            assertTrue("strip ${paper - open}", paper - open <= 21.dp)
            back()
            rule.onNodeWithTag("drawer-search").assert(hasText(stem))

            taste("$stem-menu.pdf")
            rule.onNodeWithTag("taste-picture", true).assertExists()
            back()
            assertEquals(1, count("file-2"))
        }
    }

    // on a dark look the paper keeps its edge over the dimmed search: the look's outline (Neon rain, at night)
    @Test fun onADarkLookThePaperKeepsItsEdge() {
        put("$stem-notes.txt", "text/plain") { it.write("Shopping list\nbeans\nmilk\n".toByteArray()) }
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "neonrain").commit()
        val night = sh("cmd uimode night").contains("yes")
        sh("cmd uimode night yes")
        try {
            ActivityScenario.launch(HomeActivity::class.java).use {
                search()
                taste("$stem-notes.txt")
                rule.waitForIdle()
                val n = rule.onNodeWithTag("taste", true).fetchSemanticsNode()
                val shot = ui.takeScreenshot()!!
                java.io.File(ctx.filesDir, "shots/taste-dark.png").apply { parentFile!!.mkdirs() }.outputStream().use { shot.compress(Bitmap.CompressFormat.PNG, 100, it) }
                val x = n.positionOnScreen.x.toInt(); val y = (n.positionOnScreen.y + n.size.height / 2f).toInt()
                fun px(x: Int) = shot.getPixel(x, y).let { intArrayOf(Color.red(it), Color.green(it), Color.blue(it)) }
                val edge = px(x); val out = px(x - 8)
                val d = edge.indices.maxOf { kotlin.math.abs(edge[it] - out[it]) }
                assertTrue("edge ${edge.toList()} against ${out.toList()}", d >= 24)
            }
        } finally { if (!night) sh("cmd uimode night no") }
    }

    @Test fun withPhotoTextSearchOffOneLineSaysSoAndNothingIsRead() {
        photo()
        ActivityScenario.launch(HomeActivity::class.java).use {
            search()
            taste("$stem-photo.png")
            rule.onNodeWithTag("taste-picture", true).assertExists()
            rule.onNodeWithText("Photo text search is off", useUnmergedTree = true).assertExists()
            assertEquals(0, count("taste-text") + count("taste-copy"))
            assertEquals(0, PhotoText.count(ctx))
        }
    }

    @Test fun atFontTwoTheCopyButtonAndTheActionsAreReachable() {
        font = sh("settings get system font_scale").trim().takeIf { it.isNotEmpty() && it != "null" } ?: "1.0"
        sh("settings put system font_scale 2.0")
        photo()
        readPhotos()
        ActivityScenario.launch(HomeActivity::class.java).use {
            search()
            taste("$stem-photo.png")
            for (t in listOf("taste-copy", "taste-open", "taste-share")) rule.onNodeWithTag(t, true).performScrollTo().assertIsDisplayed()
            back()
            rule.onNodeWithTag("drawer-search").assert(hasText(stem))
        }
    }

    @Test fun theLicencesRowOpensALicenceText() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(10000) { count("glance-clock") == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            rule.waitUntil(8000) { count("settings") == 1 }
            rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("licences"))
            rule.onNodeWithTag("licences").performClick()
            rule.waitUntil(5000) { count("licence-0") == 1 }
            rule.onNodeWithText("Tesseract", useUnmergedTree = true).performClick()
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("licence-text") and hasText("Apache License", substring = true), true).fetchSemanticsNodes().isNotEmpty() }
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
            rule.waitUntil(5000) { count("licence-0") == 1 && count("licence-text") == 0 }
        }
    }
}
