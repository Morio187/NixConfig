package dev.crema.launcher

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Test

// the dock cat's idle draw follows the world it is told (catContext): rain brings its rain moves, music its music
// moves, and a clear day never a rain move
class CatMomentsTest {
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
}
