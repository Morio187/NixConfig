package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// a measure, not a rule: every skin lying on the club's profile card (SkinPreview, a 96 x 51.2 dp box), and every
// accessory worn by the plain cat, measured as CatBoxTest does (the canvas does not clip). Per skin its tail kind and how
// far it reaches past each edge of the box; then the worst per tail kind and per accessory. files/shots/cattails.txt
class CatTailsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(1800)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val ox = 100; private val oy = 80
    private val boxH = 96 * 16 / 30f

    // left, top, right, bottom past the box's edges in dp (positive: outside)
    private fun measure(): FloatArray? {
        val dp = ctx.resources.displayMetrics.density
        val b = rule.onNodeWithTag("ground").captureToImage().asAndroidBitmap()
        val px = IntArray(b.width * b.height).also { b.getPixels(it, 0, b.width, 0, 0, b.width, b.height) }
        var l = b.width; var t = b.height; var r = -1; var bt = -1
        for (y in 0 until b.height) for (x in 0 until b.width) if (px[y * b.width + x] and 0xffffff != 0xffffff) {
            if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > bt) bt = y
        }
        if (r < 0) return null
        return floatArrayOf(ox - l / dp, oy - t / dp, (r + 1) / dp - ox - 96f, (bt + 1) / dp - oy - boxH)
    }
    // the cat breathes and its tail sways, so it never holds still: the farthest it reaches over five looks, 250 ms apart
    private fun settled(): FloatArray? {
        var most: FloatArray? = null
        repeat(5) {
            rule.waitForIdle(); Thread.sleep(250)
            val now = measure() ?: return@repeat
            most = most?.let { m -> FloatArray(4) { maxOf(m[it], now[it]) } } ?: now
        }
        return most
    }
    private fun f(a: FloatArray) = "left %+.1f top %+.1f right %+.1f bottom %+.1f".format(a[0], a[1], a[2], a[3])

    @Test fun everyTailAndAccessoryOnTheProfileCard() {
        ctx.getSharedPreferences("crema-cat", Context.MODE_PRIVATE).edit().remove("rest").commit() // the plain rest: lying
        val js = runBlocking { CatJs.awaitOpen(ctx) }!!
        val skins = org.json.JSONArray(runBlocking { js.call("catSkins") }).let { a -> (0 until a.length()).map { a.getJSONObject(it).getString("id") } }
        val tailOf = skins.associateWith { id -> runCatching {
            org.json.JSONObject(runBlocking { js.call("catLook", id, false, "") }).optJSONObject("tail")?.let { t -> t.optString("k").ifEmpty { "plain" } + (if (t.has("tip")) "+tip" else "") } ?: "plain"
        }.getOrDefault("?") }
        // the shop's accessories: [id, name, slot, ...] in cat.js
        val src = ctx.assets.open("cat.js").bufferedReader().use { it.readText() }
        val acc = Regex("""\["([a-z0-9]+)", "[^"]+", "(back|neck|face|head|paw)", \d+""").findAll(src).map { it.groupValues[1] to it.groupValues[2] }.distinct().toList()
        var shown by mutableStateOf("house" to "")
        rule.setContent {
            Box(Modifier.size(300.dp, 220.dp).background(Color.White).testTag("ground")) {
                androidx.compose.runtime.key(shown) {
                    SkinPreview(shown.first, false, Color.Transparent, Modifier.offset(ox.dp, oy.dp).width(96.dp).aspectRatio(30f / 16f), wearing = shown.second)
                }
            }
        }
        val file = File(ctx.filesDir, "shots/cattails.txt").apply { parentFile!!.mkdirs() }
        val out = StringBuilder("box 96 x %.1f dp; numbers: dp past that edge (+ outside, - room left)\n\n# skins\n".format(boxH))
        val worst = HashMap<String, Pair<String, FloatArray>>()
        // all skins take ~30 min (1.6 s each): by default the farthest of each tail kind from the full sweep of 2026-12-24
        // and the plain ones; -e part skins: every skin; -e part acc: the accessories only
        val part = InstrumentationRegistry.getArguments().getString("part")
        val few = listOf("house", "kitsune", "red-fox", "skunk", "red-panda", "grey-wolf", "jester", "capybara", "hedgehog", "brown-bunny", "red-shiba", "eurasian-lynx")
        for (id in when (part) { "acc" -> emptyList(); "skins" -> skins; else -> skins.filter { it in few } }) {
            shown = id to ""
            val e = settled() ?: run { out.append("$id: nothing drawn\n"); null } ?: continue
            out.append("%-18s %-12s %s\n".format(id, tailOf[id], f(e)))
            val k = tailOf[id] ?: "?"
            if (worst[k]?.second?.let { it.max() < e.max() } != false) worst[k] = id to e
            file.writeText(out.toString()) // as it goes: a run cut short still tells
        }
        out.append("\n# worst per tail kind (its skin)\n")
        worst.entries.sortedByDescending { it.value.second.max() }.forEach { (k, v) -> out.append("%-12s %-18s %s\n".format(k, v.first, f(v.second))) }
        out.append("\n# accessories on the plain cat\n")
        for ((a, slot) in acc) {
            shown = "house" to """{"$slot":{"id":"$a"}}"""
            val e = settled() ?: continue
            out.append("%-14s %-5s %s\n".format(a, slot, f(e)))
            file.writeText(out.toString())
        }
        file.writeText(out.toString())
    }
}
