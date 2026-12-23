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

class SearchRankTest {
    @Test fun startThenWordThenInsideThenOneTypo() {
        assertEquals(0, Search.rank("chrome", "chr"))
        assertEquals(1, Search.rank("google maps", "map"))
        assertEquals(2, Search.rank("whatsapp", "app"))
        assertEquals(3, Search.rank("whatsapp", "whta")) // swapped
        assertEquals(3, Search.rank("spotify", "spotfy")) // missing
        assertEquals(3, Search.rank("calendar", "calandar")) // wrong
        assertEquals(3, Search.rank("youtube", "youtubbe")) // extra
        assertEquals(-1, Search.rank("camera", "cal")) // too short for a typo
        assertEquals(-1, Search.rank("chrome", "xyzzy"))
    }
}

class RankedTest {
    @Test fun bestFirstTiesInOrderCapped() {
        val names = listOf("New tab", "Brew log", "Log in", "Brew timer")
        assertEquals(listOf("Brew log", "Brew timer"), Search.ranked(names, { it }, "brew", 4))
        assertEquals(listOf("Log in", "Brew log"), Search.ranked(names, { it }, "log", 4))
        assertEquals(listOf("Log in"), Search.ranked(names, { it }, "log", 1))
        assertEquals(emptyList<String>(), Search.ranked(names, { it }, "l", 4)) // one letter: no shortcuts yet
    }
}
