package dev.crema.launcher

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

// The shaped looks' switch and page marks, as the laptop's SwitchMark.qml and ShapePip.qml draw them (the same paths,
// in a 22- and a 20-unit box): each state its own shape, so it reads without colour.

// solid parts, then lines, of a switch in its state (SwitchMark.qml)
internal fun switchPaths(kind: String, on: Boolean): Pair<String, String> = when (kind) {
    "plate" -> (if (on) "M5 10H17V19H5ZM3 6H19V8H3Z" else "M4 3H18V14H4ZM5 15H17V18H5Z") to (if (on) "M2 5V20H20V5" else "")
    "float" -> { val t = if (on) 2 else 9
        "M6 ${t + 2}Q6 $t 8 ${t}H14Q16 $t 16 ${t + 2}V${t + 9}Q16 ${t + 11} 14 ${t + 11}H8Q6 ${t + 11} 6 ${t + 9}Z" to "M0 14Q3 12 5.5 14T11 14T16.5 14T22 14V22H0Z" }
    "lid" -> "M10 3H12V11H10Z" to buildString {
        append("M11 2A9 9 0 1 1 10.99 2Z")
        for (a in 0 until 360 step 30) { val r = Math.toRadians(a.toDouble())
            append("M${11 + 9 * Math.sin(r)} ${11 - 9 * Math.cos(r)}L${11 + 11 * Math.sin(r)} ${11 - 11 * Math.cos(r)}") }
    }
    "bell" -> "M2 18H20V21H2ZM3 18Q3 9 11 9Q19 9 19 18Z" + (if (on) "M9 6H13V9H9Z" else "M9 1H13V4H9ZM10 4H12V9H10Z") to (if (on) "M2 5L5 7M20 5L17 7" else "")
    "stamps" -> { fun s(x: Int, down: Boolean): String { val y = if (down) 6 else 0
            return "M${x + 2} ${y + 1}H${x + 7}V${y + 5}H${x + 2}ZM${x + 3.5} ${y + 5}H${x + 5.5}V${y + 9}H${x + 3.5}ZM$x ${y + 9}H${x + 9}V${y + 14}H${x}Z" }
        s(1, on) + s(12, !on) + (if (on) "M0 21H11V22H0Z" else "M11 21H22V22H11Z") to "" }
    else -> "" to ""
}

// A shaped look's switch beside a toggle's words (Theme.world.switch): the lid turns a quarter on a change, at once
// with Less motion; nothing moves otherwise
@Composable
fun SwitchMark(kind: String, on: Boolean, color: Color, ground: Color, modifier: Modifier = Modifier) {
    val still = Calm.still(LocalContext.current)
    val turn by animateFloatAsState(if (kind == "lid" && on) 90f else 0f, tween(if (still) 0 else 120), label = "lid")
    Canvas(modifier.size(33.dp)) { // the 22-unit drawing half as large again, so the thing reads at a glance
        val (solid, lines) = switchPaths(kind, on)
        rotate(turn) {
            scale(size.width / 22f, pivot = Offset.Zero) {
                if (solid.isNotEmpty()) drawPath(Pens.path(solid), color)
                if (lines.isNotEmpty()) {
                    if (kind == "float") drawPath(Pens.path(lines), ground.copy(alpha = 0.75f))
                    drawPath(Pens.path(lines), color, style = Stroke(1.5f, cap = StrokeCap.Round))
                }
            }
        }
    }
}

// the page marks' drawn kinds (ShapePip.qml): the outline, the solid part and the cut, by state
internal val shapedPips = setOf("route", "fin", "label", "keys", "window")
internal fun pipPaths(kind: String, focused: Boolean, full: Boolean): Triple<String, String, String> {
    val f = focused; val o = full
    return when (kind) {
        "route" -> Triple(if (f) "M5 5L15 15M15 5L5 15" else if (o) "" else "M7 10A3 3 0 1 0 13 10A3 3 0 1 0 7 10Z",
            if (o && !f) "M6.5 10A3.5 3.5 0 1 0 13.5 10A3.5 3.5 0 1 0 6.5 10Z" else "", "")
        "fin" -> Triple("M0 14Q2.5 11 5 14T10 14T15 14T20 14" + (if (o || f) "M0 18Q2.5 15 5 18T10 18T15 18T20 18" else ""), "", "")
        "label" -> Triple("M10 2Q6 4 7 9" + (if (f) "" else "M2 9H14L18 13.5L14 18H2Z"),
            if (f || o) "M2 9H14L18 13.5L14 18H2ZM11.5 13.5A1.5 1.5 0 1 0 14.5 13.5A1.5 1.5 0 1 0 11.5 13.5Z" else "",
            if (f) "M4 14.5Q5 12 6 14T8 13.5T10 14" else "")
        "keys" -> Triple("M10 2V5" + (if (f) "M8 5A2 2 0 1 0 12 5" else if (o) "" else "M8 8A2 2 0 1 0 12 8A2 2 0 1 0 8 8ZM10 10V18M10 15H13M10 17.5H12.5"),
            if (o && !f) "M7 8A3 3 0 1 0 13 8A3 3 0 1 0 7 8ZM9 10H11V18H9ZM11 14.5H13.5V16H11ZM11 17H13V18.5H11Z" else "", "")
        "window" -> Triple("M3 3H17V18H3Z" + (if (f || o) "" else "M3 7H17M3 10.5H17M3 14H17"), if (f) "M3 3H17V6.5H3Z" else if (o) "M3 3H17V18H3Z" else "", "")
        else -> Triple("", "", "")
    }
}
// the fin over the focused page's wave (Workspaces.qml's), in the 20-unit box
internal const val FIN = "M4 14Q9 10 11 2Q14 9 17 14Z"

// one page mark in a 20-unit box filling the canvas; `span` the units its cell spans either side of the box, for the
// route and the key board, which run through every page
internal fun DrawScope.shapePip(kind: String, focused: Boolean, full: Boolean, ink: Color, soft: Color, cut: Color, span: Float) =
    scale(size.width / 20f, pivot = Offset.Zero) {
        val (line, solid, mark) = pipPaths(kind, focused, full)
        val through = soft.copy(alpha = 0.6f * soft.alpha)
        if (kind == "route") drawLine(through, Offset(-span, 10f), Offset(20f + span, 10f), 1.5f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(2f, 2f)))
        if (kind == "keys") drawLine(through, Offset(-span, 2f), Offset(20f + span, 2f), 2f)
        val a = if (focused || full) 1f else 0.55f
        if (line.isNotEmpty()) drawPath(Pens.path(line), ink.copy(alpha = ink.alpha * a), style = Stroke(if (kind == "route" && focused) 2.5f else 1.5f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        if (solid.isNotEmpty()) drawPath(Pens.path(solid), ink)
        if (mark.isNotEmpty()) drawPath(Pens.path(mark), cut, style = Stroke(1.5f, cap = StrokeCap.Round))
    }
