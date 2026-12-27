package dev.crema.launcher

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

// ToyArt.kt reads every toy's drawing and move as assets/cat.js (cat-bridge.js toyArt, toyTrack) hands them over.
// The JVM has no JavaScript of its own: cat.js runs in node, as tools/tins-test.mjs runs it; without node that part is skipped.
class ToyArtTest {
    @Test fun coloursReadAsQtReadsThem() {
        assertEquals(0xFFD2625A.toInt(), ToyArt.argb("#d2625a"))
        assertEquals(0x55FFFFFF, ToyArt.argb("#55ffffff"))
        assertEquals(0x00A03030, ToyArt.argb("#00a03030"))
    }

    @Test fun aDrawingAndAPoseRead() {
        val a = ToyArt.parse("""{"box":[-2,-2,2,2],"foot":1,"parts":[{"n":"ball","px":0,"py":0,"l":[{"d":"M0 0L1 1Z","f":{"g":"r","p":[0.36,0.3,0.75],"c":[[0,"#ffffff"],[1,"#80000000"]]},"s":"#8e3a35","w":0.1,"o":1}]},{"n":"tail","px":1,"py":2,"o":0,"back":true,"l":[{"d":"M0 0H1","s":"#dd6f64","w":0.19}]}]}""")!!
        assertEquals(2, a.parts.size)
        val f = a.parts[0].l[0].f!!
        assertTrue(f.radial); assertEquals(2, f.cs!!.size); assertEquals(0x80000000.toInt(), f.cs!![1])
        assertEquals(0f, a.parts[1].o); assertTrue(a.parts[1].back); assertNull(a.parts[1].l[0].f)
        val q = ToyPose.parse(JSONObject("""{"x":1,"r":-20,"py":3,"parts":{"ball":{"sx":0.9,"o":0.5}}}"""))!!
        assertEquals(1f, q.x); assertEquals(1f, q.sy); assertEquals(3f, q.py); assertNull(q.px)
        assertEquals(0.5f, q.parts["ball"]!!.o); assertEquals(0.9f, q.parts["ball"]!!.sx)
        assertNull(ToyArt.parse("null"))
        assertEquals(0f, a.sx)
        assertEquals(-2.8f, ToyArt.parse("""{"box":[-5.6,-1.2,0.1,1.15],"foot":2.4,"sx":-2.8,"parts":[]}""")!!.sx)
    }

    @Test fun aFlightReads() {
        val f = Flight.track("""[{"x":0,"lift":12,"spin":0,"sx":1,"sy":1},{"x":0.5,"lift":0,"spin":-30.5,"sx":1.2,"sy":0.83}]""")
        assertEquals(2, f.size)
        assertEquals(12f, f[0].lift); assertEquals(0.5f, f[1].x); assertEquals(-30.5f, f[1].spin); assertEquals(0.83f, f[1].sy)
    }

    @Test fun everyToyInTheBundleHasADrawingAndAMove() {
        val js = File("src/main/assets/cat.js")
        assumeTrue("run tools/export.js first", js.isFile)
        val script = """
            const src = require("fs").readFileSync(process.argv[1], "utf8");
            const B = new Function(src + ";return { toyArt, toyTrack, toyFlight, roomTrack, C };")();
            const out = {};
            for (const id of B.C.furniture.map(f => f.id).concat(["roomGlow", "roomLamp", "roomPost", "roomBasketBack", "roomBasket"]))
                out[id] = { art: B.toyArt(id), right: B.toyTrack(id, 1), left: B.toyTrack(id, -1), flight: B.toyFlight(id, 0.8, 10, -30) };
            for (const w of ["lamp", "post", "basket"]) out["room-" + w] = { room: B.roomTrack(w, true) };
            process.stdout.write(JSON.stringify(out));
        """
        val got = try {
            val p = ProcessBuilder("node", "-e", script, js.absolutePath).redirectErrorStream(false).start()
            val text = p.inputStream.bufferedReader().readText()
            if (p.waitFor() == 0) text else null
        } catch (_: java.io.IOException) { null }
        assumeTrue("node is not on the PATH", got != null)
        val all = JSONObject(got!!)
        assertTrue("the club's 50 toys and the room's 5: ${all.length()}", all.length() >= 55)
        for (w in listOf("lamp", "post", "basket")) {
            val tr = ToyPose.track(all.getJSONObject("room-$w").getString("room"))
            assertTrue(w, tr.size > 10 && tr.all { it != null })
            all.remove("room-$w")
        }
        for (id in all.keys().asSequence().toList()) {
            val o = all.getJSONObject(id)
            val fl = Flight.track(o.getString("flight"))
            assertTrue(id, fl.size >= 2 && fl.first().lift == 10f && fl.last().x == 1f && fl.last().lift == 0f)
            val a = ToyArt.parse(o.getString("art"))
            assertNotNull(id, a)
            assertTrue(id, a!!.parts.isNotEmpty() && a.box[2] > a.box[0] && a.box[3] > a.box[1])
            for (p in a.parts) assertTrue("$id ${p.n}", p.l.isNotEmpty() && p.l.all { it.d.startsWith("M") && (it.f != null || (it.s != null && it.w > 0)) })
            for (side in listOf("right", "left")) {
                val tr = ToyPose.track(o.getString(side))
                assertEquals(id, 33, tr.size)
                assertNull("$id starts at rest", tr[0])
                for (q in tr.filterNotNull()) for (m in listOf(q) + q.parts.values)
                    assertTrue("$id $side", listOf(m.x, m.y, m.r, m.sx, m.sy, m.o ?: 0f).all { it.isFinite() })
            }
        }
    }
}
