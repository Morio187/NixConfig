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

    // CafeCat.qml: cold under 3 °C, hot over 28 °C, neither before the weather is fetched
    @Test fun coldAndHotFollowTheTemperature() {
        fun c(t: Double?) = JSONObject(catContext(0, 8, false, "clear", true, null, t)).let { it.getBoolean("cold") to it.getBoolean("hot") }
        assertEquals(true to false, c(-4.0)); assertEquals(true to false, c(2.9)); assertEquals(false to false, c(3.0))
        assertEquals(false to false, c(28.0)); assertEquals(false to true, c(31.5)); assertEquals(false to false, c(null))
    }

    @Test fun noWeatherYetIsAClearDay() = assertEquals("clear", JSONObject(catContext(5, 12, false, null, true, null)).getString("weather"))

    @Test fun onlyANearlyFlatBatteryNotChargingIsFlat() {
        fun flat(p: PowerNow?) = JSONObject(catContext(5, 12, false, null, true, p)).getBoolean("flat")
        assertEquals(true, flat(power(0.05f, false)))
        assertEquals(false, flat(power(0.05f, true)))
        assertEquals(false, flat(power(0.1f, false)))
        assertEquals(false, flat(null))
    }

    @Test fun onlyABatteryFillingUpIsCharging() {
        fun charging(p: PowerNow?) = JSONObject(catContext(5, 12, false, null, true, p)).getBoolean("charging")
        assertEquals(true, charging(power(0.6f, true)))
        assertEquals(false, charging(power(1f, true))) // full: awake as ever, however long it stays plugged in
        assertEquals(false, charging(power(0.6f, false)))
        assertEquals(false, charging(null))
    }

    // a look's rim and night marks follow the ground (CafeCat.qml rimC, CatMark.qml night): meowlien's lighter rim only on espresso
    @Test fun rimAndNightMarksFollowTheGround() {
        val lk = JSONObject("""{"rim":"#5a5a6a","rimDark":"#8c8ca4"}""")
        assertEquals("#5a5a6a", rimOf(lk, false)); assertEquals("#8c8ca4", rimOf(lk, true))
        assertEquals("#5a5a6a", rimOf(JSONObject("""{"rim":"#5a5a6a"}"""), true)); assertEquals("", rimOf(JSONObject("{}"), true))
        val night = JSONObject("""{"night":1,"d":"M0 0"}"""); val plain = JSONObject("""{"d":"M0 0"}""")
        assertEquals(false, markShows(night, false)); assertEquals(true, markShows(night, true)); assertEquals(true, markShows(plain, false))
    }
}
