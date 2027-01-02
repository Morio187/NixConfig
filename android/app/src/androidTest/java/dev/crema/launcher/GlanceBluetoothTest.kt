package dev.crema.launcher

import android.content.Context
import android.content.pm.PackageManager
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// the glance's Bluetooth battery: off until turned on in Home settings; turned on it asks for Bluetooth access, and
// refused it says so in one line, shows no level and no error
class GlanceBluetoothTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val ui = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private fun clear() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("glance-bluetooth").commit()
    // a refusal is remembered (twice refused, Android stops asking): forget it, so the system's dialog comes every run;
    // clearing the flags takes nothing back, so the app is not killed
    private fun forget() = ui.executeShellCommand("pm clear-permission-flags ${ctx.packageName} ${android.Manifest.permission.BLUETOOTH_CONNECT} user-set user-fixed")
    @Before fun start() { clear(); forget() }
    @After fun stop() { clear(); forget() }
    private fun count(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size

    @Test fun refusedItShowsNoLevelAndSaysSo() {
        // granted once, Android only takes it back by killing the app: this runs where it was never granted (part.sh's setup)
        assumeTrue(ctx.checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED)
        assertFalse(GlanceLines.on(ctx, "bluetooth"))
        ActivityScenario.launch(HomeActivity::class.java).use { home ->
            rule.waitUntil(8000) { count("glance-clock") == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            rule.waitUntil(8000) { count("settings") == 1 }
            rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("glance-on-bluetooth"))
            rule.onNodeWithText("Turned on, it asks for Bluetooth access, only to read your connected devices' battery here").assertExists()
            rule.onNodeWithTag("glance-on-bluetooth").assertIsOff().performClick()
            // the system's own dialog: refused
            val deny = ui.wait(Until.findObject(By.res("com.android.permissioncontroller:id/permission_deny_button")), 8000)
            assertNotNull("the system asks", deny)
            // a tap while the dialog still slides in is dropped by the system: tapped until it is gone
            val end = android.os.SystemClock.uptimeMillis() + 20_000
            do { runCatching { deny.click() } } while (!ui.wait(Until.gone(By.res("com.android.permissioncontroller:id/permission_deny_button")), 2000) && android.os.SystemClock.uptimeMillis() < end)
            rule.waitUntil(8000) { runCatching { rule.onAllNodesWithText("Bluetooth access was refused, so no levels show").fetchSemanticsNodes().isNotEmpty() }.getOrDefault(false) } // home may still be behind the dialog
            rule.onNodeWithTag("glance-on-bluetooth").assertIsOn()
            home.onActivity { it.onBackPressedDispatcher.onBackPressed() }
            rule.waitUntil(8000) { count("settings") == 0 && count("glance-clock") == 1 }
            assertFalse(count("glance-bluetooth") > 0)
        }
    }
}
