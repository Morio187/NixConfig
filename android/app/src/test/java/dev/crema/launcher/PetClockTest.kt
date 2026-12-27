package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// the dock cat's pets count as the bar cat's do (CafeCat.qml: calm 900 ms, a swat after 10 s, then a 4 s cooldown)
class PetClockTest {
    // strokes: (start, length) in ms, each moving every 50 ms; how many pets they count
    private fun pets(vararg strokes: Pair<Long, Long>): Int {
        val c = PetClock()
        return strokes.sumOf { (at, len) -> (at..at + len step 50).count { c.move(it) } }
    }

    @Test fun tenQuickStrokesApartAreTenPets() = assertEquals(10, pets(*Array(10) { it * 1500L to 300L }))
    @Test fun strokesWithin900msAreOnePet() = assertEquals(1, pets(*Array(10) { it * 1000L to 300L })) // 700 ms gaps
    @Test fun aLongPetSwatsThenWaits() {
        assertEquals(1, pets(0L to 10_000L)) // 10 s exactly: no swat yet
        assertEquals(1, pets(0L to 13_000L)) // swat at 10.05 s, cooldown to 14.05 s
        assertEquals(2, pets(0L to 14_500L)) // petted again once the cooldown is over
        assertEquals(1, pets(0L to 10_100L, 11_100L to 300L)) // a new stroke in the cooldown: none
        assertEquals(2, pets(0L to 10_100L, 14_200L to 300L))
    }
    @Test fun theSwatComesOnceAndCoolsDown() {
        val c = PetClock(); var swats = 0
        for (t in 0L..13_000L step 50) { c.move(t); if (c.swatted()) swats++ }
        assertEquals("one swat for one long pet", 1, swats)
        assertEquals("still cooling 2.9 s after it", true, c.cooling(13_000))
        assertEquals("not after 4 s", false, c.cooling(14_100))
    }
}
