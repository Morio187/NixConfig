package dev.crema.launcher

import android.app.LocaleManager
import android.content.Context
import android.os.LocaleList
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.dp
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.io.File

// the looks' own pens on screen (Pens.kt): the nib's seven copies as faint as their tint, and a small drawing of fill only
class PensLookTest {
    @get:Rule val rule = createComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    // one pen drawing in black on white, as pixels
    private fun drawn(set: String, name: String, alpha: Float, size: Int): android.graphics.Bitmap {
        Pens.load(ctx)
        rule.setContent {
            Box(Modifier.size(size.dp).background(Color.White).testTag("p")) {
                Canvas(Modifier.fillMaxSize()) { pen(ctx, set, name, Color.Black.copy(alpha = alpha)) }
            }
        }
        return rule.onNodeWithTag("p").captureToImage().asAndroidBitmap()
    }

    private fun reds(b: android.graphics.Bitmap) = IntArray(b.width * b.height).also { b.getPixels(it, 0, b.width, 0, 0, b.width, b.height) }.map { (it shr 16) and 0xff }

    @Test fun theNibIsAsFaintAsItsTint() {
        val r = reds(drawn("nib", "settings", 0.4f, 48))
        val ink = r.filter { it < 250 }
        assertTrue("the nib drew (${ink.size} px)", ink.size > 100)
        // black at 0.4 over white is 153: copies piled up without the layer would go darker
        assertTrue("darkest pixel ${r.min()} is no darker than the tint", r.min() >= 147)
        val core = ink.count { it in 147..160 }
        assertTrue("most of the ink is at the tint's one level ($core of ${ink.size})", core > ink.size / 3)
    }

    @Test fun aSmallDrawingOfFillOnlyDraws() {
        Pens.load(ctx)
        val s = Pens.kit!!.sets.getValue("circuit").getValue("settings").s
        assertNotNull(s); assertNull("its small d is empty", s!!.d); assertNotNull("it has fill", s.fill)
        val r = reds(drawn("circuit", "settings", 1f, 16))
        assertTrue("the 16 dp gear is drawn (${r.count { it < 128 }} dark px)", r.count { it < 128 } > 20)
    }

}

// the control centre's penned toggles in German at the largest font: nothing cut off
class PensCentreTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun theCentreInGermanAtTheLargestFontCutsNothingOff() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val locales = ctx.getSystemService(LocaleManager::class.java)
        val font = sh("settings get system font_scale").trim()
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val was = prefs.getString("look", null)
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        try {
            ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
            InstrumentationRegistry.getInstrumentation().runOnMainSync { locales.applicationLocales = LocaleList.forLanguageTags("de") }
            sh("settings put system font_scale 2.0")
            for (look in listOf("", "greathall", "frontier")) {
                prefs.edit().putString("look", look).commit()
                ActivityScenario.launch(HomeActivity::class.java).use {
                    rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
                    rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
                    rule.waitUntil(5000) { rule.onAllNodes(hasText("Mehr")).fetchSemanticsNodes().isNotEmpty() }
                    rule.onNodeWithText("Mehr").performClick()
                    val centre = hasText("Kontrollzentrum") or hasText("Control centre")
                    rule.waitUntil(5000) { rule.onAllNodes(centre).fetchSemanticsNodes().isNotEmpty() }
                    rule.onAllNodes(centre).onFirst().performClick()
                    rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("centre"), true).fetchSemanticsNodes().isNotEmpty() }
                    rule.waitForIdle()
                    val cut = mutableListOf<String>()
                    for (n in rule.onAllNodes(hasAnyAncestor(hasTestTag("centre")) and SemanticsMatcher.keyIsDefined(SemanticsProperties.Text), true).fetchSemanticsNodes()) {
                        val text = n.config[SemanticsProperties.Text].joinToString()
                        val res = mutableListOf<TextLayoutResult>()
                        n.config.getOrNull(SemanticsActions.GetTextLayoutResult)?.action?.invoke(res)
                        // a line may end only at a space: a word broken in the middle is cut off
                        val t = res.firstOrNull() ?: continue
                        for (i in 0 until t.lineCount - 1) {
                            val end = t.getLineEnd(i)
                            if (end in 1 until text.length && !text[end - 1].isWhitespace() && !text[end].isWhitespace()) cut += "$text (broken at $end)"
                        }
                    }
                    Thread.sleep(1000) // the sheet's fade in runs on the real clock: a picture before it ends shows home through it
                    d.takeScreenshot(File(ctx.filesDir, "shots/centre-de-2.0-${look.ifEmpty { "house" }}.png").apply { parentFile!!.mkdirs() })
                    rule.onAllNodes(hasTestTag("toggle-bluetooth"), true).onFirst().performScrollTo()
                    rule.waitForIdle()
                    d.takeScreenshot(File(ctx.filesDir, "shots/centre-de-2.0-${look.ifEmpty { "house" }}-toggles.png"))
                    repeat(3) { rule.onNodeWithTag("centre", true).performTouchInput { swipeUp() } }
                    rule.waitForIdle()
                    d.takeScreenshot(File(ctx.filesDir, "shots/centre-de-2.0-${look.ifEmpty { "house" }}-end.png"))
                    assertEquals("$look: text cut off in the centre", emptyList<String>(), cut)
                }
            }
        } finally {
            InstrumentationRegistry.getInstrumentation().runOnMainSync { locales.applicationLocales = LocaleList.getEmptyLocaleList() }
            // and through the shell: the call above alone left the app in German for the next runs (the emulator keeps its data)
            sh("cmd locale set-app-locales ${ctx.packageName} --user current --locales \"\"")
            sh("settings put system font_scale ${font.takeIf { it.toFloatOrNull() != null } ?: "1.0"}")
            prefs.edit().apply { if (was == null) remove("look") else putString("look", was) }.commit()
        }
    }
}
