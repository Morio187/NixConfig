package dev.crema.launcher

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.EaseOutBounce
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
    LaunchedEffect(skinId) {
        val j = CatJs.open(ctx) ?: return@LaunchedEffect
        val kept = ctx.getSharedPreferences("crema-cat", android.content.Context.MODE_PRIVATE)
        rig.init(kept.getString("rest", null) ?: j.call("catRest"))
        look0 = JSONObject(j.call("catLook", skinId, false))
        treatKind = j.call("treatOf", skinId).trim('"')
        js = j
    }
    LaunchedEffect(js, rig.p1, rig.p2, treatKind) {
        val j = js ?: return@LaunchedEffect
        for (k in listOf(rig.p1, rig.p2, treatKind)) if (k.isNotEmpty() && k !in props) props[k] = JSONArray(j.call("catProp", k))
    }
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
                if (!rig.busy) rig.play(JSONArray("""[{"d":70,"sx":1.04},{"d":70,"sx":0.98},{"d":70,"sx":1.03},{"d":70,"sx":1}]""")) { null }
            }
        }
    }
    LaunchedEffect(Unit) { while (true) { delay(60_000); hour = Calendar.getInstance().let { it.get(Calendar.HOUR_OF_DAY) + it.get(Calendar.MINUTE) / 60f } } }

    BoxWithConstraints(Modifier.fillMaxSize().testTag("cat-place")) {
        val dens = LocalDensity.current
        val w = with(dens) { maxWidth.toPx() }
        val h = with(dens) { maxHeight.toPx() }
        val k = w / 70f
        val floorY = h * 0.74f
        val ground = floorY + (h - floorY) * 0.45f
        var catX by remember { mutableFloatStateOf(w / 2 - 15 * k) } // the cat's box's left edge; where a move ends is home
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
            bx = bx.coerceIn(-catX / k, (w - 30 * k - catX) / k)
            rig.stay = true
            if (abs(bx - rig["bx"]) >= 1) { rig.play(JSONArray(j.call("catGo", rig["bx"].toDouble(), bx.toDouble(), pace))) { null }; idle(); rehome() }
            val steps = JSONArray("""[{"d":120,"face":${-dir}}]""").also { s -> JSONArray(after(dir)).let { a -> for (i in 0 until a.length()) s.put(a.get(i)) } }
            rig.play(steps) { null }
            if (hitAt >= 0) scope.launch { delay(hitAt + 120); hit() }
            idle(); rehome(); rig.stay = false
        }
        fun go(block: suspend () -> Unit) { reaching?.cancel(); reaching = scope.launch { block() } }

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
                        JSONArray(recent).toString(), lk.optJSONArray("moves")?.toString() ?: "[]", (catX / k - 2).toInt().coerceAtLeast(0)))
                    recent.add(pick.getString("n")); if (recent.size > 15) recent.removeAt(0)
                    rig.stay = false
                    rig.play(pick.getJSONArray("s")) { JSONArray(j.call("catGo", rig["bx"].toDouble(), 0, "trot")) }
                }
            }
        }
        // the laser: while it shows, the cat runs where it is and pounces when it gets there
        LaunchedEffect(laser != null) {
            var chased = -1000f
            while (laser != null) {
                val at = laser!!
                val mouth = catX + rig["bx"] * k + (if (rig["face"] > 0) 3.5f else 26.5f) * k
                val near = abs(at.x - mouth) < 4 * k
                if (!near && abs(at.x - chased) > 25) { chased = at.x; go { reach(at.x, 0f, "run", { d -> js!!.call("placePounce", d, false) }) } }
                else if (near && !rig.busy) go { reach(at.x, 0f, "run", { d -> js!!.call("placePounce", d, true) }) }
                delay(300)
            }
        }
        fun giveTreat() {
            if (treatX != null || js == null) return
            val x = w * (0.15f + Math.random().toFloat() * 0.7f)
            treatX = x
            go {
                treatY.snapTo(-h * 0.3f); treatY.animateTo(0f, tween(280, easing = EaseOutBounce))
                reach(x, 3 * k, "run", { js!!.call("placeTreat") }, 320) { treatX = null }
            }
        }
        val catRect = { Rect(catX + rig["bx"] * k, ground - 15.5f * k, catX + rig["bx"] * k + 30 * k, ground + 0.5f * k) }

        Canvas(Modifier.fillMaxSize().pointerInput(js, w, h) {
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
            room(w, h, floorY, kind, day, month, hour)
            if (flash > 0f) drawRect(Color.White, alpha = flash * 0.6f, size = Size(w, floorY))
            // the treat on the floor, about a fish long
            treatX?.let { x -> props[treatKind]?.let { l ->
                val s = (if (treatKind == "lollipop") 2f else 3f) * k
                translate(x, ground - 1.5f * k + treatY.value) { rotate(if (treatKind == "lollipop") -100f else 0f, Offset.Zero) { scale(s, s, Offset.Zero) { drawProp(l, 0f, 0f, 0f, 1f, 1f, 1f) } } }
            } }
            look0?.let { lk ->
                translate(catX, ground - 15.5f * k) { scale(k, k, Offset.Zero) {
                    try { drawCat(rig, lk, p["shadow"], 0f) } catch (e: Exception) { android.util.Log.e("crema-cat", "place", e) }
                    drawProp(props[rig.p1], rig["p1x"], rig["p1y"], rig["p1r"], rig["p1s"], rig["p1f"], rig["p1o"])
                    drawProp(props[rig.p2], rig["p2x"], rig["p2y"], rig["p2r"], rig["p2s"], rig["p2f"], rig["p2o"])
                } }
            }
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
            sign("Treat", "place-treat", { c -> treatLayers?.let { l -> val s = size.width / 5.6f; translate(size.width * 0.48f, size.height * 0.5f) { scale(s, s, Offset.Zero) { drawProp(l, 0f, 0f, 0f, 1f, 1f, 1f) } } } }) { giveTreat() }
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
private fun DrawScope.room(w: Float, h: Float, floorY: Float, kind: String, day: Boolean, month: Int, hour: Float) {
    fun c(hex: Long) = Color(hex)
    val grey = kind in listOf("cloudy", "fog", "drizzle", "rain", "snow", "storm")
    val wet = kind in listOf("drizzle", "rain", "storm")
    val wall = if (day) c(0xFFE9D9C0) else c(0xFF3B2A20)
    val wood = if (day) c(0xFF9A6433) else c(0xFF5C3A20)
    val woodDark = if (day) c(0xFF7A4A24) else c(0xFF3E2715)
    drawRect(wall, size = Size(w, floorY))
    val wains = h * 0.11f
    drawRect(woodDark, Offset(0f, floorY - wains), Size(w, wains), alpha = 0.55f)
    // the window: most of the wall's width, from under the signs to above the wainscot
    val px = w * 0.14f; val py = h * 0.17f; val pw = w * 0.72f; val ph = floorY - wains - py - 30f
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
    val hw = h * 0.03f; val hh = h * 0.035f; val hx = w * 0.07f
    drawPath(Path().apply { moveTo(hx - hw / 2, floorY + 2); lineTo(hx - hw / 2, floorY + 2 - hh + hw / 2)
        arcTo(Rect(hx - hw / 2, floorY + 2 - hh, hx + hw / 2, floorY + 2 - hh + hw), 180f, 180f, false); lineTo(hx + hw / 2, floorY + 2); close() }, c(0xFF1E140E))
    // the sun through the window, sliding right to left with the day
    if (day && kind in listOf("clear", "partly")) {
        val sx = px + pw * (0.85f - 0.7f * ((hour - 7) / 12).coerceIn(0f, 1f)); val sw = pw * 0.32f
        val top = floorY + 4; val low = floorY + (h - floorY) * 0.75f
        drawPath(Path().apply { moveTo(sx - sw / 2, top); lineTo(sx + sw / 2, top); lineTo(sx + sw * 0.7f, low); lineTo(sx - sw * 0.7f, low); close() }, c(0xFFFFF3C8), alpha = 0.3f)
    }
    // the rug: winter berry, spring sage, summer sea, autumn pumpkin
    val rug = when { month == 11 || month < 2 -> c(0xFF9E2F36) to c(0xFFF1E6D4); month < 5 -> c(0xFF7D9A6A) to c(0xFFEFE2B8)
        month < 8 -> c(0xFF4F86A8) to c(0xFFF3DCB4); else -> c(0xFFC0652B) to c(0xFFE8C890) }
    val rx = w * 0.12f; val ry = floorY + (h - floorY) * 0.22f; val rw = w * 0.76f; val rh = (h - floorY) * 0.5f
    drawRoundRect(rug.first, Offset(rx, ry), Size(rw, rh), CornerRadius(rh / 2), alpha = 0.8f)
    drawRoundRect(rug.second, Offset(rx + 3 * density, ry + 3 * density), Size(rw - 6 * density, rh - 6 * density), CornerRadius(rh / 2), style = Stroke(6 * density), alpha = 0.8f)
}
