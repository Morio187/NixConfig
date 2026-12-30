package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.ServerSocket

// the weather's fetch on a connection that never answers (the audit, 2026-12-22): it gives up, so the glance's clock,
// which waited on it once every 30 minutes, keeps ticking
class GlanceTest {
    @Test(timeout = 10_000) fun aSilentServerTimesOut() { // the old read, without timeouts, waited here for good
        ServerSocket(0).use { server -> // takes the connection, never answers
            val start = System.currentTimeMillis()
            val got = runCatching { fetch("http://127.0.0.1:${server.localPort}/", timeoutMs = 1500) }.getOrNull()
            val took = System.currentTimeMillis() - start
            assertNull(got)
            assertTrue("gave up after ${took} ms", took < 5000)
        }
    }

    // the steam keeps a path of each height: few on the Pixel's screen (density 3.0 to 3.5), however long it rises, and never
    // more than a sixth of a pixel off
    @Test fun theSteamsPathsAreFew() {
        val hs = (0..4000).flatMap { n -> (0 until 6).map { wisp(n / 4000f, it) * 3.5f } }
        assertTrue("${hs.map { wispStep(it) }.toSet().size} paths", hs.map { wispStep(it) }.toSet().size <= 160)
        assertTrue(hs.all { kotlin.math.abs(wispStep(it) / 3f - it) <= 0.17f })
    }

    // the steam by the Playing line: six wisps as tall as the laptop's (3 to 18), each its own and each on the move
    @Test fun theSteamRisesAndFalls() {
        val ts = (0..240).map { it / 240f }
        for (i in 0 until 6) {
            val hs = ts.map { wisp(it, i) }
            assertTrue("wisp $i: ${hs.min()}..${hs.max()}", hs.min() >= 3f - 1e-3f && hs.max() <= 18f + 1e-3f)
            assertTrue("wisp $i hardly moves", hs.max() - hs.min() > 10f)
            assertEquals("wisp $i loops", wisp(0f, i), wisp(1f, i), 1e-3f)
        }
        assertEquals("six different wisps", 6, (0 until 6).map { Math.round(wisp(0f, it) * 10) }.toSet().size)
    }

    @Test fun rainIsNamedOnlyBeforeItStarts() {
        val t = listOf(900L, 1800L, 2700L, 3600L)
        assertEquals(1800L, rainStart(t, listOf(0.0, 0.0, 0.4, 0.0), 1000)) // the sum at 2700 fell from 1800 on
        assertNull("the weather line says rain", rainStart(t, listOf(0.0, 0.0, 0.4, 0.0), 1000, 61))
        assertNull("raining now", rainStart(t, listOf(0.0, 0.3, 0.4, 0.0), 1000))
        assertNull("the past doesn't count", rainStart(t, listOf(0.5, 0.0, 0.0, 0.0), 1000))
        assertNull(rainStart(t, listOf(0.0, 0.05, 0.0, 0.0), 1000))
    }

    @Test fun theWeatherLineAddsOnlyWhatIsNear() {
        val sun = listOf("sunrise" to 100L, "sunset" to 9000L)
        assertEquals("rain in 14 min", soon(1800, sun, 1000))
        assertNull("rain begun, sunset far", soon(1800, sun, 1800))
        assertNull(soon(null, sun, 5399))
        assertTrue(soon(null, sun, 5400)!!.startsWith("sunset "))
        assertEquals("1 h 5 min", mins(3900)); assertEquals("1 h", mins(3600)); assertEquals("1 min", mins(1))
    }

    @Test fun theWorstWarningIsNamed() {
        val now = 1_000_000L
        val rain = Warning("heavy rain", "severe", now + 3600, now + 7200)
        assertTrue(warningLine(listOf(Warning("frost", "minor", now - 5, null), rain), now)!!.startsWith("Warning: heavy rain from "))
        assertTrue(warningLine(listOf(rain), now + 3600)!!.startsWith("Warning: heavy rain until "))
        assertEquals("Warning: frost", warningLine(listOf(Warning("frost", "minor", now - 5, null)), now))
        assertNull("over", warningLine(listOf(rain), now + 7200))
        assertNull("more than 12 hours off", warningLine(listOf(rain), now - 12 * 3600))
    }

    @Test fun onlyBadAirIsNamed() {
        assertNull(airLine(60)); assertEquals("Air: poor", airLine(61)); assertEquals("Air: extremely poor", airLine(101))
    }

    @Test fun aBirthdayIsNamedTheDayBeforeAndOnTheDay() {
        fun day(s: String) = java.time.LocalDate.parse(s)
        assertEquals(0, birthdayIn("1990-05-03", day("2026-05-03"))); assertEquals(1, birthdayIn("--05-03", day("2026-05-02")))
        assertEquals("over new year", 1, birthdayIn("1990-01-01", day("2026-12-31")))
        assertEquals("no 29 February this year", 0, birthdayIn("2000-02-29", day("2027-02-28")))
        assertNull(birthdayIn("1990-05-03", day("2026-05-04"))); assertNull(birthdayIn("May", day("2026-05-04")))
    }

    @Test fun theMorningMenuSaysOnlyWhatIsKnown() {
        assertEquals(listOf("Good morning", "Good afternoon", "Good afternoon", "Good evening"), listOf(11, 12, 17, 18).map { greeting(it) })
        assertEquals("Doors open at 07:12 on Wednesday 23 December. 1°, fog. Battery 84%, charging.", menu("07:12", "Wednesday 23 December", "1° · fog", 84, true))
        assertEquals("Doors open at 07:12 on Wednesday 23 December.", menu("07:12", "Wednesday 23 December", null, 0, false))
        fun at(h: Int, m: Int) = java.util.GregorianCalendar(2026, 11, 23, h, m).timeInMillis
        assertEquals(listOf("2026-12-22", "2026-12-23", "2026-12-23"), listOf(at(4, 59), at(5, 0), at(23, 59)).map { menuDay(it) })
    }

    @Test fun theGlanceSpeaksGerman() {
        val before = java.util.Locale.getDefault()
        try {
            java.util.Locale.setDefault(java.util.Locale.GERMANY)
            assertEquals("Regen in 14 min", soon(1800, emptyList(), 1000))
            assertTrue(soon(null, listOf("sunset" to 9000L), 5400)!!.startsWith("Sonnenuntergang "))
            assertEquals("Luft: schlecht", airLine(61))
            assertTrue(warningLine(listOf(Warning("Frost", "minor", 900, 5000)), 1000)!!.startsWith("Warnung: Frost bis "))
            assertEquals("Guten Morgen", greeting(8))
            assertEquals("the cat's window keeps its ids", "rain", Sky.of(61))
        } finally { java.util.Locale.setDefault(before) }
    }
}
