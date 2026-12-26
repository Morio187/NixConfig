package dev.crema.launcher

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.runtime.Composable
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.flow.collectLatest
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.dp
import kotlin.math.min

// HolidayDecor.qml and Garland.qml: what hangs over the cat's window on a holiday, by the id Skins.js gives the day.
internal class Hung(val kind: String, val n: Int, val sag: Int, val colors: List<Long>, val text: String = "")

internal fun hung(id: String, year: Int): Hung? = when (id) {
    "halloween" -> Hung("pennant", 13, 18, listOf(0xFFE8792A, 0xFF2A2228, 0xFF8A5AB0, 0xFFF0C050))
    "christmas" -> Hung("bulb", 22, 16, listOf(0xFFE8402C, 0xFFF0C050, 0xFF3FAE6A, 0xFF4A8AE8, 0xFFF4F0E0))
    "valentine" -> Hung("heart", 11, 20, listOf(0xFFE0485A, 0xFFF08AA0, 0xFFC8283C, 0xFFFBD0DA))
    "easter" -> Hung("egg", 11, 18, listOf(0xFF9AD0E8, 0xFFF4C0D0, 0xFFF0E08A, 0xFFB8E0A8, 0xFFD0B8F0))
    "newyear" -> "HAPPY $year".let { Hung("letter", it.length, 14, listOf(0xFF2A2A3A, 0xFFC9A25A), it) }
    "lunar" -> Hung("lantern", 7, 18, listOf(0xFFE8402C))
    "midsummer" -> Hung("pennant", 15, 22, listOf(0xFFF2A65A, 0xFF5AB8C8, 0xFFF4E08A, 0xFFE86A5A, 0xFF8AC87A))
    "birthday" -> "HAPPY BIRTHDAY".let { Hung("letter", it.length, 16, listOf(0xFFE86A8A, 0xFF5AB8C8, 0xFFF0C050, 0xFF8A6AD0, 0xFF6AC08A), it) }
    else -> null
}

private fun path(d: String) = PathParser().parsePathString(d).toPath()
private val pennant by lazy { path("M0 0 L1 0 L0.5 1.3 Z") }
private val fold by lazy { path("M0.7 0 L1 0 L0.5 1.3 Z") }
private val flag by lazy { path("M0 0 L1 0 L1 1.15 L0.5 1.4 L0 1.15 Z") }
private val heart by lazy { path("M10 18 C4 13 0 10 0 6 C0 2 3 0 6 0 C8 0 9 1 10 3 C11 1 12 0 14 0 C17 0 20 2 20 6 C20 10 16 13 10 18 Z") }
private val egg by lazy { path("M10 0 C15 0 18 8 18 13 C18 18 14 20 10 20 C6 20 2 18 2 13 C2 8 5 0 10 0 Z") }
private val zigzag by lazy { path("M3 10 L6 8 L10 10 L14 8 L17 10") }
private val lettering = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFFBF4E4.toInt(); typeface = Typeface.DEFAULT_BOLD; textAlign = Paint.Align.CENTER }

/** One string of things over [win], swaying by [sway] (-1 .. 1). */
internal fun DrawScope.garland(g: Hung, win: Rect, sway: Float) {
    val over = if (g.kind == "letter") -win.width * 0.04f else 10.dp.toPx() // lettered flags stay inside the frame
    val left = win.left - over; val w = win.width + 2 * over; val top = win.top + 4.dp.toPx(); val sag = g.sag.dp.toPx()
    val s = min(18.dp.toPx(), w / g.n * 0.85f) // the phone's window is narrower than the laptop's: they shrink before they touch
    drawPath(Path().apply { moveTo(left, top); quadraticTo(left + w / 2, top + 2 * sag, left + w, top) },
        Color(if (g.kind == "bulb") 0xFF2E3A2A else 0xFF6B5A48), style = Stroke(1.5.dp.toPx()))
    for (i in 0 until g.n) {
        val t = (i + 0.5f) / g.n
        val tint = Color(g.colors[i % g.colors.size])
        withTransform({
            translate(left + w * t, top + 4 * sag * t * (1 - t))
            rotate(sway * (3 + i % 3) + (0.5f - t) * 200 * sag / w, Offset.Zero)
            translate(-s / 2, 0f)
        }) { thing(g, i, s, tint, sway) }
    }
}

private fun DrawScope.thing(g: Hung, i: Int, s: Float, tint: Color, sway: Float) {
    fun DrawScope.sized(k: Float, y: Float, draw: DrawScope.() -> Unit) =
        withTransform({ translate(0f, y); scale(k, k, Offset.Zero) }) { draw() }
    when (g.kind) {
        "pennant" -> sized(s, 0f) { drawPath(pennant, tint); drawPath(fold, Color(0x22000000)) }
        "letter" -> if (g.text[i] != ' ') {
            sized(s, 0f) { drawPath(flag, tint) }
            lettering.textSize = 0.8f * s
            drawIntoCanvas { it.nativeCanvas.drawText(g.text[i].toString(), s / 2, 0.88f * s, lettering) }
        }
        "bulb" -> {
            val glow = 0.775f + 0.225f * (if (i % 2 == 0) sway else -sway) // neighbours twinkle in turn
            drawCircle(tint, 0.8f * s, Offset(s / 2, 0.6f * s), alpha = 0.22f * glow)
            drawRect(Color(0xFF3A4030), Offset(0.35f * s, 0f), Size(0.3f * s, 0.25f * s))
            drawRoundRect(tint, Offset(0.25f * s, 0.22f * s), Size(0.5f * s, 0.75f * s), CornerRadius(0.25f * s), alpha = glow)
        }
        "lantern" -> {
            drawCircle(Color(0xFFFF8A4A), 0.9f * s, Offset(s / 2, 0.55f * s), alpha = 0.18f)
            drawRoundRect(tint, Offset(0f, 0.15f * s), Size(s, 0.8f * s), CornerRadius(0.4f * s))
            for (x in listOf(0.25f, 0.5f, 0.75f)) drawLine(Color(0xFFF0C050), Offset(x * s, 0.17f * s), Offset(x * s, 0.93f * s), 1.dp.toPx(), alpha = 0.7f)
            drawLine(Color(0xFFF0C050), Offset(s / 2, 0.95f * s), Offset(s / 2, 1.35f * s), 1.5.dp.toPx())
        }
        else -> {
            drawLine(Color(0xFF6B5A48), Offset(s / 2, 0f), Offset(s / 2, 0.22f * s), 1.dp.toPx())
            sized(s / 20, 0.2f * s) {
                drawPath(if (g.kind == "egg") egg else heart, tint)
                if (g.kind == "egg") drawPath(zigzag, Color(0xFFFBF4E4), style = Stroke(1.5f))
            }
        }
    }
}

/** What hangs on [day] (today): the laptop's own dates, with the birthday from the synced club. */
internal suspend fun holidays(js: CatJs, doc: String?, day: java.time.LocalDate = java.time.LocalDate.now()): List<Hung> {
    val birthday = doc?.let { org.json.JSONObject(it).optJSONObject("fields")?.optJSONObject("club.json:birthday")?.optString("v") } ?: ""
    val ids = org.json.JSONArray(js.call("(function (y, m, d, b) { return JSON.stringify(S.holidaysOn(new Date(y, m, d), b)); })", day.year, day.monthValue - 1, day.dayOfMonth, birthday))
    return (0 until ids.length()).mapNotNull { hung(ids.getString(it), day.plusDays(7).year) }
}

/** The day's garland strung behind the dock cat, in its canvas's empty top: at a little over half the window's size, so
 * it never hides the face or a hat and nothing on home moves. [sway] 0 holds it still. */
internal fun DrawScope.dockGarland(g: Hung, sway: Float) {
    val k = 0.55f
    scale(k, k, Offset(size.width * 0.1f, 0f)) { garland(g, Rect(size.width * 0.1f, 0f, size.width * 0.1f + size.width * 0.85f / k, 0f), sway) }
}

/** The sway's size [t] ms after a stir that found it at [e0]: up to full in 0.4 s, then down to still by 6 s. */
internal object Sway { fun envelope(t: Long, e0: Float) = if (t < 400) e0 + (1 - e0) * t / 400f else (1 - (t - 400) / 5600f).coerceAtLeast(0f) } // its own class: the file's paths need Android

/** A touch on home: the dock garland sways again a while (HomeActivity). */
internal val garlandStir = androidx.compose.runtime.mutableIntStateOf(0)

/** The dock cat's garland for today, or null: the first of the day's (one string is all its size holds). It sways a few
 * seconds when home shows or is touched, then hangs still (a sway forever redrew the whole screen 60 times a second);
 * never while home is away or Less motion holds it. Read in the draw phase, so a sway redraws without recomposing home. */
@Composable
internal fun rememberDockGarland(): (DrawScope.() -> Unit)? {
    val ctx = LocalContext.current
    var hung by remember { mutableStateOf<Hung?>(null) }
    LaunchedEffect(Sync.saved.intValue) { CatJs.awaitOpen(ctx)?.let { hung = holidays(it, Sync.doc(ctx)).firstOrNull() } }
    val sway = remember { androidx.compose.runtime.mutableFloatStateOf(0f) }
    val owner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    LaunchedEffect(hung != null) {
        if (hung == null || Calm.still(ctx)) return@LaunchedEffect
        val phase = floatArrayOf(0f); val env = floatArrayOf(0f) // the swing's place in its 5.2 s cycle, and its size, kept across stirs
        val seen = intArrayOf(garlandStir.intValue)
        owner.lifecycle.repeatOnLifecycle(androidx.lifecycle.Lifecycle.State.RESUMED) {
            try { androidx.compose.runtime.snapshotFlow { garlandStir.intValue }.collectLatest {
                // a return to home stirs nothing (it drew every frame of the app's closing glide)
                if (it == seen[0]) return@collectLatest
                seen[0] = it
                val e0 = env[0]; var last = androidx.compose.animation.core.withInfiniteAnimationFrameMillis { it }; val t0 = last
                while (true) {
                    val now = androidx.compose.animation.core.withInfiniteAnimationFrameMillis { it }; val t = now - t0
                    phase[0] = (phase[0] + (now - last) / 5200f) % 1f; last = now
                    env[0] = Sway.envelope(t, e0)
                    sway.floatValue = kotlin.math.sin(phase[0] * 2 * Math.PI.toFloat()) * env[0]
                    if (t >= 6000) break // decoration: on the infinite-animation clock, which tests leave idle
                }
            } } finally { env[0] = 0f; sway.floatValue = 0f } // hidden, it comes to rest unseen: back home it hangs still
        }
    }
    val g = hung ?: return null
    return { dockGarland(g, sway.floatValue) }
}
