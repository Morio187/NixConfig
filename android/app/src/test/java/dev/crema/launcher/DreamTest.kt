package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

// the screensaver's wandering, over two days of minutes
class DreamTest {
    private val start = 29_000_000L // minutes since 1970, about now
    private val path = (0L until 2 * 24 * 60).map { drift(start + it) }

    @Test fun itStaysNearTheCentre() = path.forEach {
        assertTrue("$it", abs(it.x) <= DRIFT_X && abs(it.y) <= DRIFT_Y)
    }
    @Test fun everyMinuteIsASmallStep() = path.zipWithNext().forEach { (a, b) ->
        val step = (b - a).getDistance()
        assertTrue("$a to $b", step > 0f && step < 2.6f)
    }
    @Test fun noSpotIsLitForLong() { // a glyph's stroke is about 4 dp: no such cell holds the scene for a tenth of the time
        val most = path.groupingBy { (it.x / 4).toInt() to (it.y / 4).toInt() }.eachCount().values.max()
        assertTrue("$most of ${path.size}", most < path.size / 10)
        assertEquals(DRIFT_X, path.maxOf { it.x }, 0.5f)
        assertEquals(DRIFT_Y, path.maxOf { it.y }, 0.5f)
    }
}
