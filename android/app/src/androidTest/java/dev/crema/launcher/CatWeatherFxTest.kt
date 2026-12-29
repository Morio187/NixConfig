package dev.crema.launcher

import android.content.Context
import android.graphics.Bitmap
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import kotlin.math.abs

// The two weather looks the laptop draws with effects (CafeCat fx.fade, fx.puddle), each beside the same look without
// its effect, lying at rest on espresso: the fog cat thins toward its tail, the drizzle cat stands in its puddle.
// files/shots/cat-weather-fx.png is the proof
class CatWeatherFxTest {
    @get:Rule val rule = createComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val bg = 0xff2b2724.toInt()

    // how far a box of cat units (the canvas is 60 units wide, the cat's 0 at 14, 16) differs from the ground, summed
    private fun ink(b: Bitmap, x0: Float, x1: Float, y0: Float = -14f, y1: Float = 22f): Long {
        val k = b.width / 60f; var s = 0L
        for (y in ((16 + y0) * k).toInt() until minOf(b.height, ((16 + y1) * k).toInt()))
            for (x in ((14 + x0) * k).toInt() until minOf(b.width, ((14 + x1) * k).toInt())) {
                val p = b.getPixel(x, y)
                s += abs((p shr 16 and 0xff) - (bg shr 16 and 0xff)) + abs((p shr 8 and 0xff) - (bg shr 8 and 0xff)) + abs((p and 0xff) - (bg and 0xff))
            }
        return s
    }
    // pixels of the puddle's water (#9fb4c4), give or take its edge's blend
    private fun water(b: Bitmap) = (0 until b.height).sumOf { y -> (0 until b.width).count { x -> val p = b.getPixel(x, y)
        abs((p shr 16 and 0xff) - 0x9f) < 8 && abs((p shr 8 and 0xff) - 0xb4) < 8 && abs((p and 0xff) - 0xc4) < 8 } }

    @Test fun fogThinsToTheTailAndDrizzleStandsInAPuddle() {
        val j = runBlocking { CatJs.open(ctx) }!!
        val rest = runBlocking { j.call("catRest") }
        fun look(id: String) = JSONObject(runBlocking { j.call("catLook", id, false, "") })
        fun without(lk: JSONObject, f: String) = JSONObject(lk.toString()).also { it.getJSONObject("fx").put(f, false) }
        val fog = look("wx-fog-mist"); val damp = look("wx-drizzle-damp")
        assertTrue("the fog look fades", fog.getJSONObject("fx").optBoolean("fade"))
        assertTrue("the drizzle look has its puddle", damp.getJSONObject("fx").optBoolean("puddle"))
        val looks = listOf(fog, without(fog, "fade"), damp, without(damp, "puddle"))
        rule.setContent {
            val scope = rememberCoroutineScope()
            val rigs = looks.map { CatRig(scope).also { r -> r.init(rest) } }
            // two by two: four in a row ran past the screen's edge, and a cat out of sight has no size to capture
            Column(Modifier.background(Color(bg)).testTag("sheet")) {
                for (r in 0..1) Row {
                    for (i in 2 * r..2 * r + 1) Canvas(Modifier.size(180.dp, 120.dp).testTag("cat$i")) {
                        val k = size.width / 60f
                        translate(14 * k, 16 * k) { scale(k, k, pivot = Offset.Zero) { drawCat(rigs[i], looks[i], Color(0x55000000), 0f, true) } }
                    }
                }
            }
        }
        rule.waitForIdle()
        val shots = looks.indices.map { rule.onNodeWithTag("cat$it").captureToImage().asAndroidBitmap() }
        java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "cat-weather-fx.png").outputStream().use {
            rule.onNodeWithTag("sheet").captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, it) }
        // the head end (left of 11, the mask whole) as with no fog; the tail end (right of 24, under half) far fainter
        val head = ink(shots[0], -12f, 11f).toDouble() / ink(shots[1], -12f, 11f)
        val tail = ink(shots[0], 24f, 42f).toDouble() / ink(shots[1], 24f, 42f)
        assertTrue("fog: head whole ($head)", head > 0.9)
        assertTrue("fog: tail end fainter than the head ($tail vs $head)", tail < 0.5 * head)
        // the puddle's water shows round the drizzle cat, and none without its puddle
        val wet = water(shots[2]); val dry = water(shots[3])
        assertTrue("drizzle: its puddle is drawn ($wet water pixels, $dry without)", wet > 200 && dry < 20)
    }
}
