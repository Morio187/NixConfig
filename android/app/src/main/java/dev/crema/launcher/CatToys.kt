package dev.crema.launcher

import androidx.compose.animation.core.EaseInOutSine
import androidx.compose.animation.core.EaseOutBounce
import androidx.compose.animation.core.EaseOutQuad
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.tween
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONObject
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

// The club's toys in the cat's place (Piece.qml, ToyBox.qml, Thread.qml). The phone's floor has room for seven;
// the others stay in the basket and peek over its rim.

// share of the width, share of the floor before the cat's rug, lean
internal val TOY_SPOTS = listOf(
    Triple(0.14f, 0.30f, -8f), Triple(0.86f, 0.28f, 14f), Triple(0.32f, 0.50f, 6f), Triple(0.66f, 0.46f, -10f),
    Triple(0.50f, 0.72f, 8f), Triple(0.17f, 0.76f, -5f), Triple(0.84f, 0.74f, -12f),
)

internal class Toy(o: JSONObject, spot: Triple<Float, Float, Float>, k: Float, private val w: Float, private val ground: Float, floor: Float, away: Boolean) {
    val id: String = o.getString("id")
    val name: String = o.getString("name")
    private val scale: Float
    val half: Float // of its width, on the screen
    private val low: Float // from its middle down to the floor
    val depth = spot.second * floor // how far before the rug's line it stands
    private val lean = spot.third
    init {
        val s = o.getDouble("s").toFloat(); val wide = o.getDouble("w").toFloat()
        scale = s * k * min(1f, (if (id == "box") 13f else 9f) / (wide * s)) // the laptop's sizes, the widest ones made to fit
        half = wide * scale; low = o.getDouble("b").toFloat() * scale
    }
    var x by mutableFloatStateOf(inside(spot.first * w))
    var lift by mutableFloatStateOf(0f)
    private var turn by mutableFloatStateOf(lean)
    private var pose by mutableStateOf<ToyPose?>(null) // its own move after a knock (ToyArt.js pose)
    var stow by mutableFloatStateOf(if (away) 1f else 0f) // 0 on the floor, 1 in the basket
    var job: Job? = null

    fun inside(to: Float) = to.coerceIn(half, max(half, w - half))
    private val y get() = ground + depth - low - lift

    fun hit(at: Offset, least: Float) = stow == 0f && abs(at.x - x) <= max(half, least) && at.y >= y - maxOf(low, half, least) && at.y <= y + max(low, least)

    // let go of: it rolls on with the hand's speed (px per ms) and drops to the floor
    suspend fun fling(vx: Float, rolled: (Float) -> Unit) = coroutineScope {
        val from = x; val to = inside(x + vx * 280); val turned = turn
        launch { animate(lift, 0f, animationSpec = tween(600, easing = EaseOutBounce)) { v, _ -> lift = v } }
        animate(0f, 1f, animationSpec = tween(600, easing = EaseOutQuad)) { v, _ -> x = from + (to - from) * v; turn = turned + (x - from) / half * 40; rolled(x) }
    }
    // knocked: its own move (cat-bridge.js toyTrack, a pose every 1/30 s), then at rest
    suspend fun knock(track: List<ToyPose?>) {
        try { animate(0f, track.size.toFloat(), animationSpec = tween(track.size * 1000 / 30, easing = LinearEasing)) { v, _ -> pose = track.getOrNull(v.toInt()) } }
        finally { pose = null }
    }
    suspend fun put(away: Boolean, wait: Long) {
        delay(wait)
        if (!away) { lift = 0f; turn = lean }
        animate(stow, if (away) 1f else 0f, animationSpec = tween(420, easing = EaseInOutSine)) { v, _ -> stow = v }
    }

    fun draw(on: DrawScope, basket: Rect, k: Float) {
        if (stow >= 1f) return
        val at = Offset(x + (basket.center.x - x) * stow, y + (basket.top + 4 * k - y) * stow - sin(PI.toFloat() * stow) * 30 * k)
        ToyArts[id]?.let { on.drawToy(it, at.x, at.y, scale * (1 - 0.6f * stow), pose, 1 - stow * stow, turn) }
    }
}

// up to three of the basket's toys, over its rim: drawn between the basket's back and its front (ToyBox.qml)
internal fun DrawScope.peeking(toys: List<JSONObject>, basket: Rect, k: Float) = toys.take(3).forEachIndexed { i, o ->
    val a = ToyArts[o.getString("id")] ?: return@forEachIndexed
    drawToy(a, basket.left + (6.5f + i * 6.5f) * k, basket.top + 1.5f * k, 3.5f * k / max(o.getDouble("w").toFloat(), 1.5f), turn = listOf(-14f, 8f, -4f)[i])
}

// the yarn's thread, lying where the ball rolled
internal class YarnThread {
    var from by mutableFloatStateOf(0f)
    var to by mutableFloatStateOf(0f)
    var alpha by mutableFloatStateOf(0f)
    private var job: Job? = null
    fun start(scope: CoroutineScope, x: Float) {
        job?.cancel(); from = x; to = x; alpha = 0.9f
        job = scope.launch { delay(8_000); animate(alpha, 0f, animationSpec = tween(600)) { v, _ -> alpha = v } }
    }
    fun draw(on: DrawScope, y: Float) = with(on) {
        if (alpha <= 0f || abs(to - from) < 1f) return
        val n = max(1, (abs(to - from) / 40.dp.toPx()).roundToInt()); val step = (to - from) / n
        val line = Path().apply {
            moveTo(from, y)
            for (i in 1..n) quadraticTo(from + (i - 0.5f) * step, y + (if (i % 2 == 1) -8 else 8).dp.toPx(), from + i * step, y)
        }
        drawPath(line, Color(0xFFD0574B), alpha, Stroke(2.dp.toPx(), cap = StrokeCap.Round))
    }
}
