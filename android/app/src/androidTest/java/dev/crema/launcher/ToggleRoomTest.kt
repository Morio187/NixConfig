package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

// the control centre's toggles at every font size, in every look: a tile grows with its words, and where they stand there is
// only the tile's own face: nothing of them cut off by its edge, nothing of its outline's object behind or over them
class ToggleRoomTest {
    @get:Rule val rule = createComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private var id by mutableStateOf("")
    private var font by mutableStateOf(1f)
    private var tile by mutableStateOf<Triple<Int, Int, Int>?>(null) // an empty tile: its width and height in px, its name's length

    // as the phone's own setting scales it: large sizes less than small ones
    private fun density(font: Float) = Density(ctx.createConfigurationContext(android.content.res.Configuration(ctx.resources.configuration).apply { fontScale = font }))

    private fun under(n: SemanticsNode): List<SemanticsNode> = listOf(n) + n.children.flatMap(::under)

    @Test fun everyTogglesWordsStandOnItsFace() {
        val d = ctx.resources.displayMetrics.density
        Pens.load(ctx) // the marks take their room beside the words, as on the phone
        rule.setContent {
            CompositionLocalProvider(LocalDensity provides density(font)) {
                key(id, font) {
                    val look = Looks.byId(ctx, id); val p = look.palette(false)
                    Column(Modifier.fillMaxSize().background(Color.Magenta)) {
                        tile?.let { (w, h, turn) -> Box(Modifier.testTag("empty").padding(top = 30.dp)) { Box(Modifier.size((w / d).dp, (h / d).dp).testTag("face").lookButton(look, p, p.raised, (12 * look.world.round).dp, turn)) } }
                            ?: Box(Modifier.width(352.dp)) { Toggles(look, p) {} }
                    }
                }
            }
        }
        val faults = mutableListOf<String>()
        val all = Looks.all(ctx)
        for (f in listOf(1f, 1.15f, 1.3f, 1.5f, 1.8f, 2f)) for (look in all) {
            tile = null; font = f; id = look.id; rule.waitForIdle()
            val raised = look.palette(false).raised.toArgb()
            // each tile's words: where their letters stand, line by line, from the tile's corner
            val words = rule.onAllNodes(SemanticsMatcher("a toggle") { it.config.getOrNull(SemanticsProperties.TestTag)?.startsWith("toggle-") == true }, true).fetchSemanticsNodes().map { n ->
                val t = under(n).first { it.config.getOrNull(SemanticsActions.GetTextLayoutResult) != null }
                val got = mutableListOf<TextLayoutResult>(); t.config[SemanticsActions.GetTextLayoutResult].action!!(got)
                val r = got.first(); val at = t.positionInRoot - n.positionInRoot; val em = with(r.layoutInput.density) { r.layoutInput.style.fontSize.toPx() }
                val lines = (0 until r.lineCount).map { l -> floatArrayOf(at.x + r.getLineLeft(l), at.y + r.getLineBaseline(l) - 0.72f * em, at.x + r.getLineRight(l), at.y + r.getLineBaseline(l) + 0.2f * em) }
                Triple(Triple(n.size.width, n.size.height, if (look.world.button == "splat") r.layoutInput.text.text.trimEnd(' ', '›').length else 0), r.layoutInput.text.text, lines)
            }
            assertEquals("${look.id}: all toggles read", true, words.size >= 7)
            for ((size, group) in words.groupBy { it.first }) {
                tile = size; rule.waitForIdle()
                val b = rule.onNodeWithTag("face").captureToImage().asAndroidBitmap()
                for ((_, name, lines) in group) {
                    var bad = 0; var n = 0; var x0 = 9999; var x1 = 0; var y0 = 9999; var y1 = 0
                    for ((l, t, r, foot) in lines) for (y in t.toInt()..foot.toInt()) for (x in l.toInt()..r.toInt()) { n++
                        val c = if (x in 0 until b.width && y in 0 until b.height) b.getPixel(x, y) else 0
                        if (abs((c shr 16 and 255) - (raised shr 16 and 255)) + abs((c shr 8 and 255) - (raised shr 8 and 255)) + abs((c and 255) - (raised and 255)) > 24) { bad++; x0 = minOf(x0, x); x1 = maxOf(x1, x); y0 = minOf(y0, y); y1 = maxOf(y1, y) } }
                    if (bad > 0) faults += "$f ${look.id} (${look.world.button}) ${name.trim()}: ${lines.size} lines in ${(size.first / d).toInt()}x${(size.second / d).toInt()} dp, ${bad * 1000 / n} per mille covered or cut, x ${(x0 / d).toInt()}-${(x1 / d).toInt()} y ${(y0 / d).toInt()}-${(y1 / d).toInt()}"
                }
            }
        }
        assertEquals("words covered or cut:\n" + faults.joinToString("\n"), 0, faults.size)
    }
}
