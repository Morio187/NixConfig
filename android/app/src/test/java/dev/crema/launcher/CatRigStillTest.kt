package dev.crema.launcher

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Test
import java.io.File

// A still picture draws a look's own still pose over rest (Skins.js still: the lucky cat sits beckoning); every other look the rest rig itself.
class CatRigStillTest {
    private val rest = JSONObject(File("src/main/assets/cat-default.json").readText()).getJSONObject("rest").toString()
    private fun rig() = CatRig(CoroutineScope(Dispatchers.Unconfined))

    @Test fun aLookWithoutAStillPoseDrawsAtRest() {
        val r = rig().apply { init(rest) }
        assertSame(r, r.still(JSONObject()))
    }

    @Test fun aStillPoseIsLaidOverRest() {
        val r = rig().apply { init(rest) }
        val lk = JSONObject().put("still", JSONObject().put("sit", 1).put("paw", 175).put("pawO", 1).put("eyes", "open"))
        val s = r.still(lk)
        assertEquals(1f, s["sit"]); assertEquals(175f, s["paw"]); assertEquals("open", s.eyes)
        assertEquals(1f, s["sx"]) // the rest of rest stays
        assertEquals(0f, r["sit"]) // the shared rig keeps resting
        assertSame(s, r.still(lk))
    }

    @Test fun beforeARestIsKnownItDrawsTheRigItself() {
        val r = rig()
        assertSame(r, r.still(JSONObject().put("still", JSONObject().put("sit", 1))))
    }
}
