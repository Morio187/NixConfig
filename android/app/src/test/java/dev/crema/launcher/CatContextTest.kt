package dev.crema.launcher

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test

// what the dock cat's idle draw knows (CatView.kt catContext): the laptop's ctx fields, from the phone's own sources
class CatContextTest {
    private fun power(level: Float, charging: Boolean) = PowerNow(level, charging, charging, 25f, 4f, 2, 0)

    @Test fun theWorldGoesIntoTheCatsContext() {
        val c = JSONObject(catContext(11, 7, true, "snow", false, power(0.5f, false)))
        assertEquals(11, c.getInt("month")); assertEquals(7, c.getInt("hour"))
        assertEquals(true, c.getBoolean("music")); assertEquals("snow", c.getString("weather")); assertEquals(false, c.getBoolean("day"))
        assertEquals(false, c.getBoolean("flat"))
    }

    @Test fun noWeatherYetIsAClearDay() = assertEquals("clear", JSONObject(catContext(5, 12, false, null, true, null)).getString("weather"))

    @Test fun onlyANearlyFlatBatteryNotChargingIsFlat() {
        fun flat(p: PowerNow?) = JSONObject(catContext(5, 12, false, null, true, p)).getBoolean("flat")
        assertEquals(true, flat(power(0.05f, false)))
        assertEquals(false, flat(power(0.05f, true)))
        assertEquals(false, flat(power(0.1f, false)))
        assertEquals(false, flat(null))
    }
}
