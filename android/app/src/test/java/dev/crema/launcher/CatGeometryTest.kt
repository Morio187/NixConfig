package dev.crema.launcher

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test

// The Kotlin copy of the cat's per-frame geometry against fixtures written from CatMoves.js (android/tools/export.js):
// the same path commands and numbers, to 1e-9.
class CatGeometryTest {
    private val fx = JSONObject(javaClass.classLoader!!.getResource("geometry.json").readText())

    private fun same(js: String, kt: String, what: String) {
        val tok = Regex("[A-Za-z]|-?\\d*\\.?\\d+(?:e-?\\d+)?")
        val a = tok.findAll(js).map { it.value }.toList()
        val b = tok.findAll(kt).map { it.value }.toList()
        assertEquals("$what: token count\n$js\n$kt", a.size, b.size)
        a.zip(b).forEach { (x, y) ->
            if (x[0].isLetter() || y[0].isLetter()) assertEquals(what, x, y)
            else assertEquals(what, x.toDouble(), y.toDouble(), 1e-9)
        }
    }
    private fun args(o: JSONObject): JSONArray = o.getJSONArray("args")

    @Test fun ell() = fx.getJSONArray("ell").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val g = args(o)
            same(o.getString("out"), CatGeometry.ell(g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3)), "ell") }
    }
    @Test fun tongue() = fx.getJSONArray("tongue").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val g = args(o)
            same(o.getString("out"), CatGeometry.tongueD(g.getDouble(0), g.getDouble(1)), "tongue $g") }
    }
    @Test fun fangs() = fx.getJSONArray("fangs").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val g = args(o)
            same(o.getString("out"), CatGeometry.fangsD(g.getDouble(0)), "fangs $g") }
    }
    @Test fun eyes() = fx.getJSONArray("eyes").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val g = args(o); val js = o.getJSONObject("out")
            val kt = CatGeometry.eyeLayers(g.getString(0), g.getDouble(1), g.getDouble(2))
            same(js.getString("line"), kt.line, "eyes line $g"); same(js.getString("iris"), kt.iris, "eyes iris $g")
            same(js.getString("pupil"), kt.pupil, "eyes pupil $g"); same(js.getString("shine"), kt.shine, "eyes shine $g") }
    }
}
