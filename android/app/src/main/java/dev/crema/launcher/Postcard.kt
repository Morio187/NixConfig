package dev.crema.launcher

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONObject
import kotlin.math.PI
import kotlin.math.floor
import kotlin.math.sin

/** A postcard from a letter writer's town, after the laptop's Postcard.qml: the same writer gives the same scene on both. */
@Composable
internal fun Postcard(card: JSONObject, look: Look, p: Palette) {
    Column(Modifier.fillMaxWidth().padding(vertical = 10.dp).testTag("postcard"), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Canvas(Modifier.rotate(-3f).background(Color(0xFFFFFAF2)).border(1.dp, Color(0xFFE2D3BC)).padding(8.dp).size(208.dp, 131.2.dp).clipToBounds()) {
            scale(size.width / W, pivot = Offset.Zero) { scene(card.getString("who"), card.getString("sky"), card.getString("land").split(" ")) }
        }
        Text(Words.of("Greetings from %1\$s").format(card.getString("town")), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, fontStyle = FontStyle.Italic, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

private const val W = 130f
private const val H = 82f

private class Light(val top: Long, val low: Long, val sun: Long, val far: Long, val near: Long, val lit: Long)

private fun DrawScope.scene(who: String, sky: String, land: List<String>) {
    // the laptop's own random numbers, drawn in the same order, so the scene matches
    var seed = 7L
    for (ch in who) seed = (seed * 31 + ch.code) and 0xFFFFFFFFL
    fun rnd(): Float { seed = (seed * 1664525 + 1013904223) and 0xFFFFFFFFL; return (seed / 4294967296.0).toFloat() }
    val night = sky == "night"; val dusk = sky == "dusk"
    val l = when {
        night -> Light(0xFF1F2745, 0xFF46507A, 0xFFEEE6C8, 0xFF36425E, 0xFF252E44, 0xFFF2D27A)
        dusk -> Light(0xFFD98D6A, 0xFFF2D3A3, 0xFFF08A4B, 0xFFA7826A, 0xFF7A5D4C, 0xFFF2D27A)
        else -> Light(0xFF9CC7DC, 0xFFE8EFE2, 0xFFF4D06A, 0xFF9DB88A, 0xFF6F9460, 0xFF6C8597)
    }
    fun box(c: Long, x: Float, y: Float, w: Float, h: Float) = drawRect(Color(c), Offset(x, y), Size(w, h))
    drawRect(Brush.verticalGradient(listOf(Color(l.top), Color(l.low)), 0f, H), size = Size(W, H))
    if (night) repeat(14) { box(0xFFF6EFE2, rnd() * W, rnd() * H * 0.45f, 1f, 1f) }
    drawCircle(Color(l.sun), if (night) 6f else 8f, Offset(W * (0.15f + 0.7f * rnd()), if (dusk) H * 0.5f else H * (0.18f + 0.12f * rnd())))
    val water = "water" in land; val hills = "hills" in land
    val ground = if (water) H * 0.72f else H * 0.82f
    fun hill(y0: Float, amp: Float, c: Long) {
        val ph = rnd() * 2 * PI.toFloat()
        drawPath(Path().apply {
            moveTo(0f, H); lineTo(0f, y0)
            for (i in 0..24) lineTo(W * i / 24, y0 - amp * sin(ph + i / 24f * PI.toFloat() * 3) * (0.6f + 0.4f * sin(i / 7f)))
            lineTo(W, H); close()
        }, Color(c))
    }
    if (hills) hill(H * 0.55f, 9f, l.far)
    hill(ground, if (hills) 5f else 2f, l.near)
    if (water) {
        box(if (night) 0xFF2C3A5C else if (dusk) 0xFFC98A6E else 0xFF6FA3BF, 0f, ground + 4, W, H - ground - 4)
        repeat(5) {
            val x = rnd() * W; val y = ground + 8 + rnd() * (H - ground - 12)
            drawLine(Color.White.copy(alpha = 0.45f), Offset(x, y), Offset(x + 6 + rnd() * 6, y), 1f)
        }
    }
    if ("trees" in land) repeat(3 + floor(rnd() * 3).toInt()) {
        val x = W * (0.05f + 0.9f * rnd()); val r = 4 + rnd() * 3
        box(0xFF5A4232, x - 1, ground - 4, 2f, 6f)
        drawCircle(Color(if (night) 0xFF22303A else if (dusk) 0xFF5F6A3E else 0xFF4F7A45), r, Offset(x, ground - 4 - r))
    }
    if ("roofs" in land) {
        val walls = listOf(0xFFEFE2C8, 0xFFE4CFAE, 0xFFD9B991, 0xFFE9D7C0); val roofs = listOf(0xFFB5562F, 0xFF8A4A3A, 0xFF6B4A33)
        var x = W * (0.12f + 0.3f * rnd())
        for (i in 0 until 3 + floor(rnd() * 3).toInt()) {
            if (x >= W - 10) break
            val w = 10 + rnd() * 6; val h = 8 + rnd() * 8; val y = ground + 2 - h
            box(walls[floor(rnd() * 4).toInt()], x, y, w, h)
            val roof = roofs[floor(rnd() * 3).toInt()]
            drawPath(Path().apply { moveTo(x - 1.5f, y); lineTo(x + w / 2, y - 5 - rnd() * 3); lineTo(x + w + 1.5f, y); close() }, Color(roof))
            box(l.lit, x + w / 2 - 1.5f, y + 3, 3f, 3f)
            x += w + 2 + rnd() * 6
        }
    }
}
