package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

// the bar's readings on the phone (Bar.kt, Centre.kt): the charge kept for the coffee level, the brew's ends, the
// forecast board's hours and the beads on the glass
class BarTest {
    @Test fun theChargeIsKeptAWeekAndReadBack() {
        val now = 10 * 86400L
        val l = listOf(Triple(now - 8 * 86400, 50, false), Triple(now - 3600, 80, true), Triple(now, 81, true))
        val kept = Power.keep(l, now)
        assertEquals("older than a week goes", l.drop(1), kept)
        assertEquals(kept, Power.decode(Power.encode(kept)))
        assertEquals("a broken entry is skipped", listOf(Triple(1L, 2, false)), Power.decode("1,2,0;x,y;"))
        assertEquals(emptyList<Triple<Long, Int, Boolean>>(), Power.decode(""))
    }

    @Test fun theBatterySaysItsHealthInWords() {
        assertEquals("Good", Power.healthWord(2)); assertEquals("Too hot", Power.healthWord(3)); assertEquals("Not reported", Power.healthWord(1))
    }

    @Test fun aBrewEndsAsTheLaptopsDoes() {
        val (t, x, next) = Brew.ended(5, pomodoro = false, resting = false, lateMs = 0)
        assertEquals("Your brew is ready", t); assertEquals("The 5-minute timer is done.", x); assertNull(next)
        assertEquals(5, Brew.ended(25, pomodoro = true, resting = false, lateMs = 2000).third)
        assertEquals(25, Brew.ended(5, pomodoro = true, resting = true, lateMs = 2000).third)
        val slept = Brew.ended(25, pomodoro = true, resting = false, lateMs = 3_600_000)
        assertEquals("Pomodoro stopped", slept.first); assertNull("no break after hours away", slept.third)
    }

    @Test fun theForecastBoardShowsTheNextSixHours() {
        val now = 1_766_500_000L / 3600 * 3600 + 600 // ten past an hour
        val times = (-2..8).map { now - 600 + it * 3600L }
        val json = """{"utc_offset_seconds":3600,"hourly":{"time":${times},"temperature_2m":${times.indices.map { it + 0.4 }},
            "weather_code":${times.indices.map { if (it == 3) 95 else 0 }},"is_day":${times.indices.map { 1 }}}}"""
        val h = Forecast.parse(json, now)
        assertEquals(6, h.size)
        assertEquals("the hour now first", ((times[2] + 3600) / 3600 % 24).toInt(), h[0].hour.toInt())
        assertEquals(2, h[0].temp); assertEquals("storm", h[1].kind); assertEquals("clear", h[0].kind)
    }

    @Test fun theBeadsStayPut() {
        val a = scatter(36); assertEquals(a, scatter(36)); assertEquals(36, a.size)
        assertTrue(a.all { (x, y, s) -> x in 0f..1f && y in 0f..1f && s in 0f..1f })
    }

    @Test fun theClockNamesTheWeekAndTheDay() {
        val c = java.util.Calendar.getInstance().apply { clear(); set(2026, java.util.Calendar.FEBRUARY, 1) }
        assertTrue(weekLine(c), weekLine(c).endsWith("day 32"))
    }
}
