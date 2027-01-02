package dev.crema.launcher

import androidx.compose.runtime.BroadcastFrameClock
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.cancel
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.abs

// The cat on the moving wallpaper has no screen to give it frames: it is drawn 15 times a second while a part moves, and not
// once while it holds a pose, after it has settled or once it is hidden. Its moves are baked in: none may need a prop.
class LiveCatTest {
    private val baked = JSONObject(File("src/main/assets/cat-default.json").readText())

    private fun onItsThread(test: suspend (CoroutineScope, BroadcastFrameClock) -> Unit) {
        val thread = Executors.newSingleThreadExecutor()
        val clock = BroadcastFrameClock()
        val scope = CoroutineScope(thread.asCoroutineDispatcher() + clock + Job())
        try { runBlocking { withContext(thread.asCoroutineDispatcher()) { test(scope, clock) } } } finally { scope.cancel(); thread.shutdownNow() }
    }

    @Test fun itIsDrawnOnlyWhileItMoves() = onItsThread { scope, clock ->
        val rig = CatRig(scope).apply { init("""{"hy":0,"stand":0,"bx":0,"eyes":"shut"}""") }
        var drawn = 0
        frames(rig, clock) { drawn++ }
        assertEquals("at rest", 0, drawn)
        rig.play(JSONArray("""[{"d":600,"hy":-4,"h":1000}]""")) { null }
        val job = scope.launch { frames(rig, clock) { drawn++ } }
        delay(350)
        assertTrue("half way, not jumped: ${rig["hy"]}", rig["hy"] < -0.2f && rig["hy"] > -3.9f)
        delay(500)
        assertEquals(-4f, rig["hy"], 0.01f)
        assertTrue("about 15 a second: $drawn", drawn in 6..14)
        val held = drawn
        delay(400)
        assertEquals("while it holds", held, drawn)
        job.join()
        assertFalse(rig.busy); assertEquals(0f, rig["hy"], 0.01f)
        rig.play(JSONArray("""[{"d":900,"hy":-4}]""")) { null }
        val again = scope.launch { frames(rig, clock) { drawn++ } }
        delay(250)
        again.cancelAndJoin()
        val hidden = drawn
        delay(500)
        assertEquals("hidden in the middle of a move", hidden, drawn)
    }

    @Test fun everyBakedMoveEndsAsleepAndNeedsNoProp() = onItsThread { scope, clock ->
        val rest = baked.getJSONObject("rest"); val asleep = baked.getJSONObject("asleep")
        for (k in asleep.keys()) rest.put(k, asleep.get(k))
        val live = baked.getJSONArray("live")
        assertTrue(live.length() >= 4)
        for (i in 0 until live.length()) {
            val m = live.getJSONObject(i); val n = m.getString("n"); val s = m.getJSONArray("s")
            for (j in 0 until s.length()) for (p in listOf("p1", "p2")) assertEquals("$n brings a prop", "", s.getJSONObject(j).optString(p))
            val rig = CatRig(scope).apply { init(rest.toString()); wake = baked.getJSONObject("wake") }
            var far = 0f
            rig.play(s, m.getBoolean("lies")) { null }
            frames(rig, clock) { far = maxOf(far, abs(rig["bx"])) }
            assertTrue("$n stays where it lies: $far", far <= 4)
            for (k in listOf("ring", "hx", "hy", "stand", "sit", "mouth")) assertEquals("$n: $k", rest.getDouble(k).toFloat(), rig[k], 0.01f)
            assertEquals("$n: eyes", "shut", rig.eyes)
        }
    }
}
