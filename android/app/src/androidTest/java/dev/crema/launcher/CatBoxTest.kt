package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.io.File

// the lying cat's real extent (body and tail, no shadow) as the club's profile card draws it: SkinPreview in a 96 dp box
// (Club.kt), measured on a wide ground around it, since the canvas does not clip. Written to files/shots/catbox.txt
class CatBoxTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun theLyingCatsExtentOnTheProfileCard() {
        ctx.getSharedPreferences("crema-cat", Context.MODE_PRIVATE).edit().remove("rest").commit() // the plain rest: lying
        val ox = 100; val oy = 80
        rule.setContent {
            Box(Modifier.size(300.dp, 220.dp).background(Color.White).testTag("ground")) {
                SkinPreview("house", false, Color.Transparent, Modifier.offset(ox.dp, oy.dp).width(96.dp).aspectRatio(30f / 16f))
            }
        }
        val dp = ctx.resources.displayMetrics.density
        var box = IntArray(4)
        rule.waitUntil(10000) {
            val b = rule.onNodeWithTag("ground").captureToImage().asAndroidBitmap()
            val px = IntArray(b.width * b.height).also { b.getPixels(it, 0, b.width, 0, 0, b.width, b.height) }
            var l = b.width; var t = b.height; var r = -1; var bt = -1
            for (y in 0 until b.height) for (x in 0 until b.width) if (px[y * b.width + x] and 0xffffff != 0xffffff) {
                if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > bt) bt = y
            }
            box = intArrayOf(l, t, r, bt); r >= 0
        }
        val (l, t, r, b) = listOf(box[0], box[1], box[2] + 1, box[3] + 1).map { it / dp } // edges: the last pixel row ends one further
        val line = "card box 96 x %.1f dp at (0,0); drawn extent left %.1f top %.1f right %.1f bottom %.1f dp (width %.1f, height %.1f)"
            .format(96 * 16 / 30f, l - ox, t - oy, r - ox, b - oy, r - l, b - t)
        File(ctx.filesDir, "shots/catbox.txt").apply { parentFile!!.mkdirs() }.writeText(line + "\n")
        android.util.Log.i("crema-catbox", line)
        val shot = rule.onNodeWithTag("ground").captureToImage().asAndroidBitmap()
        File(ctx.filesDir, "shots/catbox.png").outputStream().use { shot.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        // all of it inside the card's box, so no card cuts off a paw, the tail or the ears
        assertTrue(line, l - ox >= 0f && t - oy >= 0f && r - ox <= 96f && b - oy <= 96 * 16 / 30f)
    }
}
