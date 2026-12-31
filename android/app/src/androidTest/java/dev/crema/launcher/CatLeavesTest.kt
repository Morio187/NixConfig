package dev.crema.launcher

import android.content.Context
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

// the activity ends while the dock cat is on screen, and the cat's own clean-up runs only after that (the queueing rule makes
// that order certain): nothing throws, and the charger is no longer listened to
class CatLeavesTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = queueRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private fun shell(c: String) = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c).let { android.os.ParcelFileDescriptor.AutoCloseInputStream(it).use { s -> s.readBytes() } }
    private fun plug() { shell("dumpsys battery unplug"); shell("dumpsys battery set ac 1") }
    @After fun tidy() { shell("dumpsys battery reset") }

    @Test fun theCatLetsGoOfTheChargerAfterItsActivity() {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("still", false).commit()
        val start = CatPlugs.count
        ActivityScenario.launch(ComponentActivity::class.java).use { s ->
            s.onActivity { it.setContent { Cat(132.dp, "house", Color(0x40000000), still = false, room = 60) } }
            var n = 0
            rule.waitUntil(20000) { if (n++ % 50 == 0) plug(); CatPlugs.count > start } // it listens
        }
        InstrumentationRegistry.getInstrumentation().waitForIdleSync() // Android takes an ended activity's receivers away in a later message
        rule.mainClock.advanceTimeByFrame(); rule.waitForIdle()
        val heard = CatPlugs.count
        plug(); Thread.sleep(2000); rule.mainClock.advanceTimeByFrame()
        assertEquals("a plug after the cat left", heard, CatPlugs.count)
    }
}
