package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// the drawer's three orders (Orders in DrawerSort.kt); an app is (name, last used, installed)
class OrdersTest {
    private val apps = listOf(Triple("maps", 5L, 1L), Triple("Camera", 0L, 9L), Triple("chrome", 5L, 3L), Triple("Clock", 7L, 3L))
    private fun sort(o: String) = Orders.sort(apps, o, { it.first }, { it.second }, { it.third }).map { it.first }

    @Test fun byNameIgnoresCase() = assertEquals(listOf("Camera", "chrome", "Clock", "maps"), sort("name"))
    @Test fun byUseRecentFirstTiesAndUnusedByName() = assertEquals(listOf("Clock", "chrome", "maps", "Camera"), sort("used"))
    @Test fun byInstallNewestFirstTiesByName() = assertEquals(listOf("Camera", "chrome", "Clock", "maps"), sort("installed"))
    @Test fun byKindShelvesByNameOtherLast() {
        val kinds = mapOf("maps" to "Travel", "chrome" to "Productivity", "Clock" to "Productivity")
        assertEquals(listOf("chrome", "Clock", "maps", "Camera"),
            Orders.sort(apps, "kind", { it.first }, { it.second }, { it.third }, { kinds[it.first] ?: Orders.OTHER }).map { it.first })
    }
    @Test fun anUnknownOrderIsByName() = assertEquals(sort("name"), sort("?"))
    // the suggested row: latest first, never used left out, at most n; ties keep the list's own order
    @Test fun suggestedAreTheLatestUsed() {
        assertEquals(listOf("Clock", "maps"), Orders.suggested(apps, { it.second }, 2).map { it.first })
        assertEquals(listOf("Clock", "maps", "chrome"), Orders.suggested(apps, { it.second }, 5).map { it.first })
        assertEquals(emptyList<String>(), Orders.suggested(apps, { 0L }, 5).map { it.first })
    }
}
