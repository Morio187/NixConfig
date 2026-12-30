package dev.crema.launcher

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import androidx.compose.ui.graphics.Color
import androidx.activity.ComponentActivity
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.geometry.Offset
import androidx.lifecycle.Lifecycle
import java.io.File
import androidx.compose.ui.unit.dp
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

// the dock cat's idle draw follows the world it is told (catContext): rain brings its rain moves, music its music
// moves, and a clear day never a rain move
class CatMomentsTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val rain = setOf("a raindrop", "shakes off the rain")
    private val music = setOf("bobs to the music", "dances")

    // 2000 picks: a rare move (shivers is under 1 in 100) is missed 3 runs in 100 with 400, about never with 2000
    private fun picks(cx: String): Set<String> = runBlocking {
        val j = CatJs.open(ctx)!!
        (1..2000).map { JSONObject(j.call("catPick", cx, "[]", "[]", 60, false)).getString("n") }.toSet()
    }

    @Test fun rainAndMusicBringTheirMoves() {
        val wet = picks(catContext(5, 12, false, "rain", true, null))
        assertTrue("rain: $wet", wet.any { it in rain })
        val loud = picks(catContext(5, 12, true, "cloudy", true, null))
        assertTrue("music: $loud", loud.any { it in music })
        val dry = picks(catContext(5, 12, false, null, true, null))
        assertTrue("a clear day: $dry", dry.none { it in rain || it in music })
    }

    // the glance's temperature (Sky.temp): under 3 °C it shivers, over 28 °C it lies flat out, as CafeCat.qml's cold and hot
    @Test fun coldAndHotBringTheirMoves() {
        val cold = picks(catContext(0, 12, false, "clear", true, null, -2.0))
        assertTrue("cold: $cold", "shivers" in cold && "flat out in the heat" !in cold)
        val hot = picks(catContext(6, 12, false, "clear", true, null, 31.0))
        assertTrue("hot: $hot", "flat out in the heat" in hot && "shivers" !in hot)
        val mild = picks(catContext(6, 12, false, "clear", true, null, 18.0))
        assertTrue("mild: $mild", "shivers" !in mild && "flat out in the heat" !in mild)
    }

    // plugged in: one purr; charging, most draws are done lying where it is; under Less motion a plug moves nothing
    @Test fun theChargerMakesItPurrAndStayCurled() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val calm = prefs.contains("still"); val calmWas = prefs.getBoolean("still", false)
        fun shell(c: String) = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c).let { android.os.ParcelFileDescriptor.AutoCloseInputStream(it).use { s -> s.readBytes() } }
        try {
            prefs.edit().putBoolean("still", false).commit()
            shell("dumpsys battery unplug")
            val j = runBlocking { CatJs.awaitOpen(ctx) }!!
            val cx = catContext(5, 12, false, null, true, PowerNow(0.5f, true, true, 25f, 4f, 2, 0))
            val lying = runBlocking { (1..400).count { JSONObject(j.call("catPick", cx, "[]", "[]", 60, false)).optBoolean("lies") } }
            assertTrue("lying draws of 400: $lying", lying > 240)
            rule.setContent { Cat(132.dp, "house", Color(0x40000000), still = false, room = 60) }
            Thread.sleep(3000) // its sandbox and first look are in
            val start = CatPlugs.count
            shell("dumpsys battery set ac 1")
            rule.waitUntil(5000) { CatPlugs.count == start + 1 }
            Thread.sleep(6000) // the purr played out
            assertEquals("one plug, one purr", start + 1, CatPlugs.count)
            prefs.edit().putBoolean("still", true).commit()
            shell("dumpsys battery unplug"); shell("dumpsys battery set ac 1")
            Thread.sleep(3000)
            assertEquals("a plug under Less motion", start + 1, CatPlugs.count)
        } finally {
            shell("dumpsys battery reset")
            prefs.edit().apply { if (calm) putBoolean("still", calmWas) else remove("still") }.commit()
        }
    }

    // a new app's dot: it bats once; another notification of the same app (the same dot) and a new dot under Less
    // motion: not again
    @Test fun aNewDotMakesItBatOnce() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val was = Dots.apps.value
        val calm = prefs.contains("still"); val calmWas = prefs.getBoolean("still", false)
        try {
            prefs.edit().putBoolean("still", false).commit()
            runBlocking { CatJs.awaitOpen(ctx) }
            rule.setContent { Cat(132.dp, "house", Color(0x40000000), still = false, room = 60) }
            Thread.sleep(3000) // its sandbox and first look are in
            val start = CatBats.count
            rule.runOnIdle { Dots.apps.value = was + "dev.crema.fake.one#0" }
            rule.waitUntil(5000) { CatBats.count == start + 1 }
            Thread.sleep(6000) // the bat played out
            rule.runOnIdle { Dots.apps.value = was + "dev.crema.fake.one#0" } // the same app again: the same set of dots
            Thread.sleep(2000)
            assertEquals("the same app's second notification", start + 1, CatBats.count)
            prefs.edit().putBoolean("still", true).commit()
            rule.runOnIdle { Dots.apps.value = was + "dev.crema.fake.one#0" + "dev.crema.fake.two#0" }
            Thread.sleep(2000)
            assertEquals("a new dot under Less motion", start + 1, CatBats.count)
        } finally {
            prefs.edit().apply { if (calm) putBoolean("still", calmWas) else remove("still") }.commit()
            Dots.apps.value = was
        }
    }

    // ten seconds of stroking: it swats once, with the paw up long enough to see (CatMoves swat); the frames go to
    // files/swat/ for a look (adb shell run-as dev.crema.launcher ls files/swat)
    @Test fun aLongStrokeEndsInASwat() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val calm = prefs.contains("still"); val calmWas = prefs.getBoolean("still", false)
        val dir = File(ctx.filesDir, "swat").apply { deleteRecursively(); mkdirs() }
        try {
            prefs.edit().putBoolean("still", false).commit()
            runBlocking { CatJs.awaitOpen(ctx) }
            rule.setContent { Cat(132.dp, "house", Color(0x40000000), still = false, room = 60, modifier = Modifier.testTag("dock-cat")) }
            Thread.sleep(3000) // its sandbox and first look are in
            val start = CatSwats.count
            // the stroke's clock is the events' own time: 10.6 s of it, sent at once
            rule.onNodeWithTag("dock-cat").performTouchInput {
                down(Offset(width * 0.3f, height * 0.6f))
                for (i in 0 until 106) { moveTo(Offset(width * (if (i % 2 == 0) 0.7f else 0.3f), height * 0.6f)); advanceEventTime(100) }
            }
            rule.waitUntil(3000) { CatSwats.count == start + 1 }
            val shots = (0 until 30).map { i ->
                Thread.sleep(40)
                rule.onNodeWithTag("dock-cat").captureToImage().asAndroidBitmap().also { b ->
                    File(dir, "f%02d.png".format(i)).outputStream().use { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
                }
            }
            rule.onNodeWithTag("dock-cat").performTouchInput { up() }
            fun same(a: android.graphics.Bitmap, b: android.graphics.Bitmap) = a.sameAs(b)
            assertTrue("the swat moves the cat", shots.zipWithNext().any { (a, b) -> !same(a, b) })
        } finally {
            prefs.edit().apply { if (calm) putBoolean("still", calmWas) else remove("still") }.commit()
        }
    }

    // stroked, it counts a pet for the club as the bar's cat does (Club.pet: the stat, mood +4, 2 cat XP), written once home pauses: into a made-up
    // doc, unpaired, so nothing is sent
    @Test fun aStrokeCountsForTheClubWhenHomePauses() {
        val doc = File(ctx.filesDir, "sync-doc.json")
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val calm = prefs.contains("still"); val calmWas = prefs.getBoolean("still", false)
        fun share(n: Any) = JSONObject().put("laptop", JSONObject().put("n", n).put("s", 1))
        fun stat(k: String): Long = JSONObject(doc.readText()).getJSONObject("counters").getJSONObject("club.json:stats").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getJSONObject("n").optLong(k) } }
        try {
            ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit()
            prefs.edit().putBoolean("still", false).commit()
            doc.writeText(JSONObject().put("fields", JSONObject().put("club.json:catName", JSONObject().put("v", "Pip").put("t", 1).put("d", "laptop")).put("club.json:mood", JSONObject().put("v", 50).put("t", 1).put("d", "laptop")))
                .put("counters", JSONObject().put("club.json:xp", share(5000)).put("club.json:catXp", share(100)).put("club.json:stats", share(JSONObject().put("pets", 2))).put("wardrobe.json:beans", share(60))).toString())
            runBlocking { CatJs.awaitOpen(ctx) }
            rule.setContent { Cat(132.dp, "house", Color(0x40000000), still = false, room = 60, modifier = Modifier.testTag("dock-cat")) }
            Thread.sleep(3000) // its sandbox and first look are in
            rule.onNodeWithTag("dock-cat").performTouchInput { swipe(Offset(width * 0.2f, height * 0.6f), Offset(width * 0.8f, height * 0.6f), 600) }
            rule.waitForIdle(); Thread.sleep(500)
            assertEquals("not written while home shows", 2L, stat("pets"))
            rule.activityRule.scenario.moveToState(Lifecycle.State.STARTED) // home paused, as under another app
            rule.waitUntil(10000) { stat("pets") == 3L }
            // and as Club.pet, cheered by 4 and 2 XP learnt
            val d = JSONObject(doc.readText())
            assertEquals(54, d.getJSONObject("fields").getJSONObject("club.json:mood").getInt("v"))
            assertEquals(102L, d.getJSONObject("counters").getJSONObject("club.json:catXp").let { c -> c.keys().asSequence().sumOf { c.getJSONObject(it).getLong("n") } })
            assertEquals(2L, stat("catXpGained"))
            assertEquals("cat level 2 still (catNeed(3) is 264): no tin", null, d.getJSONObject("counters").optJSONObject("wardrobe.json:tins"))
        } finally {
            prefs.edit().apply { if (calm) putBoolean("still", calmWas) else remove("still") }.commit()
            doc.delete()
        }
    }
}
