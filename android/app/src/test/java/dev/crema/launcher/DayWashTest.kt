package dev.crema.launcher

import androidx.compose.ui.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

class DayWashTest {
    private val berlin = ZoneId.of("Europe/Berlin")
    private fun hm(h: Int, m: Int) = h * 60 + m

    // Berlin's published times: 08:16 and 15:55 on 23 December, 04:43 and 21:33 on 21 June
    @Test fun sunTimesAreBerlins() {
        val (r1, s1) = DayWash.sunTimes(LocalDate.of(2026, 12, 23), berlin)
        assertTrue("winter sunrise $r1", Math.abs(r1 - hm(8, 16)) <= 4); assertTrue("winter sunset $s1", Math.abs(s1 - hm(15, 55)) <= 4)
        val (r2, s2) = DayWash.sunTimes(LocalDate.of(2026, 6, 21), berlin)
        assertTrue("summer sunrise $r2", Math.abs(r2 - hm(4, 43)) <= 4); assertTrue("summer sunset $s2", Math.abs(s2 - hm(21, 33)) <= 4)
    }

    @Test fun phasesFollowTheSun() {
        fun at(h: Int, m: Int) = DayWash.phase(LocalDateTime.of(2026, 12, 23, h, m), berlin)
        assertEquals("night", at(3, 0))
        assertEquals("dawn", at(8, 0))
        assertEquals("day", at(12, 0))
        assertEquals("dusk", at(16, 20))
        assertEquals("night", at(21, 0))
        assertEquals(Color.Transparent, DayWash.wash("day"))
    }

    // the night's roast turns a middling still (0.63) to dark ground; a pale one (0.9) stays light; no wash changes nothing
    @Test fun theWashCountsInTheGround() {
        val night = DayWash.wash("night")
        assertTrue(WallTone.washed(0.63f, night) < 0.5f)
        assertTrue(WallTone.washed(0.9f, night) >= 0.5f)
        assertEquals(0.63f, WallTone.washed(0.63f, Color.Transparent), 0f)
        assertTrue(WallTone.washed(0.63f, DayWash.wash("dusk")) >= 0.5f)
        // "Darken behind home" at 30 % turns the same still to dark ground, with or without a wash
        assertEquals(0.441f, WallTone.washed(0.63f, Color.Transparent, 0.3f), 0.001f)
    }
}
