package dev.crema.launcher

import org.json.JSONObject
import org.junit.Assert.assertEquals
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
}
