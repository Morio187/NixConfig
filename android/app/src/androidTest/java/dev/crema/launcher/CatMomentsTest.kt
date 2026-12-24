package dev.crema.launcher

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.dp
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

// the dock cat's idle draw follows the world it is told (catContext): rain brings its rain moves, music its music
// moves, and a clear day never a rain move
class CatMomentsTest {
    @get:Rule val rule = createComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val rain = setOf("a raindrop", "shakes off the rain")
    private val music = setOf("bobs to the music", "dances")

    private fun picks(cx: String): Set<String> = runBlocking {
        val j = CatJs.open(ctx)!!
        (1..400).map { JSONObject(j.call("catPick", cx, "[]", "[]", 60, false)).getString("n") }.toSet()
    }

    @Test fun rainAndMusicBringTheirMoves() {
        val wet = picks(catContext(5, 12, false, "rain", true, null))
        assertTrue("rain: $wet", wet.any { it in rain })
        val loud = picks(catContext(5, 12, true, "cloudy", true, null))
        assertTrue("music: $loud", loud.any { it in music })
        val dry = picks(catContext(5, 12, false, null, true, null))
        assertTrue("a clear day: $dry", dry.none { it in rain || it in music })
    }

    // a new app's dot: it bats once; another notification of the same app (the same dot) and a new dot under Less
    // motion: not again
    @Test fun aNewDotMakesItBatOnce() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val was = Dots.apps.value
        val calm = prefs.contains("still"); val calmWas = prefs.getBoolean("still", false)
        try {
            prefs.edit().putBoolean("still", false).commit()
            runBlocking { CatJs.awaitOpen(ctx) }
            rule.setContent { Cat(132.dp, "house", Color(0x40000000), still = false, room = 60) }
            Thread.sleep(3000) // its sandbox and first look are in
            val start = CatBats.count
            rule.runOnIdle { Dots.apps.value = was + "dev.crema.fake.one#0" }
            rule.waitUntil(5000) { CatBats.count == start + 1 }
            Thread.sleep(6000) // the bat played out
            rule.runOnIdle { Dots.apps.value = was + "dev.crema.fake.one#0" } // the same app again: the same set of dots
            Thread.sleep(2000)
            assertEquals("the same app's second notification", start + 1, CatBats.count)
            prefs.edit().putBoolean("still", true).commit()
            rule.runOnIdle { Dots.apps.value = was + "dev.crema.fake.one#0" + "dev.crema.fake.two#0" }
            Thread.sleep(2000)
            assertEquals("a new dot under Less motion", start + 1, CatBats.count)
        } finally {
            prefs.edit().apply { if (calm) putBoolean("still", calmWas) else remove("still") }.commit()
            Dots.apps.value = was
        }
    }
}
