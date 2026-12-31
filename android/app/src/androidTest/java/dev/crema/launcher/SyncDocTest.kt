package dev.crema.launcher

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.io.File
import org.junit.Rule

// The phone's copy of the synced state after a write cut short (the phone died, the battery went): a damaged doc is no
// doc, it is kept aside, and nothing is sent that would put it over the server's good one
class SyncDocTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE)
    private val doc = File(ctx.filesDir, "sync-doc.json")
    private val damaged = File(ctx.filesDir, "sync-doc.damaged")
    private var was: String? = null
    private var wasDirty = false
    private var wasVersion = 0L

    @Before fun keep() {
        was = doc.takeIf { it.exists() }?.readText()
        wasDirty = prefs.getBoolean("dirty", false); wasVersion = prefs.getLong("version", 0)
        damaged.delete()
    }
    @After fun restore() {
        if (was != null) doc.writeText(was!!) else doc.delete()
        damaged.delete()
        prefs.edit().putBoolean("dirty", wasDirty).putLong("version", wasVersion).commit()
    }

    private fun cutShort(text: String) {
        doc.writeText(text)
        prefs.edit().putBoolean("dirty", true).putLong("version", 7).commit()
        assertNull("a damaged doc is no doc", Sync.doc(ctx))
        assertFalse("nothing to send: an empty doc would replace the server's", prefs.getBoolean("dirty", true))
        assertEquals("the next pull takes everything from the server", 0L, prefs.getLong("version", -1))
        assertEquals("kept aside, not deleted", text, damaged.readText())
        assertFalse(doc.exists())
        // and the phone goes on: its next change saves and reads back
        val next = """{"fields":{},"counters":{}}"""
        Sync.Kept(ctx).doc = next
        assertEquals(next, Sync.doc(ctx))
        assertFalse(File(ctx.filesDir, "sync-doc.tmp").exists())
    }
    @Test fun anEmptyDocIsNoDoc() = cutShort("")
    @Test fun aHalfWrittenDocIsNoDoc() = cutShort("""{"fields":{"prefs.json:cafeTheme":{"v":"re""")

    // the doc goes away while a screen may be reading it: gone at the read is no doc, not a crash
    private fun readWhile(gone: () -> Unit) {
        val tmp = File(ctx.filesDir, "sync-doc.race"); val end = System.currentTimeMillis() + 3000
        val other = kotlin.concurrent.thread { var n = 0
            while (System.currentTimeMillis() < end) { tmp.writeText("""{"fields":{},"counters":{},"n":"${"x".repeat(n++ % 50)}"}"""); tmp.renameTo(doc); gone() } }
        try { while (other.isAlive) Sync.doc(ctx)?.let { assertTrue(it, it.startsWith("{\"fields\"")) } } finally { other.join(); tmp.delete() }
        assertFalse("never taken for damaged", damaged.exists())
    }
    @Test fun aDocDeletedWhileItIsReadIsNoDoc() = readWhile { doc.delete() }
    @Test fun pairingAgainWhileTheDocIsRead() {
        org.junit.Assume.assumeFalse("this phone is really paired", Sync.paired(ctx))
        try { readWhile { Sync.pair(ctx, """{"u":"https://crema-sync.invalid","s":"AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="}""") } } finally { Sync.unpair(ctx) }
    }

    // paired with another laptop while the first one's answer is on its way: that answer is dropped. The new pairing keeps its empty doc and
    // its version 0, so the next pull takes everything from the new laptop and nothing of the old one's goes over to it
    private fun pairedAnew(during: suspend (c: Sync.Copy, again: () -> Unit) -> Unit) {
        org.junit.Assume.assumeFalse("this phone is really paired", Sync.paired(ctx))
        val code = { s: String -> """{"u":"https://crema-sync.invalid","s":"$s"}""" }
        try {
            assertTrue(Sync.pair(ctx, code("AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=")))
            Sync.Kept(ctx).run { doc = """{"fields":{},"counters":{},"of":"first"}"""; dirty = true; version = 6 }
            runCatching { kotlinx.coroutines.runBlocking { during(Sync.Kept(ctx)) { assertTrue(Sync.pair(ctx, code("HxECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="))) } } }
            assertNull("the old laptop's doc is not in the new pairing", Sync.doc(ctx))
            assertEquals("the next pull starts from nothing", 0L, prefs.getLong("version", -1))
            assertFalse("nothing to send to the new laptop", prefs.getBoolean("dirty", true))
        } finally { Sync.unpair(ctx) }
    }
    private val old = """{"version":7,"blob":"theirs"}"""
    @Test fun aPullAnsweredAfterPairingAnewIsDropped() = pairedAnew { c, again -> Sync.take(c, org.json.JSONObject(old)) { mine, _ -> again(); mine } }
    @Test fun aSendAnsweredAfterPairingAnewIsDropped() {
        var sent = 0
        pairedAnew { c, again -> Sync.send(c, { _, _ -> sent++; again(); 409 to old }, { mine, _ -> mine }) }
        assertEquals("the new pairing's doc never goes to the old laptop", 1, sent)
    }

    @Test fun aGoodDocReadsBack() {
        val good = """{"fields":{},"counters":{}}"""
        doc.writeText(good)
        prefs.edit().putBoolean("dirty", true).putLong("version", 5).commit()
        assertEquals(good, Sync.doc(ctx))
        assertTrue(prefs.getBoolean("dirty", false))
        assertEquals(5L, prefs.getLong("version", 0))
        assertFalse(damaged.exists())
    }
}
