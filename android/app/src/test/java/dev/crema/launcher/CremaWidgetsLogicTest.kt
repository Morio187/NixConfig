package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar

// the widgets' pure parts: the clock's face for a look's font, the glance's weather line split, the date's turn
class CremaWidgetsLogicTest {
    @Test fun facesByName() {
        assertEquals(1, systemFace("Besley")) // the house
        assertEquals(1, systemFace("Cormorant Garamond"))
        assertEquals(3, systemFace("IBM Plex Mono"))
        assertEquals(3, systemFace("VT323"))
        assertEquals(3, systemFace("Ark Pixel 12px M latin"))
        assertEquals(2, systemFace("Barlow Semi Condensed"))
        assertEquals(2, systemFace("League Gothic"))
        assertEquals(4, systemFace("Dancing Script"))
        assertEquals(0, systemFace("Nunito"))
        assertEquals(0, systemFace("Jost*"))
    }

    // every font looks.json names gets a face, and the mono ones are never read as anything else
    @Test fun everyLookFontHasAFace() {
        val fonts = org.json.JSONObject(java.io.File("src/main/assets/looks.json").readText()).getJSONObject("fonts")
        for (n in fonts.keys()) {
            val f = systemFace(n)
            org.junit.Assert.assertTrue(n, f in 0..4)
            if ("Mono" in n) assertEquals(n, 3, f)
        }
    }

    @Test fun skySplits() {
        assertEquals("12°" to "partly cloudy", splitSky("12° · partly cloudy"))
        assertEquals("-3°" to null, splitSky("-3°"))
        assertEquals(null to null, splitSky(null))
    }

    @Test fun midnightIsTheNextOne() {
        val c = Calendar.getInstance().apply { set(2026, Calendar.DECEMBER, 31, 23, 59, 30) }
        val m = Calendar.getInstance().apply { timeInMillis = nextMidnight(c.timeInMillis) }
        assertEquals(2027, m.get(Calendar.YEAR))
        assertEquals(Calendar.JANUARY, m.get(Calendar.MONTH))
        assertEquals(1, m.get(Calendar.DAY_OF_MONTH))
        assertEquals(0, m.get(Calendar.HOUR_OF_DAY))
        val early = Calendar.getInstance().apply { set(2026, Calendar.DECEMBER, 22, 0, 0, 1) }
        assertEquals(23, Calendar.getInstance().apply { timeInMillis = nextMidnight(early.timeInMillis) }.get(Calendar.DAY_OF_MONTH))
    }
}
