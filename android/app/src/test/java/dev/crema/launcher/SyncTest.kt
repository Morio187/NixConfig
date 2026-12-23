package dev.crema.launcher

import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// The phone's keys and sealing against the laptop's crema/sync/seal.mjs (fixtures by tools/sync-fixture.mjs).
class SyncTest {
    private val fx = JSONObject(javaClass.classLoader!!.getResource("sync.json").readText())
    private val k = Sync.keys(java.util.Base64.getDecoder().decode(fx.getString("secret")))

    @Test fun keys() {
        assertEquals(fx.getString("key"), k.key.joinToString("") { "%02x".format(it) })
        assertEquals(fx.getString("vault"), k.vault)
        assertEquals(fx.getString("token"), k.token)
    }
    @Test fun opensTheLaptops() = assertEquals(fx.getJSONObject("doc").toString(), JSONObject(Sync.open(k.key, fx.getString("blob"))).toString())
    @Test fun sealsBack() {
        val doc = fx.getJSONObject("doc").toString()
        assertEquals(doc, Sync.open(k.key, Sync.seal(k.key, doc)))
    }

    // ---- a change survives whatever the server does ----
    private class Mem(override var doc: String, override var version: Long = 0, override var dirty: Boolean = true) : Sync.Copy
    private val look = "prefs.json:cafeTheme"
    private val picked = Sync.set("""{"fields":{},"counters":{}}""", look, "\"reef\"", "phone-1", 9)!!

    @Test fun setsAFieldOnce() {
        val f = JSONObject(picked).getJSONObject("fields").getJSONObject(look)
        assertEquals(listOf("reef", 9L, "phone-1"), listOf(f.getString("v"), f.getLong("t"), f.getString("d")))
        assertNull(Sync.set(picked, look, "\"reef\"", "phone-1", 10))
    }
    @Test fun aFailedSendStaysDirty() = runBlocking {
        val c = Mem(picked)
        Sync.send(c, { _, _ -> 500 to "<html>" }, { m, _ -> m })
        assertEquals(true, c.dirty)
        try { Sync.send(c, { _, _ -> throw java.io.IOException("offline") }, { m, _ -> m }) } catch (_: java.io.IOException) {}
        assertEquals(true, c.dirty)
        Sync.send(c, { _, _ -> 200 to """{"version":4}""" }, { m, _ -> m })
        assertEquals(false, c.dirty); assertEquals(4L, c.version)
    }
    @Test fun aConflictMergesAndTriesAgain() = runBlocking {
        val c = Mem(picked); val sent = mutableListOf<Pair<String, Long>>()
        Sync.send(c, { d, v -> sent += d to v; if (v == 7L) 200 to """{"version":8}""" else 409 to """{"version":7,"blob":"theirs"}""" }, { m, b -> "$m+$b" })
        assertEquals(listOf(picked to 0L, "$picked+theirs" to 7L), sent)
        assertEquals(false, c.dirty); assertEquals(8L, c.version); assertEquals("$picked+theirs", c.doc)
    }
    @Test fun aPickDuringASendGoesOutToo() = runBlocking {
        val c = Mem(picked); val sent = mutableListOf<String>()
        Sync.send(c, { d, v -> sent += d; if (sent.size == 1) c.doc = "newer"; 200 to """{"version":${v + 1}}""" }, { m, _ -> m })
        assertEquals(listOf(picked, "newer"), sent); assertEquals(false, c.dirty)
    }
    // a doc found damaged on its read (Sync.doc): nothing to send, version 0. A send already under way puts the empty doc
    // at version 0, the server that holds data answers 409, and its doc comes back: nothing empty is accepted over it
    @Test fun aDamagedDocTakesTheServersBack() = runBlocking {
        val empty = """{"fields":{},"counters":{}}"""
        val c = object : Sync.Copy {
            var healed = false
            override var dirty = true
            override var version = 7L
            override var doc: String = "<cut short>"
                get() { if (!healed) { healed = true; dirty = false; version = 0; field = empty }; return field }
        }
        val accepted = mutableListOf<String>()
        Sync.send(c, { d, v -> if (v == 7L) { accepted += d; 200 to """{"version":8}""" } else 409 to """{"version":7,"blob":"theirs"}""" },
            { m, b -> if (m == empty) b else "$m+$b" })
        assertEquals(emptyList<String>(), accepted)
        assertEquals("theirs", c.doc); assertEquals(7L, c.version); assertEquals(false, c.dirty)
    }
    @Test fun noSandboxLeavesTheConflictForLater() = runBlocking {
        val c = Mem(picked)
        Sync.send(c, { _, _ -> 409 to """{"version":7,"blob":"theirs"}""" }, { _, _ -> null })
        assertEquals(true, c.dirty); assertEquals(0L, c.version); assertEquals(picked, c.doc)
    }
}
