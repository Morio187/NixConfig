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
    "plate" -> ("M1 13H5V19H17V13H21V21H1Z" + if (on) "M6 13H16V18H6Z" else "M6 3H16V8H6Z") to ""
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
    "bud" -> (if (on) "M11 11Q8 5 11 1Q14 5 11 11ZM11 12Q3 11 1 4Q9 5 11 12ZM11 12Q19 11 21 4Q13 5 11 12Z" else "M11 1.5Q5.5 7 8 12L11 15.5L14 12Q16.5 7 11 1.5ZM11 17.5Q5 17.5 4 11.5Q8 12.5 11 17.5ZM11 17.5Q17 17.5 18 11.5Q14 12.5 11 17.5Z") to (if (on) "M11 21.5V12" else "M11 21.5V17.5")
    "coin" -> (if (on) "M10.5 17Q4 14 7 6Q10 10 10.5 17ZM11.5 17Q18 14 15 6Q12 10 11.5 17Z" else "") to (if (on) "M11 2A9 9 0 1 1 10.99 2Z" else "M6.5 11A3 9 0 1 0 12.5 11A3 9 0 1 0 6.5 11ZM9.5 2H12.5A3 9 0 0 1 12.5 20H9.5M12.1 6.5H15M12.5 11H15.5M12.1 15.5H15")
    "vault" -> (if (on) "M15.33 6.22l0.16 -1.36l1.62 0l0.16 1.36l1.02 0.42l1.07 -0.85l1.15 1.15l-0.85 1.07l0.42 1.02l1.36 0.15l-0 1.63l-1.36 0.16l-0.42 1.01l0.85 1.07l-1.15 1.15l-1.07 -0.85l-1.02 0.42l-0.16 1.36l-1.62 0l-0.16 -1.36l-1.02 -0.42l-1.07 0.85l-1.15 -1.15l0.85 -1.07l-0.42 -1.01l-1.36 -0.16l0 -1.63l1.36 -0.15l0.42 -1.02l-0.85 -1.07l1.15 -1.15l1.07 0.85z" else "M5.53 6.22l0.16 -1.36l1.62 0l0.16 1.36l1.02 0.42l1.07 -0.85l1.15 1.15l-0.85 1.07l0.42 1.02l1.36 0.15l-0 1.63l-1.36 0.16l-0.42 1.01l0.85 1.07l-1.15 1.15l-1.07 -0.85l-1.02 0.42l-0.16 1.36l-1.62 0l-0.16 -1.36l-1.02 -0.42l-1.07 0.85l-1.15 -1.15l0.85 -1.07l-0.42 -1.01l-1.36 -0.16l0 -1.63l1.36 -0.15l0.42 -1.02l-0.85 -1.07l1.15 -1.15l1.07 0.85z") to "M0.8 10A5.7 5.7 0 1 0 12.2 10A5.7 5.7 0 1 0 0.8 10ZM1 19H21"
    "door" -> (if (on) "M1 4H6L4 18H1ZM18 4H21V18H16Z" else "M1 4H13L9 18H1ZM14.5 4H21V18H10.5Z") to "M1 2H21M1 20H21"
    "choice" -> (if (on) "M3.33 1.33H6V2.67H7.33V1.33H10V2.67H11.33V5.33H10V6.67H8.67V8H7.33V9.33H6V8H4.67V6.67H3.33V5.33H2V2.67H3.33ZM2 15.33H11.33V18H2Z" else "M3.33 12.67H6V14H7.33V12.67H10V14H11.33V16.67H10V18H8.67V19.33H7.33V20.67H6V19.33H4.67V18H3.33V16.67H2V14H3.33ZM2 4H11.33V6.67H2Z") to ""
    else -> "" to ""
}

// A shaped look's switch beside a toggle's words (Theme.world.switch): the lid turns a quarter on a change, at once
// with Less motion; nothing moves otherwise
@Composable
fun SwitchMark(kind: String, on: Boolean, color: Color, ground: Color, modifier: Modifier = Modifier) {
    val still = Calm.still(LocalContext.current)
    val turn by animateFloatAsState(if (kind == "lid" && on) 90f else 0f, tween(if (still) 0 else 120), label = "lid")
    Canvas(modifier.size(if (kind == "choice") 20.dp else 33.dp, 33.dp)) { // the 22-unit drawing half as large again, so the thing reads at a glance
        val (solid, lines) = switchPaths(kind, on)
        rotate(turn) {
            scale(size.height / 22f, pivot = Offset.Zero) {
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
internal val shapedPips = setOf("route", "fin", "label", "keys", "window", "leaf", "seeds", "cap", "rooms", "heart")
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
        "leaf" -> Triple(if (f) "M10 19V12" else if (o) "M10 18V11" else "M10 18V11M10 12Q4 8 10 2Q16 8 10 12Z", if (f) "M10 13Q6 7 10 1Q14 7 10 13ZM10 15Q3 14 1 7Q8 8 10 15ZM10 15Q17 14 19 7Q12 8 10 15Z" else if (o) "M10 13Q3 8 10 1Q17 8 10 13Z" else "", "")
        "seeds" -> Triple("M3.5 11.5A6.5 6.5 0 1 0 16.5 11.5A6.5 6.5 0 1 0 3.5 11.5ZM7.5 5V2L10 3.5L12.5 2V5", if (f) "M8.6 8.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM5.6 11a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM11.6 11a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM7.1 14.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0ZM10.1 14.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0Z" else if (o) "M3.5 11.5A6.5 6.5 0 1 0 16.5 11.5A6.5 6.5 0 1 0 3.5 11.5ZM7.5 5.5V2L10 3.5L12.5 2V5.5Z" else "", "")
        "cap" -> Triple(if (f) "" else if (o) "" else "M9.04 3.37l0.22 -1.54l1.47 0l0.23 1.54l1.05 0.24l0.87 -1.29l1.32 0.64l-0.46 1.48l0.85 0.68l1.34 -0.79l0.91 1.15l-1.06 1.14l0.47 0.97l1.55 -0.12l0.32 1.43l-1.44 0.56l-0 1.08l1.44 0.56l-0.32 1.43l-1.55 -0.12l-0.47 0.98l1.06 1.13l-0.91 1.15l-1.34 -0.78l-0.85 0.67l0.46 1.48l-1.32 0.64l-0.87 -1.29l-1.05 0.24l-0.23 1.54l-1.47 -0l-0.22 -1.54l-1.05 -0.24l-0.87 1.29l-1.33 -0.64l0.47 -1.48l-0.85 -0.67l-1.34 0.78l-0.91 -1.15l1.06 -1.13l-0.47 -0.98l-1.55 0.12l-0.33 -1.43l1.45 -0.56l0 -1.08l-1.45 -0.56l0.33 -1.43l1.55 0.12l0.47 -0.97l-1.06 -1.14l0.91 -1.15l1.34 0.79l0.85 -0.68l-0.47 -1.48l1.33 -0.64l0.87 1.29z", if (f) "M9.04 3.37l0.22 -1.54l1.47 0l0.23 1.54l1.05 0.24l0.87 -1.29l1.32 0.64l-0.46 1.48l0.85 0.68l1.34 -0.79l0.91 1.15l-1.06 1.14l0.47 0.97l1.55 -0.12l0.32 1.43l-1.44 0.56l-0 1.08l1.44 0.56l-0.32 1.43l-1.55 -0.12l-0.47 0.98l1.06 1.13l-0.91 1.15l-1.34 -0.78l-0.85 0.67l0.46 1.48l-1.32 0.64l-0.87 -1.29l-1.05 0.24l-0.23 1.54l-1.47 -0l-0.22 -1.54l-1.05 -0.24l-0.87 1.29l-1.33 -0.64l0.47 -1.48l-0.85 -0.67l-1.34 0.78l-0.91 -1.15l1.06 -1.13l-0.47 -0.98l-1.55 0.12l-0.33 -1.43l1.45 -0.56l0 -1.08l-1.45 -0.56l0.33 -1.43l1.55 0.12l0.47 -0.97l-1.06 -1.14l0.91 -1.15l1.34 0.79l0.85 -0.68l-0.47 -1.48l1.33 -0.64l0.87 1.29z" else if (o) "M9.04 3.37l0.22 -1.54l1.47 0l0.23 1.54l1.05 0.24l0.87 -1.29l1.32 0.64l-0.46 1.48l0.85 0.68l1.34 -0.79l0.91 1.15l-1.06 1.14l0.47 0.97l1.55 -0.12l0.32 1.43l-1.44 0.56l-0 1.08l1.44 0.56l-0.32 1.43l-1.55 -0.12l-0.47 0.98l1.06 1.13l-0.91 1.15l-1.34 -0.78l-0.85 0.67l0.46 1.48l-1.32 0.64l-0.87 -1.29l-1.05 0.24l-0.23 1.54l-1.47 -0l-0.22 -1.54l-1.05 -0.24l-0.87 1.29l-1.33 -0.64l0.47 -1.48l-0.85 -0.67l-1.34 0.78l-0.91 -1.15l1.06 -1.13l-0.47 -0.98l-1.55 0.12l-0.33 -1.43l1.45 -0.56l0 -1.08l-1.45 -0.56l0.33 -1.43l1.55 0.12l0.47 -0.97l-1.06 -1.14l0.91 -1.15l1.34 0.79l0.85 -0.68l-0.47 -1.48l1.33 -0.64l0.87 1.29z" else "", if (f) "M6 10A4 4 0 1 0 14 10A4 4 0 1 0 6 10Z" else "")
        "rooms" -> Triple(if (f) "M3 3H17V17H3Z" else if (o) "" else "M6 6H14V14H6Z", if (f) "M6.5 6.5H13.5V13.5H6.5Z" else if (o) "M5.5 5.5H14.5V14.5H5.5Z" else "", "")
        "heart" -> Triple(if (f) "M1 1H19V19H1Z" else if (o) "" else "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z", if (f) "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z" else if (o) "M5 4h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-4h2z" else "", "")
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
        if (kind == "rooms") { drawLine(through, Offset(-span, 10f), Offset(3f, 10f), 1.5f); drawLine(through, Offset(17f, 10f), Offset(20f + span, 10f), 1.5f) }
        val a = if (focused || full) 1f else 0.55f
        if (line.isNotEmpty()) drawPath(Pens.path(line), ink.copy(alpha = ink.alpha * a), style = Stroke(if (kind == "route" && focused) 2.5f else 1.5f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        if (solid.isNotEmpty()) drawPath(Pens.path(solid), ink)
        if (mark.isNotEmpty()) drawPath(Pens.path(mark), cut, style = Stroke(1.5f, cap = StrokeCap.Round))
    }
