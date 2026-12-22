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
    @Test fun anUnknownOrderIsByName() = assertEquals(sort("name"), sort("?"))
}
