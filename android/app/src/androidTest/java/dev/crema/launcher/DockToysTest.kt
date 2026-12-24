package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.io.File

// the bar furniture out on the laptop (club.json:shelf) lies beside the dock cat, as on the bar: drawn left of it, in
// the order it went out, in its full drawing (ToyArt.kt)
class DockToysTest {
    @get:Rule val rule = createComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun theShelfLiesBesideTheDockCat() {
        val doc = File(ctx.filesDir, "sync-doc.json")
        val had = doc.takeIf { it.exists() }?.readText()
        try {
            val shelf = JSONObject().put("v", JSONArray(listOf("yarn", "sofa?", "crown"))).put("t", 1).put("d", "laptop")
            doc.writeText(JSONObject().put("fields", JSONObject().put("club.json:shelf", shelf)).put("counters", JSONObject()).toString())
            DockToys.drawn = emptyList()
            runBlocking { CatJs.awaitOpen(ctx) }
            rule.setContent {
                Box(Modifier.fillMaxWidth().background(Color.White).testTag("dock-cat"), contentAlignment = Alignment.TopEnd) {
                    Cat(132.dp, "house", Color(0x40000000), still = false, room = 60)
                }
            }
            rule.waitUntil(15000) { DockToys.drawn == listOf("yarn", "crown") }
            rule.waitForIdle()
            // the yarn's red, left of the cat's own 132 dp
            val shot = rule.onNodeWithTag("dock-cat").captureToImage().asAndroidBitmap()
            java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "dock-toys.png").outputStream().use { shot.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) } // for the eye
            val catLeft = shot.width - (132 * ctx.resources.displayMetrics.density).toInt()
            var red = 0
            for (x in 0 until catLeft step 2) for (y in 0 until shot.height step 2) {
                val c = shot.getPixel(x, y)
                if (android.graphics.Color.red(c) - android.graphics.Color.green(c) > 60 && android.graphics.Color.red(c) - android.graphics.Color.blue(c) > 60) red++
            }
            assertTrue("the yarn ball drawn left of the cat: $red red pixels", red > 20)
        } finally {
            if (had != null) doc.writeText(had) else doc.delete()
        }
    }
}
