package dev.crema.launcher

import android.content.Context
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
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min

// The café cat, drawn as CafeCat.qml draws it (30 × 16 cat units) and moved by the laptop's own moves through CatJs.
// It moves only while home is on screen; asleep it breathes, every 12–30 s it does something.
private val paths = object : LinkedHashMap<String, Path>(256, 0.75f, true) {
    override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Path>?) = size > 400
}
private fun path(d: String): Path = paths.getOrPut(d) { PathParser().parsePathString(d).toPath() }

// parsed once: a frame asks for some 30 colours, the same each frame
private val colors = HashMap<String, Color>()
private fun color(s: String?): Color? {
    if (s.isNullOrEmpty() || s == "transparent") return null
    return colors.getOrPut(s) { try { Color(android.graphics.Color.parseColor(s)) } catch (_: IllegalArgumentException) { Color.Unspecified } }.takeIf { it != Color.Unspecified }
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

// Qt.darker(c, f): the HSV value over f, its alpha kept
private fun darker(c: Color, f: Float): Color {
    val hsv = FloatArray(3)
    android.graphics.Color.RGBToHSV((c.red * 255).toInt(), (c.green * 255).toInt(), (c.blue * 255).toInt(), hsv)
    hsv[2] = hsv[2] / f
    return Color(android.graphics.Color.HSVToColor((c.alpha * 255).toInt(), hsv))
}
// Qt's hslLightness
private fun lightness(c: Color) = (maxOf(c.red, c.green, c.blue) + minOf(c.red, c.green, c.blue)) / 2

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
private fun DrawScope.fill(d: String, c: Color?, alpha: Float = 1f) { if (c != null && d.isNotEmpty() && d != "M0 0") drawPath(path(d), c, alpha = alpha) }
private fun DrawScope.stroke(d: String, c: Color?, w: Float, alpha: Float = 1f) {
    if (c != null && d.isNotEmpty() && d != "M0 0") drawPath(path(d), c, alpha = alpha, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round))
}
// one mark of a skin (CatMark.qml) on the path d it is drawn along; dk: in shade, on a far leg
// the ground the cat is drawn on is dark (the app's espresso, night colours): set by drawCat for its marks (CatMark.qml night)
private var darkGround = false
// on a dark ground a look's rimDark over its rim, if it has one (CafeCat.qml rimC); a night mark only on a dark ground (CatMark.qml)
internal fun rimOf(lk: JSONObject, dark: Boolean): String = lk.optString("rimDark").takeIf { dark && it.isNotEmpty() } ?: lk.optString("rim")
internal fun markShows(m: JSONObject, dark: Boolean) = dark || m.optInt("night", 0) == 0
private val wornEdge = Color(0xFFB08C64) // CafeCat.qml's edge round a dark hat on a dark ground
// worn: on a dark ground a dark fill (CatMoves.js edgedWorn) is lifted a little toward the warm edge (CatMark.qml worn)
private fun DrawScope.mark(m: JSONObject, d: String, alpha: Float, dk: Float = 1f, worn: Boolean = false) {
    if (d.isEmpty() || d == "M0 0") return
    if (!markShows(m, darkGround)) return
    val p = path(d)
    val a = alpha * m.optDouble("o", 1.0).toFloat()
    color(m.optString("f"))?.let { drawPath(p, if (worn && lightness(it) < 0.22f) tint(it, wornEdge.copy(alpha = 0x38 / 255f)) else if (dk != 1f) darker(it, dk) else it, alpha = a, style = Fill) }
    val w = m.optDouble("w", 0.0).toFloat()
    if (w > 0) color(m.optString("s"))?.let { drawPath(p, if (dk != 1f) darker(it, dk) else it, alpha = a, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
}
private fun DrawScope.marks(a: JSONArray?, alpha: Float, worn: Boolean = false, at: (String) -> String = { it }) {
    if (a != null) for (i in 0 until a.length()) a.getJSONObject(i).let { if (!it.optBoolean("paw")) mark(it, at(it.optString("d")), alpha, worn = worn) } // paw: held at the paw (drawCat)
}

// inPlace: only the moves that stay where it lies (the screensaver has no dock to walk along)
// visit: the visitor by the dock it greets (Visitor.kt); row: home's row above the dock to walk along (rowTop), null for
// none now; away: something changed the page, which sends it home from the row
@Composable
fun Cat(width: Dp, skinId: String, shadow: Color, still: Boolean, room: Int, modifier: Modifier = Modifier, inPlace: Boolean = false,
        visit: Visit? = null, row: () -> FloatArray? = { null }, away: () -> Boolean = { false }) {
    val ctx = LocalContext.current
    val night = androidx.compose.foundation.isSystemInDarkTheme() // the ground it walks on: home in its night (espresso) colours
    val scope = rememberCoroutineScope()
    val rig = remember { CatRig(scope) }
    var js by remember { mutableStateOf<CatJs?>(null) }
    var look by remember { mutableStateOf<JSONObject?>(null) }
    var breath by remember { mutableFloatStateOf(0f) }
    var breathAt by remember { mutableFloatStateOf(0f) } // ms into the breath, a fan's tails sway by it
    val b = remember { Breath() } // kept across returns to home: the tails' sway clock never goes back to 0 (setting it back made them all jump at a move's start)
    var petting by remember { mutableStateOf(false) }
    // the props a move brings out (a bird, a yarn ball …): CatMoves.js propLayers, fetched once per kind
    val props = remember { androidx.compose.runtime.mutableStateMapOf<String, JSONArray>() }
    val owner = LocalLifecycleOwner.current
    // what it does that the bar's own cat counts for the club too (CafeCat.qml with club on: Club.pet's pets and pet3, the
    // full-moon zoomies; each pet also cheers it and teaches it, Club.pet's cheer(4) and catGain(2)), written in one go
    // (cat-bridge.js dockCount) as home pauses or once a minute; the screensaver's
    // cat is not the dock cat and counts nothing. Unsynced, Sync.edit writes nothing and the counts go
    val counted = remember { HashMap<String, Int>() }
    val clock = remember { PetClock() }
    val once = remember { HashSet<String>() }
    fun count(stat: String, first: Boolean = false) {
        if (inPlace) return
        if (first) once += stat else counted[stat] = (counted[stat] ?: 0) + 1
    }
    fun flush() {
        if (counted.isEmpty() && once.isEmpty()) return
        val add = JSONObject(counted as Map<*, *>).toString(); val first = JSONArray(once).toString()
        counted.clear(); once.clear()
        Sync.edit(ctx) { j, doc, device -> j.call("dockCount", doc, add, first, device, System.currentTimeMillis(), java.time.LocalDate.now().toString()) }
    }
    LaunchedEffect(Unit) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            try { while (true) { delay(60_000); flush() } } finally { flush() }
        }
    }

    // the last look and rest pose are kept, so after a restart the cat lies there at once; it moves once the sandbox is up
    val kept = remember { ctx.getSharedPreferences("crema-cat", android.content.Context.MODE_PRIVATE) }
    LaunchedEffect(Unit) { rig.init(kept.getString("rest", null) ?: CatDefault.rest(ctx)) }
    // the sandbox, and a new one each time it goes (CatJs.lost), tried only while home shows
    LaunchedEffect(CatJs.lost.intValue) {
        js = null
        owner.repeatOnLifecycle(Lifecycle.State.STARTED) {
            val j = CatJs.awaitOpen(ctx) ?: return@repeatOnLifecycle
            val rest = j.call("catRest")
            if (kept.getString("rest", null) != rest) rig.init(rest) // a newer rest adds its new parts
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
    // curled asleep as its look lets it (M.asleepFor): at once on its first look, and again when the look changes while it sleeps
    LaunchedEffect(js, look) {
        val j = js ?: return@LaunchedEffect
        val lk = look ?: return@LaunchedEffect
        if (rig.wake == null) rig.wake = JSONObject(j.call("catWake"))
        val first = rig.asleep == null
        rig.asleep = JSONObject(j.call("catAsleep", lk.toString())).also { kept.edit().putString("asleep:$skinId", it.toString()).apply() } // LiveCat's
        if (!rig.busy && !petting && (first || rig["ring"] > 0.5f)) rig.curl()
    }
    // the bar furniture out beside it (Bar.qml's props row): drawn left of it, their tricks in its idle draw
    var shelf by remember { mutableStateOf<List<JSONObject>>(emptyList()) }
    // from cat level 10 a second cat naps just left of it, in the skin the collection picked (Bar.qml second): at rest, never moving
    var second by remember { mutableStateOf<JSONObject?>(null) }
    val rig2 = remember { CatRig(scope) }
    var gifts by remember { mutableStateOf("[]") } // the finished sets' rewards switched on, in its idle draw as on the laptop
    LaunchedEffect(js, Sync.saved.intValue) {
        val j = js ?: return@LaunchedEffect
        if (inPlace) return@LaunchedEffect // the screensaver's cat has no bar beside it
        val doc = Sync.doc(ctx) ?: return@LaunchedEffect
        gifts = j.call("catGifts", doc)
        val a = JSONArray(j.call("dockShelf", doc)); val l = List(a.length()) { a.getJSONObject(it) }
        ToyArts.load(j, l.map { it.getString("id") })
        shelf = l
        val id = j.call("dockSecond", doc)
        if (id.isNotEmpty()) rig2.init(j.call("catRest"))
        second = if (id.isEmpty()) null else JSONObject(j.call("catLook", id, false, "")).put("id", id)
    }
    // a visitor stopped by it: it says hello if it is free (CafeCat.greet), and the visitor leaves a tip (Club.qml tip),
    // counted only while synced
    LaunchedEffect(visit?.arrived) {
        val v = visit ?: return@LaunchedEffect
        val j = js ?: return@LaunchedEffect
        if (v.arrived == 0 || rig.busy || petting || still || Calm.on(ctx)) return@LaunchedEffect
        CatVisits.greeted++
        scope.launchPlay(rig, j, "greet", room)
        val big = v.rare || v.kind == "owl"; val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        Sync.edit(ctx) { jj, doc, device ->
            jj.call("dockTip", doc, big, device, System.currentTimeMillis(), java.time.LocalDate.now().toString(), hour).also { r -> if (r != "null") { v.tip = JSONObject(r).getInt("n"); v.tips++ } }
        }
    }
    // now and then (every 20–40 min) it hops up off the dock onto the top of home's row above, walks along it, sits at the
    // end to peer down, then runs back (WindowWalk.qml, M.roam). Never under Less motion or while home is hidden; anything
    // that changes the page sends it straight home (M.roamHome)
    var out by remember { mutableStateOf(false) }
    val cut = remember { booleanArrayOf(false) } // already sent home
    suspend fun home(j: CatJs) {
        if (!out || cut[0]) return
        cut[0] = true; CatWalks.cut++
        val s = JSONArray(j.call("catRoamHome", rig["bx"].toDouble(), rig["by"].toDouble()))
        rig.play(s) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
    }
    LaunchedEffect(js, still) {
        val j = js ?: return@LaunchedEffect
        if (still || inPlace || Calm.on(ctx)) return@LaunchedEffect
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            launch { androidx.compose.runtime.snapshotFlow { away() }.collect { if (it) home(j) } }
            try { while (true) {
                delay(CatWalks.every.takeIf { it > 0 } ?: (1_200_000 + Math.random() * 1_200_000).toLong())
                if (rig.busy || petting || away()) continue
                val r = row() ?: continue
                val s = JSONArray(j.call("catRoam", r[0].toDouble(), r[1].toDouble(), r[2].toDouble()))
                if (s.length() == 0) continue
                out = true; cut[0] = false; CatWalks.count++; CatWalks.out = true; CatWalks.row = r
                rig.play(s) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
                while (rig.busy) delay(200)
                out = false; CatWalks.out = false
            } } finally { scope.launch { home(j); out = false; CatWalks.out = false } } // hidden mid-walk: home at once
        }
    }
    val spark = look?.optJSONObject("fx")?.optString("spark").orEmpty()
    LaunchedEffect(js, rig.p1, rig.p2, spark) {
        val j = js ?: return@LaunchedEffect
        for (k in listOf(rig.p1, rig.p2, spark)) if (k.isNotEmpty() && k !in props) props[k] = JSONArray(j.call("catProp", k))
    }
    // a skin's sparkle: three twinkles round it, each in its own time (Twinkle); ms into each, -1 while none shows
    val tw = remember { Array(3) { mutableFloatStateOf(-1f) } }
    val twAt = remember { FloatArray(6) } // where each popped: x, y
    LaunchedEffect(spark, still) {
        if (spark.isEmpty() || still || Calm.on(ctx)) return@LaunchedEffect
        val falls = Twinkle.falls(spark)
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            for (i in 0..2) launch {
                try { while (true) {
                    delay(Twinkle.every(i))
                    twAt[2 * i] = rig["bx"] + 3 + (Math.random() * 24).toFloat()
                    twAt[2 * i + 1] = (if (falls) 3 + Math.random() * 3 else 6 + Math.random() * 5).toFloat()
                    val t0 = withFrameMillis { it }
                    while (tw[i].floatValue < Twinkle.SPAN) tw[i].floatValue = (withFrameMillis { it } - t0).toFloat()
                    tw[i].floatValue = -1f
                } } finally { tw[i].floatValue = -1f } // gone off screen mid-twinkle: none left hanging
            }
        }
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
                val cx = catContext(c.get(Calendar.MONTH), c.get(Calendar.HOUR_OF_DAY), Media.now?.playing == true, Sky.kind, Sky.day, Power.read(ctx), Sky.temp)
                val pick = JSONObject(j.call("catPick", cx,
                    JSONArray(recent).toString(), lk.optJSONArray("moves")?.toString() ?: "[]", room, inPlace, JSONArray(shelf.mapNotNull { it.optString("m").ifEmpty { null } }).toString(), gifts))
                recent.add(pick.getString("n")); if (recent.size > 15) recent.removeAt(0)
                if (pick.getString("n") == "full-moon zoomies") count("moonZoomies", first = true)
                rig.play(pick.getJSONArray("s"), pick.optBoolean("lies")) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
            }
        }
    }
    // a new notification: it bats at it (CafeCat.qml's onTicketsChanged), on home only; an app's dot counts once
    val dots by Dots.apps
    val seen = remember { intArrayOf(Dots.apps.value.size) }
    LaunchedEffect(dots.size, js) {
        val j = js ?: return@LaunchedEffect
        if (dots.size > seen[0] && !still && !inPlace && !rig.busy && !petting && !Calm.on(ctx)) { CatBats.count++; scope.launchPlay(rig, j, "bat", room) }
        seen[0] = dots.size
    }
    // the charger went in: it looks up and purrs (CafeCat.qml's onOnBatteryChanged), on home only
    LaunchedEffect(js, still) {
        val j = js ?: return@LaunchedEffect
        if (still || inPlace) return@LaunchedEffect
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            CatPlugs.flow(ctx).collect { if (!rig.busy && !petting && !Calm.on(ctx)) { CatPlugs.count++; scope.launchPlay(rig, j, "plug", room) } }
        }
    }
    // asleep it breathes: slow and deep, stepped 15 times a second, while home shows; not with the phone's animations off
    LaunchedEffect(still) {
        if (still || Calm.still(ctx)) return@LaunchedEffect
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                delay(Breath.STEP)
                b.step(!rig.busy && rig.eyes == "shut")
                breath = b.breath; breathAt = b.at
            }
        }
    }

    val lk = look
    // a new look or shadow starts a new set of kept poses
    val lastPose = remember { arrayOfNulls<String>(1) } // the pose drawn last frame: one that holds is kept as a Picture
    val secondPic = remember(second, shadow) { arrayOfNulls<android.graphics.Picture>(1) }
    val pictures = remember(lk, shadow) { object : LinkedHashMap<String, android.graphics.Picture>(32, 0.75f, true) { override fun removeEldestEntry(e: MutableMap.MutableEntry<String, android.graphics.Picture>?) = size > 24 } }
    Canvas(
        modifier.size(width, width * (16f / 30f))
            .graphicsLayer { } // its own layer: a breath re-records the cat alone, not home around it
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
                    // let go, it settles as after a move: back to rest and curled up asleep (CafeCat.pet(false))
                    onDragEnd = { if (petting) { petting = false; rig.play(JSONArray(), lies = true) { js?.let { j -> JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) } } } },
                ) { ch, d ->
                    rub += kotlin.math.abs(d.x)
                    if (rub > 40 && clock.move(ch.uptimeMillis)) { count("pets"); if (Calendar.getInstance().get(Calendar.HOUR_OF_DAY) == 3) count("pet3", first = true) }
                    if (clock.swatted()) { // ten seconds of it: one soft swat, and the stroking is over (CafeCat.qml)
                        petting = false; rub = 0f
                        CatSwats.count++; js?.let { j -> scope.launchPlay(rig, j, "swat", room) }
                    }
                    if (!petting && rub > 40 && !out && !clock.cooling(ch.uptimeMillis)) { petting = true; rig.stop(); rig.set("eyes", "happy", 0); rig.set("earL", -5, 200); rig.set("earR", 5, 200); Sounds.play(ctx, "purr") }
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
        // asleep it is one pose breathing: a pose that holds is drawn once into a Picture and replayed (the breath to
        // 1/20), so the 15 breaths a second cost a replay, not the whole body's paths built and parsed again. A pose
        // that changes every frame (a walk, a move, a stroke) is drawn directly: recording it too would cost twice
        // a varied fan sways with every breath: drawn directly, as a moving pose is
        val idle = 2 * PI * breathAt / 4100
        val pose = if (rig.busy || (idle != 0.0 && (lk.optJSONObject("tail")?.optInt("n", 1) ?: 1) > 1 && CatGeometry.Plan.of(lk.optJSONObject("plan")).vary > 0)) null else rig.key()
        val held = pose != null && pose == lastPose[0]
        lastPose[0] = pose
        if (!held) scale(k, k, pivot = Offset.Zero) {
            // a bad skin or move must never take the home screen down with it
            try { drawCat(rig, lk, shadow, breath, night, idle) } catch (e: Exception) { android.util.Log.e("crema-cat", "draw", e) }
        } else {
            val bq = kotlin.math.round(breath * 20f) / 20f
            val key = "$pose|$bq|$size|$night" // a rim or a night mark changes with the ground
            // recorded with room round the box: it walks off it along the dock (up to `room` to the left), and a hat, a
            // raised tail or a leap reaches past it; a Picture would cut off what falls outside its bounds
            val m = size.width; val ml = m + room * k; val mt = 2 * m
            val pic = pictures[key] ?: android.graphics.Picture().also { p ->
                val c = p.beginRecording(kotlin.math.ceil(ml + size.width + m).toInt(), kotlin.math.ceil(mt + size.height + m).toInt())
                c.translate(ml, mt)
                androidx.compose.ui.graphics.drawscope.CanvasDrawScope().draw(this, layoutDirection, androidx.compose.ui.graphics.Canvas(c), size) {
                    scale(k, k, pivot = Offset.Zero) {
                        try { drawCat(rig, lk, shadow, bq, night) } catch (e: Exception) { android.util.Log.e("crema-cat", "draw", e) }
                    }
                }
                p.endRecording()
                pictures[key] = p
            }
            drawIntoCanvas { it.nativeCanvas.save(); it.nativeCanvas.translate(-ml, -mt); it.nativeCanvas.drawPicture(pic); it.nativeCanvas.restore() }
        }
        // the second cat's right end 2 bar px into the first's, the furniture 3 bar px left of it (Bar.qml); it never moves,
        // so it is drawn once into a Picture, as a held pose is
        val two = second
        val edge = if (two == null) 0f else 2 / BAR_K - 30
        if (two != null) {
            val m = size.width
            val pic = secondPic[0]?.takeIf { it.width == (3 * m).toInt() } ?: android.graphics.Picture().also { p ->
                val c = p.beginRecording((3 * m).toInt(), (2 * m).toInt())
                c.translate(m, m)
                androidx.compose.ui.graphics.drawscope.CanvasDrawScope().draw(this, layoutDirection, androidx.compose.ui.graphics.Canvas(c), size) {
                    scale(k, k, pivot = Offset.Zero) { try { drawCat(rig2.still(two), two, shadow, 0f, night) } catch (e: Exception) { android.util.Log.e("crema-cat", "second", e) } }
                }
                p.endRecording()
                secondPic[0] = p
            }
            drawIntoCanvas { it.nativeCanvas.save(); it.nativeCanvas.translate(edge * k - m, -m); it.nativeCanvas.drawPicture(pic); it.nativeCanvas.restore() }
        }
        DockSecond.drawn = two?.optString("id").orEmpty()
        scale(k, k, pivot = Offset.Zero) {
            props[spark]?.let { l ->
                val falls = Twinkle.falls(spark)
                for (i in 0..2) { val t = tw[i].floatValue; if (t >= 0) drawProp(l, twAt[2 * i], twAt[2 * i + 1] + Twinkle.dy(t, falls), 0f, Twinkle.scale(t), 1f, Twinkle.opacity(t)) }
            }
            drawProp(props[rig.p1], rig["p1x"], rig["p1y"], rig["p1r"], rig["p1s"], rig["p1f"], rig["p1o"])
            drawProp(props[rig.p2], rig["p2x"], rig["p2y"], rig["p2r"], rig["p2s"], rig["p2f"], rig["p2o"])
            val rim = drawShelf(shelf, room, edge)
            visit?.let { it.from = -room.toFloat(); it.to = rim - 7 * 2.2f / BAR_K - 4 / BAR_K } // Bar.qml: short of the furniture by its width and 4 px
        }
    }
}

// Bar.qml's props row in cat units: the bar's cat is 1.75 bar px a unit, a piece f.s bar px a prop unit. From 3 px left
// of the cat, the first out nearest, each centred w * s from its edges, 3 px apart; its foot 1 px under the cat's feet
// (unit 16). Only what fits in the room the dock leaves to its left; returns the ids drawn
private const val BAR_K = 1.75f
// from: the left end of what lies before it (the second cat); returns the row's left end
private fun DrawScope.drawShelf(l: List<JSONObject>, room: Int, from: Float): Float {
    var x = from - 3 / BAR_K
    val drawn = ArrayList<String>()
    for (f in l) {
        val a = ToyArts[f.getString("id")] ?: continue
        val s = f.getDouble("s").toFloat() / BAR_K; val half = f.getDouble("w").toFloat() * s
        if (x - 2 * half < -room) break
        drawToy(a, x - half, 16 - (1 / BAR_K + f.getDouble("b").toFloat() * s), s)
        drawn += f.getString("id")
        x -= 2 * half + 3 / BAR_K
    }
    DockToys.drawn = drawn
    return x + 3 / BAR_K
}

// CafeCat.qml's petting clock, for what counts as a pet (Club.pet): strokes that go on within 900 ms of each other (its
// `calm`) are one pet, and after 10 s of one pet it swats and is not petted again for 4 s (`cooldown`)
internal class PetClock {
    private var start = -1L; private var last = 0L; private var coolUntil = Long.MIN_VALUE
    private var swat = false
    // true once, right after the stroke that ran a pet past 10 s: then the cat swats (CafeCat.qml play(M.special.swat))
    fun swatted(): Boolean = swat.also { swat = false }
    // in the 4 s after a swat it is not petted again
    fun cooling(t: Long) = t < coolUntil
    // a stroke moved at t (ms), rubbed past 40 px: true when that starts a new pet
    fun move(t: Long): Boolean {
        if (start >= 0 && t - last > 900) start = -1 // calm: that pet is over
        if (start < 0) { if (t < coolUntil) return false; start = t; last = t; return true }
        last = t
        if (t - start > 10_000) { start = -1; coolUntil = t + 4000; swat = true } // the swat
        return false
    }
}

// the shelf pieces the dock cat drew last (DockToysTest reads it)
internal object DockToys { @Volatile var drawn: List<String> = emptyList() }

// the second cat's skin drawn last, "" for none (DockCatsTest reads it)
internal object DockSecond { @Volatile var drawn = "" }

// test hooks, as the laptop's CREMA_WALK: ms between walks (0: 20–40 min), and how many went and were sent home
internal object CatWalks { @Volatile var every = 0L; @Volatile var count = 0; @Volatile var cut = 0; @Volatile var out = false; @Volatile var row: FloatArray? = null }

// home's row above the dock as a top to walk along (WindowWalk.qml tops), in the cat's units from where it lies: a..b where
// its box may stand, in from the row's rounded ends, and y where its soles (unit 16 of its box, standing) meet the row's
// top; all in window px, cat its box as drawn
internal fun rowTop(row: androidx.compose.ui.geometry.Rect, cat: androidx.compose.ui.geometry.Rect, inset: Float): FloatArray {
    val k = cat.width / 30f
    return floatArrayOf((row.left + inset - cat.left) / k, (row.right - inset - cat.left) / k - 30, (row.top - cat.top) / k - 16)
}

// how often the dock cat batted at a new notification (CatMomentsTest reads it)
internal object CatBats { @Volatile var count = 0 }

// the charger going in, as the splash hears it (ChargerSplash), and how often the dock cat purred at it (CatMomentsTest reads it)
internal object CatPlugs {
    @Volatile var count = 0
    fun flow(ctx: Context) = kotlinx.coroutines.flow.callbackFlow {
        val r = object : android.content.BroadcastReceiver() { override fun onReceive(c: Context, i: android.content.Intent) { trySend(Unit) } }
        val app = ctx.applicationContext // not the activity: this may be let go after its end, when Android has taken its receivers away and letting go throws
        app.registerReceiver(r, android.content.IntentFilter(android.content.Intent.ACTION_POWER_CONNECTED), Context.RECEIVER_NOT_EXPORTED)
        awaitClose { app.unregisterReceiver(r) }
    }
}

// how often the dock cat swatted a long stroke (CatMomentsTest reads it)
internal object CatSwats { @Volatile var count = 0 }

// what the idle draw knows of the world (CafeCat.qml's ctx): music playing, the weather (a clear day until fetched, as the
// laptop), day or night, cold under 3 °C and hot over 28 °C (neither until fetched), a battery nearly flat that is not
// charging, and one that charges and is not full yet
internal fun catContext(month: Int, hour: Int, music: Boolean, weather: String?, day: Boolean, power: PowerNow?, temp: Double? = null): String = JSONObject()
    .put("month", month).put("hour", hour).put("music", music).put("weather", weather ?: "clear").put("day", day)
    .put("cold", temp != null && temp < 3).put("hot", temp != null && temp > 28).put("flat", power != null && power.level < 0.1f && !power.charging)
    .put("charging", power != null && power.charging && power.level < 1f).toString()

private fun kotlinx.coroutines.CoroutineScope.launchPlay(rig: CatRig, j: CatJs, special: String, room: Int) = launch {
    val m = JSONObject(j.call("catSpecial", special, room))
    rig.play(m.getJSONArray("s"), m.optBoolean("lies")) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
}

// what the parts of one frame share: the look's colours, the body's lines in this pose, where the head hangs, the skin's alpha
private class CatFrame(val r: CatRig, val lk: JSONObject, val c: CatGeometry.Trunk, val legs: List<CatGeometry.Joints>, val head: DoubleArray, val ga: Float, dark: Boolean = false) {
    val fur = color(lk.optString("fur")) ?: Color.Gray
    val shade = color(lk.optString("shade")) ?: fur
    val inner = color(lk.optString("inner")) ?: fur
    val dark = color(lk.optString("dark")) ?: Color.Black
    val light = tint(fur, if (lightness(fur) < 0.15f) Color(0x58a8b8d4) else if (lightness(fur) < 0.3f) Color(0x40a8b8d4) else Color(0x38fff6ec)) // the lit top of its back; on a dark coat a cool sheen
    // a pale creature's coat is edged a little darker round the trunk, the skull, the ears, the legs and the tail, so it reads on the
    // light ground as on the dark (a house cat's only on latte, where a white cat would sink into the ground)
    // a look's rim: a light edge round its dark parts, so a dark coat holds on a dark ground
    val rim = color(rimOf(lk, dark)) // lighter on a dark ground if it has one there
    val edge = if (rim != null && lightness(fur) < 0.3f) rim else if ((c.plan !== CatGeometry.Plan.CAT || !dark) && lightness(fur) > 0.78f) darker(shade, if (dark) 1.4f else 1.6f) else if (!dark) color(lk.optString("rimLight")) else null // a fog's darker edge on latte (Skins rimLight)
    val belly = if (!dark && lightness(fur) > 0.78f) darker(shade, 1.12f) else shade // a pale coat's belly a step darker on latte
    val earC = color(lk.optJSONObject("ear")?.optString("c")) ?: fur
    val earEdge = if (rim != null && lightness(earC) < 0.3f) rim else edge?.takeIf { lightness(earC) > 0.78f } // a dark ear on a pale coat keeps its own edge
    val marks = lk.optJSONObject("marks") ?: JSONObject()
    val pawC = color(lk.optString("sock"))?.takeIf { it.alpha > 0f } ?: color(lk.optString("paw")) ?: inner
    // each leg is drawn in two parts (upper, then lower): its lines are worked out once
    private val legDs = arrayOfNulls<CatGeometry.Leg>(4)
    fun legD(i: Int, j: CatGeometry.Joints) = if (j === legs[i]) legDs[i] ?: CatGeometry.legD(c, i, j).also { legDs[i] = it } else CatGeometry.legD(c, i, j)
    // where a point of the head's own 13 x 13 is on the body
    fun onHead(x: Double, y: Double): DoubleArray {
        val p = CatGeometry.turn(doubleArrayOf(x, y), doubleArrayOf(6.5, 10.0), r["hr"].toDouble())
        return doubleArrayOf(head[0] + p[0] * c.plan.headK, head[1] + p[1] * c.plan.headK)
    }
}

// CafeCat.qml's drawing, part for part and in its order: the trunk and the tail by the pose, the legs by the walk too,
// the skin's marks laid onto the body, the head on its neck with the face turned three-quarters (yaw)
// idle: the breath's clock in radians, a varied fan's tails swaying at rest (CatMoves.js fanP)
// dark: the ground under it is dark (the app's night colours: isSystemInDarkTheme, or the ui mode where there is no composition)
internal fun DrawScope.drawCat(r: CatRig, lk: JSONObject, shadowColor: Color, breath: Float, dark: Boolean, idle: Double = 0.0) {
    darkGround = dark
    val stand = r["stand"].toDouble(); val sit = r["sit"].toDouble()
    // what kind of animal it is drawn as (CatGeometry.Plan, from the look's plan): the house cat unless the look says
    val plan = CatGeometry.Plan.of(lk.optJSONObject("plan"))
    val face = r["face"]; val rot = r["rot"]
    val gaitLen = max(1f, r["gaitLen"]).toDouble(); val gait = r["gait"].toDouble()
    val phase = -r["bx"].toDouble() * face * PI / (gaitLen * CatGeometry.stepK(plan)) // the feet step by the distance covered (at the plan's size, on its legs), so the paws stay planted
    val waves = CatGeometry.waves(plan) // a wyrm's walking hump: only then does the trunk follow the stride
    val c = CatGeometry.trunk(stand, sit, r["bow"].toDouble(), r["arch"].toDouble(), r["crouch"].toDouble(), r["sx"].toDouble(), r["sy"].toDouble(), r["ring"].toDouble(), r["side"].toDouble(), plan,
        if (waves) phase else 0.0, if (waves) gait else 0.0)
    val w = CatGeometry.Gait(phase, gait, gaitLen, r["stride"].toDouble(), r.gallop, r.strideDir, r.strideAmp.toDouble())
    val legs = (0..3).map { CatGeometry.legJ(c, it, w, r["feet"].toDouble(), (if (it != 0) r["fb"] else r["fa"]).toDouble()) }
    val h = CatGeometry.headAt(c)
    val fr = CatFrame(r, lk, c, legs, doubleArrayOf(h[0] + r["hx"], h[1] + r["hy"] - 0.22 * breath), (lk.optJSONObject("fx")?.optDouble("alpha", 1.0) ?: 1.0).toFloat(), dark)
    val ga = fr.ga
    // how far its face is turned from you toward where it goes: further on its feet, back toward you as it looks round;
    // a snout already turns a face, so a long one turns less on top (else its features crowd forward, one cheek left huge)
    // (the nose and mouth keep the whole turn, turn: CatGeometry.tipD)
    val turn = max(-12.0, min(30.0, 10 + 10 * max(stand, sit) - 14 * r["look"]))
    val yaw = turn * (1 - 0.6 * plan.muzzle)
    // trotting, it is off the floor for a moment between each diagonal pair's beats
    // a plan's own gait (a rabbit's hop, a bear's amble) lifts it its own way instead
    val hop = CatGeometry.gaitLift(plan, phase, gait).takeIf { it != 0.0 }
        ?: if (gaitLen < 8 || gait < 0.01 || plan.gait != "walk") 0.0 else 0.9 * gait * Math.pow(max(0.0, cos(4 * PI * ((((phase / (2 * PI) - 0.45) % 0.5) + 0.5) % 0.5))), 8.0)
    val by = r["by"].toDouble()
    val lift = max(0.0, -(by + 1.5 * stand)) + hop
    // a tilt on its feet turns on the paws that stay down; a roll or a flip (past 50°) turns about its middle
    val pw = stand * max(0.0, min(1.0, (50 - abs(rot)) / 20.0))
    val pivot = (15 + face * (if (rot * face > 0) 8.4 else -4.6) * pw).toFloat()
    val pivotY = (c.floor - 5 * max(0.0, min(1.0, (abs(rot) - 30) / 20.0))).toFloat()

    translate(r["bx"], (by - hop - 0.8 * stand).toFloat()) {
        // QML's [face scale, tilt rotation]: the last is outermost
        rotate(rot, pivot = Offset(pivot, pivotY)) {
            scale(face, 1f, pivot = Offset(15f, 16f)) {
             // a small animal or a big one, on the same feet
             scale(plan.size.toFloat(), plan.size.toFloat(), pivot = Offset(16f, c.floor.toFloat())) {
                // a skin's glow: a soft halo behind it
                lk.optJSONObject("fx")?.optString("glow")?.let { g -> halo(g)?.let { drawCircle(it, 13f, Offset(15f, 10f), alpha = ga) } }
                // a puddle skin (fx.puddle): it stands in rainwater, the shadow is the puddle (CafeCat puddle)
                val puddle = lk.optJSONObject("fx")?.optBoolean("puddle") == true && !r.free
                val fade = lk.optJSONObject("fx")?.optBoolean("fade") == true
                val floor = c.floor.toFloat()
                // an uneven edge, flat on the floor, pale with the sky so its reflection shows dark in it (CafeCat pud)
                val pud = CatGeometry.puddleD(15 - 1.5 * sit, c.floor + 1.1, 14.5 - 3 * sit, 2.4)
                if (puddle) {
                    fill(pud, Color(0xff9fb4c4), ga)
                    stroke(pud, Color(0xff6c869a), 0.3f, ga)
                }
                // a soft shadow under it, flat on the floor however it tilts, smaller and fainter the higher it jumps
                else if (!r.free) {
                    val k = max(0.4, 1 - lift / 18).toFloat()
                    val ss = if (CatGeometry.folds(plan)) 0.0 else sit // bedded down, as long as lying
                    val sx0 = 16 - 1.5 * ss
                    rotate(-rot * face, pivot = Offset(15 + face * (pivot - 15), pivotY)) {
                        translate(0f, lift.toFloat()) {
                            scale(k, k, pivot = Offset(sx0.toFloat(), c.floor.toFloat())) { fill(CatGeometry.shadowOf(c.plan)?.let { CatGeometry.ell(it[0], c.floor, it[1], 0.7) } ?: CatGeometry.ell(sx0, c.floor, 12 - 4 * ss, 0.7), shadowColor, ga * 0.5f * k) }
                        }
                    }
                }
                // the cat itself, tail to held item: drawn once, or twice on a puddle (its reflection first)
                val figure: () -> Unit = {
                val tail = lk.optJSONObject("tail") ?: JSONObject()
                drawTails(fr, tail, phase, gait, idle)
                // the far legs, in shade
                drawLeg(fr, 1)
                drawLeg(fr, 1, lower = true)
                drawLeg(fr, 0)
                drawLeg(fr, 0, lower = true, o = max(r["feetO"], max(c.sf, sit).toFloat()))
                // what grows from its back (wings), swung by the rig's wing, going with the withers
                val at = CatGeometry.along(c.t, 0.45)
                translate((at[0] - 17).toFloat(), (at[1] - 6.6).toFloat()) {
                    val back = fr.marks.optJSONArray("back")
                    val fold = (0 until (back?.length() ?: 0)).any { back!!.optJSONObject(it)?.has("fold") == true } // a bird's folded wing lies down along the sloped back
                    rotate((r["wing"] + (if (CatGeometry.legShows(plan, 0)) (if (fold) 38 else -30) * sit * (1 - stand) else 0.0)).toFloat(), pivot = Offset(17f, 7.5f)) { marks(back, ga) } // on a two-legged build (a firebird's) it lies as drawn however it sits
                }
                // the trunk with the neck, the skin's marks laid on it, and the near legs, breathing
                scale(1f, 1 + 0.035f * breath, pivot = Offset(27f, c.floor.toFloat())) {
                    val neck = CatGeometry.neckOf(plan) // a build with its own trunk (CatGeometry shapes) has no neck
                    val trunkD = CatGeometry.trunkD(c, fr.onHead(neck[0][0], neck[0][1]), fr.onHead(neck[1][0], neck[1][1]))
                    fill(trunkD, fr.fur, ga)
                    stroke(trunkD, fr.edge, 0.35f, ga)
                    if (plan.carry == "serpent") fill(CatGeometry.seamD(c), fr.fur, ga) // a wyrm's tail runs on out of its rump with no seam
                    if (fr.edge != null && tailKind(tail) == "stub") { // an edged stub runs on into the rump: only its outer side edged, no ring
                        val w = tail.optDouble("w", 2.6); val p = CatGeometry.stubAt(c)
                        fill(CatGeometry.ell(p[0], p[1], 0.4 + w * 0.45, 0.4 + w * 0.45), color(tail.optString("c")) ?: fr.shade, ga)
                    }
                    fill(CatGeometry.bandD(c, 0.1, 0.95, 0.7, 1.0), fr.belly, if (plan.shape != "") ga * 0.45f * (1 - sit).toFloat() else ga) // the belly turns under (soft on a build with its own trunk, and no fold of it sitting up)
                    if (r["side"] > 0.01f) fill(CatGeometry.bandD(c, 0.12, 0.9, 0.5, 1.0), fr.inner, ga * 0.8f * r["side"]) // flopped, the pale belly to you
                    fill(CatGeometry.bandD(c, 0.14, 0.92, 0.0, 0.17), fr.light, (if (plan.shape != "") ga * 0.45f * (1 - sit).toFloat() else ga) * (if (lightness(fr.fur) < 0.3f) 1f else 0.5f)) // soft on a lighter coat: a hard pale strip reads as folded paper
                    if (plan.hem != 0.0) CatGeometry.hemD(c, plan.hem).let { (d, e) -> fill(d, fr.fur, ga); stroke(e, fr.edge ?: fr.shade, 0.35f, ga) } // a ghost's hem, its wavy lower line edged // and the light along the back (soft on a build with its own trunk, and not sitting up)
                    val body = fr.marks.optJSONArray("body")
                    bodyMarks(fr, body, under = true)
                    drawLeg(fr, 3)
                    drawLeg(fr, 2, o = 1 - r["pawO"])
                    bodyMarks(fr, body, under = false)
                    if (plan.spines > 0) { // a hedgehog's spines over its back, in the tail's colours
                        val sp = CatGeometry.spinesD(c, plan.spines); val tl = lk.optJSONObject("tail")
                        fill(sp.d, color(tl?.optString("c")) ?: fr.shade, ga)
                        stroke(sp.d, fr.shade, 0.25f, ga)
                        stroke(sp.tips, color(tl?.optString("tip")) ?: fr.light, 0.35f, ga)
                    }
                }
                drawLeg(fr, 3, lower = true)
                // the tail where it lies round the front
                val low = if (c.plan.carry == "plume" || c.plan.carry == "flat" || c.plan.carry == "serpent" || c.plan.flipper != 0.0 || c.plan.fin != 0.0) 0f else ((1 - max(r["tailUp"].toDouble(), c.sh)) * (1 - sit) + (if (CatGeometry.wraps(c.plan) || c.plan.carry == "sickle") sit else 0.0)).toFloat() // a hung tail sitting, round the feet; a husky's sweep round its haunch
                if (tailKind(tail) == "cat" && low > 0.01f)
                    drawTail(fr, CatGeometry.tailP(c, "cat", r["tailUp"].toDouble(), r["tail"].toDouble(), r["flick"].toDouble()), tail, ga * low, front = true)
                // a husky's, all of it, curled over its back, fading in over the one behind as it curls
                val curl = CatGeometry.curlW(c.plan, r["tailUp"].toDouble(), c.sh, sit).toFloat()
                if (tailKind(tail) == "cat" && curl > 0.01f)
                    drawTail(fr, CatGeometry.tailP(c, "cat", r["tailUp"].toDouble(), r["tail"].toDouble(), r["flick"].toDouble()), tail, ga * curl, front = true, whole = true)
                drawLeg(fr, 2, lower = true, o = (1 - r["pawO"]) * max(r["feetO"], max(c.sf, sit).toFloat()))
                bodyMarks(fr, fr.marks.optJSONArray("body"), under = false, front = true)
                drawHead(fr, yaw, turn)
                // scratching, the near hind foot comes up behind the ear; and the raised front paw, which swipes, licks, washes
                drawLeg(fr, 2, raised = true, o = r["pawO"])
                // what it holds (Skins.js dress: paw), its grip (4.4, 12.6) on the near front paw, down or raised, at the head's size
                val top = fr.marks.optJSONArray("top")
                val held = (0 until (top?.length() ?: 0)).map { top!!.getJSONObject(it) }.filter { it.optBoolean("paw") }
                if (held.isNotEmpty()) {
                    val p = CatGeometry.mixP(legs[2].p[3], CatGeometry.raisedJ(c, r["paw"].toDouble(), r["pawX"].toDouble(), r["pawY"].toDouble(), r["reach"].toDouble(), r["pawUp"].toDouble()).p[3], r["pawO"].toDouble())
                    // what it holds up (dress lift: its size) is held out ahead of the paw, low, clear of the chest and the face; the staff (lift 1) stands up beside the head, sitting leant back clear of the cheek; lying, either is laid on the floor ahead of the paws
                    val lift = held.lastOrNull { it.optDouble("lift", 0.0) != 0.0 }?.optDouble("lift", 0.0) ?: 0.0
                    val lean = (held.lastOrNull { it.optDouble("lean", 0.0) != 0.0 }?.optDouble("lean", 0.0) ?: 0.0).toFloat() // laid down lying, and how far it leans when held (dress lean)
                    val lie = if (lift != 0.0 || lean != 0f) (1 - max(stand, sit)).toFloat() else 0f
                    val laid = (held.lastOrNull { it.optDouble("laid", 0.0) != 0.0 }?.optDouble("laid", 0.0) ?: 0.0).toFloat() // lying, slid back along itself (dress laid)
                    val k = (plan.headK * (if (lift != 0.0) lift else 1.0)).toFloat()
                    translate(p[0].toFloat(), p[1].toFloat()) { scale(k, k, pivot = Offset.Zero) { translate(0f, 0.4f * lie) { rotate(if (lift > 1.0) -68f - 32f * lie else (lean - 90f) * lie + (if (lift != 0.0) 14f * sit.toFloat() else 0f), pivot = Offset.Zero) {
                        translate((held.lastOrNull { it.optDouble("rise", 0.0) != 0.0 }?.optDouble("rise", 0.0) ?: 0.0).toFloat() * lie, laid * lie) { translate(-4.4f, -12.6f) { for (m in held) mark(m, m.optString("d"), ga) } } } } } }
                }
                }
                // a fog skin (fx.fade): whole at the head, thinning to nothing toward the tail; one layer so the parts fade as one
                val drawn = if (!fade) figure else ({
                    drawIntoCanvas { it.saveLayer(Rect(-12f, -14f, 42f, 18f), Paint()) }
                    figure()
                    drawRect(fadeMask, Offset(-12f, -14f), Size(54f, 32f), blendMode = BlendMode.DstIn)
                    drawIntoCanvas { it.restore() }
                })
                if (puddle) {
                    // its reflection upside down in the puddle, squashed, faint as a whole, kept inside the puddle's edge
                    clipPath(path(pud)) {
                        drawIntoCanvas { it.saveLayer(Rect(-12f, floor - 1f, 42f, floor + 4f), Paint().apply { alpha = 0.55f }) }
                        scale(1f, -0.18f, pivot = Offset(0f, floor)) { drawn() }
                        drawIntoCanvas { it.restore() }
                    }
                    stroke(CatGeometry.ell(7 - 1.5 * sit, c.floor + 2, 1.2, 0.32) + CatGeometry.ell(7 - 1.5 * sit, c.floor + 2, 2.5, 0.7), Color(0xffe4eef6), 0.25f, ga) // a drop's two rings
                }
                drawn()
             }
            }
        }
    }
}

// CafeCat fadeMask over the layer box (-12 .. 42): alpha 1 to 43 %, 0.5 at 62 %, 0x10 at 83 %
private val fadeMask = Brush.horizontalGradient(0.43f to Color.White, 0.62f to Color.White.copy(alpha = 0.5f), 0.83f to Color.White.copy(alpha = 0x10 / 255f), startX = -12f, endX = 42f)

// a skin's glow (fx.glow, "#rrggbb"): its colour at 0x90, 0x40 halfway out, gone at the rim; one brush per colour
private val halos = HashMap<String, Brush?>()
private fun halo(g: String): Brush? = halos.getOrPut(g) {
    color(g)?.let { c -> Brush.radialGradient(0f to c.copy(alpha = 0x90 / 255f), 0.55f to c.copy(alpha = 0x40 / 255f), 1f to c.copy(alpha = 0f), center = Offset(15f, 10f), radius = 13f) }
}

// a prop, centred on its x, y: flipped by f, then turned and scaled round its origin, as the laptop's Prop
internal fun DrawScope.drawProp(l: JSONArray?, x: Float, y: Float, r: Float, s: Float, f: Float, o: Float) {
    if (l == null || o <= 0f) return
    translate(x, y) { rotate(r, pivot = Offset.Zero) { scale(s * f, s, pivot = Offset.Zero) { for (i in 0 until l.length()) layer(l.getJSONObject(i), o) } } }
}

private fun tailKind(t: JSONObject) = if (t.optInt("n", 1) > 1) "fan" else t.optString("k", "cat")

// CatTail.qml: its fur, the rings of a ringed tail, the tip of a tipped one; front: only the part in front of a cat lying on it
// (whole: all of it, a husky's curled over its back, edged as the front part is).
// A brush (the plan's tail.fluff) has its locks over its outline, its shaded side and a tip that shades in from the fur;
// dim: how far back it lies in a fan of them, whose tails are each outlined
private fun DrawScope.drawTail(fr: CatFrame, line: List<DoubleArray>, t: JSONObject, a: Float, front: Boolean = false, dim: Float = 0f, whole: Boolean = false) {
    val fluff = fr.c.plan.fluff; val outline = t.optInt("n", 1) > 1 && fr.c.plan.vary > 0
    val d = CatGeometry.tailD(line, t.optDouble("w", 2.6), fluff, outline, fr.c.plan)
    val base = color(t.optString("c")) ?: fr.shade
    val coat = if (dim != 0f) tint(base, fr.shade.copy(alpha = dim)) else base
    val brush = fluff != 0.0 && !front
    val edge = fr.edge ?: fr.rim?.takeIf { lightness(coat) < 0.3f } // a pale coat's edge, or a look's rim round a dark tail on a lighter coat (a seal point's)
    if (d.fin != null && !front) { // an axolotl's fin, paler, round the tail; whole, so nothing behind it shows through
        fill(d.fin, tint(coat, Color(0x59fff8f0)), a)
        stroke(d.fin, fr.shade.copy(alpha = fr.shade.alpha * 0.6f), 0.2f, a)
    }
    if (brush && !outline) { stroke(d.edge, edge, 0.5f, a); stroke(d.locks, edge, 0.5f, a) } // a pale brush's edge under its locks: one line, not broken where a lock stands out
    val tipC = color(t.optString("tip"))
    if (!front && !brush && fr.rim != null && tipC != null && lightness(tipC) < 0.3f) stroke(d.tip, fr.rim, 0.6f, a) // a dark tip's light rim; the fur over it hides its inner half
    val part = if (whole) d.d else d.front
    fill(if (front) part else if (brush) d.edge else d.d, coat, a)
    if (front) stroke(if (whole) part else d.frontEdge, fr.shade, 0.3f, a) // told apart from the belly behind it
    else if (outline) stroke(d.edge, tint(fr.shade, (color(t.optString("tip")) ?: Color.Transparent).copy(alpha = 0.35f)), 0.22f, a) // warmed by the tip's colour
    else if (!brush && d.fin == null) stroke(d.d, edge, 0.35f, a) // a pale one from the ground; a finned tail's edge is its fin's
    if (brush) {
        fill(d.locks, coat, a)
        fill(d.shade, fr.shade, a * (if (outline) 0.3f else 0.4f))
        fill(d.top, color(t.optString("top")), a) // its top in its own colour (a skunk's white running on from its back)
    }
    fill(d.rings, color(t.optString("ring")), a)
    val tip = color(t.optString("tip")); val p = d.tipLine
    val fade = t.optInt("fade", 0) != 0 // a comet's trail: the fur runs into the tip over all of it, faint lying down and none on the part in front
    if (tip != null && brush && p != null) { // comes in from the fur
        val up = max(fr.r["stand"], fr.r["sit"])
        drawPath(path(d.tip), Brush.linearGradient(*(if (fade) arrayOf(0f to coat, 1f to tint(coat, tip.copy(alpha = up))) else arrayOf(0f to tint(coat, tip.copy(alpha = 0.4f)), 0.45f to tip)),
            start = Offset(p[0][0].toFloat(), p[0][1].toFloat()), end = Offset(p[1][0].toFloat(), p[1][1].toFloat())), alpha = a)
    } else if (!brush && !(fade && front)) fill(d.tip, tip, a)
}

// the tail behind it: one, a fan of them, or a stub's pompom
private fun DrawScope.drawTails(fr: CatFrame, t: JSONObject, phase: Double, gait: Double, idle: Double) {
    val r = fr.r; val c = fr.c
    when (val kind = tailKind(t)) {
        "none" -> {}
        "stub" -> { val w = t.optDouble("w", 2.6); val p = CatGeometry.stubAt(c); val d = CatGeometry.ell(p[0], p[1], 0.6 + w * 0.45, 0.6 + w * 0.45); fill(d, color(t.optString("c")) ?: fr.shade, fr.ga); stroke(d, color(t.optString("edge")) ?: fr.edge, 0.3f, fr.ga) } // a white scut on a darker coat has its own edge
        "fan" -> { val n = t.optInt("n", 1); for (i in 0 until n) drawTail(fr, CatGeometry.fanP(c, i, n, r["tailUp"].toDouble(), r["tail"].toDouble(), r["flick"].toDouble(), phase, gait, idle), t, fr.ga,
            dim = if (c.plan.vary > 0) (0.16 * (1 - i.toDouble() / (n - 1))).toFloat() else 0f) } // a fan's tails a little darker the further back they lie
        else -> drawTail(fr, CatGeometry.tailP(c, kind, r["tailUp"].toDouble(), r["tail"].toDouble(), r["flick"].toDouble()), t, fr.ga)
    }
}

// the body's marks over the near legs or (under) beneath them: the coat's own and what hangs over the haunch, unless worn over the shoulder;
// front: only what lies on the floor in front of it
private fun DrawScope.bodyMarks(fr: CatFrame, a: JSONArray?, under: Boolean, front: Boolean = false) {
    if (a == null) return
    for (i in 0 until a.length()) {
        val m = a.getJSONObject(i)
        val d = m.optString("d")
        if (d.isEmpty() || d == CatGeometry.NONE) continue
        if (m.optBoolean("front") != front) continue
        if (!front && ((m.optBoolean("under") || CatGeometry.underHaunch(d)) && !m.optBoolean("over")) != under) continue
        mark(m, CatGeometry.markD(d, fr.c, if (m.optString("s").isNotEmpty()) m.optDouble("w", 0.0) else 0.0, m.optBoolean("uv"), m.optBoolean("low")), fr.ga)
    }
}

// CatLeg.qml: i 0 far front, 1 far hind, 2 near front, 3 near hind; the upper leg on the flank, or (lower) from the elbow or
// knee down to the paw; raised: the front paw it lifts to swipe, lick and wash
private fun DrawScope.drawLeg(fr: CatFrame, i: Int, lower: Boolean = false, raised: Boolean = false, o: Float = 1f) {
    if (o <= 0f || i != 2 && fr.c.plan.foot == "flipper" || i == 1 && CatGeometry.shins(fr.c.plan) && !CatGeometry.hoofed(fr.c.plan) && !CatGeometry.bipedal(fr.c.plan) || !CatGeometry.legShows(fr.c.plan, i)) return // a seal's hind flippers are its tail's, its far fore flipper behind it; a build whose legs show hides its far hind one behind the near (a hoofed one shows all four, a bird both of its two); a fish has none
    val r = fr.r; val c = fr.c
    val far = i < 2
    val j = if (raised) CatGeometry.raisedJ(c, r["paw"].toDouble(), r["pawX"].toDouble(), r["pawY"].toDouble(), r["reach"].toDouble(), r["pawUp"].toDouble())
        else if (i == 3 && r["scratch"] > 0f) CatGeometry.scratchJ(fr.legs[3], fr.onHead(11.0, 6.5), r["scratch"].toDouble()) else fr.legs[i]
    val d = fr.legD(i, j)
    // a build with its own trunk (CatGeometry shapes) has its legs inside it: only the foot shows, unless the paw is raised or the hind leg scratches
    val feetOnly = c.plan.shape != "" && !raised && !(i == 3 && r["scratch"] > 0f)
    val shins = feetOnly && CatGeometry.shins(c.plan) // or, a build whose legs show below it (shapes shins), from the elbow or knee down
    val skin = if (far) fr.shade else fr.fur
    val sleeve = color(fr.lk.optJSONArray("legs")?.optString(if (far) 0 else 1)) ?: skin
    val sleeves = fr.lk.optBoolean("sleeves") && i % 2 == 0 // a panda's: the front legs dark up over the shoulder; the hind ones from the knee down (the skin marks the thigh), the rump stays pale
    val coat = if (sleeves || lower && fr.lk.optBoolean("sleeves")) sleeve else skin
    // a dark leg on a pale coat (a panda's, a fox's stockings) has its own dark edge, not the coat's pale shade round it
    val rimC = if (lightness(sleeve) < 0.3f && fr.rim != null) fr.rim else if (lightness(sleeve) < 0.3f && sleeve != skin) darker(sleeve, 1.35f) else fr.edge ?: fr.shade
    val a = fr.ga * o
    val farRim = far && fr.rim != null && lightness(sleeve) < 0.3f // a rimmed dark coat's far leg keeps its rim too: on espresso it would sink into the ground, its paw left floating
    if ((lower && (!far || farRim) || raised) && (!feetOnly || shins)) fill(d.edges, rimC, a)
    if (!far && !lower && !feetOnly) fill(d.rim, if (sleeves) rimC else if (fr.edge != null && lightness(fr.fur) > 0.78f) fr.edge else darker(fr.shade, 1f + 0.3f * c.sit.toFloat()), a) // a pale coat's haunch keeps its edge // sitting, a darker line round the haunch and the shoulder keeps them apart
    if (!lower && !feetOnly) fill(d.upper, coat, a)
    if (raised && c.plan.shape == "arch") fill(d.edges, rimC, a * 0.75f) // a sea otter's raised forearm, dark on its dark chest: its edges again over the shoulder, a soft line from elbow to paw
    if (lower || raised) {
        // from the fur of the flank into the leg's own colour
        val e = j.p[1]; val f = j.p[2]
        if (!feetOnly || shins) drawPath(path(d.lower), Brush.linearGradient(0f to coat, 0.75f to sleeve, start = Offset(e[0].toFloat(), e[1].toFloat()), end = Offset(f[0].toFloat(), f[1].toFloat())), alpha = a)
        val paw = if (raised) CatGeometry.pawD(j.p[3], j.a, 1.25 * c.plan.paw, CatGeometry.footOf(c.plan, 2)) else d.paw // raised, the paw a size up: wider than the wrist, not a tube's end
        fill(paw, if (far) darker(fr.pawC, 1.12f) else fr.pawC, a)
        stroke(paw, rimC, 0.3f, a)
    }
    if (raised && r["pads"] > 0.05f) fill(CatGeometry.padsD(j.p[2], j.p[3], r["pads"].toDouble()), tint(fr.pawC, Color(0xa0d98a8a)), a) // turned open: a palm pad and four toe beans
    if (lower && !far && CatGeometry.footOf(fr.c.plan, i) != "hoof" && CatGeometry.footOf(fr.c.plan, i) != "talon") stroke(CatGeometry.toesD(j.p[3], j.a), rimC, 0.22f, a) // a hoof or a bird's foot has no toe lines
    // the coat's marks on this part of it: up on the upper leg, the rest below; hind: only on the hind legs, or (false) the front; near: only on this side
    if (feetOnly && !(shins && lower)) return
    val lm = fr.marks.optJSONArray("leg") ?: return
    for (k in 0 until lm.length()) {
        val m = lm.getJSONObject(k)
        val up = m.optBoolean("up")
        if (!(if (up) !lower else lower || raised) || (m.has("hind") && m.optBoolean("hind") != (i % 2 == 1)) || (far && m.optBoolean("near"))) continue
        val ma = if (m.optBoolean("sit")) a * c.sit.toFloat() else a // sit: only sitting (a honey badger's mantle over its haunch)
        // uv: laid on the trunk as a coat's and kept inside the upper leg (CatMoves.js legMarkD, clipD), its lower edge running on from the coat's
        if (m.optBoolean("uv")) clipPath(path(d.upper)) { mark(m, CatGeometry.markD(m.optString("d"), c, 0.0, true), ma, if (far) 1.18f else 1f) }
        else mark(m, CatGeometry.legMarkD(c, i, j, m.optString("d"), up), ma, if (far) 1.18f else 1f)
    }
}

private val tuftsOf = HashMap<String, List<String>>()
private fun DrawScope.drawHead(fr: CatFrame, yaw: Double, turn: Double) {
    val r = fr.r; val lk = fr.lk; val a = fr.ga
    val ear = lk.optJSONObject("ear") ?: JSONObject()
    val plan = fr.c.plan
    fun y(d: String) = CatGeometry.yawD(d, yaw)
    fun fc(d: String) = CatGeometry.yawD(CatGeometry.snoutD(d, plan.muzzle), yaw) // the face through its plan: the muzzle drawn out, then turned
    val k = plan.headK.toFloat()
    val es = plan.ear.toFloat()
    translate(fr.head[0].toFloat(), fr.head[1].toFloat()) {
        scale(k, k, pivot = Offset.Zero) {
            rotate(r["hr"], pivot = Offset(6.5f, 10f)) {
                marks(fr.marks.optJSONArray("behind"), a) // a mane or what hangs behind the head
                stroke(CatGeometry.snoutD(CatGeometry.pouchD(if (plan.shape != "" || plan.skull != "") CatGeometry.faceRimOf(plan) else CatGeometry.skullRim, plan.pouch), plan.muzzle), fr.edge, 0.6f, a) // a pale coat's edge round the skull, the skull over its inner half; not over the crown between the ears
                val earC = color(ear.optString("c")) ?: fr.fur
                val earIn = color(ear.optString("inC"))
                val tufts = ear.optString("x", "M0 0").let { x -> tuftsOf.getOrPut(x) { if (x == "M0 0") emptyList() else x.split("M").filter { it.isNotBlank() }.map { "M$it" } } }
                rotate(r["earL"], pivot = Offset(4.2f, 4.4f)) { scale(es, es, pivot = Offset(4.2f, 4.4f)) { fill(CatGeometry.earD(ear.optString("L")), earC, a); stroke(CatGeometry.earD(ear.optString("L")), fr.earEdge, 0.35f, a); fill(CatGeometry.earD(ear.optString("Li")), earIn, a); tufts.getOrNull(0)?.let { fill(it, fr.dark, a); if (fr.rim != null && lightness(fr.dark) < 0.3f) stroke(it, fr.rim, 0.3f, a) } } }
                rotate(r["earR"], pivot = Offset(9f, 4.2f)) { scale(es, es, pivot = Offset(9f, 4.2f)) { fill(CatGeometry.earD(ear.optString("R")), earC, a); stroke(CatGeometry.earD(ear.optString("R")), fr.earEdge, 0.35f, a); fill(CatGeometry.earD(ear.optString("Ri")), earIn, a); tufts.getOrNull(1)?.let { fill(it, fr.dark, a); if (fr.rim != null && lightness(fr.dark) < 0.3f) stroke(it, fr.rim, 0.3f, a) } } }
                // skull, the shade under its cheek, the light on its brow, the muzzle; the face on it turned (yaw); a plan's cheek pouches swell the first two
                fill(CatGeometry.snoutD(CatGeometry.pouchD(CatGeometry.skullAt(plan, (1 - fr.c.sf) * (1 - fr.c.sit)), plan.pouch), plan.muzzle), fr.fur, a) // a plan's own skull, or the cat's
                if (plan.shape == "" && plan.skull == "") fill(fc(CatGeometry.pouchD(CatGeometry.cheek, plan.pouch)), fr.shade, a) // no shade crescent on a build with its own trunk or head
                if (plan.skull == "") fill(fc(CatGeometry.brow), fr.light, a) // the light on the cat's round brow
                if (CatGeometry.skulls[plan.skull]?.bare != true) fill(fc(CatGeometry.muzzle), fr.inner, a) // not on a horse's face or a bird's beak
                marks(fr.marks.optJSONArray("head"), a) { fc(it) }
                val nose = CatGeometry.noses[plan.nose] ?: CatGeometry.noses.getValue("cat")
                fill(CatGeometry.tipD(nose.nose, nose.nose, plan.muzzle, turn), color(lk.optString("nose")), a)
                stroke(CatGeometry.tipD(nose.mouth, nose.nose, plan.muzzle, turn), fr.dark, 0.28f, a)
                stroke(fc(CatGeometry.whiskersD(plan.whiskerLen)), lighter(fr.inner, 1.25f), 0.2f, a * 0.75f * plan.whiskers.toFloat())
                val mouth = r["mouth"].toDouble(); val tongue = r["tongue"]
                if (mouth > 0.01 || tongue > 0.01f) {
                    if (mouth > 0.01) fill(fc(CatGeometry.ell(5.0, 10.2 + 0.5 * mouth, 0.85 * mouth, 1.05 * mouth)), fr.dark, a) // shut, a zero ellipse has no arc
                    fill(fc(CatGeometry.tongueD(tongue.toDouble(), 0.0)), Color(0.9f, 0.48f, 0.48f, min(1f, tongue * 4)), a)
                    fill(fc(CatGeometry.fangsD(mouth)), Color(0xfff4ead8), a)
                }
                // eyes: the iris in its dark rim, the lines, pupils, a shine; a dark-eyed skin's iris is round a dark pupil
                val e = CatGeometry.planEyes(CatGeometry.eyeLayers(r.eyes, r["look"].toDouble(), r["lookY"].toDouble()), plan)
                val eye = color(lk.optString("eye")) ?: fr.dark
                val darkEyed = lightness(eye) < 0.3f
                val iris = fc(e.iris)
                fill(iris, if (darkEyed) color(lk.optString("iris")) else eye, a)
                stroke(iris, fr.dark, 0.32f, a)
                // a dark eye's lines (squint, shut, happy) on a dark face: the look's rim, or the fur lightened, so they read on both grounds
                val eyeLine = if (lightness(fr.fur) < 0.3f && lightness(eye) < 0.45f) fr.rim ?: lerp(fr.fur, Color(0.91f, 0.86f, 0.8f), 0.6f) else eye
                stroke(fc(e.line), eyeLine, 0.75f, a)
                fill(fc(e.pupil), if (darkEyed) eye else fr.dark, a)
                fill(fc(e.shine), Color.White, a)
                val top = fr.marks.optJSONArray("top")
                if (darkGround && top != null) for (i in 0 until top.length()) top.getJSONObject(i).let { m -> // on a dark ground a dark worn thing's thin warm edge under them all (CatMoves.js edgedWorn)
                    val f = color(m.optString("f"))
                    if (!m.optBoolean("paw") && f != null && lightness(f) < 0.22f) stroke(y(CatGeometry.pouchD(CatGeometry.eyesOn(m.optString("d"), plan), plan.pouch)), wornEdge, 0.5f, a * m.optDouble("o", 1.0).toFloat())
                }
                marks(top, a, worn = darkGround) { y(CatGeometry.pouchD(CatGeometry.eyesOn(it, plan), plan.pouch)) } // hats, glasses (on a plan's eyes), collars (round full cheek pouches)
            }
        }
    }
}

// a skin at rest, still, for the club's collection: the home cat's rest pose (or its look's still pose, CatRig.still) and the skin's look from Skins.js
private val skinLooks = object : LinkedHashMap<String, JSONObject>(64, 0.75f, true) {
    override fun removeEldestEntry(e: MutableMap.MutableEntry<String, JSONObject>?) = size > 160
}
@Composable
fun SkinPreview(skinId: String, shiny: Boolean, shadow: Color, modifier: Modifier = Modifier, wearing: String = "") { // wearing: wardrobe.json:wearing
    val ctx = LocalContext.current
    val night = androidx.compose.foundation.isSystemInDarkTheme() // its card in the app's night (espresso) colours
    val scope = rememberCoroutineScope()
    val kept = remember { ctx.getSharedPreferences("crema-cat", android.content.Context.MODE_PRIVATE) }
    val rig = remember { CatRig(scope).also { r -> kept.getString("rest", null)?.let { r.init(it) } } }
    val key = "$skinId:$shiny:$wearing"
    var look by remember(key) { mutableStateOf(synchronized(skinLooks) { skinLooks[key] }) }
    var posed by remember { androidx.compose.runtime.mutableIntStateOf(0) } // a new pose draws again, as a new look does
    LaunchedEffect(key) {
        val rested = kept.getString("rest", null) != null
        if (look != null && rested) return@LaunchedEffect
        val j = CatJs.open(ctx) ?: return@LaunchedEffect
        if (!rested) { rig.init(j.call("catRest")); posed++ } // also when its look is already known: without a pose it draws nothing
        if (look != null) return@LaunchedEffect
        val l = JSONObject(j.call("catLook", skinId, shiny, wearing))
        synchronized(skinLooks) { skinLooks[key] = l }
        look = l
    }
    Canvas(modifier) {
        val lk = look ?: return@Canvas
        if (posed < 0) return@Canvas // read, so the canvas follows it
        val k = size.width / 30f
        // lifted half a unit: the lying cat's paws reach a quarter unit under the 16-unit box, which a card would cut (CatBoxTest)
        scale(k, k, pivot = Offset.Zero) { translate(0f, -0.5f) { try { drawCat(rig.still(lk), lk, shadow, 0f, night) } catch (e: Exception) { android.util.Log.e("crema-cat", "preview", e) } } }
    }
}
