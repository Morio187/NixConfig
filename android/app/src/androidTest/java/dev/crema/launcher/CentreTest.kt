package dev.crema.launcher

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTouchInput
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Assert.assertEquals
import androidx.compose.ui.test.assertTextContains
import org.junit.Rule
import org.junit.Test
import java.io.File

// the bar on the phone (Centre.kt): the control centre from home's menu, its coffee level, the brew timer and the live
// cup it puts under the glance, the charger splash, and the weather on the glass (its own switch, off by default)
class CentreTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private fun has(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().isNotEmpty()

    @After fun tidy() { Brew.stop(ctx); Sky.kind = null; d.executeShellCommand("dumpsys battery reset") }

    private fun open() {
        rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
        rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("More")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasText("Control centre")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Control centre").performClick()
        rule.waitUntil(5000) { has("centre") }
    }

    @Test fun theControlCentreShowsTheBarAndTheCoffeeLevel() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            for (t in listOf("flap-clock", "mug", "gauges", "bar-cup", "volume-media", "toggle-vibrate", "toggle-internet")) assertTrue(t, has(t))
            assertTrue("the specials board or its ask", has("media") || has("media-none") || has("media-allow"))
            d.takeScreenshot(File(ctx.filesDir, "shots/centre.png").apply { parentFile!!.mkdirs() })
            rule.onNodeWithTag("mug").performClick()
            rule.waitUntil(3000) { has("report-level") }
            assertTrue(has("charge-glass")); assertTrue(has("report-Health"))
            d.pressBack(); rule.waitUntil(3000) { has("flap-clock") } // back leaves the report, not the centre
            assertTrue("the centre stays", has("centre")); assertTrue("the report goes", !has("report-level"))
            d.pressBack(); rule.waitUntil(3000) { !has("centre") }
        }
    }

    @Test fun aBrewDrainsTheCupAndShowsInTheLiveCup() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            rule.onNodeWithTag("brew-5", true).performScrollTo().performClick()
            d.pressBack() // the notifications question, if Android asks it, else the centre
            rule.waitUntil(3000) { has("brew-left") || !has("centre") }
            if (has("centre")) d.pressBack()
            rule.waitUntil(5000) { has("live-cup") }
            assertTrue(Brew.running())
            rule.onNodeWithTag("live-cup").performClick()
            rule.waitUntil(3000) { has("brew-stop") }
            rule.onNodeWithTag("brew-stop", true).performScrollTo().performClick()
            rule.waitUntil(3000) { has("brew-5") }
            assertTrue(!Brew.running())
            rule.waitUntil(3000) { !has("live-cup") } // only a running brew shows there
        }
    }

    @Test fun pluggingInSplashes() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { has("home") }
            d.executeShellCommand("dumpsys battery unplug"); Thread.sleep(500)
            d.executeShellCommand("dumpsys battery set ac 1")
            rule.waitUntil(5000) { has("charger-splash") }
            rule.waitUntil(5000) { !has("charger-splash") } // it goes by itself
        }
    }

    @Test fun rainAndSnowSitOnTheGlance() {
        val before = weatherGlass(ctx)
        try {
            ActivityScenario.launch(HomeActivity::class.java).use {
                rule.waitUntil(8000) { has("home") }
                // off (the default): page 1 as it was, rain or not
                weatherGlass(ctx, false); Sky.kind = "rain"; rule.waitForIdle()
                assertTrue("off, no glass", !has("weather-glass"))
                weatherGlass(ctx, true)
                for (k in listOf("rain", "snow", "fog", "storm")) { Sky.kind = k; rule.waitUntil(3000) { has("weather-glass") } }
                Sky.kind = "clear"; rule.waitUntil(3000) { !has("weather-glass") }
            }
        } finally { weatherGlass(ctx, before) }
    }

    // the laptop's barista modes: Do not disturb on, and back as it was on leaving, also after a restart of crema, but
    // never over a change made by hand. The access is granted here over adb, on the emulator only (on a phone the user
    // turns it on in Android's page)
    private val nm = ctx.getSystemService(android.app.NotificationManager::class.java)
    private fun emulatorOnly() = org.junit.Assume.assumeTrue("emulator only", android.os.Build.FINGERPRINT.contains("generic") || android.os.Build.PRODUCT.contains("sdk"))
    private fun freshModes() {
        ctx.getSharedPreferences("crema", android.content.Context.MODE_PRIVATE).edit().remove("baristaMode").remove("dndBefore").remove("dndSet").commit()
        Barista.mode.value = null
    }
    @Test fun aBaristaModeTurnsOnDoNotDisturbAndGivesItBack() {
        emulatorOnly()
        d.executeShellCommand("cmd notification allow_dnd ${ctx.packageName}")
        val all = android.app.NotificationManager.INTERRUPTION_FILTER_ALL; val priority = android.app.NotificationManager.INTERRUPTION_FILTER_PRIORITY
        try {
            nm.setInterruptionFilter(all); freshModes()
            ActivityScenario.launch(HomeActivity::class.java).use {
                open()
                assertTrue("no access line with the access", !has("mode-access"))
                rule.onNodeWithTag("mode-work").performScrollTo().performClick()
                rule.waitUntil(3000) { nm.currentInterruptionFilter == priority }
                d.pressBack(); rule.waitUntil(5000) { has("live-cup") }
                rule.onNodeWithTag("live-cup").assertTextContains("Work mode", substring = true).performClick() // a tap ends it, as on the laptop
                rule.waitUntil(3000) { nm.currentInterruptionFilter == all }
                rule.waitUntil(3000) { !has("live-cup") }
            }
            // a restart of crema between: the mode and what was before come back from prefs
            Barista.set(ctx, "game"); assertEquals(priority, nm.currentInterruptionFilter)
            Barista.mode.value = null
            Barista.set(ctx, null); assertEquals(all, nm.currentInterruptionFilter)
            // a change made by hand meanwhile stays
            Barista.set(ctx, "work")
            nm.setInterruptionFilter(android.app.NotificationManager.INTERRUPTION_FILTER_ALARMS)
            Thread.sleep(500)
            Barista.set(ctx, null); Thread.sleep(500)
            assertEquals(android.app.NotificationManager.INTERRUPTION_FILTER_ALARMS, nm.currentInterruptionFilter)
        } finally {
            freshModes(); runCatching { nm.setInterruptionFilter(all) }
            d.executeShellCommand("cmd notification disallow_dnd ${ctx.packageName}")
        }
    }
    @Test fun withoutTheAccessAModeStillWorks() {
        emulatorOnly()
        // the dots' listener also counts as this access (Android's rule): off for the test, as it was after
        val dots = "${ctx.packageName}/${Dots::class.java.name}"
        val listening = android.provider.Settings.Secure.getString(ctx.contentResolver, "enabled_notification_listeners").orEmpty().contains(Dots::class.java.name)
        d.executeShellCommand("cmd notification disallow_listener $dots")
        d.executeShellCommand("cmd notification disallow_dnd ${ctx.packageName}")
        freshModes()
        val was = nm.currentInterruptionFilter
        try {
            ActivityScenario.launch(HomeActivity::class.java).use {
                open()
                assertTrue("one line to Android's page", has("mode-access"))
                rule.onNodeWithTag("mode-work").performScrollTo().performClick()
                rule.waitUntil(3000) { Barista.mode.value == "work" }
                assertEquals(was, nm.currentInterruptionFilter)
                d.pressBack(); rule.waitUntil(5000) { has("live-cup") }
                rule.onNodeWithTag("live-cup").performClick()
                rule.waitUntil(3000) { Barista.mode.value == null }
                assertEquals(was, nm.currentInterruptionFilter)
            }
        } finally { freshModes(); if (listening) d.executeShellCommand("cmd notification allow_listener $dots") }
    }

    // the access itself: crema asks for it (without that Android leaves crema off its Do not disturb page), and on
    // that page the user really can switch it on: found and switched by hand here, no grant by command
    @Test fun cremaAsksForTheDoNotDisturbAccess() {
        val asked = ctx.packageManager.getPackageInfo(ctx.packageName, android.content.pm.PackageManager.GET_PERMISSIONS).requestedPermissions.orEmpty()
        assertTrue("ACCESS_NOTIFICATION_POLICY not requested: ${asked.toList()}", android.Manifest.permission.ACCESS_NOTIFICATION_POLICY in asked)
    }
    @Test fun androidsOwnPageListsCremaAndSwitchesTheAccessOn() {
        emulatorOnly()
        val dots = "${ctx.packageName}/${Dots::class.java.name}"
        val listening = android.provider.Settings.Secure.getString(ctx.contentResolver, "enabled_notification_listeners").orEmpty().contains(Dots::class.java.name) // dots' access also counts as this one: off for the check
        d.executeShellCommand("cmd notification disallow_listener $dots")
        d.executeShellCommand("cmd notification disallow_dnd ${ctx.packageName}")
        try {
            assertTrue("access before the page", !Barista.access(ctx))
            ctx.startActivity(Barista.accessPage())
            val row = d.wait(androidx.test.uiautomator.Until.findObject(androidx.test.uiautomator.By.text("crema")), 8000)
                ?: run { d.findObject(androidx.test.uiautomator.By.scrollable(true))?.scrollUntil(androidx.test.uiautomator.Direction.DOWN, androidx.test.uiautomator.Until.findObject(androidx.test.uiautomator.By.text("crema"))) }
            assertTrue("crema is not on Android's Do not disturb access page", row != null)
            row!!.click()
            val sw = d.wait(androidx.test.uiautomator.Until.findObject(androidx.test.uiautomator.By.checkable(true)), 5000)
            assertTrue("no switch on crema's access page", sw != null)
            sw!!.click()
            d.wait(androidx.test.uiautomator.Until.findObject(androidx.test.uiautomator.By.text(java.util.regex.Pattern.compile("(?i)allow"))), 3000)?.click() // the confirm dialog
            val until = System.currentTimeMillis() + 5000
            while (!Barista.access(ctx) && System.currentTimeMillis() < until) Thread.sleep(200)
            assertTrue("switched on, yet no access", Barista.access(ctx))
        } finally {
            d.executeShellCommand("cmd notification disallow_dnd ${ctx.packageName}")
            if (listening) d.executeShellCommand("cmd notification allow_listener $dots")
            d.pressHome()
        }
    }
}
