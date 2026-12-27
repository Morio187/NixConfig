package dev.crema.launcher

import android.content.Context
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

private fun save(ctx: Context, name: String, b: android.graphics.Bitmap) =
    java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "$name.png").outputStream().use { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }

// The new body in the poses the laptop draws (CafeCat.qml): it draws, and files/shots/cat-poses.png is the proof
class CatPoseTest {
    @get:Rule val rule = createComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun theNewBodyDrawsItsPoses() {
        val j = runBlocking { CatJs.open(ctx) }!!
        val rest = runBlocking { j.call("catRest") }
        val plain = JSONObject(runBlocking { j.call("catLook", "house", false, "") })
        val dressed = JSONObject(runBlocking { j.call("catLook", "house", false, """{"back":{"id":"cloak","c":"#3f6fb0"},"neck":{"id":"scarf","c":"#c04040"}}""") })
        fun asleep(lk: JSONObject) = JSONObject(runBlocking { j.call("catAsleep", lk.toString()) })
        val poses = listOf(
            "rest" to (plain to JSONObject()),
            "sits" to (plain to JSONObject("""{"sit":1,"hy":-0.8,"eyes":"open"}""")),
            "walks" to (plain to JSONObject("""{"stand":1,"by":-1.5,"eyes":"open","tailUp":1,"gait":1,"bx":-2.5}""")),
            "asleep" to (plain to asleep(plain)),
            "dressed" to (dressed to JSONObject("""{"eyes":"open"}""")),
            "dressed asleep" to (dressed to asleep(dressed)),
        )
        lateinit var rigs: List<CatRig>
        rule.setContent {
            val scope = rememberCoroutineScope()
            rigs = poses.map { CatRig(scope).also { r -> r.init(rest) } }
            Column(Modifier.background(Color(0xff2b2724)).testTag("sheet")) {
                for (row in 0..1) Row {
                    for (i in row * 3 until row * 3 + 3) Canvas(Modifier.size(150.dp, 100.dp)) {
                        val k = size.width / 40f
                        translate(5 * k, size.height - 19 * k) { scale(k, k, pivot = Offset.Zero) { drawCat(rigs[i], poses[i].second.first, Color(0x55000000), 0f) } }
                    }
                }
            }
        }
        rule.waitForIdle()
        rule.runOnIdle { for ((i, p) in poses.withIndex()) { val s = p.second.second; for (k in s.keys()) rigs[i].set(k, s.get(k), 0) } }
        rule.waitForIdle(); Thread.sleep(500); rule.waitForIdle()
        assertTrue("asleep curls", rigs[3]["ring"] > 0.99f)
        assertTrue("dressed it lies with its head up", rigs[5]["hy"] < rigs[3]["hy"])
        save(ctx, "cat-poses", rule.onNodeWithTag("sheet").captureToImage().asAndroidBitmap())
    }
}

// The cat on home and in the cat's place, as a person sees it: pictures only, so the old app gives them too
class CatScreensTest {
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    private fun shot(name: String) {
        rule.waitForIdle(); UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { save(ctx, name, it) }
    }

    @Test fun catOnHomeAndInItsPlace() {
        ActivityScenario.launch(HomeActivity::class.java).use {
            rule.waitUntil(8000) { rule.onAllNodesWithTag("home").fetchSemanticsNodes().size == 1 }
            Thread.sleep(6000); shot("cat-home")
            // a short film of it asleep, for the breath's steps: a frame every 250 ms over one breath (4.1 s). The breath
            // runs on the test's clock, which stands still unless the test moves it
            rule.mainClock.autoAdvance = false
            for (f in 0 until 17) { InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { save(ctx, "cat-breath-$f", it) }; rule.mainClock.advanceTimeBy(250); rule.waitForIdle() }
            rule.mainClock.autoAdvance = true
            for (t in 0 until 3) {
                rule.onNodeWithTag("home", useUnmergedTree = true).performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
                if (runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText("The cat's place").fetchSemanticsNodes().isNotEmpty() } }.isSuccess &&
                    runCatching { rule.onNodeWithText("The cat's place").performClick() }.isSuccess) break
            }
            rule.waitUntil(8000) { rule.onAllNodesWithTag("cat-place", true).fetchSemanticsNodes().isNotEmpty() }
            Thread.sleep(4000); shot("cat-place")
        }
    }
}

// Frame times of a walking cat (the pose changes every frame, so nothing kept is replayed): 30 s of a walk, gfxinfo
// saved as files/shots/gfx-walk.txt. Calls only what the older app has too, so the same test measures both
class CatWalkFramesTest {
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    private fun shell(cmd: String): String = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(cmd)
        .let { android.os.ParcelFileDescriptor.AutoCloseInputStream(it).bufferedReader().use { r -> r.readText() } }

    // a plain activity, not a compose test rule: its clock would wait for an endless walk to go idle
    @Test fun aWalkingCatsFrames() {
        val j = runBlocking { CatJs.open(ctx) }!!
        val rest = runBlocking { j.call("catRest") }
        val lk = JSONObject(runBlocking { j.call("catLook", "house", false, "") })
        var rig: CatRig? = null
        var walking = true // stopped before the activity closes: an endless walk never lets it go idle
        ActivityScenario.launch(androidx.activity.ComponentActivity::class.java).use { sc ->
            sc.onActivity { a ->
                a.setContent {
                    val scope = rememberCoroutineScope()
                    val r = remember { CatRig(scope).also { it.init(rest); rig = it } }
                    androidx.compose.runtime.LaunchedEffect(Unit) {
                        for ((k, v) in listOf("stand" to 1, "gait" to 1, "tailUp" to 1, "by" to -1.5, "eyes" to "open")) r.set(k, v, 0, r.pose)
                        val t0 = androidx.compose.runtime.withFrameNanos { it }
                        while (walking) androidx.compose.runtime.withFrameNanos { t -> r.set("bx", -((t - t0) / 1e9 * 6 % 24), 0, r.pose) }
                    }
                    Canvas(Modifier.size(132.dp, 70.dp)) {
                        val k = size.width / 30f
                        scale(k, k, pivot = Offset.Zero) { drawCat(r, lk, Color(0x55000000), 0f) } // as home draws a moving cat
                    }
                }
            }
            Thread.sleep(3000)
            shell("dumpsys gfxinfo dev.crema.launcher reset")
            Thread.sleep(30_000)
            val out = shell("dumpsys gfxinfo dev.crema.launcher framestats")
            java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "gfx-walk.txt").writeText(out)
            assertTrue("it walked", (rig?.get("bx") ?: 0f) != 0f)
            walking = false; Thread.sleep(300)
        }
    }
}

// The legs kept from frame to frame (CatView legCache) draw the same pixels as legs worked out anew: each skin and pose is
// drawn with the cache emptied, then again from it; files/shots/cat-legs-kept.png shows them
class CatLegsKeptTest {
    @get:Rule val rule = createComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(120)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun keptLegsDrawTheSamePixels() {
        val j = runBlocking { CatJs.open(ctx) }!!
        val rest = runBlocking { j.call("catRest") }
        val skins = listOf("house", "unicorn", "phoenix", "harbour-seal", "brown-bunny", "griffin") // paw, hoof, talon, flipper, hare, a fore foot
        val looks = skins.map { JSONObject(runBlocking { j.call("catLook", it, false, "") }) }
        val poses = listOf(JSONObject(), JSONObject("""{"sit":1,"hy":-0.8,"eyes":"open"}"""), JSONObject("""{"stand":1,"by":-1.5,"eyes":"open","tailUp":1,"gait":1,"bx":-2.5}"""),
            JSONObject("""{"stand":1,"by":-1.5,"eyes":"open","gait":2.3,"bx":-1}"""))
        lateinit var rigs: List<CatRig>
        rule.setContent { val scope = rememberCoroutineScope(); rigs = remember { List(poses.size) { CatRig(scope).also { r -> r.init(rest) } } } }
        rule.waitForIdle()
        rule.runOnIdle { for ((i, s) in poses.withIndex()) for (k in s.keys()) rigs[i].set(k, s.get(k), 0) }
        rule.waitForIdle(); Thread.sleep(500); rule.waitForIdle()
        val w = 300; val h = 200
        val sheet = android.graphics.Bitmap.createBitmap(w * poses.size, h * skins.size, android.graphics.Bitmap.Config.ARGB_8888)
        fun draw(rig: CatRig, lk: JSONObject): android.graphics.Bitmap {
            val b = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
            androidx.compose.ui.graphics.drawscope.CanvasDrawScope().draw(androidx.compose.ui.unit.Density(1f), androidx.compose.ui.unit.LayoutDirection.Ltr,
                androidx.compose.ui.graphics.Canvas(b.asImageBitmap()), androidx.compose.ui.geometry.Size(w.toFloat(), h.toFloat())) {
                drawRect(Color(0xff2b2724)); val k = w / 40f
                translate(5 * k, h - 19 * k) { scale(k, k, pivot = Offset.Zero) { drawCat(rig, lk, Color(0x55000000), 0f) } }
            }
            return b
        }
        rule.runOnIdle {
            for ((s, lk) in looks.withIndex()) for ((p, rig) in rigs.withIndex()) {
                legCache.clear(); val fresh = draw(rig, lk)
                assertTrue("legs were kept", legCache.isNotEmpty())
                val kept = draw(rig, lk)
                assertTrue("${skins[s]} pose $p: kept legs draw the same", fresh.sameAs(kept))
                android.graphics.Canvas(sheet).drawBitmap(kept, (p * w).toFloat(), (s * h).toFloat(), null)
            }
        }
        save(ctx, "cat-legs-kept", sheet)
    }
}
