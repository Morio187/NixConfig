package dev.crema.launcher

import android.app.usage.UsageEvents.Event
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate
import java.time.ZoneId

class ScreenTimeTest {
    private val zone = ZoneId.of("Europe/Berlin")
    private fun at(day: Int, h: Int, m: Int = 0) = LocalDate.of(2026, 12, day).atTime(h, m).atZone(zone).toInstant().toEpochMilli()
    private val min = 60_000L

    @Test fun frontTimeByAppAndDay() {
        val ev = listOf(
            ScreenTime.Ev("maps", Event.ACTIVITY_RESUMED, at(22, 9)), ScreenTime.Ev("maps", Event.ACTIVITY_PAUSED, at(22, 9, 30)),
            ScreenTime.Ev("crema", Event.ACTIVITY_RESUMED, at(22, 9, 30)), // home: not counted
            ScreenTime.Ev("chat", Event.ACTIVITY_RESUMED, at(22, 10)), ScreenTime.Ev("chat", Event.ACTIVITY_RESUMED, at(22, 10, 5)), // twice: one stretch
            ScreenTime.Ev("x", Event.SCREEN_NON_INTERACTIVE, at(22, 10, 20)),
            // one app's screen to its next: A paused, B resumed, A stopped a moment later; B goes on until it pauses
            ScreenTime.Ev("mail", Event.ACTIVITY_RESUMED, at(22, 12)), ScreenTime.Ev("mail", Event.ACTIVITY_PAUSED, at(22, 12, 10)),
            ScreenTime.Ev("mail", Event.ACTIVITY_RESUMED, at(22, 12, 10)), ScreenTime.Ev("mail", Event.ACTIVITY_STOPPED, at(22, 12, 11)),
            ScreenTime.Ev("mail", Event.ACTIVITY_PAUSED, at(22, 12, 30)),
            ScreenTime.Ev("maps", Event.ACTIVITY_RESUMED, at(22, 23, 50)), ScreenTime.Ev("maps", Event.ACTIVITY_PAUSED, at(23, 0, 10)), // over midnight
            ScreenTime.Ev("chat", Event.ACTIVITY_RESUMED, at(23, 8)), // still in front: until now
        )
        val d = ScreenTime.tally(ev, at(23, 8, 15), zone, "crema")
        assertEquals(mapOf("maps" to 40 * min, "chat" to 20 * min, "mail" to 30 * min), d[LocalDate.of(2026, 12, 22)])
        assertEquals(mapOf("maps" to 10 * min, "chat" to 15 * min), d[LocalDate.of(2026, 12, 23)])
    }

    @Test fun spans() {
        assertEquals("under a minute", ScreenTime.span(30_000))
        assertEquals("38 min", ScreenTime.span(38 * min))
        assertEquals("2 h", ScreenTime.span(120 * min))
        assertEquals("2 h 14 min", ScreenTime.span(134 * min))
    }
}
