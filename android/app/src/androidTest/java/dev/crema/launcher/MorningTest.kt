package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import java.io.File

// the morning menu: at the day's first look at home, gone by itself, and not again that day
class MorningTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private fun cards() = rule.onAllNodes(hasTestTag("morning"), true).fetchSemanticsNodes().size

    @Test fun theDaysFirstLookAtHomePrintsTheMenuOnce() {
        prefs.edit().remove("greeted").commit()
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { cards() == 1 }
            Thread.sleep(400) // faded in
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(File(ctx.filesDir, "shots/morning.png").apply { parentFile!!.mkdirs() })
            rule.waitUntil(12000) { cards() == 0 }
        }
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
            val until = System.currentTimeMillis() + 5000 // longer than the weather may take
            while (System.currentTimeMillis() < until) { assertEquals("a second menu the same day", 0, cards()); Thread.sleep(100) }
        }
    }
}
