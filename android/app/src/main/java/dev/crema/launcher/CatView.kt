package dev.crema.launcher

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min

// The café cat, drawn as CafeCat.qml draws it (30 × 16 cat units) and moved by the laptop's own moves through CatJs.
// It moves only while home is on screen; asleep it breathes, every 12–30 s it does something.
private val paths = object : LinkedHashMap<String, Path>(256, 0.75f, true) {
    override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Path>?) = size > 400
}
private fun path(d: String): Path = paths.getOrPut(d) { PathParser().parsePathString(d).toPath() }

private fun color(s: String?): Color? {
    if (s.isNullOrEmpty() || s == "transparent") return null
    return try { Color(android.graphics.Color.parseColor(s)) } catch (_: IllegalArgumentException) { null }
}
// Qt.tint: the tint's alpha laid over the base
private fun tint(base: Color, over: Color) = Color(
    base.red + (over.red - base.red) * over.alpha, base.green + (over.green - base.green) * over.alpha,
    base.blue + (over.blue - base.blue) * over.alpha, base.alpha)
// Qt.lighter(c, f): the HSV value times f
private fun lighter(c: Color, f: Float): Color {
    val hsv = FloatArray(3)
    android.graphics.Color.RGBToHSV((c.red * 255).toInt(), (c.green * 255).toInt(), (c.blue * 255).toInt(), hsv)
    hsv[2] = min(1f, hsv[2] * f)
    return Color(android.graphics.Color.HSVToColor(hsv))
}

// one layer { f: fill, s: stroke, w: stroke width, d: path, o: opacity }
private fun DrawScope.layer(o: JSONObject?, alpha: Float = 1f) {
    if (o == null) return
    val d = o.optString("d")
    if (d.isEmpty() || d == "M0 0") return
    val p = path(d)
    val a = alpha * o.optDouble("o", 1.0).toFloat()
    color(o.optString("f"))?.let { drawPath(p, it, alpha = a, style = Fill) }
    val w = o.optDouble("w", 0.0).toFloat()
    if (w > 0) color(o.optString("s"))?.let { drawPath(p, it, alpha = a, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
}
private fun DrawScope.fill(d: String, c: Color?, alpha: Float = 1f) { if (c != null && d != "M0 0") drawPath(path(d), c, alpha = alpha) }
private fun DrawScope.stroke(d: String, c: Color?, w: Float, alpha: Float = 1f, effect: PathEffect? = null, cap: StrokeCap = StrokeCap.Round) {
    if (c != null && d != "M0 0") drawPath(path(d), c, alpha = alpha, style = Stroke(w, cap = cap, join = StrokeJoin.Round, pathEffect = effect))
}
private fun DrawScope.marks(a: JSONArray?) { if (a != null) for (i in 0 until a.length()) layer(a.getJSONObject(i)) }

// inPlace: only the moves that stay where it lies (the screensaver has no dock to walk along)
@Composable
fun Cat(width: Dp, skinId: String, shadow: Color, still: Boolean, room: Int, modifier: Modifier = Modifier, inPlace: Boolean = false) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val rig = remember { CatRig(scope) }
    var js by remember { mutableStateOf<CatJs?>(null) }
    var look by remember { mutableStateOf<JSONObject?>(null) }
    var breath by remember { mutableFloatStateOf(0f) }
    var petting by remember { mutableStateOf(false) }
    // the props a move brings out (a bird, a yarn ball …): CatMoves.js propLayers, fetched once per kind
    val props = remember { androidx.compose.runtime.mutableStateMapOf<String, JSONArray>() }
    val owner = LocalLifecycleOwner.current

    // the last look and rest pose are kept, so after a restart the cat lies there at once; it moves once the sandbox is up
    val kept = remember { ctx.getSharedPreferences("crema-cat", android.content.Context.MODE_PRIVATE) }
    LaunchedEffect(Unit) { rig.init(kept.getString("rest", null) ?: CatDefault.rest(ctx)) }
    // the sandbox, and a new one each time it goes (CatJs.lost), tried only while home shows
    LaunchedEffect(CatJs.lost.intValue) {
        js = null
        owner.repeatOnLifecycle(Lifecycle.State.STARTED) {
            val j = CatJs.awaitOpen(ctx) ?: return@repeatOnLifecycle
            val rest = j.call("catRest")
            if (kept.getString("rest", null) == null) rig.init(rest)
            kept.edit().putString("rest", rest).apply()
            js = j
        }
    }
    LaunchedEffect(skinId) { if (look == null) look = kept.getString("look:$skinId", null)?.let { JSONObject(it) } ?: CatDefault.look(ctx) }
    LaunchedEffect(js, skinId, Sync.saved.intValue) {
        js?.let {
            val l = it.call("catWorn", skinId, Sync.doc(ctx) ?: "")
            if (l != look?.toString()) look = JSONObject(l) // the same look again would restart its idle moves
            kept.edit().putString("look:$skinId", l).apply()
        }
    }
    LaunchedEffect(js, rig.p1, rig.p2) {
        val j = js ?: return@LaunchedEffect
        for (k in listOf(rig.p1, rig.p2)) if (k.isNotEmpty() && k !in props) props[k] = JSONArray(j.call("catProp", k))
    }
    // the idle draw, only while home shows
    LaunchedEffect(js, look, still) {
        val j = js ?: return@LaunchedEffect
        val lk = look ?: return@LaunchedEffect
        if (still || Calm.on(ctx)) return@LaunchedEffect
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            val recent = ArrayList<String>()
            while (true) {
                delay(12_000 + (Math.random() * 18_000).toLong())
                if (rig.busy || petting) continue
                val c = Calendar.getInstance()
                val pick = JSONObject(j.call("catPick", """{"month":${c.get(Calendar.MONTH)},"hour":${c.get(Calendar.HOUR_OF_DAY)}}""",
                    JSONArray(recent).toString(), lk.optJSONArray("moves")?.toString() ?: "[]", room, inPlace))
                recent.add(pick.getString("n")); if (recent.size > 15) recent.removeAt(0)
                rig.play(pick.getJSONArray("s")) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
            }
        }
    }
    // asleep it breathes: slow and deep, stepped 15 times a second, while home shows
    LaunchedEffect(still) {
        if (still || Calm.on(ctx)) return@LaunchedEffect
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            var t = 0L
            while (true) {
                delay(66)
                if (rig.busy || rig.eyes != "shut") { breath = 0f; t = 0; continue }
                t = (t + 66) % 4100
                breath = (if (t < 1500) (1 - cos(PI * t / 1500)) / 2 else if (t < 3400) (1 + cos(PI * (t - 1500) / 1900)) / 2 else 0.0).toFloat()
            }
        }
    }

    val lk = look
    Canvas(
        modifier.size(width, width * (16f / 30f))
            .pointerInput(js) {
                detectTapGestures(onTap = {
                    val j = js ?: return@detectTapGestures
                    if (!rig.busy) scope.launchPlay(rig, j, "boop", room)
                })
            }
            .pointerInput(js) {
                // stroke it: it leans into the hand with happy eyes, purrs, and sets off when let go
                var rub = 0f
                detectDragGestures(
                    onDragStart = { rub = 0f },
                    onDragEnd = { if (petting) { petting = false; rig.set("eyes", "shut", 0); rig.set("sy", 1, 280); rig.set("hx", 0, 200); rig.set("hr", 0, 200) } },
                ) { ch, d ->
                    rub += kotlin.math.abs(d.x)
                    if (!petting && rub > 40) { petting = true; rig.stop(); rig.set("eyes", "happy", 0); rig.set("earL", -5, 200); rig.set("earR", 5, 200); Sounds.play(ctx, "purr") }
                    if (petting) {
                        val x = ch.position.x / size.width * 30
                        rig.set("hx", max(-1f, min(1.5f, (x - 8) / 8)), 120)
                        rig.set("hr", max(-8f, min(8f, (x - 12) / 1.5f)), 120)
                    }
                }
            },
    ) {
        if (lk == null) return@Canvas
        val k = size.width / 30f
        scale(k, k, pivot = Offset.Zero) {
            // a bad skin or move must never take the home screen down with it
            try { drawCat(rig, lk, shadow, breath) } catch (e: Exception) { android.util.Log.e("crema-cat", "draw", e) }
            drawProp(props[rig.p1], rig["p1x"], rig["p1y"], rig["p1r"], rig["p1s"], rig["p1f"], rig["p1o"])
            drawProp(props[rig.p2], rig["p2x"], rig["p2y"], rig["p2r"], rig["p2s"], rig["p2f"], rig["p2o"])
        }
    }
}

private fun kotlinx.coroutines.CoroutineScope.launchPlay(rig: CatRig, j: CatJs, special: String, room: Int) = launch {
    val m = JSONObject(j.call("catSpecial", special, room))
    rig.play(m.getJSONArray("s")) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
}

internal fun DrawScope.drawCat(r: CatRig, lk: JSONObject, shadowColor: Color, breath: Float) {
    val fur = color(lk.optString("fur"))!!
    val shade = color(lk.optString("shade"))!!
    val inner = color(lk.optString("inner"))
    val dark = color(lk.optString("dark"))
    val light = tint(fur, Color(0x38fff6ec))
    fun tinted(s: String?): Color? = color(s)
    val marks = lk.optJSONObject("marks") ?: JSONObject()
    val tail = lk.optJSONObject("tail") ?: JSONObject()
    val ear = lk.optJSONObject("ear") ?: JSONObject()
    val legs = lk.optJSONArray("legs")
    val fx = lk.optJSONObject("fx") ?: JSONObject()
    val stand = r["stand"]; val sit = r["sit"]; val face = r["face"]

    translate(r["bx"], 0f + r["by"] - 0.8f * stand) {
        // QML's [sit rotation, face scale, tilt rotation]: the last is outermost
        rotate(r["rot"], pivot = Offset(15f, 16f)) {
            scale(face, 1f, pivot = Offset(15f, 16f)) {
                rotate(sit * 14f, pivot = Offset(26f, 15.8f)) {
                    val alpha = fx.optDouble("alpha", 1.0).toFloat()
                    // the soft shadow where it lies
                    if (!r.free) drawRoundRect(shadowColor, Offset(5f, 14f), Size(23f, 3f), CornerRadius(1.5f), alpha = 0.5f)
                    drawTail(r, tail, tinted(tail.optString("c")) ?: fur)
                    drawLegs(r, legs, lk, fur)
                    rotate(r["wing"], pivot = Offset(17f, 7.5f)) { marks(marks.optJSONArray("back")) }
                    // the body, from the haunch, breathing
                    scale(r["sx"], r["sy"] * (1 + 0.035f * breath), pivot = Offset(27f, 16f)) {
                        fill("M5.5 15.8C5 11 8.5 6.4 15.5 6C22.5 5.6 27.6 9 27.6 13.3C27.6 15 26.6 15.8 25 15.8Z", fur, alpha)
                        fill("M18.5 15.8C22 14.6 24.6 12 26.1 8.9C27.2 10.2 27.6 11.8 27.6 13.3C27.6 15 26.6 15.8 25 15.8Z", shade, alpha)
                        fill("M10.9 7C12.2 6.5 13.8 6.1 15.5 6C18.7 5.8 21.4 6.4 23.5 7.5C21.2 7.3 18.4 7.1 15.5 7.2C13.6 7.3 12 7.4 10.9 7Z", light, alpha)
                        marks(marks.optJSONArray("body"))
                    }
                    // the tail's tip along the front, lifting and thumping
                    if (tailKind(tail) == "cat" && r["tailUp"] < 1f)
                        rotate(r["flick"], pivot = Offset(19f, 15.6f)) {
                            stroke("M19 15.6H11.5", tinted(tail.optString("c")) ?: fur, tail.optDouble("w", 2.0).toFloat() * 0.8f, 1 - r["tailUp"])
                            stroke("M14 15.6H11.5", color(tail.optString("tip")), tail.optDouble("w", 2.0).toFloat() * 0.82f, 1 - r["tailUp"])
                        }
                    // front paws under the chin
                    if (stand < 0.5f && sit < 0.3f) {
                        val paw = color(lk.optString("paw"))
                        if (paw != null) {
                            drawRoundRect(paw, Offset(4f + r["feet"], 13.4f + r["fa"]), Size(3.2f, 2.6f), CornerRadius(1.3f), alpha = r["feetO"] * (1 - r["pawO"]))
                            drawRoundRect(paw, Offset(6.6f + r["feet"], 13.4f + r["fb"]), Size(3.2f, 2.6f), CornerRadius(1.3f), alpha = r["feetO"])
                        }
                    }
                    drawHead(r, lk, ear, marks, fur, shade, inner, dark, breath)
                    // the raised paw, hung from the shoulder
                    if (r["pawO"] > 0f) {
                        val legC = tinted(legs?.optString(0)) ?: fur
                        translate(4f + r["pawX"] + 1.6f, 11f + r["pawY"]) {
                            rotate(r["paw"], pivot = Offset.Zero) {
                                drawRoundRect(legC, Offset(-1.6f, 0f), Size(3.2f, r["reach"]), CornerRadius(1.6f), alpha = r["pawO"])
                                color(lk.optString("paw"))?.let { drawRoundRect(it, Offset(-1.6f, r["reach"] - min(2.6f, r["reach"])), Size(3.2f, min(2.6f, r["reach"])), CornerRadius(1.6f), alpha = r["pawO"]) }
                            }
                        }
                    }
                }
            }
        }
    }
}

// a prop, centred on its x, y: flipped by f, then turned and scaled round its origin, as the laptop's Prop
internal fun DrawScope.drawProp(l: JSONArray?, x: Float, y: Float, r: Float, s: Float, f: Float, o: Float) {
    if (l == null || o <= 0f) return
    translate(x, y) { rotate(r, pivot = Offset.Zero) { scale(s * f, s, pivot = Offset.Zero) { for (i in 0 until l.length()) layer(l.getJSONObject(i), o) } } }
}

private fun tailKind(t: JSONObject) = if (t.optInt("n", 1) > 1) "fan" else t.optString("k", "cat")

// CatTail.qml: a tapering stroke (two short thick dashes under the full length), the rings of a ringed tail, the tip
private fun DrawScope.tailStroke(d: String, t: JSONObject, c: Color, tipD: String = "") {
    val w = t.optDouble("w", 2.0).toFloat()
    stroke(d, c, w * 1.15f, effect = PathEffect.dashPathEffect(floatArrayOf(3f, 1000f)))
    stroke(d, c, w * 0.98f, effect = PathEffect.dashPathEffect(floatArrayOf(6f, 1000f)))
    stroke(d, c, w * 0.8f)
    color(t.optString("ring"))?.let { stroke(d, it, w * 0.92f, effect = PathEffect.dashPathEffect(floatArrayOf(0.45f * w * 0.92f, 0.75f * w * 0.92f)), cap = StrokeCap.Butt) }
    if (tipD.isNotEmpty()) color(t.optString("tip"))?.let { stroke(tipD, it, w * 0.82f) }
}

private fun DrawScope.drawTail(r: CatRig, t: JSONObject, c: Color) {
    val up = r["tailUp"]
    val swing = r["tail"] + (1 - up) * 75
    when (tailKind(t)) {
        "cat" -> if (up < 0.35f) tailStroke("M26.5 11.5C29.5 15 25 15.6 19 15.6", t, c)
            else rotate(swing, pivot = Offset(26.5f, 13f)) { tailStroke("M26.5 13C30 12.5 31 8 29.2 4.5", t, c, "M29.95 6.68C29.81 5.94 29.56 5.2 29.2 4.5") }
        "bob" -> if (up < 0.35f) tailStroke("M26.5 11.5C28.4 12.6 28.2 14 26.6 14.6", t, c, "M27.86 13.24C27.85 13.8 27.4 14.3 26.6 14.6")
            else rotate(swing, pivot = Offset(26.5f, 13f)) { tailStroke("M26.5 13C28 12.6 28.8 11.6 28.8 10.2", t, c, "M28.21 11.98C28.6 11.5 28.8 10.9 28.8 10.2") }
        "curl" -> rotate(r["tail"] * 0.4f, pivot = Offset(26.8f, 11.4f)) { tailStroke("M26.8 11.4C30.4 10.6 30.2 6.4 26.8 7.2C25.4 7.6 25.8 9.4 27.2 9.2", t, c) }
        "fan" -> { val n = t.optInt("n"); for (i in 0 until n) rotate((i - (n - 1) / 2f) * 14 + r["tail"], pivot = Offset(26.5f, 13f)) { tailStroke("M26.5 13C30 12.5 31 8 29.2 4.5", t, c, "M29.95 6.68C29.81 5.94 29.56 5.2 29.2 4.5") } }
        "stub" -> { val w = t.optDouble("w", 2.0); fill(CatGeometry.ell(27.6, 12.2, 0.6 + w * 0.45, 0.6 + w * 0.45), c) }
    }
}

private fun DrawScope.drawLegs(r: CatRig, legs: JSONArray?, lk: JSONObject, fur: Color) {
    val stand = r["stand"]; val sit = r["sit"]
    if (stand <= 0.02f && sit <= 0.02f) return
    val near = color(legs?.optString(0)) ?: fur
    val far = color(legs?.optString(1)) ?: fur
    val sock = color(lk.optString("sock"))
    data class Leg(val x: Float, val c: Color, val s: Int, val g: Int)
    val phase = -r["bx"] * r["face"] * PI.toFloat() / max(1f, r["gaitLen"])
    val gaitSwing = (Math.asin(min(1.0, r["gaitLen"] / 13.0)) * 180 / PI).toFloat()
    for (l in listOf(Leg(9f, near, -1, 1), Leg(22.5f, near, 1, -1), Leg(7f, far, 1, 1), Leg(20.5f, far, -1, -1))) {
        val front = l.x < 15
        val lift = if (r["gait"] > 0.01f) 0.3f * r["gait"] * max(0f, l.s * cos(phase)) else 0f
        val sitLen = 16 - (15.8f + (l.x + 1.2f - 26) * 0.2419f + (12.5f - 15.8f) * 0.9703f)
        val h = max(5.8f * stand * (1 - lift), if (front) sit * sitLen else 0f)
        if (h <= 0f || !(stand > 0.02f || (front && sit > 0.02f))) continue
        val rot = (if (r.gallop) l.g * r["stride"] else l.s * (r["stride"] + r["gait"] * gaitSwing * kotlin.math.sin(phase))) - if (front) 14 * sit else 0f
        rotate(rot, pivot = Offset(l.x + 1.2f, 12.5f)) {
            drawRoundRect(l.c, Offset(l.x, 12.5f), Size(2.4f, h), CornerRadius(1.2f))
            if (sock != null) drawRoundRect(sock, Offset(l.x - 0.45f, 12.5f + h - min(1.9f, h)), Size(3f, min(1.9f, h)), CornerRadius(0.95f))
        }
    }
}

private fun DrawScope.drawHead(r: CatRig, lk: JSONObject, ear: JSONObject, marks: JSONObject, fur: Color, shade: Color, inner: Color?, dark: Color?, breath: Float) {
    translate(1f + r["hx"], 3.5f + r["hy"] - 0.22f * breath) {
        rotate(r["hr"] - 10 * r["sit"], pivot = Offset(6.5f, 10f)) {
            marks(marks.optJSONArray("behind"))
            val earC = color(ear.optString("c")) ?: fur
            val earIn = color(ear.optString("inC"))
            val tufts = ear.optString("x", "M0 0").let { x -> if (x == "M0 0") emptyList() else x.split("M").filter { it.isNotBlank() }.map { "M$it" } }
            rotate(r["earL"], pivot = Offset(4.2f, 4.4f)) { fill(ear.optString("L"), earC); fill(ear.optString("Li"), earIn); tufts.getOrNull(0)?.let { stroke(it, dark, 0.6f) } }
            rotate(r["earR"], pivot = Offset(9f, 4.2f)) { fill(ear.optString("R"), earC); fill(ear.optString("Ri"), earIn); tufts.getOrNull(1)?.let { stroke(it, dark, 0.6f) } }
            fill(CatGeometry.ell(6.5, 7.3, 4.9, 4.5), fur)
            fill("M9.65 3.85A4.9 4.5 0 0 1 5.65 11.73A5.6 5.6 0 0 0 9.65 3.85Z", shade)
            fill(CatGeometry.ell(4.1, 9.6, 1.35, 1.1) + CatGeometry.ell(5.9, 9.6, 1.35, 1.1), inner)
            marks(marks.optJSONArray("head"))
            fill("M4.3 8.35Q5 8.1 5.7 8.35Q5.4 9.1 5 9.2Q4.6 9.1 4.3 8.35Z", color(lk.optString("nose")))
            stroke("M5 9.2V9.7M5 9.7Q4.5 10.3 3.9 10M5 9.7Q5.5 10.3 6.1 10", dark, 0.3f)
            inner?.let { stroke("M3.2 9.3Q1.6 8.6 0 8.6M3.1 9.8Q1.5 9.7 0 10.2M7 9.3Q8.8 8.5 10.6 8.4M7 9.8Q8.8 9.7 10.6 10.2", lighter(it, 1.25f), 0.22f, 0.75f) }
            val mouth = r["mouth"]; val tongue = r["tongue"]
            if (mouth > 0.01f || tongue > 0.01f) {
                fill(CatGeometry.ell(5.0, 10.2 + 0.5 * mouth, 0.85 * mouth, 1.05 * mouth), dark)
                fill(CatGeometry.tongueD(tongue.toDouble(), 0.0), Color(0.9f, 0.48f, 0.48f, min(1f, tongue * 4)))
                fill(CatGeometry.fangsD(mouth.toDouble()), Color(0xfff4ead8))
            }
            val e = CatGeometry.eyeLayers(r.eyes, r["look"].toDouble(), r["lookY"].toDouble())
            val eyeC = color(lk.optString("eye"))
            stroke(e.line, eyeC, 1f)
            fill(e.iris, color(lk.optString("iris")))
            fill(e.pupil, if (r.eyes == "slit") dark else eyeC)
            fill(e.shine, Color.White)
            marks(marks.optJSONArray("top"))
        }
    }
}

// a skin at rest, still, for the club's collection: the home cat's rest pose and the skin's look from Skins.js
private val skinLooks = object : LinkedHashMap<String, JSONObject>(64, 0.75f, true) {
    override fun removeEldestEntry(e: MutableMap.MutableEntry<String, JSONObject>?) = size > 160
}
@Composable
fun SkinPreview(skinId: String, shiny: Boolean, shadow: Color, modifier: Modifier = Modifier, wearing: String = "") { // wearing: wardrobe.json:wearing
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val kept = remember { ctx.getSharedPreferences("crema-cat", android.content.Context.MODE_PRIVATE) }
    val rig = remember { CatRig(scope).also { r -> kept.getString("rest", null)?.let { r.init(it) } } }
    val key = "$skinId:$shiny:$wearing"
    var look by remember(key) { mutableStateOf(synchronized(skinLooks) { skinLooks[key] }) }
    LaunchedEffect(key) {
        if (look != null) return@LaunchedEffect
        val j = CatJs.open(ctx) ?: return@LaunchedEffect
        if (kept.getString("rest", null) == null) rig.init(j.call("catRest"))
        val l = JSONObject(j.call("catLook", skinId, shiny, wearing))
        synchronized(skinLooks) { skinLooks[key] = l }
        look = l
    }
    Canvas(modifier) {
        val lk = look ?: return@Canvas
        val k = size.width / 30f
        scale(k, k, pivot = Offset.Zero) { try { drawCat(rig, lk, shadow, 0f) } catch (e: Exception) { android.util.Log.e("crema-cat", "preview", e) } }
    }
}
