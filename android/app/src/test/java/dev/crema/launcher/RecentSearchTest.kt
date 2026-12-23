package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

class RecentSearchTest {
    @Test fun newestFirstNoTwinsFiveAtMost() {
        assertEquals(listOf("maps"), Search.recent(emptyList(), " maps "))
        assertEquals(listOf("Clock", "maps"), Search.recent(listOf("maps", "clock"), "Clock"))
        assertEquals(listOf("f", "a", "b", "c", "d"), Search.recent(listOf("a", "b", "c", "d", "e"), "f"))
    }
}
