package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// the glance's Bluetooth battery: BluetoothDevice.getBatteryLevel by reflection; missing, refused or -1 gives no line
class BtBatteryTest {
    class Buds(private val level: Int) { fun getBatteryLevel() = level }
    class Refused { fun getBatteryLevel(): Int = throw SecurityException("refused") }
    class Old

    @Test fun aLevelOnlyWhereAndroidTellsOne() {
        assertEquals(80, btLevel(Buds(80)))
        assertNull(btLevel(Buds(-1))) // not connected, or no level
        assertNull(btLevel(Buds(-100))) // Bluetooth off
        assertNull(btLevel(Refused()))
        assertNull(btLevel(Old())) // the hidden method gone
    }

    @Test fun theLineNamesEachDeviceWithALevel() {
        assertEquals("Buds 80% · Watch 35%", btLine(listOf("Buds" to 80, "Car" to null, "Watch" to 35)))
        assertNull(btLine(listOf("Car" to null)))
        assertNull(btLine(emptyList()))
    }
}
