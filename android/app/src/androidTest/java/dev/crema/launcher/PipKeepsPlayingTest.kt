package dev.crema.launcher

import android.app.WallpaperManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.media.AudioManager
import android.provider.Settings
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File

// A video in picture-in-picture (TestPip, another app) plays on through a look change: whatever makes the system new
// colours, which starts every shown app anew, waits until nothing plays. Emulator only: wallpaper and system colours
class PipKeepsPlayingTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot()
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val ctx: Context = ins.targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val made = mutableListOf<File>()
    private var before: String? = null
    private lateinit var scenario: ActivityScenario<HomeActivity>

    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ins.uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }
    private fun starts() = sh("logcat -d -v raw -s crema-pip:I").lines().count { it.trim() == "create" }
    // time passing with home alive: the rule holds the clock home runs on, a plain sleep would stop it
    private fun rest(ms: Long) { runCatching { rule.waitUntil(ms) { false } } }
    private fun plays() = ctx.getSystemService(AudioManager::class.java).isMusicActive
    private fun colours() = Settings.Secure.getString(ctx.contentResolver, SystemColors.KEY).orEmpty()
    private fun seed(id: String) = "\"${Looks.all(ctx).first { it.id == id }.seed}\""
    private fun wall() = WallpaperManager.getInstance(ctx).getWallpaperId(WallpaperManager.FLAG_SYSTEM)
    private fun bridged() = runCatching { rule.onAllNodes(SemanticsMatcher.expectValue(WallBridge, true), true).fetchSemanticsNodes().isNotEmpty() }.getOrDefault(false)
    private fun look(id: String) = ctx.startActivity(Intent(ctx, HomeActivity::class.java).putExtra("look", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    private fun quiet() = ctx.sendBroadcast(Intent("dev.crema.test.QUIET"))
    private fun app(pip: Boolean) = sh("am start -W -n ${ins.context.packageName}/dev.crema.launcher.TestPip --ez pip $pip")
    private fun video(pip: Boolean = true) {
        app(pip)
        rule.waitUntil(8000) { plays() && (!pip || Regex("[mM]ode=pinned").containsMatchIn(sh("dumpsys activity activities"))) }
        toHome()
        assertTrue(plays())
    }
    private fun toHome() { ctx.startActivity(Intent(ctx, HomeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); rest(1500) }
    // home up with its colours the system's: the last of two looks, so the system has them for sure
    private fun wornLavender() {
        sh("settings delete secure ${SystemColors.KEY}")
        home(system = true)
        look("matcha"); rule.waitUntil(10_000) { seed("matcha") in colours() && prefs.getString("wallSet", "")!!.startsWith("matcha-") }
        look("lavender"); rule.waitUntil(10_000) { seed("lavender") in colours() }
        rest(6000) // the overlays of that change land
    }
    private fun three() = listOf("matcha", "lavender", "diner").forEach { look(it); rest(5000) } // the time a write and its restarts take

    @Before fun start() {
        before = Settings.Secure.getString(ctx.contentResolver, SystemColors.KEY)
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        sh("cmd notification disallow_listener ${ctx.packageName}/${Dots::class.java.name}") // it gives the colours back where crema isn't home
        listOf("matcha" to 0xff4a7a3a, "lavender" to 0xff7a5ac0, "diner" to 0xffc03040).forEach { (l, c) -> for (m in listOf("latte", "espresso"))
            File(ctx.getExternalFilesDir("walls"), "$l-$m.webp").takeIf { !it.exists() }?.let { f ->
                f.outputStream().use { Bitmap.createBitmap(108, 240, Bitmap.Config.ARGB_8888).apply { eraseColor(c.toInt()) }.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
                made += f } }
    }
    private fun home(system: Boolean) {
        prefs.edit().putString("look", "").putBoolean("wallFollows", true).remove("wallOwn").remove("wallSet").remove("systemBefore").putBoolean("systemColors", system).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
    }
    @After fun stop() {
        quiet()
        clear()
        scenario.close()
        made.forEach { it.delete() }
        Settings.Secure.putString(ctx.contentResolver, SystemColors.KEY, before)
    }
    private fun clear() {
        sh("am stack list").lines().filter { "TestPip" in it }.forEach { l -> Regex("taskId=(\\d+)").find(l)?.let { sh("am stack remove ${it.groupValues[1]}") } }
    }

    // the phone's colours follow the look: they wait. The wallpaper gives no colours then, so it changes at once
    @Test fun theColoursWaitForTheVideo() {
        wornLavender()
        video()
        val n = starts(); val kept = colours(); val w = wall()
        three()
        assertEquals("the video's window started anew", n, starts())
        assertTrue("it still plays", plays())
        assertEquals("the system's colours wait", kept, colours())
        assertTrue("the wallpaper does not", wall() != w && prefs.getString("wallSet", "")!!.startsWith("diner-"))
        quiet()
        rule.waitUntil(15_000) { colours() != kept }
        val last = colours()
        assertTrue("the last look's", seed("diner") in last)
        rest(3000)
        assertEquals("written once", last, colours())
    }

    // music behind other apps, home opened and left again and again: nothing is written while it plays, nor when it ends
    // with home away; then once, at home, the last look's
    @Test fun oneWriteAfterMusicThatHomeWasOpenedOften() {
        wornLavender()
        video(pip = false)
        val kept = colours()
        for (l in listOf("matcha", "strawberry", "diner")) { look(l); rest(3000); app(false); rest(2000) }
        toHome(); rest(6000)
        assertEquals("nothing written while it plays", kept, colours())
        app(false); quiet(); rest(8000)
        assertFalse(plays())
        assertEquals("nothing written while home is away", kept, colours())
        toHome()
        rule.waitUntil(15_000) { colours() != kept }
        val last = colours()
        assertTrue("the last look's", seed("diner") in last)
        toHome(); rest(8000)
        assertEquals("written once", last, colours())
    }

    // back to the look the system has, or the switch turned off while it waits: nothing is left to write
    @Test fun theWaitIsDropped() {
        wornLavender()
        video()
        val kept = colours()
        look("diner"); rest(3000); look("lavender"); rest(1500)
        quiet(); rest(9000)
        assertFalse(plays())
        assertEquals("back to the first look: no write", kept, colours())
        clear(); video()
        look("diner"); rest(3000)
        SystemColors.switch(ctx, false, Looks.all(ctx).first { it.id == "diner" })
        val given = colours()
        assertFalse("the colours are given back", seed("diner") in given || seed("lavender") in given)
        quiet(); rest(9000)
        assertFalse(plays())
        assertEquals("switched off: no write", given, colours())
    }

    // the phone's colours are Android's own, taken from the wallpaper: the wallpaper waits, home draws the look's still
    // meanwhile, a home started anew too
    @Test fun theWallpaperWaitsForTheVideo() {
        sh("settings delete secure ${SystemColors.KEY}")
        home(system = false); rest(6000)
        video()
        val n = starts(); val w = wall()
        three()
        assertEquals("the video's window started anew", n, starts())
        assertTrue("it still plays", plays())
        assertEquals("the wallpaper waits", w, wall())
        assertTrue("home draws the look's still", bridged())
        scenario.recreate()
        rule.waitUntil(8000) { bridged() }
        assertEquals("a new home waits too", w, wall())
        quiet()
        rule.waitUntil(20_000) { !bridged() }
        assertTrue("the last look's still is the wallpaper", wall() != w && prefs.getString("wallSet", "")!!.startsWith("diner-"))
        assertFalse(plays())
    }
}
