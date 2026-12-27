package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// what drifts past the cat's place's window (CatPlace.kt drifts), as CatRoom.qml's two Drifts
class PlaceDriftTest {
    @Test fun leavesInAutumnAndDropsInTheRain() {
        assertEquals(listOf("leaf" to 7), drifts(9, "clear"))
        assertEquals(listOf("leaf" to 7, "drop" to 5), drifts(10, "storm"))
        assertEquals(listOf("drop" to 5), drifts(3, "drizzle"))
        assertEquals(emptyList<Pair<String, Int>>(), drifts(7, "snow"))
        assertEquals(emptyList<Pair<String, Int>>(), drifts(11, "rain").filter { it.first == "leaf" })
    }
}
