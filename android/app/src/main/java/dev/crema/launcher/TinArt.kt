package dev.crema.launcher

import android.content.Context
import android.graphics.BitmapFactory
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

// the shell's drawn tins, seals, sparks and medals (crema/components/TinArt.js), exported by tools/export.js
object TinArt {
    private val kept = ConcurrentHashMap<String, ImageBitmap>()
    @Volatile private var shapes: JSONObject? = null
    fun image(ctx: Context, name: String): ImageBitmap =
        kept.getOrPut(name) { ctx.assets.open("tins/$name.webp").use { BitmapFactory.decodeStream(it) }.asImageBitmap() }
    private fun all(ctx: Context) = shapes ?: JSONObject(ctx.assets.open("tins/tins.json").bufferedReader().use { it.readText() }).also { shapes = it }
    // a kind this build does not know yet is drawn as the café tin, as on the laptop
    fun kind(ctx: Context, id: String) = if (all(ctx).has(id)) id else "main"
    fun shape(ctx: Context, kind: String): JSONObject = all(ctx).getJSONObject(kind)
    fun grade(xp: Long) = when { xp >= 400 -> 4; xp >= 200 -> 3; xp >= 100 -> 2; xp >= 50 -> 1; else -> 0 }
}

@Composable
fun TinPicture(id: String, modifier: Modifier = Modifier) {
    val ctx = LocalContext.current
    Drawn("tin-" + remember(id) { TinArt.kind(ctx, id) }, modifier)
}

@Composable
fun Drawn(name: String, modifier: Modifier = Modifier) {
    val ctx = LocalContext.current
    Image(remember(name) { TinArt.image(ctx, name) }, null, modifier)
}

// Qt.lighter(c, f)
private fun lighter(c: Color, f: Float): Color {
    val hsv = FloatArray(3)
    android.graphics.Color.RGBToHSV((c.red * 255).toInt(), (c.green * 255).toInt(), (c.blue * 255).toInt(), hsv)
    hsv[2] = min(1f, hsv[2] * f)
    return Color(android.graphics.Color.HSVToColor(hsv))
}

private fun DrawScope.picture(img: ImageBitmap, x: Float, y: Float, w: Float, h: Float, alpha: Float = 1f) =
    withTransform({ translate(x, y); scale(w / img.width, h / img.height, Offset.Zero) }) { drawImage(img, alpha = alpha.coerceIn(0f, 1f)) }

// when the lid flies off, in ms, and how long the tin has something to show
fun popAt(rank: Int) = 800f + 70f * max(0, rank - 2)
const val POP_LEFT = 1200f

// a tin that lands, rattles and pops, as TinPop.qml: everything follows the one clock t
@Composable
fun TinPop(id: String, rank: Int, modifier: Modifier, clock: () -> Float) {
    val ctx = LocalContext.current
    val kind = remember(id) { TinArt.kind(ctx, id) }
    val (back, body, lid) = remember(kind) { listOf("back", "body", "lid").map { TinArt.image(ctx, "tin-$kind-$it") } }
    val bean = remember { TinArt.image(ctx, "spark-common") }
    val shape = remember(kind) { TinArt.shape(ctx, kind) }
    Canvas(modifier) {
        val rim = shape.getJSONObject("rim"); val rx = rim.getDouble("rx").toFloat(); val ry = rim.getDouble("ry").toFloat(); val rimY = rim.getDouble("y").toFloat()
        val t = clock(); val w = size.width; val k = w / 120f; val h = 140 * k
        val land = 240f; val pop = popAt(rank); val v = t - pop; val open = v >= 0
        val fall = min(1f, t / land)
        val u = t - land
        val landed = if (u < 0) 0f else 0.2f * exp(-u / 80) * cos(u / 42)
        val squash = when {
            t < land -> -0.07f * fall
            open -> 0.17f * exp(-v / 120) * cos(v / 44)
            else -> max(0f, 1 + v / 130).let { landed + 0.17f * it * (2 - it) }
        }
        val from = land + 200; val to = pop - 130
        val rattle = if (t > from && t < to) (t - from) / (to - from) else 0f
        val shake = sin(t / 17) * rattle
        val drop = shape.getDouble("drop").toFloat() * k
        var lx = 0f; var ly: Float; var turn: Float
        if (!open) {
            val s = u / 150
            ly = (if (s > 0 && s < 1) -26 * s * (1 - s) else 0f) * k - abs(sin(t / 29)) * rattle * (2 + rank * 0.7f) * k
            turn = -shake * (1 + rank * 0.3f)
        } else {
            val peak = 230f; val up = 104 * k; val g = up / (peak * peak); val down = peak + sqrt((up + drop) / g)
            if (v < down) { lx = 104 * k * v / down; ly = g * (v - peak) * (v - peak) - up; turn = 360 * (v / down).pow(1.5f) }
            else {
                val b = v - down; val hop = 190f
                lx = (104 + 6 * min(1f, b / hop)) * k
                ly = drop + if (b < hop) -48 * k * (b / hop) * (1 - b / hop) else 0f
                turn = 9 * exp(-b / 110) * sin(b / 38)
            }
        }
        withTransform({ translate(w / 2, 135 * k); scale((0.5f + 0.5f * fall) * (1 + squash * 0.7f), (0.5f + 0.5f * fall) * 16 / 132f, Offset.Zero) }) {
            val r = 0.55f * w
            drawCircle(Brush.radialGradient(0f to Color(0xB0140A06), 0.6f to Color(0x50140A06), 1f to Color(0x00140A06), center = Offset.Zero, radius = r), r, Offset.Zero, alpha = 0.45f * fall * fall)
        }
        val foot = Offset(w / 2, 135 * k); val seen = min(1f, t / 60)
        withTransform({
            translate(0f, -(1 - fall * fall) * 210 * k)
            rotate(shake * (1.4f + rank * 0.5f), foot)
            scale(1 + squash * 0.7f, 1 - squash, foot)
        }) {
            picture(back, 0f, 0f, w, h, seen)
            if (open) {
                // the light out of the mouth
                val top = (rimY - 96) * k; val foot2 = (rimY + 6) * k; val half = (rx - 3) * k
                val beam = Path().apply {
                    moveTo(w / 2 - half, rimY * k)
                    quadraticTo(w / 2, (rimY + 2 * (ry - 2)) * k, w / 2 + half, rimY * k)
                    lineTo(w / 2 + half * 1.5f, top); lineTo(w / 2 - half * 1.5f, top); this.close()
                }
                val light = Color(0xFFFFDF9A)
                drawPath(beam, Brush.verticalGradient(0f to light.copy(alpha = 0.95f), 0.35f to light.copy(alpha = 0.34f), 1f to light.copy(alpha = 0f), startY = foot2, endY = top),
                    alpha = min(1f, v / 90) * (0.62f + 0.38f * exp(-v / 260)))
            }
            picture(body, 0f, 0f, w, h, seen)
            if (!open) translate(lx, ly) { rotate(turn, Offset(w / 2, 121 * k - drop)) { picture(lid, 0f, 0f, w, h, seen) } }
        }
        if (open) {
            for (i in 0 until 7) {
                val b = v - i * 14; if (b <= 0 || b >= 720) continue
                val odd = i % 2 == 1; val side = (if (odd) -1 else 1) * (22 + 9 * i); val s = 17 * k
                val x = w / 2 + side * k * b / 420; val y = rimY * k + k * (0.00125f * b * b - (0.62f + (3 * i % 5) * 0.05f) * b)
                rotate((if (odd) -0.7f else 0.8f) * b + 50 * i, Offset(x, y)) { picture(bean, x - s / 2, y - s / 2, s, s, (720 - b) / 160) }
            }
            translate(lx, ly) { rotate(turn, Offset(w / 2, 121 * k - drop)) { picture(lid, 0f, 0f, w, h) } }
        }
    }
}

// the burst behind a skin just drawn, by its tier, as TierBurst.qml. It fades out into `card` below, where the words are
@Composable
fun TierBurst(tier: String, c: Color, rank: Int, card: Color, still: Boolean, modifier: Modifier) {
    val ctx = LocalContext.current
    val big = if (tier == "unique") 4 else rank.coerceIn(0, 6)
    val spark = remember(tier) { TinArt.image(ctx, "spark-$tier") }
    val clock = remember { Animatable(if (still) 2200f else 0f) }
    LaunchedEffect(Unit) { clock.animateTo(2200f, tween(2200, easing = LinearEasing)) }
    val bright = remember(c) { lighter(c, 1.25f) }; val ringC = remember(c) { lighter(c, 1.2f) }
    val n = if (big >= 4) 16 else 12
    val wedges = remember(n) { Path().apply { // of radius 1
        for (i in 0 until n) {
            val a = (i * 2 * PI / n).toFloat(); val half = if (i % 2 == 1) 0.05f else 0.095f; val l = if (i % 2 == 1) 0.8f else 1f
            moveTo(0f, 0f); lineTo(cos(a - half) * l, sin(a - half) * l); lineTo(cos(a + half) * l, sin(a + half) * l); this.close()
        }
    } }
    Canvas(modifier) {
        val t = clock.value; val d = density; val spread = (104 + 13 * big) * d
        val open = 1 - (1 - min(1f, t / 420)).pow(3)
        translate(center.x, center.y) {
            if (open > 0) drawCircle(Brush.radialGradient(0f to c.copy(alpha = 0.75f), 0.45f to c.copy(alpha = 0.4f), 1f to c.copy(alpha = 0f), center = Offset.Zero, radius = spread * open),
                spread * open, Offset.Zero, alpha = 0.4f + 0.07f * big)
            for (i in 0 until (if (big >= 6) 2 else if (big >= 3) 1 else 0)) {
                val r = spread * (if (i == 1) 1.05f else 1.3f) * open; val hue = if (i == 1) Color(0xFF27D3E0) else bright
                if (r > 0) withTransform({ rotate((if (i == 1) -1 else 1) * (60 * (1 - exp(-t / 700)) + 13 * i), Offset.Zero); scale(r, r, Offset.Zero) }) {
                    drawPath(wedges, Brush.radialGradient(0f to hue.copy(alpha = 0.75f), 0.55f to hue.copy(alpha = 0.42f), 1f to hue.copy(alpha = 0f), center = Offset.Zero, radius = 1f), alpha = 0.9f)
                }
            }
            if (!still) {
                for (i in 0 until (if (big >= 5) 2 else if (big >= 2) 1 else 0)) {
                    val p = ((t - 170 * i) / 560).coerceIn(0f, 1f); if (p <= 0f || p >= 1f) continue
                    val e = 1 - (1 - p).pow(3)
                    drawCircle(ringC, spread * (0.25f + 1.05f * e), Offset.Zero, alpha = 1 - p, style = Stroke((1 + 7 * (1 - e)) * d))
                }
                for (i in 0 until intArrayOf(6, 9, 12, 16, 24, 28, 36)[big]) {
                    val u = t / (900 + 110 * big + (53 * i % 7) * 40); if (u <= 0 || u >= 1) continue
                    val a = i * 2.39996f; val e = 1 - (1 - u).pow(3); val reach = spread * (0.62f + (37 * i % 11) / 17f)
                    val x = cos(a) * reach * e; val y = sin(a) * reach * e + (-26 * e + 48 * u * u) * d
                    val s = (13 + (7 * i % 5) * 2.4f) * d * min(1f, 9 * u) * (if (u > 0.7f) (1 - u) / 0.3f else 1f)
                    rotate((if (i % 2 == 1) -1 else 1) * 260 * e + 40 * i, Offset(x, y)) { picture(spark, x - s / 2, y - s / 2, s, s) }
                }
            }
            drawRect(Brush.verticalGradient(0f to card.copy(alpha = 0f), 1f to card, startY = 72 * d, endY = 112 * d), Offset(-600 * d, 72 * d), Size(1200 * d, 600 * d))
        }
    }
}
