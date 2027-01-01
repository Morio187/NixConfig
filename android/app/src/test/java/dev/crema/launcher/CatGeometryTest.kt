package dev.crema.launcher

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

// The Kotlin copy of the cat's per-frame geometry against fixtures written from CatMoves.js (android/tools/export.js):
// the same path commands and numbers, to 1e-9.
class CatGeometryTest {
    private val fx = JSONObject(javaClass.classLoader!!.getResource("geometry.json").readText())

    private fun same(js: String, kt: String, what: String, tol: Double = 1e-9) {
        val tok = Regex("[A-Za-z]|-?\\d*\\.?\\d+(?:e-?\\d+)?")
        val a = tok.findAll(js).map { it.value }.toList()
        val b = tok.findAll(kt).map { it.value }.toList()
        assertEquals("$what: token count\n$js\n$kt", a.size, b.size)
        a.zip(b).forEach { (x, y) ->
            if (x[0].isLetter() || y[0].isLetter()) assertEquals(what, x, y)
            else assertEquals(what, x.toDouble(), y.toDouble(), tol)
        }
    }
    private fun args(o: JSONObject): JSONArray = o.getJSONArray("args")

    // the body's paths round to 0.01 (CatMoves n2): a last-bit difference in sin or hypot may tip one the other way
    private val body = 0.0101
    private fun trunkOf(a: JSONArray) = CatGeometry.trunk(a.getDouble(0), a.getDouble(1), a.getDouble(2), a.getDouble(3), a.getDouble(4), a.getDouble(5), a.getDouble(6), a.getDouble(7), a.getDouble(8))
    private fun near(js: Double, kt: Double, what: String) = assertEquals(what, js, kt, 1e-9)
    private fun pts(js: JSONArray, kt: List<DoubleArray>, what: String) {
        assertEquals("$what: points", js.length(), kt.size)
        for (i in 0 until js.length()) { val p = js.getJSONArray(i); near(p.getDouble(0), kt[i][0], what); near(p.getDouble(1), kt[i][1], what) }
    }
    private fun joints(js: JSONArray, kt: CatGeometry.Joints, what: String) {
        for (i in 0 until 4) { val p = js.getJSONArray(i); near(p.getDouble(0), kt.p[i][0], "$what j$i"); near(p.getDouble(1), kt.p[i][1], "$what j$i") }
        near(js.getDouble(4), kt.a, "$what tilt")
    }
    private fun leg(js: JSONObject, kt: CatGeometry.Leg, what: String) {
        same(js.getString("upper"), kt.upper, "$what upper", body); same(js.getString("rim"), kt.rim, "$what rim", body)
        same(js.getString("lower"), kt.lower, "$what lower", body); same(js.getString("edges"), kt.edges, "$what edges", body)
        same(js.getString("paw"), kt.paw, "$what paw", body)
    }
    private fun gait(o: JSONObject) = CatGeometry.Gait(o.getDouble("phase"), o.getDouble("gait"), o.getDouble("gaitLen"), o.getDouble("stride"), o.getBoolean("gallop"), o.getInt("dir"), o.getDouble("amp"))

    @Test fun ell() = fx.getJSONArray("ell").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val g = args(o)
            same(o.getString("out"), CatGeometry.ell(g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3)), "ell") }
    }
    @Test fun puddle() = fx.getJSONArray("puddle").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val g = args(o)
            same(o.getString("out"), CatGeometry.puddleD(g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3)), "puddle $g") }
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

    @Test fun trunk() = fx.getJSONArray("trunk").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val c = trunkOf(args(o)); val js = o.getJSONObject("out"); val what = "trunk ${o.getString("name")}"
            pts(js.getJSONArray("t"), c.t, "$what t"); pts(js.getJSONArray("b"), c.b, "$what b")
            for ((k, v) in listOf("sf" to c.sf, "sh" to c.sh, "sit" to c.sit, "floor" to c.floor, "ring" to c.ring, "side" to c.side)) near(js.getDouble(k), v, "$what $k")
            pts(JSONArray().put(js.getJSONArray("shoulder")).put(js.getJSONArray("hip")).put(o.getJSONArray("headAt")), listOf(c.shoulder, c.hip, CatGeometry.headAt(c)), "$what shoulder, hip, head")
            same(o.getString("trunkD"), CatGeometry.trunkD(c, doubleArrayOf(3.2, 5.1), doubleArrayOf(5.8, 13.4)), "$what trunkD", body)
            val b = o.getJSONArray("bands")
            for (k in 0 until b.length()) { val e = b.getJSONObject(k); val g = args(e)
                same(e.getString("out"), CatGeometry.bandD(c, g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3)), "$what band $k", body) } }
    }
    @Test fun legs() = fx.getJSONArray("legs").let { a ->
        val marks = fx.getJSONArray("legMarkDs")
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val c = trunkOf(args(o)); val i = o.getInt("i"); val what = "leg $i ${args(o)} ${o.getJSONObject("w")}"
            val j = CatGeometry.legJ(c, i, gait(o.getJSONObject("w")), o.getDouble("feet"), o.getDouble("lift"))
            joints(o.getJSONArray("j"), j, what)
            leg(o.getJSONObject("d"), CatGeometry.legD(c, i, j), what)
            same(o.getString("toes"), CatGeometry.toesD(j.p[3], j.a), "$what toes", body)
            val m = o.getJSONArray("marks")
            for (k in 0 until m.length()) { val mk = marks.getJSONObject(k)
                same(m.getString(k), CatGeometry.legMarkD(c, i, j, mk.getString("d"), mk.getBoolean("up")), "$what mark $k", body) } }
    }
    @Test fun raised() = fx.getJSONArray("raised").let { a ->
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val c = trunkOf(args(o)); val p = o.getJSONArray("paw"); val what = "raised ${args(o)} $p"
            val j = CatGeometry.raisedJ(c, p.getDouble(0), p.getDouble(1), p.getDouble(2), p.getDouble(3))
            joints(o.getJSONArray("j"), j, what)
            leg(o.getJSONObject("d"), CatGeometry.legD(c, 2, j), what)
            same(o.getString("pads"), CatGeometry.padsD(j.p[2], j.p[3], 0.8), "$what pads", body) }
    }
    @Test fun scratch() = fx.getJSONArray("scratch").let { a ->
        val still = CatGeometry.Gait(0.0, 0.0, 7.0, 0.0, false, 0, 1.0)
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val c = trunkOf(args(o)); val what = "scratch ${args(o)} ${o.getDouble("k")}"
            val j = CatGeometry.scratchJ(CatGeometry.legJ(c, 3, still, 0.0, 0.0), doubleArrayOf(3.4, 6.2), o.getDouble("k"))
            joints(o.getJSONArray("j"), j, what)
            leg(o.getJSONObject("d"), CatGeometry.legD(c, 3, j), what) }
    }
    @Test fun tails() = fx.getJSONArray("tails").let { a ->
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val c = trunkOf(args(o)); val kind = o.getString("kind")
            val what = "tail $kind ${args(o)} ${o.getDouble("up")} ${o.getDouble("swing")} ${o.getDouble("flick")}"
            val p = CatGeometry.tailP(c, kind, o.getDouble("up"), o.getDouble("swing"), o.getDouble("flick"))
            pts(o.getJSONArray("p"), p, what)
            val js = o.getJSONObject("d"); val kt = CatGeometry.tailD(p, 2.6)
            same(js.getString("d"), kt.d, "$what d", body); same(js.getString("front"), kt.front, "$what front", body)
            same(js.getString("rings"), kt.rings, "$what rings", body); same(js.getString("tip"), kt.tip, "$what tip", body) }
    }
    @Test fun marks() {
        val list = fx.getJSONArray("bodyMarks"); val under = fx.getJSONArray("underHaunch"); val a = fx.getJSONArray("marks")
        for (k in 0 until list.length()) assertEquals("underHaunch $k", under.getBoolean(k), CatGeometry.underHaunch(list.getJSONObject(k).getString("d")))
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val c = trunkOf(args(o)); val out = o.getJSONArray("out")
            for (k in 0 until list.length()) { val m = list.getJSONObject(k)
                same(out.getString(k), CatGeometry.markD(m.getString("d"), c, m.getDouble("w"), m.getBoolean("uv"), m.optBoolean("low")), "mark $k ${args(o)}", body) } }
    }
    // sitting, what is slung on the back lies on it: some of its lower third is over the body (the laptop's moves-test.js checks the same by skin)
    @Test fun slungThingsLieOnTheBackSitting() {
        val c = CatGeometry.trunk(0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0)
        val ring = List(41) { CatGeometry.along(c.t, it / 40.0) } + List(41) { CatGeometry.along(c.b, 1 - it / 40.0) }
        fun inside(p: DoubleArray): Boolean { var r = false; for (i in ring.indices) { val a = ring[i]; val b = ring[(i + 1) % ring.size]
            if ((a[1] > p[1]) != (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r }; return r }
        val list = fx.getJSONArray("bodyMarks")
        // the marks of one thing share its three points: they are judged together
        val slung = List(list.length()) { list.getJSONObject(it) }.filter { m -> m.optBoolean("low") && !m.getBoolean("uv") && CatGeometry.layOut(m.getString("d"), false, true).any { it.sling != null } }
            .groupBy { Regex("^(M[-\\d. ]+){3}").find(it.getString("d"))!!.value }
        assertTrue("slung marks: ${slung.values.sumOf { it.size }}", slung.values.sumOf { it.size } >= 4) // the sampled list holds a few; moves-test.js goes through every skin
        for ((k, ms) in slung) {
            val p = ms.flatMap { CatGeometry.pieces(CatGeometry.markD(it.getString("d"), c, 0.0, false, true)) }.flatMap { it.p }
            val top = p.minOf { it[1] }; val foot = p.maxOf { it[1] }
            assertTrue("$k: its lower third is off the back", p.any { it[1] >= foot - (foot - top) / 3 && inside(it) })
        }
    }
    @Test fun yaw() = fx.getJSONArray("yaw").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val g = args(o)
            same(o.getString("out"), CatGeometry.yawD(g.getString(0), g.getDouble(1)), "yaw $g", body) }
    }
    // every plan (a fox, a kitsune, a phoenix, a unicorn ..; CatGeometry.Plan from the look's plan): the body, legs, brush or fan and the face
    @Test fun plans() = fx.getJSONArray("plans").let { a ->
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val id = o.getString("id"); val plan = CatGeometry.Plan.of(o.getJSONObject("plan")); val w = gait(o.getJSONObject("gait"))
            val ps = o.getJSONArray("poses")
            for (q in 0 until ps.length()) { val po = ps.getJSONObject(q); val g = args(po); val what = "$id ${po.getString("name")}"
                val c = CatGeometry.trunk(g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3), g.getDouble(4), g.getDouble(5), g.getDouble(6), g.getDouble(7), g.getDouble(8), plan)
                pts(po.getJSONArray("t"), c.t, "$what t"); pts(po.getJSONArray("b"), c.b, "$what b")
                pts(JSONArray().put(po.getJSONArray("shoulder")).put(po.getJSONArray("hip")).put(po.getJSONArray("headAt")), listOf(c.shoulder, c.hip, CatGeometry.headAt(c)), "$what shoulder, hip, head")
                same(po.getString("trunkD"), CatGeometry.trunkD(c, doubleArrayOf(3.2, 5.1), doubleArrayOf(5.8, 13.4)), "$what trunkD", body)
                val legs = po.getJSONArray("legs")
                for (i in 0 until 4) { val l = legs.getJSONObject(i); val j = CatGeometry.legJ(c, i, w, -4.0 * (1 - i % 2), 0.0)
                    joints(l.getJSONArray("j"), j, "$what leg $i"); leg(l.getJSONObject("d"), CatGeometry.legD(c, i, j), "$what leg $i") }
                val walks = po.getJSONArray("walks") // every gait, standing and mid-stride
                for (k in 0 until walks.length()) { val wk = walks.getJSONObject(k); val g2 = gait(wk.getJSONObject("w")); val ls = wk.getJSONArray("legs")
                    for (i in 0 until 4) { val l = ls.getJSONObject(i); val j = CatGeometry.legJ(c, i, g2, -4.0 * (1 - i % 2), 0.0)
                        joints(l.getJSONArray("j"), j, "$what walk $k leg $i"); leg(l.getJSONObject("d"), CatGeometry.legD(c, i, j), "$what walk $k leg $i") } }
                val tails = po.getJSONArray("tails")
                for (k in 0 until tails.length()) { val t = tails.getJSONObject(k); val ix = t.getInt("k")
                    val p = if (ix < 0) CatGeometry.tailP(c, "cat", g.getDouble(0), 6.0, 3.0) else CatGeometry.fanP(c, ix, o.getInt("n"), g.getDouble(0), 6.0, 3.0, w.phase, w.gait, 1.3)
                    pts(t.getJSONArray("p"), p, "$what tail $ix")
                    val js = t.getJSONObject("d"); val kt = CatGeometry.tailD(p, o.getDouble("w"), plan.fluff, ix >= 0 && plan.vary > 0, plan)
                    same(js.getString("d"), kt.d, "$what tail $ix d", body); same(js.getString("front"), kt.front, "$what tail $ix front", body); same(js.getString("tip"), kt.tip, "$what tail $ix tip", body)
                    assertEquals("$what tail $ix fin", js.has("fin"), kt.fin != null); if (kt.fin != null) same(js.getString("fin"), kt.fin!!, "$what tail $ix fin", body)
                    if (plan.fluff != 0.0) { // a brush's own parts
                        for ((key, v) in listOf("shade" to kt.shade, "edge" to kt.edge, "locks" to kt.locks, "top" to kt.top)) same(js.getString(key), v, "$what tail $ix $key", body)
                        pts(js.getJSONArray("tipLine"), kt.tipLine!!, "$what tail $ix tipLine") } } }
            val f = o.getJSONObject("face"); val m = plan.muzzle
            val e = CatGeometry.planEyes(CatGeometry.eyeLayers("open", 0.3, 0.0), plan); val nose = CatGeometry.noses.getValue(plan.nose)
            same(f.getString("skull"), CatGeometry.snoutD(CatGeometry.skull, m), "$id skull", body)
            same(f.getString("muzzle"), CatGeometry.yawD(CatGeometry.snoutD(CatGeometry.muzzle, m), 20.0), "$id muzzle", body)
            same(f.getString("nose"), CatGeometry.yawD(CatGeometry.snoutD(nose.nose, m), 20.0), "$id nose", body)
            same(f.getString("mouth"), CatGeometry.snoutD(nose.mouth, m), "$id mouth", body)
            same(f.getString("iris"), CatGeometry.yawD(CatGeometry.snoutD(e.iris, m), 20.0), "$id iris", body)
            same(f.getString("tip"), CatGeometry.tipD(nose.nose, nose.nose, m, 20.0), "$id tip", body)
            same(f.getString("tipMouth"), CatGeometry.tipD(nose.mouth, nose.nose, m, 20.0), "$id tipMouth", body)
            same(f.getString("pupil"), e.pupil, "$id pupil", body)
            val es = o.getJSONArray("eyeStates") // every eye state; a head in profile (eyes 1) draws its near eye alone, never nothing
            for (k in 0 until es.length()) { val st = es.getJSONObject(k).getString("st"); val js = es.getJSONObject(k).getJSONObject("out")
                val kt = CatGeometry.planEyes(CatGeometry.eyeLayers(st, 0.4, 0.0), plan)
                for ((key, v) in listOf("line" to kt.line, "iris" to kt.iris, "pupil" to kt.pupil, "shine" to kt.shine)) same(js.getString(key), v, "$id eyes $st $key", body)
                if (plan.eyes == 1) { val one = CatGeometry.planEyes(CatGeometry.eyeLayers(st, 0.4, 0.0), plan.copy(eyeK = 1.0, eye = "", eyeX = 0.0, eyeY = 0.0, eyeGap = 0.0)) // before the eye is set on the cheek, as the node test
                    val xs = listOf(one.line, one.iris, one.pupil, one.shine).filter { it != CatGeometry.NONE }.flatMap { d -> d.split(Regex("(?=M)")).filter { it.isNotEmpty() }.map { Regex("^M\\s*(-?[\\d.]+)").find(it)!!.groupValues[1].toDouble() } }
                    assertTrue("$id $st: an eye", xs.isNotEmpty()); assertTrue("$id $st: the near eye only", xs.all { it < 6.2 }) } }
            val pouch = f.getJSONObject("pouch") // cheek pouches swell the skull, its edge and the shade under the cheek
            same(pouch.getString("skull"), CatGeometry.snoutD(CatGeometry.pouchD(CatGeometry.skullOf(plan), plan.pouch), m), "$id pouch skull", body)
            same(pouch.getString("rim"), CatGeometry.snoutD(CatGeometry.pouchD(CatGeometry.skullRim, plan.pouch), m), "$id pouch rim", body)
            same(pouch.getString("cheek"), CatGeometry.yawD(CatGeometry.snoutD(CatGeometry.pouchD(CatGeometry.cheek, plan.pouch), m), 20.0), "$id pouch cheek", body)
            same(pouch.getString("face"), CatGeometry.snoutD(CatGeometry.pouchD(CatGeometry.faceRimOf(plan), plan.pouch), m), "$id pouch face", body)
            same(f.getString("glasses"), CatGeometry.eyesOn(f.getString("glassesIn"), plan), "$id glasses", body) // glasses on the plan's eyes
            same(f.getString("hat"), CatGeometry.eyesOn(f.getString("hatIn"), plan), "$id hat", body) // a cap where its skull sets it
            pts(f.getJSONArray("neck"), CatGeometry.neckOf(plan), "$id neck")
            same(f.getString("whiskers"), CatGeometry.whiskersD(plan.whiskerLen), "$id whiskers", body)
            val marks = f.getJSONArray("marks")
            for (k in 0 until marks.length()) { val mk = marks.getJSONObject(k); same(mk.getString("out"), CatGeometry.snoutD(mk.getString("d"), m), "$id mark $k", body) }
            // its gait's lift over a stride, and a hedgehog's spines standing
            val gl = o.getJSONArray("gaitLift")
            for (k in 0 until gl.length()) assertEquals("$id gaitLift $k", gl.getDouble(k), CatGeometry.gaitLift(plan, k * 1.1, 1.0), 1e-9)
            val sp = o.optJSONObject("spines")
            if (sp != null) { val g = args((0 until ps.length()).map { ps.getJSONObject(it) }.first { it.getString("name") == "stand" })
                val c = CatGeometry.trunk(g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3), g.getDouble(4), g.getDouble(5), g.getDouble(6), g.getDouble(7), g.getDouble(8), plan); val kt = CatGeometry.spinesD(c, plan.spines)
                same(sp.getString("d"), kt.d, "$id spines", body); same(sp.getString("tips"), kt.tips, "$id spine tips", body) } }
    }
    @Test fun pouchTop() = fx.getJSONArray("pouchTop").let { a -> // what is worn round the neck, round full cheek pouches
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); same(o.getString("out"), CatGeometry.pouchD(o.getString("d"), o.getDouble("k")), "pouch top $i", body) }
    }
    @Test fun shapes() = fx.getJSONArray("shapes").let { a ->
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val shape = o.getString("shape")
            val plan = CatGeometry.Plan.of(JSONObject().put("body", JSONObject().put("shape", shape)))
            assertEquals("$shape is read", shape, plan.shape)
            assertEquals("$shape shins", o.getBoolean("shins"), CatGeometry.shins(plan))
            val ps = o.getJSONArray("poses")
            for (q in 0 until ps.length()) { val po = ps.getJSONObject(q); val g = args(po); val what = "$shape ${po.getString("name")}"
                val c = CatGeometry.trunk(g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3), g.getDouble(4), g.getDouble(5), g.getDouble(6), g.getDouble(7), g.getDouble(8), plan)
                pts(po.getJSONArray("t"), c.t, "$what t"); pts(po.getJSONArray("b"), c.b, "$what b")
                pts(JSONArray().put(po.getJSONArray("shoulder")).put(po.getJSONArray("hip")).put(po.getJSONArray("headAt")), listOf(c.shoulder, c.hip, CatGeometry.headAt(c)), "$what shoulder, hip, head")
                same(po.getString("trunkD"), CatGeometry.trunkD(c, doubleArrayOf(3.2, 5.1), doubleArrayOf(5.8, 13.4)), "$what trunkD", body) } }
    }
    @Test fun steedForelegs() = fx.getJSONArray("plans").let { a -> // walking, a unicorn's or kirin's foreleg top stays behind the trunk over the whole stride
        for (n in 0 until a.length()) { val o = a.getJSONObject(n); val id = o.getString("id"); if (o.getJSONObject("plan").optJSONObject("body")?.optString("shape") != "steed") continue
            val plan = CatGeometry.Plan.of(o.getJSONObject("plan")); val c = CatGeometry.trunk(1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, plan)
            var ph = 0.0
            while (ph < 6.28) { for (i in listOf(0, 2)) { val j = CatGeometry.legJ(c, i, CatGeometry.Gait(ph, 1.0, 7.0, 0.0, false, 1, 1.0), 0.0, 0.0).p
                    assertTrue("$id shoulder inside the trunk $ph", j[0][0] > c.b[0][0] && j[0][1] > c.t[0][1] && j[0][1] < c.b[1][1])
                    assertTrue("$id elbow under the chest $i $ph", j[1][0] >= c.b[1][0]) }
                ph += 0.1 } }
    }
    @Test fun ears() = fx.getJSONArray("ears").let { a ->
        for (i in 0 until a.length()) { val o = a.getJSONObject(i)
            same(o.getString("out"), CatGeometry.earD(args(o).getString(0)), "ear ${args(o)}") }
    }
}
