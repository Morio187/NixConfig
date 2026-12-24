package dev.crema.launcher

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.unit.Velocity
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.Locale

// the left-most page (Today.kt): when its events start, which to-dos are open, and the pull past page 1 that opens it
class TodayTest {
    private val zone = ZoneId.of("Europe/Berlin")
    private fun at(d: Int, h: Int, m: Int = 0) = ZonedDateTime.of(2026, 12, d, h, m, 0, 0, zone).toInstant().toEpochMilli()
    private fun utcMidnight(d: Int) = ZonedDateTime.of(2026, 12, d, 0, 0, 0, 0, java.time.ZoneOffset.UTC).toInstant().toEpochMilli()
    private val now = at(23, 10) // a Wednesday

    @Test fun eventsSayWhen() {
        assertEquals("Now", Today.whenOf(at(23, 9, 30), false, now, zone, Locale.UK))
        assertEquals("Today 14:05", Today.whenOf(at(23, 14, 5), false, now, zone, Locale.UK))
        assertEquals("Tomorrow 09:00", Today.whenOf(at(24, 9), false, now, zone, Locale.UK))
        assertEquals("Fri 18:30", Today.whenOf(at(25, 18, 30), false, now, zone, Locale.UK))
        // all day: no time; its date read at midnight UTC, not shifted a day by the phone's zone
        assertEquals("Today", Today.whenOf(utcMidnight(23), true, now, zone, Locale.UK))
        assertEquals("Tomorrow", Today.whenOf(utcMidnight(24), true, now, zone, Locale.UK))
        assertEquals("Today", Today.whenOf(utcMidnight(22), true, now, zone, Locale.UK)) // begun yesterday, still on
    }

    @Test fun eventsSayWhenOnATwelveHourPhone() {
        assertEquals("Today 2:05 PM", Today.whenOf(at(23, 14, 5), false, now, zone, Locale.US, h24 = false))
        assertEquals("Tomorrow 9:00 AM", Today.whenOf(at(24, 9), false, now, zone, Locale.US, h24 = false))
        assertEquals("Tomorrow", Today.whenOf(utcMidnight(24), true, now, zone, Locale.US, h24 = false)) // all day: still no time
    }

    @Test fun screenTimesTopThreeOnlyListedApps() {
        val day = mapOf("a" to 50L, "hidden" to 90L, "b" to 70L, "c" to 10L, "d" to 30L)
        assertEquals(listOf("b" to 70L, "a" to 50L, "d" to 30L), Today.topApps(day, setOf("a", "b", "c", "d")))
        assertEquals(listOf("a" to 50L), Today.topApps(day, setOf("a")))
    }

    @Test fun onlyOpenToDos() {
        assertEquals(listOf("milk", "call mum"), Today.openTodos("-milk\nxbeans\n-call mum\n-\n\n"))
        assertEquals(emptyList<String>(), Today.openTodos(""))
    }

    @Test fun aPullPastPageOneOpensOncePerPull() {
        var opened = 0
        val pull = Today.Pull(100f, { 1f }) { opened++ }
        fun drag(dx: Float) = pull.onPostScroll(Offset.Zero, Offset(dx, 0f), NestedScrollSource.UserInput)
        drag(60f); assertEquals(0, opened)
        drag(-10f); drag(60f); assertEquals("a pull back starts over", 0, opened)
        drag(60f); assertEquals(1, opened)
        drag(300f); assertEquals("once a pull", 1, opened)
        runBlocking { pull.onPreFling(Velocity.Zero) } // the finger lifts
        drag(150f); assertEquals(2, opened)
        val rtl = Today.Pull(100f, { -1f }) { opened++ }
        rtl.onPostScroll(Offset.Zero, Offset(150f, 0f), NestedScrollSource.UserInput); assertEquals("right to left: the other way", 2, opened)
        rtl.onPostScroll(Offset.Zero, Offset(-150f, 0f), NestedScrollSource.UserInput); assertEquals(3, opened)
    }
}
