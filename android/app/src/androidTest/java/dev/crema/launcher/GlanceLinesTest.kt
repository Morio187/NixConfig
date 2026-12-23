package dev.crema.launcher

import android.content.Context
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// Home settings choose the glance's lines; the charging line stands in for all six
class GlanceLinesTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private fun sh(c: String) = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).executeShellCommand(c)
    private fun clear() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("glance-charge").commit()
    @Before fun start() { clear(); sh("dumpsys battery set ac 1"); sh("dumpsys battery set status 2") }
    @After fun stop() { sh("dumpsys battery reset"); clear() }
    private fun count(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().size

    @Test fun aLineSwitchedOffLeavesTheGlance() {
        ActivityScenario.launch(HomeActivity::class.java).use { home ->
            rule.waitUntil(8000) { count("glance-charge") == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            rule.waitUntil(8000) { count("settings") == 1 }
            rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("glance-on-charge"))
            rule.onNodeWithTag("glance-on-charge").assertIsOn().performClick().assertIsOff()
            rule.waitUntil(5000) { count("glance-charge") == 0 }
            rule.onNodeWithTag("glance-on-charge").performClick().assertIsOn()
            rule.waitUntil(5000) { count("glance-charge") == 1 }
            home.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        }
    }

    @Test fun aFlashlightLeftOnShowsAndATapTurnsItOff() {
        val cams = ctx.getSystemService(CameraManager::class.java)
        val id = cams.cameraIdList.first { cams.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
        try {
            ActivityScenario.launch(HomeActivity::class.java).use {
                rule.waitUntil(8000) { count("glance-clock") == 1 }
                check(count("glance-torch") == 0)
                cams.setTorchMode(id, true)
                rule.waitUntil(5000) { count("glance-torch") == 1 }
                rule.onNodeWithTag("glance-torch", true).performClick()
                rule.waitUntil(5000) { count("glance-torch") == 0 }
            }
        } finally { runCatching { cams.setTorchMode(id, false) } }
    }

    @Test fun aRunningTimerShowsWhenItRings() {
        val dots = "dev.crema.launcher/dev.crema.launcher.Dots"
        val had = "Dots" in sh("settings get secure enabled_notification_listeners")
        sh("pm clear com.google.android.deskclock") // no timer from before
        sh("pm grant com.google.android.deskclock android.permission.POST_NOTIFICATIONS")
        sh("cmd notification allow_listener $dots")
        try {
            ActivityScenario.launch(HomeActivity::class.java).use {
                sh("am start -a android.intent.action.SET_TIMER --ei android.intent.extra.alarm.LENGTH 600 --ez android.intent.extra.alarm.SKIP_UI true")
                rule.waitUntil(15000) { count("glance-timer") == 1 }
                val at = Dots.timer.value!! - System.currentTimeMillis()
                check(at in 540_000..605_000) { "rings in $at ms" }
            }
        } finally {
            sh("pm clear com.google.android.deskclock")
            if (!had) sh("cmd notification disallow_listener $dots")
        }
    }

    @Test fun theClockOpensTheClockApp() {
        listOf("ACCESS_COARSE_LOCATION", "READ_CALENDAR").forEach { sh("pm grant dev.crema.launcher android.permission.$it") }
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { count("glance-clock") == 1 }
            rule.onNodeWithTag("glance-clock", true).performClick()
            rule.waitUntil(8000) { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).currentPackageName == "com.google.android.deskclock" }
        }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressHome()
    }
}
