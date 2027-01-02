package dev.crema.launcher

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.math.sign

// A visitor by the dock (Visitor.qml): now and then (every 10–25 min) one of fifteen (Club.js visitors, cat-bridge.js
// dockVisitor) comes along the dock from its left end, each in its gait: a bird hops, a mouse scurries, a snail crawls,
// a ghost floats. A tap says hello (cat-bridge.js dockVisit, as Club.qml visit: beans, XP and a happier cat); left
// alone it goes after 25 s. When it stops, the dock cat says hello if it is free and the visitor leaves a tip (Cat,
// dockTip). The owl comes only from 1 to 4 am; one in twenty is the courier, a bird with an envelope, who leaves a café
// tin. In the dock cat's units from its 0; the dock cat sets from and to. Only while home shows.
class Visit {
    var kind by mutableStateOf("")
    var rare = false
    var face = -1 // 1 drawn facing right, -1 left, 0 the same both ways
    var move = "hop"
    var gait = JSONObject() // Club.js gaits: step (bar px each 300 ms), up (its bob), still (moves while it waits)
    val x = Animatable(0f) // its left edge
    var goal by mutableFloatStateOf(0f)
    var phase by mutableStateOf("") // in, stay, out
    var bob by mutableIntStateOf(0)
    var from = -60f // where it comes in, the dock's left end
    var to = -20f // the furthest it comes, short of what lies left of the cat
    var arrived by mutableIntStateOf(0) // stops so far: the cat greets on each
    var tip = 0 // the beans of the last tip
    var tips by mutableIntStateOf(0)
    fun leave() { goal = from - W; phase = "out" }
}

// test hooks, as the laptop's CREMA_VISIT: ms between visitors (0: 10–25 min), and how many came, were greeted by the cat and by a tap
internal object CatVisits { @Volatile var every = 0L; @Volatile var came = 0; @Volatile var greeted = 0; @Volatile var hellos = 0 }

private const val BAR = 1.75f // bar px a cat unit, the bar's cat's k
private const val S = 2.2f / BAR // the visitor's prop unit in cat units (Visitor.qml s)
private const val W = 7 * S
private const val H = 4 * S
private const val FOOT = 16 - 1 / BAR // the line the bar furniture stands on (drawShelf)

@Composable
fun Visitor(v: Visit, catWidth: Dp, tipColor: Color, modifier: Modifier = Modifier, enabled: Boolean = true) {
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()
    val props = remember { mutableStateMapOf<String, JSONArray>() } // what has no full drawing (CatMoves.js propLayers)
    val heart = remember { Animatable(-1f) } // ms into the hello's heart
    val tipT = remember { Animatable(-1f) } // ms into the tip's rise
    LaunchedEffect(enabled) {
        if (!enabled) return@LaunchedEffect
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            val j = CatJs.awaitOpen(ctx) ?: return@repeatOnLifecycle
            try { while (true) {
                delay(CatVisits.every.takeIf { it > 0 } ?: (600_000 + Math.random() * 900_000).toLong())
                val o = JSONObject(j.call("dockVisitor", Calendar.getInstance().get(Calendar.HOUR_OF_DAY)))
                val kind = o.getString("kind")
                ToyArts.load(j, listOf(kind, "envelope"))
                for (k in listOf(kind, "heart", "bean")) if (k !in props) props[k] = JSONArray(j.call("catProp", k))
                v.rare = o.getBoolean("rare"); v.face = o.getInt("face"); v.move = o.getString("move"); v.gait = o.getJSONObject("gait")
                v.x.snapTo(v.from)
                v.goal = v.from + (v.to - v.from) * (0.4f + Math.random().toFloat() * 0.6f)
                v.kind = kind; v.phase = "in"; CatVisits.came++
                if (walk(v) { v.phase == "in" }) {
                    v.phase = "stay"; v.arrived++
                    val until = android.os.SystemClock.uptimeMillis() + 25_000
                    while (v.phase == "stay" && android.os.SystemClock.uptimeMillis() < until) { delay(280); if (v.gait.optBoolean("still")) v.bob = 1 - v.bob }
                }
                if (v.phase != "out") v.leave()
                walk(v) { true }
                v.phase = ""; delay(280); v.kind = ""
            } } finally { v.phase = ""; v.kind = "" } // home hidden: it is gone
        }
    }
    LaunchedEffect(v.tips) { if (v.tips > 0) { tipT.snapTo(0f); tipT.animateTo(2000f, tween(2000, easing = LinearEasing)); tipT.snapTo(-1f) } }
    val shown by animateFloatAsState(if (v.phase == "in" || v.phase == "stay") 1f else 0f, tween(280), label = "visitor")
    val up = v.gait.optDouble("up", 0.0).toFloat()
    val bodyY by animateFloatAsState(H - (1.2f * 2.2f + (if (v.gait.optBoolean("still")) 1f else 0f) + up * v.bob) / BAR, tween(120), label = "visitor-y")
    val turn by animateFloatAsState(if (v.move == "waddle") (if (v.bob == 1) 6f else -6f) else 0f, tween(120), label = "visitor-turn")
    if (v.kind.isEmpty()) return
    val tipPaint = remember { android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { isFakeBoldText = true } }
    val tipSize = with(androidx.compose.ui.platform.LocalDensity.current) { 12.sp.toPx() }
    Canvas(modifier.size(catWidth * (W / 30f), catWidth * (H / 30f))
        .offset { val k = catWidth.toPx() / 30f; IntOffset(((v.x.value - 30 + W) * k).roundToInt(), ((FOOT - H) * k).roundToInt()) }
        .testTag("visitor")
        .pointerInput(v) {
            detectTapGestures {
                if (v.phase != "in" && v.phase != "stay") return@detectTapGestures
                val kind = v.kind; val rare = v.rare; val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
                Sync.edit(ctx) { j, doc, device -> j.call("dockVisit", doc, kind, rare, device, System.currentTimeMillis(), java.time.LocalDate.now().toString(), hour) }
                CatVisits.hellos++
                scope.launch { heart.snapTo(0f); heart.animateTo(520f, tween(520, easing = LinearEasing)); heart.snapTo(-1f) }
                v.leave()
            }
        }) {
        val k = size.width / W
        scale(k, k, pivot = Offset.Zero) {
            val dir = (if (v.goal >= v.x.value) 1 else -1) * (if (v.face == 1) 1 else -1)
            val fold = if (v.bob == 1 && v.move == "flutter") 0.5f else 1f // wings fold by halves
            val q = if (v.bob == 1 && v.move == "squish") 0.8f else 1f
            translate(W / 2, bodyY) { rotate(turn, Offset.Zero) { scale(dir * S * fold, S * q, Offset.Zero) {
                drawKind(v.kind, props, shown)
                if (v.rare) translate(-3f, -0.6f) { scale(0.45f, 0.45f, Offset.Zero) { drawKind("envelope", props, shown) } }
            } } }
            // the hello: a heart fades in, rises from 2 to -6 bar px, and fades
            val h = heart.value
            if (h >= 0) drawProp(props["heart"], W / 2, (if (h < 120) 2f else if (h < 400) 2 - 8 * (h - 120) / 280 else -6f) / BAR, 0f, S * 0.8f, 1f,
                if (h < 120) h / 120 else if (h < 400) 1f else 1 - (h - 400) / 120)
            // the tip: after 700 ms a bean and its count rise from where it waits, hold, and fade
            val t = tipT.value - 700
            if (t >= 0) {
                val a = if (t < 120) t / 120 else if (t < 1180) 1f else 1 - (t - 1180) / 120
                val y = -4 * minOf(1f, t / 280) / BAR
                drawProp(props["bean"], W / 2, y, 0f, S * 0.8f, 1f, a)
                drawIntoCanvas { c ->
                    tipPaint.color = tipColor.copy(alpha = a.coerceIn(0f, 1f) * tipColor.alpha).toArgb(); tipPaint.textSize = tipSize / k
                    c.nativeCanvas.drawText("+${v.tip}", W / 2 + 6 / BAR, y + tipPaint.textSize * 0.35f, tipPaint)
                }
            }
        }
    }
}

// its own full drawing (ToyArt.js) where there is one, else the plain prop, centred on 0, 0
private fun DrawScope.drawKind(kind: String, props: Map<String, JSONArray>, alpha: Float) {
    ToyArts[kind]?.let { drawToy(it, 0f, 0f, 1f, alpha = alpha) } ?: drawProp(props[kind], 0f, 0f, 0f, 1f, 1f, alpha)
}

// a hop, a scurry, a flap or a crawl every 300 ms until it is at its goal: true there, false once go() turns false
private suspend fun CoroutineScope.walk(v: Visit, go: () -> Boolean): Boolean {
    val step = v.gait.optDouble("step", 7.0).toFloat() / BAR
    while (true) {
        delay(300)
        if (!go()) return false
        v.bob = 1 - v.bob
        val d = v.goal - v.x.targetValue
        val to = if (abs(d) <= step) v.goal else v.x.targetValue + sign(d) * step
        launch { v.x.animateTo(to, tween(280, easing = LinearEasing)) }
        if (to == v.goal) return true
    }
}
