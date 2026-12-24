package dev.crema.launcher

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.EaseInOutSine
import androidx.compose.animation.core.EaseOutBounce
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import kotlin.math.abs
import kotlin.math.pow

// The cat's place on the phone (the laptop's crema/modules/catplace: CatPlace.qml and the room in CatRoom.qml), stood
// up for a portrait screen: the café wall with its window onto two hills under the real sky (Sky, the glance's
// Open-Meteo), the plank floor and the season's rug, and the cat on it at k = width / 70 (about two fifths of the
// screen; the laptop's is height / 150). Tap the cat to boop it, stroke it to pet it, hold anywhere for the laser dot
// it chases and pounces on, and the Treat sign drops its treat. It writes nothing: play here is not counted yet.
@Composable
fun CatPlace(look: Look, p: Palette, skinId: String, club: (() -> Unit)?, close: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val owner = LocalLifecycleOwner.current
    val rig = remember { CatRig(scope) }
    var js by remember { mutableStateOf<CatJs?>(null) }
    var look0 by remember { mutableStateOf<JSONObject?>(null) }
    var treatKind by remember { mutableStateOf("fish") }
    val props = remember { mutableStateMapOf<String, JSONArray>() }
    val kept = remember { ctx.getSharedPreferences("crema-cat", android.content.Context.MODE_PRIVATE) }
    LaunchedEffect(skinId) {
        // what the last sandbox said, as the home cat keeps it (or the baked house cat): the cat and its treat show at
        // once, and still show where the sandbox won't answer (then it lies still)
        rig.init(kept.getString("rest", null) ?: CatDefault.rest(ctx))
        look0 = kept.getString("look:$skinId", null)?.let { JSONObject(it) } ?: CatDefault.look(ctx)
        kept.getString("treat:$skinId", null)?.let { t -> treatKind = t; kept.getString("prop:$t", null)?.let { props[t] = JSONArray(it) } }
    }
    var hung by remember { mutableStateOf<List<Hung>>(emptyList()) }
    // the sandbox, and a new one each time it goes (CatJs.lost), tried only while the place shows
    LaunchedEffect(skinId, CatJs.lost.intValue) {
        js = null
        owner.repeatOnLifecycle(Lifecycle.State.STARTED) {
            val j = CatJs.awaitOpen(ctx) ?: return@repeatOnLifecycle
            if (kept.getString("rest", null) == null) rig.init(j.call("catRest"))
            val l = j.call("catWorn", skinId, Sync.doc(ctx) ?: "")
            look0 = JSONObject(l)
            treatKind = j.call("treatOf", skinId).trim('"')
            kept.edit().putString("look:$skinId", l).putString("treat:$skinId", treatKind).apply()
            hung = holidays(j, Sync.doc(ctx))
            js = j
        }
    }
    LaunchedEffect(js, rig.p1, rig.p2, treatKind) {
        val j = js ?: return@LaunchedEffect
        for (k in listOf(rig.p1, rig.p2, treatKind)) if (k.isNotEmpty() && k !in props) props[k] = JSONArray(j.call("catProp", k).also {
            if (k == treatKind) kept.edit().putString("prop:$k", it).apply()
        })
    }
    // the garland sways only while one hangs
    val sway = if (hung.isEmpty()) null else rememberInfiniteTransition(label = "garland").animateFloat(-1f, 1f, infiniteRepeatable(tween(2600, easing = EaseInOutSine), RepeatMode.Reverse), label = "sway")
    val kind = Sky.kind ?: "clear"
    val day = Sky.day
    val month = remember { Calendar.getInstance().get(Calendar.MONTH) }
    var hour by remember { mutableFloatStateOf(Calendar.getInstance().let { it.get(Calendar.HOUR_OF_DAY) + it.get(Calendar.MINUTE) / 60f }) }
    var flash by remember { mutableFloatStateOf(0f) }
    // a flash now and then in a storm (7 to 16 s apart); the cat shivers at it
    LaunchedEffect(kind) {
        if (kind != "storm") return@LaunchedEffect
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                delay(7000 + (Math.random() * 9000).toLong())
                flash = 0.55f; delay(120); flash = 0f
                if (!rig.busy) rig.play(JSONArray("""[{"d":70,"sx":1.04},{"d":70,"sx":0.98},{"d":70,"sx":1.03},{"d":70,"sx":1}]"""), lies = true) { null } // it starts at the thunder where it lies
            }
        }
    }
    LaunchedEffect(Unit) { while (true) { delay(60_000); hour = Calendar.getInstance().let { it.get(Calendar.HOUR_OF_DAY) + it.get(Calendar.MINUTE) / 60f } } }

    BoxWithConstraints(Modifier.fillMaxSize().testTag("cat-place")) {
        val dens = LocalDensity.current
        val w = with(dens) { maxWidth.toPx() }
        val h = with(dens) { maxHeight.toPx() }
        // portrait: the window a third of the height, the floor the stage, the cat about 35 % of the width on it
        val k = w / 86f
        val floorY = h * 0.55f
        val ground = h * 0.78f // low on the floor, so the boards in front aren't dead space
        val m = with(dens) { 16.dp.toPx() } // the furniture stays this far inside the screen
        var lamp by remember { mutableStateOf(true) } // the standing lamp (Lamp.qml); off after dark, the room goes dim
        var marks by remember { mutableFloatStateOf(0f) } // the post's claw marks, fading 0.1 every 15 s
        LaunchedEffect(marks > 0f) { while (marks > 0f) { delay(15_000); marks = (marks - 0.1f).coerceAtLeast(0f) } }
        val lampRect = Rect(m, floorY + 6 - 62 * k, m + 16 * k, floorY + 6)
        val basketRect = Rect(m, ground + k - 15 * k, m + 26 * k, ground + k)
        val postRect = Rect(w - m - 14 * k, ground + k - 44 * k, w - m, ground + k)
        var catX by remember { mutableFloatStateOf((basketRect.right + postRect.left) / 2 - 15 * k) } // the cat's box's left edge; where a move ends is home
        var petting by remember { mutableStateOf(false) }
        var laser by remember { mutableStateOf<Offset?>(null) }
        val treatY = remember { Animatable(0f) }
        var treatX by remember { mutableStateOf<Float?>(null) } // a treat on the floor, until eaten
        var reaching by remember { mutableStateOf<Job?>(null) }

        suspend fun idle() = snapshotFlow { rig.busy }.first { !it }
        fun rehome() { if (rig.stay) { catX += rig["bx"] * k; rig.set("bx", 0, 0) } }
        // walks (at pace) until its mouth is at x, the thing's edge half from its centre, then does after(dir)
        suspend fun reach(x: Float, half: Float, pace: String, after: suspend (Int) -> String, hitAt: Long = -1, hit: () -> Unit = {}) {
            val j = js ?: return
            val left = x < catX + 15 * k
            val dir = if (left) -1 else 1
            var bx = if (left) (x + half * 0.6f - catX) / k - j.call("catMouth", 1).toFloat() else (x - half * 0.6f - catX) / k - j.call("catMouth", -1).toFloat()
            bx = bx.coerceIn((basketRect.right + k - catX) / k, (postRect.left - 31 * k - catX) / k) // between the basket and the post, never in them
            rig.stay = true
            if (rig.eyes == "shut" || rig.eyes == "half") rig.set("eyes", "open", 0) // it wakes before it goes
            val gap = abs(bx - rig["bx"])
            // a short way is a shuffle where it lies (a walk would turn it from the thing first); a longer one a walk
            if (gap > 4) { rig.play(JSONArray(j.call("catGo", rig["bx"].toDouble(), bx.toDouble(), pace))) { null }; idle(); rehome() }
            else if (gap >= 0.5f) { rig.play(JSONArray("""[{"d":160,"bx":$bx}]""")) { null }; idle(); rehome() }
            val steps = JSONArray("""[{"d":120,"face":${-dir}}]""").also { s -> JSONArray(after(dir)).let { a -> for (i in 0 until a.length()) s.put(a.get(i)) } }
            rig.play(steps) { null }
            if (hitAt >= 0) scope.launch { delay(hitAt + 120); hit() }
            idle(); rehome(); rig.stay = false
        }
        fun go(block: suspend () -> Unit) { reaching?.cancel(); reaching = scope.launch { block() } }
        // curled asleep on its rug as its look lets it, as on home (CafeCat.settle; the laptop's place curls too)
        LaunchedEffect(js, look0) {
            val j = js ?: return@LaunchedEffect
            val lk = look0 ?: return@LaunchedEffect
            if (rig.wake == null) rig.wake = JSONObject(j.call("catWake"))
            val first = rig.asleep == null
            rig.asleep = JSONObject(j.call("catAsleep", lk.toString()))
            if (!rig.busy && !petting && (first || rig["ring"] > 0.5f)) rig.curl()
        }

        // the idle draw, as on the bar but without the 18 bar-only moves (catPick leaves them out), only while it shows
        LaunchedEffect(js, look0) {
            val j = js ?: return@LaunchedEffect
            val lk = look0 ?: return@LaunchedEffect
            owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
                val recent = ArrayList<String>()
                while (true) {
                    delay(8_000 + (Math.random() * 12_000).toLong())
                    if (rig.busy || petting || laser != null || treatX != null) continue
                    val c = Calendar.getInstance()
                    val pick = JSONObject(j.call("catPick", """{"month":${c.get(Calendar.MONTH)},"hour":${c.get(Calendar.HOUR_OF_DAY)}}""",
                        JSONArray(recent).toString(), lk.optJSONArray("moves")?.toString() ?: "[]", 0, true))
                    recent.add(pick.getString("n")); if (recent.size > 15) recent.removeAt(0)
                    rig.stay = false
                    rig.play(pick.getJSONArray("s"), pick.optBoolean("lies")) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
                }
            }
        }
        // a pounce that lands the mouth on the dot (facing dir), not past it, and never into the basket or post
        fun pounceBy(dir: Int): Double {
            val at = laser ?: return 0.0
            val mouth = catX + rig["bx"] * k + (if (dir < 0) 5.5f else 24.5f) * k
            val lo = (basketRect.right + k - catX) / k; val hi = (postRect.left - 31 * k - catX) / k
            return (rig["bx"] + ((at.x - mouth) / k).coerceIn(-4f, 4f)).coerceIn(lo, hi).toDouble()
        }
        // the laser: while it shows, the cat runs where it is and pounces when it gets there
        LaunchedEffect(laser != null) {
            if (laser == null) { if (rig.eyes == "wide") rig.set("eyes", "open", 0); return@LaunchedEffect } // the dot gone: awake, not startled
            var chased = -1000f
            if (laser != null && !petting) rig.set("eyes", "wide", 0) // the dot: eyes go round at once
            while (laser != null) {
                val at = laser!!
                val mouth = catX + rig["bx"] * k + (if (rig["face"] > 0) 5.5f else 24.5f) * k // M.mouthX
                val near = abs(at.x - mouth) < 4 * k
                if (!petting && rig.eyes != "wide") rig.set("eyes", "wide", 0) // each move's settle would shut them
                // the dot moved on, or a reach cut by a newer one left it short: it goes (again)
                if (!near && (abs(at.x - chased) > 25 || !rig.busy)) { chased = at.x; go { reach(at.x, 0f, "run", { d -> js!!.call("placePounce", pounceBy(d), false) }) } }
                else if (near && !rig.busy) go { reach(at.x, 0f, "run", { d -> js!!.call("placePounce", pounceBy(d), true) }, 200) { Sounds.play(ctx, "chirp") } }
                delay(300)
            }
        }
        suspend fun eat(x: Float) = reach(x, 3 * k, "run", { js!!.call("placeTreat") }, 320) { treatX = null }
        fun giveTreat() {
            if (treatX != null || js == null) return
            val x = basketRect.right + 8 * k + Math.random().toFloat() * (postRect.left - basketRect.right - 16 * k) // where its mouth can reach
            treatX = x
            go { treatY.snapTo(-h * 0.3f); treatY.animateTo(0f, tween(280, easing = EaseOutBounce)); eat(x) }
        }
        // a treat left lying (the laser or a pet came first): once it is free again, it goes back for it
        LaunchedEffect(treatX, laser, petting, rig.busy) {
            val x = treatX ?: return@LaunchedEffect
            delay(400) // lets a reach that just went idle finish first
            if (laser == null && !petting && !rig.busy && reaching?.isActive != true) go { eat(x) }
        }
        val catRect = { Rect(catX + rig["bx"] * k, ground - 15.5f * k, catX + rig["bx"] * k + 30 * k, ground + 0.5f * k) }

        Canvas(Modifier.fillMaxSize()
            // and the tests' proof it is drawn, and whether it is awake (its sandbox answering)
            .then(if (look0 != null) Modifier.semantics { contentDescription = if (js != null) "The cat on its rug" else "The cat asleep on its rug" } else Modifier)
            .pointerInput(js, w, h) {
            awaitEachGesture {
                val down = awaitFirstDown()
                val onCat = catRect().inflate(4 * k).contains(down.position)
                var moved = false
                val up = withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
                    while (true) {
                        val c = awaitPointerEvent().changes.first()
                        if (!c.pressed) return@withTimeoutOrNull c
                        if ((c.position - down.position).getDistance() > viewConfiguration.touchSlop) { moved = true; return@withTimeoutOrNull null }
                    }
                    @Suppress("UNREACHABLE_CODE") null
                }
                val j = js
                when {
                    up != null && j != null && lampRect.inflate(2 * k).contains(down.position) -> lamp = !lamp
                    up != null && j != null && postRect.inflate(2 * k).contains(down.position) -> go { // it sharpens its claws; the marks fade over minutes
                        reach(postRect.center.x, postRect.width / 2, "trot", { j.call("placeScratch") }, 500) { marks = 1f }
                    }
                    up != null && j != null && basketRect.inflate(2 * k).contains(down.position) -> go { // it trots over and looks in, ears down
                        reach(basketRect.center.x, 13 * k, "trot", { """[{"d":200,"hy":1.5,"lookY":1,"earL":-15,"earR":15,"eyes":"half","h":900},{"d":200,"hy":0,"lookY":0,"earL":0,"earR":0,"eyes":"open"}]""" })
                    }
                    up != null -> if (onCat && j != null && !rig.busy) go { // a boop, where it lies
                        rig.stay = true
                        rig.play(JSONObject(j.call("catSpecial", "boop", (catX / k).toInt())).getJSONArray("s")) { null }
                        idle(); rehome(); rig.stay = false
                    }
                    moved && onCat -> { // stroked: it leans into the hand with happy eyes and purrs, as on home
                        var rub = 0f
                        var last = down.position
                        while (true) {
                            val c = awaitPointerEvent().changes.first()
                            if (!c.pressed) break
                            rub += abs(c.position.x - last.x); last = c.position; c.consume()
                            if (!petting && rub > 40) { petting = true; reaching?.cancel(); rig.stop(); rig.set("eyes", "happy", 0); rig.set("earL", -5, 200); rig.set("earR", 5, 200); Sounds.play(ctx, "purr") }
                            if (petting) {
                                val x = (c.position.x - catX - rig["bx"] * k) / k
                                rig.set("hx", ((x - 8) / 8).coerceIn(-1f, 1.5f), 120); rig.set("hr", ((x - 12) / 1.5f).coerceIn(-8f, 8f), 120)
                            }
                        }
                        if (petting) { petting = false; rig.set("eyes", "shut", 0); rig.set("sy", 1, 280); rig.set("hx", 0, 200); rig.set("hr", 0, 200) }
                    }
                    !moved -> { // held: the red dot, under the finger until it lifts
                        laser = down.position
                        while (true) {
                            val c = awaitPointerEvent().changes.first()
                            if (!c.pressed) break
                            laser = c.position; c.consume()
                        }
                        laser = null
                    }
                }
            }
        }) {
            room(w, h, floorY, ground, kind, day, month, hour)
            sway?.let { sw -> hung.forEach { garland(it, Rect(w * 0.2f, h * 0.13f, w * 0.8f, h * 0.43f), sw.value) } }
            if (flash > 0f) drawRect(Color.White, alpha = flash * 0.6f, size = Size(w, floorY))
            lampAt(lampRect, k, lamp, !day)
            basketAt(basketRect, k)
            postAt(postRect, k, marks)
            if (!day && !lamp) drawRect(Color(0xFF0C0806), alpha = 0.4f, size = Size(w, h)) // the lamp off after dark: the room goes dim
            // the treat on the floor, about a fish long
            look0?.let { lk ->
                translate(catX, ground - 15.5f * k) { scale(k, k, Offset.Zero) {
                    try { drawCat(rig, lk, p["shadow"], 0f) } catch (e: Exception) { android.util.Log.e("crema-cat", "place", e) }
                    drawProp(props[rig.p1], rig["p1x"], rig["p1y"], rig["p1r"], rig["p1s"], rig["p1f"], rig["p1o"])
                    drawProp(props[rig.p2], rig["p2x"], rig["p2y"], rig["p2r"], rig["p2s"], rig["p2f"], rig["p2o"])
                } }
            }
            // in front of the cat (the free floor is little wider than it): it lands on the boards before it
            treatX?.let { x -> props[treatKind]?.let { l ->
                val s = (if (treatKind == "lollipop") 2f else 3f) * k
                translate(x, ground + 0.5f * k + treatY.value) { rotate(if (treatKind == "lollipop") -100f else 0f, Offset.Zero) { scale(s, s, Offset.Zero) { drawProp(l, 0f, 0f, 0f, 1f, 1f, 1f) } } }
            } }
            laser?.let { at ->
                drawCircle(Color(0x66FF3B30), 10.dp.toPx(), at)
                drawCircle(Color(0xFFFF3B30), 7.dp.toPx(), at)
            }
        }

        // the signs, top left, on the look's glass: a treat, the club, and the way out
        Row(Modifier.safeDrawingPadding().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            val sign = @Composable { label: String, tag: String, icon: DrawScope.(Color) -> Unit, act: () -> Unit ->
                Row(Modifier.testTag(tag).background(p.glass, RoundedCornerShape((12 * look.world.round).dp))
                    .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.35f), RoundedCornerShape((12 * look.world.round).dp))
                    .clickable(onClick = act).padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    Canvas(Modifier.size(18.dp)) { icon(p.ink) }
                    Spacer(Modifier.width(8.dp))
                    Text(label, color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp)
                }
            }
            val treatLayers = props[treatKind]
            // the house and its café looks show the laptop's Treat button, the house's fish (a lollipop keeps its own)
            val fish = look.world.house && treatKind != "lollipop"
            sign("Treat", "place-treat", { c -> if (fish) house(ctx, "set_meal", c) else treatLayers?.let { l -> val s = size.width / 5.6f; translate(size.width * 0.48f, size.height * 0.5f) { scale(s, s, Offset.Zero) { drawProp(l, 0f, 0f, 0f, 1f, 1f, 1f) } } } }) { giveTreat() }
            if (club != null) sign("Café club", "place-club", { c -> coffee(Markers.cup, false, c, c) }, club)
            sign("Close", "place-close", { c ->
                val m = size.width * 0.25f
                drawLine(c, Offset(m, m), Offset(size.width - m, size.height - m), 2.dp.toPx(), StrokeCap.Round)
                drawLine(c, Offset(size.width - m, m), Offset(m, size.height - m), 2.dp.toPx(), StrokeCap.Round)
            }, close)
        }
    }
}

// CatRoom.qml, for a portrait screen: the wall and its wainscot, the window (sky by day or night and the weather, sun
// or moon, stars, clouds, two hills, snow, fog, rain on the glass) in its frame and glazing bars, the sill, the plank
// floor and skirting with the mouse hole, a sun patch that moves with the hour, and the season's rug. Fixed colours,
// as the laptop's: the room keeps its own wood and plaster in every look.
private fun DrawScope.room(w: Float, h: Float, floorY: Float, ground: Float, kind: String, day: Boolean, month: Int, hour: Float) {
    fun c(hex: Long) = Color(hex)
    val grey = kind in listOf("cloudy", "fog", "drizzle", "rain", "snow", "storm")
    val wet = kind in listOf("drizzle", "rain", "storm")
    val wall = if (day) c(0xFFE9D9C0) else c(0xFF3B2A20)
    val wood = if (day) c(0xFF9A6433) else c(0xFF5C3A20)
    val woodDark = if (day) c(0xFF7A4A24) else c(0xFF3E2715)
    drawRect(wall, size = Size(w, floorY))
    val wains = h * 0.08f
    drawRect(woodDark, Offset(0f, floorY - wains), Size(w, wains), alpha = 0.55f)
    // the window: most of the wall's width, from under the signs to above the wainscot
    val px = w * 0.2f; val py = h * 0.13f; val pw = w * 0.6f; val ph = h * 0.3f // a third of the height, under the signs
    clipRect(px, py, px + pw, py + ph) {
        drawRect(Brush.verticalGradient(listOf(
            if (day) (if (grey) c(0xFF9AA7AD) else c(0xFF7FB3D8)) else (if (grey) c(0xFF232A33) else c(0xFF141C33)),
            if (day) (if (grey) c(0xFFC9CFCF) else c(0xFFF3DCB4)) else (if (grey) c(0xFF3A3D44) else c(0xFF3A2F4A))), py, py + ph), Offset(px, py), Size(pw, ph))
        if (!grey) drawCircle(if (day) c(0xFFFFF0C0) else c(0xFFE9E4D4), ph * 0.07f, Offset(px + pw * 0.72f + ph * 0.07f, py + ph * 0.1f + ph * 0.07f))
        if (!day && !grey) for (i in 0 until 24) drawCircle(c(0xFFF4EEDC), 1.5f * density, Offset(px + (i * 137.5f % 100) / 100 * pw, py + (i * 61.8f % 100) / 100 * ph * 0.45f), alpha = 0.5f + (i % 3) * 0.2f)
        val clouds = if (kind == "partly") 2 else if (grey) 5 else 0
        for (i in 0 until clouds) {
            val cw = pw * 0.3f; val ch = ph * 0.06f
            drawRoundRect(if (day) c(0xFFF4F1EA) else c(0xFF59606B), Offset(px + (i * 0.2f + 0.02f) * pw, py + ph * (0.06f + (i % 2) * 0.09f)), Size(cw, ch), CornerRadius(ch / 2), alpha = 0.85f)
        }
        // two hills, the far one paler
        val far = Path().apply {
            moveTo(px, py + ph * 0.66f); quadraticTo(px + pw * 0.3f, py + ph * 0.5f, px + pw * 0.55f, py + ph * 0.63f)
            quadraticTo(px + pw * 0.8f, py + ph * 0.74f, px + pw, py + ph * 0.6f); lineTo(px + pw, py + ph); lineTo(px, py + ph); close()
        }
        drawPath(far, if (day) c(0xFF8FA86A) else c(0xFF2C3A2A))
        val near = Path().apply {
            moveTo(px, py + ph * 0.82f); quadraticTo(px + pw * 0.25f, py + ph * 0.68f, px + pw * 0.6f, py + ph * 0.8f)
            quadraticTo(px + pw * 0.85f, py + ph * 0.88f, px + pw, py + ph * 0.76f); lineTo(px + pw, py + ph); lineTo(px, py + ph); close()
        }
        drawPath(near, if (day) c(0xFF5F7F43) else c(0xFF1D2A1C))
        if (kind == "snow") drawRect(c(0xFFEEF2F4), Offset(px, py + ph * 0.86f), Size(pw, ph * 0.14f), alpha = 0.85f)
        if (kind == "fog") drawRect(if (day) c(0xFFE8EBEA) else c(0xFF5A5F66), Offset(px, py), Size(pw, ph), alpha = 0.55f)
        if (wet || kind == "snow") for (i in 0 until 60) { // rain streaks or snowflakes on the glass, still
            val x = px + (i * 97.3f % 100) / 100 * pw; val y = py + (i * 38.2f % 100) / 100 * ph
            if (kind == "snow") drawCircle(Color.White, 2.5f * density, Offset(x, y), alpha = 0.9f)
            else rotate(12f, Offset(x, y)) { drawRoundRect(c(0xFFD8E4EC), Offset(x - density, y), Size(2 * density, 14 * density), CornerRadius(density), alpha = 0.45f) }
        }
    }
    // the frame: wood round the glass, a cross of glazing bars and a deep sill
    val fw = 12 * density
    drawRoundRect(wood, Offset(px - fw / 2, py - fw / 2), Size(pw + fw, ph + fw), CornerRadius(3 * density), style = Stroke(fw))
    drawRect(wood, Offset(px + pw / 2 - 4 * density, py), Size(8 * density, ph))
    drawRect(wood, Offset(px, py + ph * 0.45f - 4 * density), Size(pw, 8 * density))
    drawRoundRect(woodDark, Offset(px - 24 * density, py + ph + 8 * density), Size(pw + 48 * density, 14 * density), CornerRadius(3 * density))
    // the floor: planks, their seams closer together toward the wall, the skirting and the mouse hole in it
    drawRect(wood, Offset(0f, floorY), Size(w, h - floorY))
    for (i in 0 until 6) drawRect(woodDark, Offset(0f, floorY + (h - floorY) * (i / 6f).pow(1.4f)), Size(w, 2 * density), alpha = 0.6f)
    drawRect(woodDark, Offset(0f, floorY - 6 * density), Size(w, 8 * density))
    val hw = h * 0.03f; val hh = h * 0.035f; val hx = w * 0.3f
    drawPath(Path().apply { moveTo(hx - hw / 2, floorY + 2); lineTo(hx - hw / 2, floorY + 2 - hh + hw / 2)
        arcTo(Rect(hx - hw / 2, floorY + 2 - hh, hx + hw / 2, floorY + 2 - hh + hw), 180f, 180f, false); lineTo(hx + hw / 2, floorY + 2); close() }, c(0xFF1E140E))
    // the sun through the window, sliding right to left with the day
    if (day && kind in listOf("clear", "partly")) {
        val sx = px + pw * (0.85f - 0.7f * ((hour - 7) / 12).coerceIn(0f, 1f)); val sw = pw * 0.32f
        val top = floorY + 4; val low = floorY + (h - floorY) * 0.5f
        drawPath(Path().apply { moveTo(sx - sw / 2, top); lineTo(sx + sw / 2, top); lineTo(sx + sw * 0.7f, low); lineTo(sx - sw * 0.7f, low); close() }, c(0xFFFFF3C8), alpha = 0.3f)
    }
    // the rug: winter berry, spring sage, summer sea, autumn pumpkin
    val rug = when { month == 11 || month < 2 -> c(0xFF9E2F36) to c(0xFFF1E6D4); month < 5 -> c(0xFF7D9A6A) to c(0xFFEFE2B8)
        month < 8 -> c(0xFF4F86A8) to c(0xFFF3DCB4); else -> c(0xFFC0652B) to c(0xFFE8C890) }
    val rh = (h - floorY) * 0.28f; val rx = w * 0.25f; val ry = ground - rh * 0.55f; val rw = w * 0.5f // under the cat, clear of the basket and post
    drawRoundRect(rug.first, Offset(rx, ry), Size(rw, rh), CornerRadius(rh / 2), alpha = 0.8f)
    drawRoundRect(rug.second, Offset(rx + 3 * density, ry + 3 * density), Size(rw - 6 * density, rh - 6 * density), CornerRadius(rh / 2), style = Stroke(6 * density), alpha = 0.8f)
}

// Lamp.qml: a standing lamp, 16 x 62 cat units; lit after dark, a warm pool of light round its shade
private fun DrawScope.lampAt(r: Rect, k: Float, on: Boolean, dark: Boolean) {
    val cx = r.center.x
    if (on && dark) drawCircle(Color(0xFFFFD58A), 23 * k, Offset(cx, r.top + 15 * k), alpha = 0.16f)
    drawRect(Color(0xFF3A2A1E), Offset(cx - 0.6f * k, r.top + 10 * k), Size(1.2f * k, r.height - 12 * k))
    drawRoundRect(Color(0xFF3A2A1E), Offset(cx - 5 * k, r.bottom - 2 * k), Size(10 * k, 2 * k), CornerRadius(k))
    drawPath(Path().apply { moveTo(r.left + 4 * k, r.top); lineTo(r.left + 12 * k, r.top); lineTo(r.left + 16 * k, r.top + 12 * k); lineTo(r.left, r.top + 12 * k); close() },
        if (on) Color(0xFFF4D8A0) else Color(0xFFC9B291))
}
// ToyBox.qml: the woven basket, 26 x 15 units, a tapered body, its weave and a rolled rim
private fun DrawScope.basketAt(r: Rect, k: Float) = translate(r.left, r.top) {
    val line = Color(0xFF6E4A28)
    val body = Path().apply { moveTo(1 * k, 3 * k); lineTo(25 * k, 3 * k); lineTo(22.5f * k, 15 * k); lineTo(3.5f * k, 15 * k); close() }
    drawPath(body, Color(0xFFB98A52)); drawPath(body, line, style = Stroke(0.6f * k))
    val weave = Color(0xFF8A6236)
    for (y in listOf(6.5f, 9.5f, 12.5f)) { val t = (y - 3) / 12; drawLine(weave, Offset((1 + 2.5f * t) * k, y * k), Offset((25 - 2.5f * t) * k, y * k), 0.5f * k) }
    for (x in 5..21 step 4) drawLine(weave, Offset(x * k, 4 * k), Offset((13 + (x - 13) * 0.88f) * k, 14.5f * k), 0.5f * k)
    drawRoundRect(Color(0xFFD1A468), Offset(0.5f * k, 1.4f * k), Size(25 * k, 3 * k), CornerRadius(1.5f * k))
    drawRoundRect(line, Offset(0.5f * k, 1.4f * k), Size(25 * k, 3 * k), CornerRadius(1.5f * k), style = Stroke(0.6f * k))
}
// Post.qml: the scratching post, 14 x 44 units, rope-wound, with claw marks that fade
private fun DrawScope.postAt(r: Rect, k: Float, marks: Float) {
    val wood = Color(0xFFB98D66)
    drawRoundRect(wood, Offset(r.left, r.top), Size(r.width, 3 * k), CornerRadius(k))
    val rx = r.center.x - 3 * k; val ry = r.top + 3 * k; val rh = r.height - 6 * k
    drawRect(Color(0xFFD9B886), Offset(rx, ry), Size(6 * k, rh))
    var y = 0f; while (y < rh) { drawRect(Color(0xFFA9875A), Offset(rx, ry + y), Size(6 * k, 0.5f * k)); y += 2 * k }
    if (marks > 0f) for (i in 0 until 3) rotate(8f, Offset(rx + (1.4f + i * 1.4f) * k, ry + rh * 0.35f + 4 * k)) {
        drawRect(Color(0xFF6B4A2C), Offset(rx + (1.4f + i * 1.4f) * k, ry + rh * 0.35f), Size(0.4f * k, 8 * k), alpha = marks * 0.8f) }
    drawRoundRect(wood, Offset(r.left, r.bottom - 3 * k), Size(r.width, 3 * k), CornerRadius(k))
}
