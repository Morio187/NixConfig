package dev.crema.launcher

import android.content.Context
import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.io.File

// The laptop's bar cat's company on the dock: the second cat from cat level 10 (Bar.qml), a visitor now and then
// (Visitor.qml), and the walk along the row above (WindowWalk.qml). Proof pictures go to files/shots/dock-*.png
class DockCatsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val doc = File(ctx.filesDir, "sync-doc.json")
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val light = Color(0xFFF3EBDD); private val dark = Color(0xFF2A221C)
    private var ground by mutableStateOf(light)

    private fun save(name: String, tag: String) = rule.onNodeWithTag(tag).captureToImage().asAndroidBitmap().also { b ->
        File(File(ctx.filesDir, "shots").apply { mkdirs() }, "$name.png").outputStream().use { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
    }
    // a picture on both grounds; the light one back
    private fun both(name: String, tag: String): android.graphics.Bitmap {
        rule.runOnIdle { ground = dark }; rule.waitForIdle(); save("$name-dark", tag)
        rule.runOnIdle { ground = light }; rule.waitForIdle(); return save("$name-light", tag)
    }
    // pixels off the light ground in a box of the picture
    private fun inked(b: android.graphics.Bitmap, l: Int, t: Int, r: Int, bt: Int): Int {
        var n = 0
        for (x in maxOf(0, l) until minOf(b.width, r) step 2) for (y in maxOf(0, t) until minOf(b.height, bt) step 2) {
            val c = b.getPixel(x, y)
            if (Math.abs(android.graphics.Color.red(c) - 0xF3) + Math.abs(android.graphics.Color.green(c) - 0xEB) + Math.abs(android.graphics.Color.blue(c) - 0xDD) > 60) n++
        }
        return n
    }
    private fun share(n: Any) = JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1))
    private fun field(v: Any) = JSONObject().put("v", v).put("t", 1).put("d", "laptop")
    private fun club(catXp: Int, second: String = "") = doc.writeText(JSONObject()
        .put("fields", JSONObject().put("club.json:mood", field(50)).put("club.json:second", field(second)))
        .put("counters", JSONObject().put("club.json:xp", share(5000)).put("club.json:catXp", share(catXp)).put("club.json:stats", share(JSONObject().put("pets", 2)))
            .put("wardrobe.json:beans", share(60))).toString())
    private fun cafe() = JSONObject(doc.readText())
    private fun stat(k: String): Long = cafe().getJSONObject("counters").getJSONObject("club.json:stats").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getJSONObject("n").optLong(k) } }
    private fun beans(): Long = cafe().getJSONObject("counters").getJSONObject("wardrobe.json:beans").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getLong("n") } }

    private fun setUp(still: Boolean, body: () -> Unit) {
        val had = doc.takeIf { it.exists() }?.readText()
        val calm = prefs.contains("still"); val calmWas = prefs.getBoolean("still", false)
        try {
            ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: nothing is sent
            prefs.edit().putBoolean("still", still).commit()
            runBlocking { CatJs.awaitOpen(ctx) }
            body()
        } finally {
            prefs.edit().apply { if (calm) putBoolean("still", calmWas) else remove("still") }.commit()
            if (had != null) doc.writeText(had) else doc.delete()
            CatVisits.every = 0; CatWalks.every = 0
        }
    }

    // cat level 10 and a skin picked: it naps just left of the dock cat, still
    @Test fun aSecondCatNapsBesideTheFirst() = setUp(still = true) {
        club(catXp = 6480, second = "espresso") // Club.js catNeed(10)
        DockSecond.drawn = ""
        rule.setContent {
            Box(Modifier.fillMaxWidth().background(ground).padding(top = 40.dp).testTag("dock"), contentAlignment = Alignment.TopEnd) {
                Cat(132.dp, "house", Color(0x40000000), still = true, room = 60, modifier = Modifier.padding(end = 12.dp))
            }
        }
        rule.waitUntil(15000) { DockSecond.drawn == "espresso" }
        val shot = both("dock-second", "dock")
        val d = ctx.resources.displayMetrics.density
        val catLeft = shot.width - ((132 + 12) * d).toInt()
        assertTrue("a cat drawn in the 132 dp left of the dock cat", inked(shot, catLeft - (120 * d).toInt(), 0, catLeft - (10 * d).toInt(), shot.height) > 200)
    }

    // one comes at once (the laptop's CREMA_VISIT), stops, the cat says hello and it tips; a tap says hello, as Club.qml visit
    @Test fun aVisitorComesIsGreetedAndTapped() = setUp(still = false) {
        club(catXp = 100)
        val v = Visit()
        val start = CatVisits.came; val greeted = CatVisits.greeted
        CatVisits.every = 1500
        rule.setContent {
            Box(Modifier.fillMaxWidth().background(ground).padding(top = 40.dp).testTag("dock")) {
                Box(Modifier.align(Alignment.TopEnd).padding(end = 12.dp)) { Cat(132.dp, "house", Color(0x40000000), still = false, room = 60, visit = v) }
                Visitor(v, 132.dp, Color(0xFFB08D57), Modifier.align(Alignment.TopEnd).padding(end = 12.dp))
            }
        }
        rule.waitUntil(10000) { CatVisits.came == start + 1 }
        rule.mainClock.advanceTimeBy(900) // a few steps in
        both("dock-visitor", "dock")
        rule.waitUntil(20000) { v.phase == "stay" }
        rule.waitUntil(3000) { CatVisits.greeted == greeted + 1 }
        rule.waitUntil(10000) { beans() > 60 } // its tip
        val tipped = beans()
        assertTrue("a tip of 1–25 beans: ${tipped - 60}", tipped - 60 in 1..25)
        rule.mainClock.advanceTimeBy(1000); save("dock-visitor-tip-light", "dock")
        val kind = v.kind
        rule.onNodeWithTag("visitor").performClick()
        rule.waitUntil(10000) { stat("visitors") == 1L }
        val f = cafe().getJSONObject("fields")
        assertEquals("cheered by 8", 58, f.getJSONObject("club.json:mood").getInt("v"))
        assertEquals("a regular's first visit", 1, f.getJSONObject("club.json:regulars").getJSONObject("v").getInt(kind))
        assertTrue("2 beans more, at least", beans() >= tipped + 2)
        rule.waitUntil(10000) { v.kind.isEmpty() } // it goes
    }

    // the walk: up from the dock onto the row above, and home at once when the page changes
    @Test fun theCatWalksTheRowAndComesHomeWhenThePageChanges() = setUp(still = false) {
        club(catXp = 100)
        var rowAt: Rect? = null; var catAt: Rect? = null
        var away by mutableStateOf(false)
        val start = CatWalks.count; val cut = CatWalks.cut
        CatWalks.every = 1500
        rule.setContent {
            val glass = Color(0x55FFFFFF); val inset = with(androidx.compose.ui.platform.LocalDensity.current) { 14.dp.toPx() }
            Column(Modifier.fillMaxWidth().background(ground).testTag("home")) {
                Spacer(Modifier.height(90.dp))
                Box(Modifier.fillMaxWidth().padding(horizontal = 20.dp).height(72.dp).background(Color(0xFF8A7F74), RoundedCornerShape(14.dp)).onGloballyPositioned { rowAt = it.boundsInWindow() })
                Spacer(Modifier.height(30.dp))
                Box(Modifier.fillMaxWidth().offset(y = 10.dp)) {
                    Box(Modifier.align(Alignment.TopEnd).padding(end = 12.dp).onGloballyPositioned { catAt = it.boundsInWindow() }) {
                        Cat(132.dp, "house", Color(0x40000000), still = false, room = 50,
                            row = { val r = rowAt; val c = catAt; if (r != null && c != null) rowTop(r, c, inset) else null }, away = { away })
                    }
                }
                Box(Modifier.fillMaxWidth().padding(horizontal = 20.dp).height(72.dp).background(glass, RoundedCornerShape(14.dp)))
            }
        }
        rule.waitUntil(10000) { CatWalks.count == start + 1 }
        rule.mainClock.advanceTimeBy(2600) // up and along (the test clock: a sleep moves nothing)
        val k = 132 * ctx.resources.displayMetrics.density / 30
        val top = rowAt!!.top.toInt() - rule.onNodeWithTag("home").fetchSemanticsNode().boundsInWindow.top.toInt()
        val shot = both("dock-walk", "home")
        assertTrue("the cat on the row's top", inked(shot, 0, top - (10 * k).toInt(), shot.width, top - k.toInt()) > 100)
        // its soles on the top edge, not sunk into the row: nothing but the row's own grey just under its top
        var sunk = 0
        for (x in rowAt!!.left.toInt() + 60 until rowAt!!.right.toInt() - 60 step 2) for (y in top + 4 until top + (2 * k).toInt() step 2) { // clear of its round ends
            val c = shot.getPixel(x, y)
            if (Math.abs(android.graphics.Color.red(c) - 0x8A) + Math.abs(android.graphics.Color.green(c) - 0x7F) + Math.abs(android.graphics.Color.blue(c) - 0x74) > 60) sunk++
        }
        assertTrue("paws sunk into the row: $sunk", sunk < 10)
        rule.runOnIdle { away = true } // a swipe to another page
        rule.waitUntil(3000) { CatWalks.cut == cut + 1 }
        rule.mainClock.advanceTimeBy(4000)
        assertEquals("home again, nothing above the row", 0, inked(save("dock-walk-home", "home"), 0, top - (10 * k).toInt(), shot.width, top - k.toInt()))
    }

    // never under Less motion
    @Test fun noWalkUnderLessMotion() = setUp(still = true) {
        val start = CatWalks.count
        CatWalks.every = 800
        rule.setContent { Cat(132.dp, "house", Color(0x40000000), still = false, room = 50, row = { floatArrayOf(-50f, 0f, -30f) }) }
        rule.mainClock.advanceTimeBy(4000)
        assertEquals(start, CatWalks.count)
    }
}
