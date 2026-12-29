package dev.crema.launcher

import android.content.Context
import android.media.AudioManager
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// the sound switches and the volume in Home settings, listened to on Sounds.heard
class SoundsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val heard = mutableListOf<String>()
    private fun clear() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit()
        .remove("sound-cat").remove("sound-club").remove("sound-taps").remove("soundVolume").commit()
    @Before fun start() { clear(); Sounds.heard = heard
        assertEquals("the phone must not be on silent for this", AudioManager.RINGER_MODE_NORMAL, ctx.getSystemService(AudioManager::class.java).ringerMode) }
    @After fun stop() { Sounds.heard = null; clear() }
    private fun sounds() = synchronized(heard) { heard.toList() }

    @Test fun aGroupSwitchedOffIsSilent() {
        Sounds.play(ctx, "whoosh"); assertEquals(emptyList<String>(), sounds()) // off until asked for
        Sounds.switch(ctx, "taps", true); Sounds.play(ctx, "whoosh"); assertEquals(listOf("whoosh"), sounds())
        Sounds.switch(ctx, "club", false); Sounds.play(ctx, "quest"); assertEquals(listOf("whoosh"), sounds())
        Sounds.volume(ctx, 0f); Thread.sleep(450); Sounds.play(ctx, "whoosh"); assertEquals(listOf("whoosh"), sounds())
    }

    @Test fun settingsSwitchPanelsOnAndSampleTheVolume() {
        ActivityScenario.launch(HomeActivity::class.java).use { home ->
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
            rule.onNodeWithTag("home").performTouchInput { longClick(androidx.compose.ui.geometry.Offset(width / 2f, height * 0.45f)) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Home settings").fetchSemanticsNodes().isNotEmpty() }
            rule.onNodeWithText("Home settings").performClick()
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("settings"), true).fetchSemanticsNodes().size == 1 }
            rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("sound-taps"))
            rule.onNodeWithTag("sound-taps").assertIsOff().performClick().assertIsOn()
            assertEquals(emptyList<String>(), sounds())
            rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("sound-volume"))
            rule.onNodeWithTag("sound-volume").performSemanticsAction(SemanticsActions.SetProgress) { it(0.8f) }
            rule.waitForIdle()
            assertEquals(0.8f, Sounds.volume(ctx), 0.01f)
            assertEquals(listOf("chirp"), sounds())
            home.onActivity { it.onBackPressedDispatcher.onBackPressed() } // the panel closes: a click
            rule.waitUntil(5000) { sounds().size == 2 }
            assertTrue(sounds().last() == "click")
        }
    }
}
