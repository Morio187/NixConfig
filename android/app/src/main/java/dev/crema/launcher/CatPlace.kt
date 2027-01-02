@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
package dev.crema.launcher

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.EaseInOutSine
import androidx.compose.animation.core.EaseOutBounce
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animate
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
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.runtime.DisposableEffect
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
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.withTransform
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
import kotlin.random.Random

// The cat's place on the phone (the laptop's crema/modules/catplace: CatPlace.qml and the room in CatRoom.qml), stood
// up for a portrait screen: the café wall with its window onto two hills under the real sky (Sky, the glance's
// Open-Meteo), the plank floor and the season's rug, and the cat on it at k = width / 70 (about two fifths of the
// screen; the laptop's is height / 150). Tap the cat to boop it, stroke it to pet it, hold anywhere for the laser dot
// it chases and pounces on, and the Treat sign drops its treat. The toys are in CatToys.kt; play here counts for the club.
@Composable
fun CatPlace(look: Look, p: Palette, skinId: String, club: (() -> Unit)?, close: () -> Unit) {
    val night = androidx.compose.foundation.isSystemInDarkTheme() // its room in the app's night (espresso) colours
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
    var toyBox by remember { mutableStateOf<String?>(null) } // the club's toys, as cat-bridge.js:placeToys gives them
    var gift by remember { mutableStateOf<JSONObject?>(null) } // the one the laptop's cat left today (cat-bridge.js:placeGift)
    // what happens here counts for the club, written in one go once it is quiet, or as the room closes
    val counted = remember { HashMap<String, Int>() }
    val once = remember { HashSet<String>() }
    val tried = remember { HashSet<String>() }
    fun flush() {
        if (counted.isEmpty() && once.isEmpty()) return
        val add = JSONObject(counted as Map<*, *>).toString(); val first = JSONArray(once).toString()
        counted.clear(); once.clear()
        Sync.edit(ctx) { j, doc, device -> j.call("placeCount", doc, add, first, device, java.time.LocalDate.now().toString()) }
    }
    var flushing by remember { mutableStateOf<Job?>(null) }
    fun count(stat: String) {
        counted[stat] = (counted[stat] ?: 0) + 1
        if (tried.add(stat) && tried.size == 4) once += "placeAll" // a toy tapped, one flung, the dot and a treat, all in one visit
        flushing?.cancel(); flushing = scope.launch { delay(3_000); flush() }
    }
    DisposableEffect(Unit) { onDispose { flush() } }
    LaunchedEffect(Unit) {
        counted["placeVisits"] = 1
        val sky = snapshotFlow { Sky.kind }.first { it != null }
        once += when { sky == "drizzle" || sky == "rain" || sky == "storm" -> "placeRain"; sky == "snow" -> "placeSnow"; !Sky.day -> "placeNight"; sky == "clear" -> "placeSun"; else -> return@LaunchedEffect }
    }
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
            toyBox = Sync.doc(ctx)?.let { j.call("placeToys", it) }
            gift = Sync.doc(ctx)?.let { j.call("placeGift", it, ctx.getSharedPreferences("crema-sync", android.content.Context.MODE_PRIVATE).getString("device", "phone")!!, java.time.LocalDate.now().toString()) }
                ?.takeIf { it != "null" }?.let { JSONObject(it) }
            // the room's lamp, post and basket and the toys owned, in their full drawings (ToyArt.kt)
            ToyArts.load(j, ROOM + (toyBox?.let { b -> JSONObject(b).getJSONArray("toys").let { a -> List(a.length()) { a.getJSONObject(it).getString("id") } } } ?: emptyList()))
            js = j
        }
    }
    val kind = Sky.kind ?: "clear"
    val month = remember { Calendar.getInstance().get(Calendar.MONTH) }
    val drifting = drifts(month, kind)
    LaunchedEffect(js, rig.p1, rig.p2, treatKind, drifting) {
        val j = js ?: return@LaunchedEffect
        for (k in listOf(rig.p1, rig.p2, treatKind) + drifting.map { it.first }) if (k.isNotEmpty() && k !in props) props[k] = JSONArray(j.call("catProp", k).also {
            if (k == treatKind) kept.edit().putString("prop:$k", it).apply()
        })
    }
    // the garland sways only while one hangs
    val sway = if (hung.isEmpty()) null else rememberInfiniteTransition(label = "garland").animateFloat(-1f, 1f, infiniteRepeatable(tween(2600, easing = EaseInOutSine), RepeatMode.Reverse), label = "sway")
    val day = Sky.day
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
        // leaves and drops past the window's glass (CatRoom.qml's Drifts), in the pane's own coordinates
        val pane = Rect(w * 0.2f, h * 0.13f, w * 0.8f, h * 0.43f)
        val bits = remember(drifting, w, h) { drifting.map { (kd, n) -> kd to List(n) { DriftBit(it, pane.width, pane.height) } } }
        LaunchedEffect(bits) {
            owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
                for ((kd, list) in bits) for (b in list) launch { b.drift(pane.width, pane.height, pane.height / (if (kd == "leaf") 9 else 14), if (kd == "leaf") 2 * k else 0f, Calm.on(ctx)) }
            }
        }
        var lamp by remember { mutableStateOf(true) } // the standing lamp (Lamp.qml); off after dark, the room goes dim
        var marks by remember { mutableFloatStateOf(0f) } // the post's claw marks, fading 0.1 every 15 s
        LaunchedEffect(marks > 0f) { while (marks > 0f) { delay(15_000); marks = (marks - 0.1f).coerceAtLeast(0f) } }
        // the room's own moves (ToyArt.js): the lamp's chain tugged (Lamp.qml), the post's pompom (Post.qml), the basket's hop (ToyBox.qml)
        var lampQ by remember { mutableStateOf<ToyPose?>(null) }
        var postQ by remember { mutableStateOf<ToyPose?>(null) }
        var basketQ by remember { mutableStateOf<ToyPose?>(null) }
        val moving = remember { HashMap<String, Job>() }
        fun roomMove(which: String, on: Boolean = true, set: (ToyPose?) -> Unit) { // none under Less motion, as the laptop's pace 0
            val j = js ?: return
            if (Calm.on(ctx)) return
            moving[which]?.cancel()
            moving[which] = scope.launch {
                val tr = ToyArts.room(j, which, on)
                PlaceSeen.played(which)
                animate(0f, (tr.size - 1).toFloat(), animationSpec = tween((tr.size - 1) * 1000 / 30, easing = LinearEasing)) { v, _ -> set(tr[v.toInt()]) }
                set(null)
            }
        }
        val lampRect = Rect(m, floorY + 6 - 62 * k, m + 16 * k, floorY + 6)
        val basketRect = Rect(m, ground + k - 15 * k, m + 26 * k, ground + k)
        val postRect = Rect(w - m - 14 * k, ground + k - 44 * k, w - m, ground + k)
        var catX by remember { mutableFloatStateOf((basketRect.right + postRect.left) / 2 - 15 * k) } // the cat's box's left edge; where a move ends is home
        var petting by remember { mutableStateOf(false) }
        var laser by remember { mutableStateOf<Offset?>(null) }
        val treatY = remember { Animatable(0f) }
        var treatX by remember { mutableStateOf<Float?>(null) } // a treat on the floor, until eaten
        var reaching by remember { mutableStateOf<Job?>(null) }
        // the cat's gift (CatPlace.qml's Gift, Parcel.qml): on the rug before the cat, 10 units square as on the laptop
        val lid = remember { Animatable(0f) } // 0..1, coming off as it is unwrapped
        val shown = remember { Animatable(0f) } // then 0..1: the box folds and what was in it stands there a moment
        LaunchedEffect(gift, CatJs.lost.intValue) { gift?.let { g -> CatJs.open(ctx)?.let { ToyArts.load(it, listOf(g.getString("art"))) } } }
        val giftDepth = (h - ground) * 0.16f
        val giftRect = Rect(w * 0.38f - 5 * k, ground + giftDepth - 10 * k, w * 0.38f + 5 * k, ground + giftDepth)
        val giftArt = remember(gift) { gift?.let { g -> runCatching { listOf("box", "lid").map { TinArt.image(ctx, "gift-${g.getString("c").drop(1)}-$it") } }.getOrNull() } }

        val club0 = remember(toyBox) { JSONObject(toyBox ?: "{}") }
        val owned = remember(club0) { club0.optJSONArray("toys")?.let { a -> List(a.length()) { a.getJSONObject(it) } } ?: emptyList() }
        var away by remember(club0) { mutableStateOf(club0.optBoolean("away")) }
        val toys = remember(club0, w, h) { owned.zip(TOY_SPOTS) { o, at -> Toy(o, at, k, w, ground, h - ground, away) }.sortedBy { it.depth } } // the nearest is drawn last
        val thread = remember { YarnThread() }
        val catD = remember { Animatable(0f) } // how far before its rug's line the cat stands

        suspend fun idle() = snapshotFlow { rig.busy }.first { !it }
        fun rehome() { if (rig.stay) { catX += rig["bx"] * k; rig.set("bx", 0, 0) } }
        // walks (at pace) until its mouth is at x, the thing's edge half from its centre, then does after(dir)
        suspend fun reach(x: Float, half: Float, pace: String, after: suspend (Int) -> String, hitAt: Long = -1, depth: Float = 0f, hit: () -> Unit = {}) {
            val j = js ?: return
            val left = x < catX + 15 * k
            val dir = if (left) -1 else 1
            var bx = if (left) (x + half * 0.6f - catX) / k - j.call("catMouth", 1).toFloat() else (x - half * 0.6f - catX) / k - j.call("catMouth", -1).toFloat()
            bx = if (depth > 4 * k) bx.coerceIn((m / 2 - catX) / k, (w - 31 * k - catX) / k) // before the basket and the post
                else bx.coerceIn((basketRect.right + k - catX) / k, (postRect.left - 31 * k - catX) / k) // between them, never in them
            rig.stay = true
            if (rig.eyes == "shut" || rig.eyes == "half") rig.set("eyes", "open", 0) // it wakes before it goes
            val gap = abs(bx - rig["bx"])
            val step = if (catD.value != depth) scope.launch { catD.animateTo(depth, tween(500)) } else null
            // a short way is a shuffle where it lies (a walk would turn it from the thing first); a longer one a walk
            if (gap > 4) { rig.play(JSONArray(j.call("catGo", rig["bx"].toDouble(), bx.toDouble(), pace))) { null }; idle(); rehome() }
            else if (gap >= 0.5f) { rig.play(JSONArray("""[{"d":160,"bx":$bx}]""")) { null }; idle(); rehome() }
            step?.join()
            val steps = JSONArray("""[{"d":120,"face":${-dir}}]""").also { s -> JSONArray(after(dir)).let { a -> for (i in 0 until a.length()) s.put(a.get(i)) } }
            rig.play(steps) { null }
            if (hitAt >= 0) scope.launch { delay(hitAt + 120); hit() }
            idle(); rehome()
            val back = (catX.coerceIn(m / 2, w - 31 * k) - catX) / k // a move that took it out of the room (the portal): it walks back in
            if (abs(back) > 1) { rig.play(JSONArray(j.call("catGo", 0.0, back.toDouble(), "trot"))) { null }; idle(); rehome() }
            rig.stay = false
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
        // its own move from the side the paw came (none under Less motion)
        fun knock(t: Toy, way: Int) { val j = js ?: return; if (!Calm.on(ctx)) t.job = scope.launch { t.knock(ToyArts.track(j, t.id, way)) } }
        fun poked(t: Toy) {
            count("toyPlays")
            val j = js ?: return
            var way = 1
            val steps: suspend (Int) -> String = { d -> way = d; j.call("placeToy", t.id, d) }
            if (t.id == "box") go { reach(t.x, 0f, "trot", steps, depth = (t.depth - k).coerceAtLeast(0f)) } // in it, and out again
            else go { reach(t.x, t.half, "trot", steps, 400, (t.depth - 1.5f * k).coerceAtLeast(0f)) { knock(t, way) } }
        }
        fun flung(t: Toy, vx: Float) {
            if (t.id == "yarn") thread.start(scope, t.x)
            val to = t.landing(vx); val lift = t.lift / k; val dx = (to - t.x) / k
            t.job = scope.launch {
                val flight = js?.takeIf { !Calm.on(ctx) }?.let { ToyArts.flight(it, t.id, t.units(k), lift, dx) }
                if (flight != null) { t.fling(to, flight, k) { if (t.id == "yarn") thread.to = it }; PlaceSeen.played("flight") }
                else { t.x = to; t.lift = 0f; if (t.id == "yarn") thread.to = to } // no sandbox, or Less motion: it is there at once
                count("flings")
                val j = js ?: return@launch
                var way = 1
                go { reach(t.x, t.half, "run", { d -> way = d; j.call("placeFling", t.id, d) }, 760, (t.depth - 1.5f * k).coerceAtLeast(0f)) { Sounds.play(ctx, "chirp"); knock(t, way) } }
            }
        }
        fun tidy() {
            away = !away
            val now = away
            toys.forEachIndexed { i, t -> t.job?.cancel(); t.job = scope.launch { t.put(now, i * 60L) } }
            roomMove("basket") { basketQ = it }
            Sync.edit(ctx) { j, doc, device -> j.call("toysTidy", doc, now, device, System.currentTimeMillis(), java.time.LocalDate.now().toString()) }
            val j = js ?: return
            go { reach(if (now) basketRect.center.x else w / 2, 13 * k, "trot", { j.call("placeTidy", now) }) }
        }

        // tapped: it trots over and noses it, the lid comes off, then it is taken (the phone never brings one itself)
        fun takeGift() = go {
            reach(giftRect.center.x, 5 * k, "trot", { """[{"d":200,"by":2,"hy":3,"eyes":"happy","h":300},{"d":200,"by":0,"hy":0}]""" }, 300, (giftDepth - 1.5f * k).coerceAtLeast(0f)) {
                if (gift != null && lid.value == 0f) scope.launch {
                    if (Calm.on(ctx)) { lid.snapTo(1f); shown.snapTo(0.2f) } else lid.animateTo(1f, tween(420))
                    shown.animateTo(1f, tween(1000, easing = LinearEasing))
                    Sync.edit(ctx) { j, doc, device -> j.call("placeGiftTake", doc, device, System.currentTimeMillis(), java.time.LocalDate.now().toString()) }
                    gift = null; lid.snapTo(0f); shown.snapTo(0f)
                }
            }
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
            count("lasers")
            var chased = -1000f
            if (laser != null && !petting) rig.set("eyes", "wide", 0) // the dot: eyes go round at once
            while (laser != null) {
                val at = laser!!
                val mouth = catX + rig["bx"] * k + (if (rig["face"] > 0) 5.5f else 24.5f) * k // M.mouthX
                val near = abs(at.x - mouth) < 4 * k
                if (!petting && rig.eyes != "wide") rig.set("eyes", "wide", 0) // each move's settle would shut them
                // the dot moved on, or a reach cut by a newer one left it short: it goes (again)
                if (!near && (abs(at.x - chased) > 25 || !rig.busy)) { chased = at.x; go { val j = js ?: return@go; reach(at.x, 0f, "run", { d -> j.call("placePounce", pounceBy(d), false) }) } }
                else if (near && !rig.busy) go { val j = js ?: return@go; reach(at.x, 0f, "run", { d -> j.call("placePounce", pounceBy(d), true) }, 200) { Sounds.play(ctx, "chirp") } }
                delay(300)
            }
        }
        // the engine taken before the walk: lost on the way, its call ends the walk quietly, where js would be null
        suspend fun eat(x: Float) { val j = js ?: return; reach(x, 3 * k, "run", { j.call("placeTreat") }, 320) { treatX = null } }
        fun giveTreat() {
            if (treatX != null || js == null) return
            count("treats")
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
        val catRect = { Rect(catX + rig["bx"] * k, ground - 15.5f * k + catD.value, catX + rig["bx"] * k + 30 * k, ground + 0.5f * k + catD.value) }

        Canvas(Modifier.fillMaxSize()
            // and the tests' proof it is drawn, and whether it is awake (its sandbox answering)
            .then(if (look0 != null) Modifier.semantics { contentDescription = if (js != null) "The cat on its rug" else "The cat asleep on its rug" } else Modifier)
            .pointerInput(js, toys, giftArt) {
            awaitEachGesture {
                val down = awaitFirstDown()
                val onCat = catRect().inflate(4 * k).contains(down.position)
                val toy = toys.lastOrNull { it.hit(down.position, 24.dp.toPx()) && (!onCat || it.depth >= catD.value) }
                if (toy != null) { // a tap plays with it, a drag carries it and lets it fly
                    toy.job?.cancel()
                    val held = Offset(toy.x - down.position.x, toy.lift + down.position.y)
                    var carried = false; var vx = 0f; var last = down
                    while (true) {
                        val c = awaitPointerEvent().changes.first()
                        val ms = c.uptimeMillis - last.uptimeMillis
                        if (!c.pressed) { if (ms > 100) vx = 0f; break }
                        if ((c.position - down.position).getDistance() > viewConfiguration.touchSlop) carried = true
                        if (ms > 0) vx = if (ms > 100) 0f else vx * 0.4f + (c.position.x - last.position.x) / ms * 0.6f
                        if (carried) { toy.x = toy.inside(c.position.x + held.x); toy.lift = (held.y - c.position.y).coerceAtLeast(0f); c.consume() }
                        last = c
                    }
                    if (carried) flung(toy, vx) else { toy.lift = 0f; poked(toy) }
                    return@awaitEachGesture
                }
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
                    up != null && j != null && giftArt != null && giftRect.inflate(2 * k).contains(down.position) -> takeGift()
                    up != null && j != null && lampRect.inflate(2 * k).contains(down.position) -> { lamp = !lamp; roomMove("lamp", lamp) { lampQ = it } }
                    up != null && j != null && postRect.inflate(2 * k).contains(down.position) -> go { // it sharpens its claws; the marks fade over minutes
                        reach(postRect.center.x, postRect.width / 2, "trot", { j.call("placeScratch") }, 500) { marks = 1f; roomMove("post") { postQ = it } }
                    }
                    up != null && j != null && toys.isNotEmpty() && basketRect.inflate(2 * k).contains(down.position) -> tidy()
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
            room(w, h, floorY, ground, kind, day, month, hour) {
                for ((kd, list) in bits) props[kd]?.let { l -> val s = (if (kd == "leaf") 2.5f else 1.36f) * k; list.forEach { b -> drawProp(l, pane.left + b.x, pane.top + b.y, b.r, s, 1f, 1f) } }
                PlaceSeen.drift = bits.filter { props[it.first] != null }.joinToString(" ") { "${it.first}:${it.second.size}" }
            }
            sway?.let { sw -> hung.forEach { garland(it, Rect(w * 0.2f, h * 0.13f, w * 0.8f, h * 0.43f), sw.value) } }
            if (flash > 0f) drawRect(Color.White, alpha = flash * 0.6f, size = Size(w, floorY))
            // the lamp (Lamp.qml): its glow after dark while on, its shade lit or not
            if (lamp && !day) ToyArts["roomGlow"]?.let { drawToy(it, lampRect.left, lampRect.top, k) }
            ToyArts["roomLamp"]?.let { drawToy(it, lampRect.left, lampRect.top, k, lampQ ?: ToyPose(parts = mapOf("lit" to ToyPose(o = if (lamp) 1f else 0f)))) }
            // the basket (ToyBox.qml): its back, the toys peeking out, its front, hopping as one about its foot
            val bq = basketQ
            withTransform({ translate(0f, (bq?.y ?: 0f) * k); scale(bq?.sx ?: 1f, bq?.sy ?: 1f, Offset(basketRect.center.x, basketRect.bottom)) }) {
                ToyArts["roomBasketBack"]?.let { drawToy(it, basketRect.left, basketRect.top, k) }
                peeking(if (toys.isNotEmpty() && toys.all { it.stow >= 1f }) owned else owned.drop(TOY_SPOTS.size), basketRect, k)
                ToyArts["roomBasket"]?.let { drawToy(it, basketRect.left, basketRect.top, k) }
            }
            ToyArts["roomPost"]?.let { drawToy(it, postRect.left, postRect.top, k, ToyPose(parts = (postQ?.parts ?: emptyMap()) + ("marks" to ToyPose(o = marks)))) }
            if (!day && !lamp) drawRect(Color(0xFF0C0806), alpha = 0.4f, size = Size(w, h)) // the lamp off after dark: the room goes dim
            // the treat on the floor, about a fish long
            val toy = { t: Toy -> if (t.id == "yarn") thread.draw(this, ground + t.depth); t.draw(this, basketRect, k) }
            // the gift: its box, and its lid flying off as Parcel.qml's
            val giftDrawn = { giftArt?.let { (box, top) ->
                val l = lid.value
                val part = { img: ImageBitmap, a: Float -> withTransform({ translate(giftRect.left, giftRect.top); scale(giftRect.width / img.width, giftRect.height / img.height, Offset.Zero) }) { drawImage(img, alpha = a) } }
                val fold = (shown.value / 0.2f).coerceAtMost(1f)
                scale(1f - fold, giftRect.bottomCenter) { part(box, 1f) }
                gift?.let { ToyArts[it.getString("art")] }?.let { a -> drawToy(a, giftRect.center.x, giftRect.bottom - 4.75f * k * fold, 0.95f * k * (fold + 0.25f * kotlin.math.sin(fold * Math.PI.toFloat())), alpha = ((1f - shown.value) / 0.15f).coerceAtMost(1f)) }
                translate(3 * k * l, -7 * k * l * (2 - l)) { rotate(38 * l, giftRect.center) { part(top, (3 * (1 - l)).coerceIn(0f, 1f)) } }
            } }
            if (giftDepth < catD.value) giftDrawn()
            toys.forEach { if (it.depth < catD.value) toy(it) }
            look0?.let { lk ->
                translate(catX, ground - 15.5f * k + catD.value) { scale(k, k, Offset.Zero) {
                    try { drawCat(rig, lk, p["shadow"], 0f, night) } catch (e: Exception) { android.util.Log.e("crema-cat", "place", e) }
                    drawProp(props[rig.p1], rig["p1x"], rig["p1y"], rig["p1r"], rig["p1s"], rig["p1f"], rig["p1o"])
                    drawProp(props[rig.p2], rig["p2x"], rig["p2y"], rig["p2r"], rig["p2s"], rig["p2f"], rig["p2o"])
                } }
            }
            if (giftDepth >= catD.value) giftDrawn()
            toys.forEach { if (it.depth >= catD.value) toy(it) }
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

        // the tests' and a screen reader's word for the gift on the rug
        // the semantics block runs again after the gift is taken (gift = null): it reads its own copy, not the state
        gift?.let { g -> if (giftArt != null) Spacer(Modifier.testTag("place-gift").semantics { contentDescription = g.getString("title") + if (lid.value > 0f) ", opening" else "" }) }

        // the signs, top left, on the look's glass: a treat, the club, and the way out
        // at a large font the signs go on to a second line rather than squeeze a word to a letter a line
        FlowRow(Modifier.safeDrawingPadding().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            val sign = @Composable { label: String, tag: String, icon: DrawScope.(Color) -> Unit, act: () -> Unit ->
                Row(Modifier.testTag(tag).background(p.glass, RoundedCornerShape((12 * look.world.round).dp))
                    .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.35f), RoundedCornerShape((12 * look.world.round).dp))
                    .clickable(onClick = act).padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    Canvas(Modifier.size(18.dp)) { icon(p.ink) }
                    Spacer(Modifier.width(8.dp))
                    Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 1, softWrap = false)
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
private fun DrawScope.room(w: Float, h: Float, floorY: Float, ground: Float, kind: String, day: Boolean, month: Int, hour: Float, glass: DrawScope.() -> Unit) {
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
        glass()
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

// what the place played, by name, and the bits drifting past its window (CatToysTest reads them): "lamp", "post", "basket", "flight"
internal object PlaceSeen {
    private val n = java.util.concurrent.ConcurrentHashMap<String, Int>()
    fun played(what: String) { n.merge(what, 1, Int::plus) }
    operator fun get(what: String) = n[what] ?: 0
    @Volatile var drift = "" // "leaf:7 drop:5", what is drawn
}

// what drifts past the window (CatRoom.qml): autumn leaves from September to November, drops down the glass while it rains
internal fun drifts(month: Int, kind: String): List<Pair<String, Int>> =
    listOfNotNull(("leaf" to 7).takeIf { month in 8..10 }, ("drop" to 5).takeIf { kind in listOf("drizzle", "rain", "storm") })

// one of them (Drift.qml): a short step every so often (700 ms, 130 more for each next one), down and a little aside,
// turned at random if it sways, and back at the top somewhere once it has left the glass; Less motion: each step at once
internal class DriftBit(private val i: Int, w: Float, h: Float) {
    var x by mutableFloatStateOf(i * 0.37f % 1 * w)
    var y by mutableFloatStateOf(i * 0.61f % 1 * h)
    var r by mutableFloatStateOf(0f)
    suspend fun drift(w: Float, h: Float, fall: Float, sway: Float, still: Boolean) {
        while (true) {
            delay(700L + i * 130)
            if (y > h + 10) { y = -10f; x = Random.nextFloat() * w; continue }
            val tx = x + (Random.nextFloat() * 2 - 1) * sway; val ty = y + fall * (0.7f + Random.nextFloat() * 0.6f); val tr = if (sway > 0) Random.nextFloat() * 90 - 45 else r
            if (still) { x = tx; y = ty; r = tr; continue }
            val fx = x; val fy = y; val fr = r
            animate(0f, 1f, animationSpec = tween(280, easing = EaseInOutSine)) { v, _ -> x = fx + (tx - fx) * v; y = fy + (ty - fy) * v; r = fr + (tr - fr) * v }
        }
    }
}

// the room's own pieces in ToyArt.js
private val ROOM = listOf("roomGlow", "roomLamp", "roomPost", "roomBasketBack", "roomBasket")
