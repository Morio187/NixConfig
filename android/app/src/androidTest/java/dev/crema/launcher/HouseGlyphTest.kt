package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.layout.Row
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// The house's own icons (HouseGlyphs.kt) draw at a full and a small size
class HouseGlyphTest {
    @get:Rule val rule = createComposeRule()

    @Test fun theUsedGlyphsDraw() {
        val names = listOf("travel_explore", "set_meal")
        rule.setContent { Row { for (n in names) { HouseGlyph(n, Color.Black, 24.dp); HouseGlyph(n, Color.Black, 16.dp) } } }
        for (n in names) for (b in rule.onAllNodesWithTag("house-$n").fetchSemanticsNodes().map { it.boundsInRoot })
            assertTrue("$n has no bounds", b.width > 0 && b.height > 0)
    }
}

// The drawer's web row shows the house's magnifier-and-globe in the house look, and the drawn globe in a world
class HouseSearchTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    private fun search(look: String) {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", look).putBoolean("wallFollows", false).putBoolean("systemColors", false).commit()
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitForIdle()
            rule.onNodeWithTag("home", useUnmergedTree = true).performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
            rule.waitForIdle()
            rule.onNodeWithTag("drawer-search", useUnmergedTree = true).performTextInput("espresso"); rule.waitForIdle()
            rule.onNodeWithTag("web", useUnmergedTree = true).assertExists()
            // proof for the review: files/shots/house-web-<look>.png (taken before the check, so an older app gives one too)
            InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.compress(android.graphics.Bitmap.CompressFormat.PNG, 100,
                java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "house-web-${look.ifEmpty { "house" }}.png").outputStream())
            val glyph = rule.onNodeWithTag("house-travel_explore", useUnmergedTree = true)
            if (Looks.byId(ctx, look).world.house) glyph.assertExists() else glyph.assertDoesNotExist()
        }
    }

    @Test fun theWebRowTakesTheHouseIconOnlyInHouseLooks() {
        search("")
        search("matcha")
        search(Looks.all(ctx).first { it.world.props }.id)
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "").commit()
    }
}
