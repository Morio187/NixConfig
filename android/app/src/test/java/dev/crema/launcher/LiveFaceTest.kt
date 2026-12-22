package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

// the live clock's hands and the live calendar's page (LiveIcons.kt)
class LiveFaceTest {
    @Test fun handsPointWhereAClocksWould() {
        assertEquals(0f, LiveFace.hourAngle(0, 0), 0f)
        assertEquals(90f, LiveFace.hourAngle(15, 0), 0f) // three in the afternoon: twelve hours round
        assertEquals(15f, LiveFace.hourAngle(12, 30), 0f) // half past twelve: the hour hand halfway to one
        assertEquals(180f, LiveFace.minuteAngle(30), 0f)
        assertEquals(359.5f, LiveFace.hourAngle(23, 59), 0f)
        assertEquals(354f, LiveFace.minuteAngle(59), 0f)
    }

    @Test fun thePageShowsTheWeekdayAndTheDate() {
        assertEquals("TUE" to "22", LiveFace.dayText(LocalDate.of(2026, 12, 22), Locale.US))
        assertEquals("FRI" to "1", LiveFace.dayText(LocalDate.of(2027, 1, 1), Locale.US))
        assertEquals("DI" to "22", LiveFace.dayText(LocalDate.of(2026, 12, 22), Locale.GERMANY)) // "Di." loses its dot
    }
}
