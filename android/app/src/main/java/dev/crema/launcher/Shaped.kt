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
import androidx.compose.ui.graphics.PathFillType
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
    "ink" -> (if (on) "M5 7Q8 5.5 11 7T17 7V19Q17 20 16 20H6Q5 20 5 19ZM4 4.5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0ZM10 2.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM17 4.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0Z" else "M5 17Q8 16 11 17T17 17V19Q17 20 16 20H6Q5 20 5 19Z") to "M4 4V19.5Q4 21 5.5 21H16.5Q18 21 18 19.5V4"
    "ring" -> (if (on) "M11 1.5A9.5 9.5 0 1 1 10.9 1.5ZM11 5.2A6 6 0 1 0 11.1 5.2ZM11 7.4A3.6 3.6 0 1 1 10.9 7.4Z" else "M15 2.5A9.5 9.5 0 1 0 20.5 11L18.6 9.5L17.6 12.4A6.6 6.6 0 1 1 13 4.6L16 5.6Z") to ""
    "path" -> "M14 14.5V10.5Q14 6.5 17.4 5.6V3H18.6V5.6Q22 6.5 22 10.5V14.5ZM16.6 14.5H19.4V12Q18 9.8 16.6 12Z" + ((if (on) "M0 14.5H22V19.5H0Z" else "M0 14.5H6V19.5H0ZM14 14.5H22V19.5H14Z")) to ""
    "gate" -> (if (on) "M1 3H4V21H1ZM18 3H21V21H18ZM5 7L10 10.5V21.5L5 19Z" else "M2.5 7L4.75 3.5L7 7V21H2.5ZM8.75 7L11 3.5L13.25 7V21H8.75ZM15 7L17.25 3.5L19.5 7V21H15ZM0.5 9.5H2.5V12.0H0.5ZM7 9.5H8.75V12.0H7ZM13.25 9.5H15V12.0H13.25ZM19.5 9.5H21.5V12.0H19.5ZM0.5 15.5H2.5V18.0H0.5ZM7 15.5H8.75V18.0H7ZM13.25 15.5H15V18.0H13.25ZM19.5 15.5H21.5V18.0H19.5Z") to ""
    "valve" -> "M10 12H12V16H10Z" + ((if (on) "M0 15.5H22V21H0Z" else "")) to "M5 6.8A6 6 0 1 0 17 6.8A6 6 0 1 0 5 6.8ZM11 0.8V12.8M5 6.8H17M0 15.5H22M0 21H22"
    "hob" -> ("M1 18.5H21V21H1ZM8 16H14V18.5H8ZM5 14H17V16H5Z" + (if (on) "M11 1Q12 4 14.5 6.5Q17 9.5 14.5 12.5H7.5Q5 9.5 7 6.5Q8 8 9 8Q9.5 4 11 1ZM3 5Q5 7.5 4.6 10.5H2.4Q1 8 3 5ZM19 5Q21 8 19.6 10.5H17.4Q17 7.5 19 5Z" else "")) to ("M2 18V12.5H5M20 18V12.5H17")
    "ball" -> (if (on) "M3.8 12A7.2 7.2 0 1 1 18.2 12A7.2 7.2 0 1 1 3.8 12ZM6.1 14.6L7.4 16.8L8.9 14.9L9.3 7.9L6.7 7.7ZM11.6 8.1L11.2 11.3L14.4 11.7L14.8 8.5ZM11.2 15.4A1.8 1.8 0 1 0 14.8 15.4A1.8 1.8 0 1 0 11.2 15.4ZM9.6 4.9L9.6 3.4L12 1.6L14.4 3.4L14.2 5.4L12 4.7ZM17.7 9.1L19.6 8.5L20 10.6L18.1 11Z" else "") to (if (on) "" else "M11 3.5A7.5 7.5 0 1 1 10.9 3.5Z")
    "crystal" -> (if (on) "M11 4L15 9V14L11 19L7 14V9Z" else "") to (if (on) "M11 0.8V1.8M11 21.2V20.8M2 5L4.5 7M20 5L17.5 7M1 11.5H4M21 11.5H18M2 18L4.5 16M20 18L17.5 16" else "M11 2L16 8V14.5L11 20.5L6 14.5V8ZM6 8L11 10.5L16 8M11 10.5V20.5")
    "beacon" -> ("M3 6L11 1L19 6ZM4 17H18V20H4Z" + (if (on) "M6 6H8V17H6ZM14 6H16V17H14ZM9.5 9H12.5V14H9.5Z" else "M6 6H16V8H6ZM6 9H16V11H6ZM6 12H16V14H6ZM6 15H16V17H6Z")) to (if (on) "M18.5 9L21.5 7.5M18.5 11.5H21.5M18.5 14L21.5 15.5M3.5 9L0.5 7.5M3.5 11.5H0.5M3.5 14L0.5 15.5" else "")
    "lantern" -> ("M11 2L17 7H5ZM7 18.5H15V21H7Z" + (if (on) "M11.2 8.5Q14.5 12.5 13 15.5Q12.4 17 11 17Q8.6 17 8.8 14.2Q10.8 12.5 11.2 8.5Z" else "")) to ("M6 7.5L7.5 18M16 7.5L14.5 18" + (if (on) "M3.5 11H1M3.8 15L1.5 16.5M18.5 11H21M18.2 15L20.5 16.5" else ""))
    "vent" -> (if (on) "M3 10H19V20H3Z" else "M4 7.5H18V9.5H4ZM4 11H18V13H4ZM4 14.5H18V16.5H4Z") to (if (on) "M1.5 8.5H20.5V21H1.5ZM2 8L5 1.5H20L20.5 8M8.5 7L10 2.5M14 7L14.8 2.5" else "M1.5 4.5H20.5V19.5H1.5Z")
    "flare" -> ("M9 10H13V21H9Z" + (if (on) "M11 0L12.4 3.2L15.6 1.8L14.4 5L17.6 6.2L14 7.6H8L4.4 6.2L7.6 5L6.4 1.8L9.6 3.2Z" else "M8.5 7H13.5V9H8.5Z")) to (if (on) "M3 10.5L1 12M19 10.5L21 12M3 2L1.4 1M19 2L20.6 1" else "")
    "saloon" -> (if (on) "M2.2 6.5L6 9.2V20.5L2.2 18ZM19.8 6.5L16 9.2V20.5L19.8 18Z" else "M2.2 7Q3 4.6 5.6 5.4Q8.6 6.4 10.3 9V18.5H2.2ZM19.8 7Q19 4.6 16.4 5.4Q13.4 6.4 11.7 9V18.5H19.8Z") to ("M1 2V21M21 2V21")
    "lurk" -> (if (on) "M2 5H20V20.5H2ZM4.5 9.5V14H17.5V9.5ZM7 10.5H9.5V13H7ZM12.5 10.5H15V13H12.5Z" else "M1 16H21V19.5H1Z") to (if (on) "M2 5L0.8 1.5M20 5L21.2 1.5M11 5V7.5" else "M4 13.5H18M7 16V13.5M15 16V13.5")
    "palm" -> (if (on) "M9.6 21.5Q10.4 14.5 11.2 9.5L12.9 9.8Q12.3 15 12.6 21.5ZM12 9.8Q7.5 6 2.6 11.6Q3.4 5.6 8.6 6.2Q6 3.6 4 4.2Q7.6 0.8 12 7Q15.6 0.8 19.4 3.6Q17 3.8 15.2 6.2Q20.4 5.6 20.4 11.6Q16.4 6.4 12 9.8Z" else "") to (if (on) "M5.4 18.2A9.6 9.6 0 0 1 2.2 14M16.6 18.2A9.6 9.6 0 0 0 19.8 14M7 21.5H16" else "M10.6 21Q11.4 14 12 9M12 9Q8 5.5 3 11M12 9Q9 3.5 5 4M12 9Q15 3 19 4M12 9Q17 5.5 20 11")
    "critter" -> (if (on) "M8 2h6v2h4v2h2v-2h2v4h-2v6h-2v4h-2v-2h-4v4h-2v-4h-4v2h-2v-4h-2v-6h-2v-4h2v2h2v-2h4zM8 10v4h6v-6h-6zM10 10h2v2h-2zM18 18h2v2h-2zM4 18v2h-2v-2z" else "M8 2h6v2h4v2h2v4h2v6h-2v-4h-2v8h-2v-4h-4v4h-2v-4h-4v4h-2v-8h-2v4h-2v-6h2v-4h2v-2h4zM8 10v4h6v-6h-6zM10 10h2v2h-2z") to ""
    "rollup" -> (if (on) "M2.5 2H19.5V5H2.5ZM4 6.5H18V8.5H4ZM10.6 21Q10.5 14.5 14.5 11.2Q16 16.5 11.6 21ZM9.8 21Q4.5 19.5 5 13.5Q9.5 15 9.8 21ZM12.8 21Q14.5 17.6 17.8 17.8Q17 20.6 12.8 21Z" else "M2.5 2H19.5V5H2.5ZM4 7H18V9.5H4ZM4 11H18V13.5H4ZM4 15H18V17.5H4ZM8.5 19H13.5V20.5H8.5Z") to "M2.5 5V21M19.5 5V21"
    "tophat" -> (if (on) "M1 9.5Q11 12.5 21 9.5Q20 13 11 13Q2 13 1 9.5ZM6.4 13.8Q11 14.8 15.6 13.8L16 20.5Q11 22 6 20.5Z" else "M6 4Q11 2.6 16 4L15.5 11.5H6.5ZM6.4 13H15.6L15.4 15.5Q11 17 6.6 15.5ZM1 15.2L5.4 15.8Q11 18.4 16.6 15.8L21 15.2Q19.5 19.5 11 19.5Q2.5 19.5 1 15.2Z") to (if (on) "M11 0.8A2.9 2.9 0 1 1 10.99 0.8ZM5.5 2L6.8 3.2M16.5 2L15.2 3.2M4.5 6.2H6M17.5 6.2H16" else "")
    "chime" -> (if (on) "M10.4 8.2L13.8 7.2L14.5 9.2L11.1 10.2ZM14 12.4Q16.6 10.6 18.8 12.8Q20.6 14.4 22 13.6V19.4Q19.4 20.6 17 18.4Q15 16.8 12.8 17.8Z" else "M9.2 8H12.8V10.2H9.2ZM7.8 14H14.2V22L11 20.2L7.8 22Z") to (if (on) "M11 0V1.6M12.9 9.6L14 13M6.8 11.2Q4 9.2 4.4 6.2Q5.2 1.8 11 1.8Q16.8 1.8 17.6 6.2Q18 9.2 15.2 11.2M7.2 6.8Q7.6 5 9.2 4.6M1.4 14.6H8.6M3.6 17.8H10M1.4 21H8" else "M11 0V1.6M11 10V14M6.8 11.2Q4 9.2 4.4 6.2Q5.2 1.8 11 1.8Q16.8 1.8 17.6 6.2Q18 9.2 15.2 11.2M7.2 6.8Q7.6 5 9.2 4.6")
    "chest" -> (if (on) "M2 13H20V21H2ZM3.4 6.5L4.4 2.6Q4.8 1 6.6 1H15.4Q17.2 1 17.6 2.6L18.6 6.5ZM4.4 12A2.2 2.2 0 0 1 8.8 12ZM13.2 12A2.2 2.2 0 0 1 17.6 12ZM8.6 9.6A2.4 2.4 0 0 1 13.4 9.6L13.2 10.4Q12.4 11 12.2 12H9.8Q9.6 11 8.8 10.4Z" else "M2 10.5Q2 5.5 6.5 5.5H15.5Q20 5.5 20 10.5ZM2 12H9V15H13V12H20V20H2Z") to ""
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
                if (solid.isNotEmpty()) drawPath(cutPath(kind, solid), color)
                if (lines.isNotEmpty()) {
                    if (kind == "float") drawPath(Pens.path(lines), ground.copy(alpha = 0.75f))
                    drawPath(Pens.path(lines), color, style = Stroke(1.5f, cap = StrokeCap.Round))
                }
            }
        }
    }
}

// the ball's things are cut out of it, whichever way round they are drawn (Qt fills even-odd)
private fun cutPath(kind: String, d: String) = Pens.path(d).also { if (kind in setOf("ball", "lump", "chime", "riddle", "critter", "cannon")) it.fillType = PathFillType.EvenOdd }

// the page marks' drawn kinds (ShapePip.qml): the outline, the solid part and the cut, by state
internal val shapedPips = setOf("route", "fin", "label", "keys", "window", "leaf", "seeds", "cap", "rooms", "heart", "splash", "blossom", "cube", "print", "porthole", "dish", "lump", "berry", "tower", "cobble", "button", "pod", "wagon", "crate", "sundown", "cannon", "moth", "riddle", "maple", "galleon")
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
        "splash" -> Triple((if (f || o) "" else "M10 3Q5 10 5 13A5 5 0 0 0 15 13Q15 10 10 3Z"), (if (f) "M10 3.5Q12 1 13.2 4.2Q17.5 2.5 16 7Q20 9 16.2 11Q18.5 15.5 13.8 14.6Q12.5 19.5 9.8 15.6Q5 18.5 5.6 13.4Q0.8 12.4 4.4 9.4Q1.8 4.6 6.8 5.4Q8 1.6 10 3.5ZM17 17a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM0.5 17.5a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0ZM17.6 2a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z" else (if (o) "M10 5Q14.5 4.5 15 9.5T10.5 15T5 10.5T10 5Z" else "")), "")
        "blossom" -> Triple((if (f) "M1 19Q8 18 12 13M6 17.5Q5 14 2.5 13" else (if (o) "" else "M10 9Q6.5 6 10 2Q13.5 6 10 9ZM11 9.7Q12.8 5.4 17.6 7.5Q15.8 12 11 9.7ZM10.6 10.8Q15.2 11.4 14.7 16.5Q10 15.8 10.6 10.8ZM9.4 10.8Q10 15.8 5.3 16.5Q4.8 11.4 9.4 10.8ZM9 9.7Q4.2 12 2.4 7.5Q7.2 5.4 9 9.7Z")), (if (f) "M12 8Q8.5 5 12 1Q15.5 5 12 8ZM13 8.7Q14.8 4.4 19.6 6.5Q17.8 11 13 8.7ZM12.6 9.8Q17.2 10.4 16.7 15.5Q12 14.8 12.6 9.8ZM11.4 9.8Q12 14.8 7.3 15.5Q6.8 10.4 11.4 9.8ZM11 8.7Q6.2 11 4.4 6.5Q9.2 4.4 11 8.7Z" else (if (o) "M10 9Q6.5 6 10 2Q13.5 6 10 9ZM11 9.7Q12.8 5.4 17.6 7.5Q15.8 12 11 9.7ZM10.6 10.8Q15.2 11.4 14.7 16.5Q10 15.8 10.6 10.8ZM9.4 10.8Q10 15.8 5.3 16.5Q4.8 11.4 9.4 10.8ZM9 9.7Q4.2 12 2.4 7.5Q7.2 5.4 9 9.7Z" else "")), "")
        "cube" -> Triple((if (f || o) "" else "M10 9L18 13L10 17L2 13Z"), (if (f) "M2.5 11L9.5 14.5V20L2.5 16.5ZM17.5 11L10.5 14.5V20L17.5 16.5ZM10 6.5L17 10L10 13.5L3 10ZM6 8.2Q6 2 10 1Q14 2 14 8.2Q10 10.5 6 8.2Z" else (if (o) "M2.5 8L9.5 11.5V18.5L2.5 15ZM17.5 8L10.5 11.5V18.5L17.5 15ZM10 3L17 6.5L10 10L3 6.5Z" else "")), "")
        "print" -> Triple((if (f || o) "" else "M10 17.04Q9.14 14.88 8.13 12.79L3.52 7.32Q3.09 5.81 4.67 5.95Q7.12 7.03 8.85 6.31L9.28 4.22Q10 2.86 10.72 4.22L11.15 6.31Q12.88 7.03 15.33 5.95Q16.91 5.81 16.48 7.32L11.87 12.79Q10.86 14.88 10 17.04Z"), (if (f) "M10 19.5Q8.8 16.5 7.4 13.6L1 6Q0.4 3.9 2.6 4.1Q6 5.6 8.4 4.6L9 1.7Q10 -0.2 11 1.7L11.6 4.6Q14 5.6 17.4 4.1Q19.6 3.9 19 6L12.6 13.6Q11.2 16.5 10 19.5Z" else (if (o) "M10 17.04Q9.14 14.88 8.13 12.79L3.52 7.32Q3.09 5.81 4.67 5.95Q7.12 7.03 8.85 6.31L9.28 4.22Q10 2.86 10.72 4.22L11.15 6.31Q12.88 7.03 15.33 5.95Q16.91 5.81 16.48 7.32L11.87 12.79Q10.86 14.88 10 17.04Z" else "")), if (f) "M10 15.5V5M8.9 13L4 7M11.1 13L16 7" else "")
        "porthole" -> Triple(if (f) "M10 1.5A8.5 8.5 0 1 1 9.99 1.5Z" else "M10 2.5A7.5 7.5 0 1 1 9.99 2.5Z" + (if (o) "" else "M10 5.5A4.5 4.5 0 1 1 9.99 5.5Z"), (if (f) "M10 5.5A4.5 4.5 0 1 1 9.99 5.5ZM9 2.4h2v1.6h-2ZM9 16h2v1.6h-2ZM2.4 9h1.6v2h-1.6ZM16 9h1.6v2h-1.6Z" else (if (o) "M10 5.5A4.5 4.5 0 1 1 9.99 5.5Z" else "")), "")
        "dish" -> Triple("M1.5 14.5A8.5 3.6 0 1 1 18.5 14.5A8.5 3.6 0 1 1 1.5 14.5Z" + (if (o || f) "" else "M4.8 14.3A5.2 1.8 0 1 1 15.2 14.3A5.2 1.8 0 1 1 4.8 14.3Z") + (if (f) "M6 5Q4.8 3.8 6 2.5T6 0.5M10 5Q8.8 3.8 10 2.5T10 0.5M14 5Q12.8 3.8 14 2.5T14 0.5" else ""), if (o || f) "M5 14.2Q5 7 10 7Q15 7 15 14.2Q10 16.6 5 14.2Z" else "", "")
        "lump" -> Triple(if (f || o) "" else "M10 8.5A3.5 3.5 0 1 1 9.99 8.5Z", if (f) "M2.8 11.5A7.2 7.2 0 1 1 17.2 11.5A7.2 7.2 0 1 1 2.8 11.5ZM5.1 14.1L6.4 16.3L7.9 14.4L8.3 7.4L5.7 7.2ZM10.6 7.6L10.2 10.8L13.4 11.2L13.8 8ZM10.2 14.9A1.8 1.8 0 1 0 13.8 14.9A1.8 1.8 0 1 0 10.2 14.9ZM8.6 4.4L8.6 2.9L11 1.1L13.4 2.9L13.2 4.9L11 4.2ZM16.7 8.6L18.6 8L19 10.1L17.1 10.5Z" else if (o) "M10 6A5.5 5.5 0 1 1 9.99 6Z" else "", "")
        "berry" -> Triple(if (f || o) "" else "M10 8L13.5 12L10 16L6.5 12Z", if (f) "M10 5Q18 2.5 17 9Q15.5 15.5 10 19.5Q4.5 15.5 3 9Q2 2.5 10 5ZM10 4L4.5 0.8L9 1.2L10 0L11 1.2L15.5 0.8Z" else if (o) "M10 2L14.5 7.5V13L10 18.5L5.5 13V7.5Z" else "", if (f) "M7 8.5V9M13 8.5V9M10 11V11.5M7.5 13V13.5M12.5 13V13.5" else "")
        "tower" -> Triple(if (f) "M5.5 11L3.5 19M14.5 11L16.5 19M5 13L16 18M15 13L4 18" else if (o) "" else "M7 12.5V17.5H13V12.5M7 12.5A3 1.4 0 1 0 13 12.5A3 1.4 0 1 0 7 12.5Z", if (f) "M2.5 5L10 0.5L17.5 5ZM5 6H15V11.5H5Z" else if (o) "M10 1L14.5 7.5H12.5L16 13H11.2V18.5H8.8V13H4L7.5 7.5H5.5Z" else "", "")
        "cobble" -> Triple(if (f) "M5.5 7L7 17M14.5 7L13 17M10 2.5V0.8" else if (o) "" else "M3 14Q3 8.5 9 8.5Q17 8.5 17 14Q17 17 13 17H7Q3 17 3 14Z", if (f) "M10 2L16 7H4ZM6.5 17H13.5V19H6.5ZM10.2 8Q13 11.5 11.8 14.2Q11.3 15.5 10 15.5Q7.8 15.5 8 13Q9.8 11.5 10.2 8Z" else if (o) "M2.5 14Q2.5 8 9 8Q17.5 8 17.5 14Q17.5 17.5 13 17.5H7Q2.5 17.5 2.5 14Z" else "", if (o && !f) "M5.5 12.5Q6.5 10.5 9 10.5" else "")
        "button" -> Triple(if (f) "M2.5 13Q0.5 5 6.5 1.2L12.5 2.6" else if (o) "" else "M10 5L14.3 7.5V12.5L10 15L5.7 12.5V7.5ZM8 11.5L12 8.5", if (f) "M1.5 14.5H18.5V18.5H1.5Z" else if (o) "M2.5 4H17.5V16.5H2.5ZM2.5 6.5V8.7H17.5V6.5ZM5 11V13.8H9V11Z" else "", if (f) "M4.5 13.5Q4.5 7.5 10 7.5Q15.5 7.5 15.5 13.5Z" else "")
        "pod" -> Triple(if (f) "M2.5 14A7.5 10 0 0 1 17.5 14" else if (o) "" else "M10 6A4 4 0 1 1 9.99 6ZM8.4 9.4Q8.8 8.3 9.9 8.1", if (f) "M1 14.5H19V18H1ZM10 8L11.8 11.2L10 14L8.2 11.2Z" else if (o) "M10 1Q16.5 6.5 14.8 12.5Q13.4 17 10 19Q6.6 17 5.2 12.5Q3.5 6.5 10 1Z" else "", if (o && !f) "M10 4.5V15.5M7.6 7.5Q7 11 8.4 14M12.4 7.5Q13 11 11.6 14" else "")
        "wagon" -> Triple(if (f) "M10 1.5A8.5 8.5 0 1 1 9.99 1.5ZM10 2V18M2 10H18M4.3 4.3L15.7 15.7M15.7 4.3L4.3 15.7" else if (o) "" else "M10 4.5A5.5 5.5 0 1 1 9.99 4.5ZM5 12Q8 5 15 9M6 7Q12 8 12.5 15M7.5 14.5Q9 8 13.5 6", if (f) "M10 7A3 3 0 1 1 9.99 7Z" else if (o) "M3.5 2.5H7.2V10A2.8 3.6 0 0 0 12.8 10V2.5H16.5V10.5A6.5 7.5 0 0 1 3.5 10.5Z" else "", if (o && !f) "M5.3 5V5.4M5.4 9.6V10M14.7 5V5.4M14.6 9.6V10M10 15.6V15.9" else "")
        "crate" -> Triple(if (f || o) "" else "M8 3Q11.8 2 12.4 6Q12.6 9.5 11.4 11.2H7.8Q6.4 6 8 3ZM8 13.4H11.6V15.6Q9.8 17.8 8 15.6Z", if (f) "M2.5 7H17.5V19H2.5ZM5 10.5V14H15V10.5ZM2.5 6L0.5 1.5L8.5 3.2L9.6 6ZM17.5 6L19.5 1.5L11.5 3.2L10.4 6Z" else if (o) "M2.5 3H17.5V18H2.5Z" else "", if (o && !f) "M4.5 5.2L15.5 15.8M15.5 5.2L4.5 15.8" else "")
        "sundown" -> Triple(if (f || o) "" else "M4.5 12.5Q5 8.5 9.5 8.5Q15.5 8.5 15.5 12Q15.5 15 10 15Q4.5 15 4.5 12.5Z", if (f) "M10 0.8A9.2 9.2 0 1 1 9.99 0.8Z" else if (o) "M7.5 18L8 15.6L1.8 9.5Q2.6 2.5 10 2.5Q17.4 2.5 18.2 9.5L12 15.6L12.5 18Z" else "", if (f) "M9.4 18Q9.6 13 10.4 9.5M10.4 9.5Q7 7 3.8 11.5M10.4 9.5Q7.6 4.4 4.6 6M10.4 9.5Q12.6 4 15.8 5.6M10.4 9.5Q14.2 7 16.4 11.5" else if (o) "M10 15V5M8.5 15L5.2 6.6M11.5 15L14.8 6.6" else "")
        "cannon" -> Triple(if (f) "" else if (o) "" else "M6 7H14V13H6ZM10 7V10M8 10V13", if (f) "M8.6 2H11.4V8H13.5V11H18.5V18H1.5V11H6.5V8H8.6Z" else if (o) "M7.3 2h5.4v1.8h3.6v1.8h1.8v3.6h1.8v5.4h-1.8v-3.6h-1.8v7.2h-1.8v-3.6h-3.6v3.6h-1.8v-3.6h-3.6v3.6h-1.8v-7.2h-1.8v3.6h-1.8v-5.4h1.8v-3.6h1.8v-1.8h3.6zM7.3 9.2v3.6h5.4v-5.4h-5.4zM9.1 9.2h1.8v1.8h-1.8z" else "", "")
        "moth" -> Triple(if (f) "M9.6 5.5Q8.5 2.5 6.5 1.5M10.4 5.5Q11.5 2.5 13.5 1.5" else if (o) "" else "M4 4.5H16V15.5H4ZM9 4.5L11.2 8.5L8.4 11.5L10.5 15.5", if (f) "M10 5.5L10.8 8Q14.5 3.5 19.5 4.5Q19.6 10.4 13.4 11.4Q17 12.6 15.6 17.8Q12 17.6 10 13.5Q8 17.6 4.4 17.8Q3 12.6 6.6 11.4Q0.4 10.4 0.5 4.5Q5.5 3.5 9.2 8Z" else if (o) "M9.4 19Q8.6 10 12.4 1.5Q12.2 10 10.8 19ZM9.3 16.5L2.5 13.8Q6.5 11.6 9.3 14.2ZM9.6 11.8L4 8.6Q8 7 10 9.8ZM10.6 7.4L6.8 4.2Q10 3.4 11.3 5.8ZM11.1 16.5L17.6 12.6Q13.6 11.2 11.2 14.2ZM11.6 11.8L17.4 7.4Q13.4 6.6 11.9 9.6Z" else "", if (f) "M4.5 7.4V7.6M15.5 7.4V7.6" else if (o) "" else "")
        "riddle" -> Triple(if (f) "" else if (o) "" else "M4 16L13 7M13.2 6.8Q12.6 4.4 15.6 3.2Q17 6.4 14.6 7.2Z", if (f) "M5.2 2.5Q10 1.2 14.8 2.5L14.2 13H5.8ZM0.5 12.6L5 13.4Q10 16.4 15 13.4L19.5 12.6Q18 17.8 10 17.8Q2 17.8 0.5 12.6Z" else if (o) "M8.2 1.5A6.7 6.7 0 1 1 8.19 1.5ZM8.2 4.2A4 4 0 1 0 8.21 4.2ZM12.2 14L14 12.2L19 17.2L17.2 19Z" else "", if (f) "M6.6 10.4Q10 11.6 13.4 10.4" else if (o) "" else "")
        "maple" -> Triple(if (f) "M10 13L11 19.4" else if (o) "M7.6 19.2Q7.4 14.5 9.8 10.5" else "M9.5 18.5Q8.5 10.5 12.5 3M9.3 11Q8 8.5 5.5 7.5", if (f) "M10.0 12.6L8.8 12.4L7.0 13.4L7.6 11.5L6.7 11.6L5.4 11.7L2.0 10.8L5.0 9.1L6.4 8.7L5.0 7.4L3.3 3.9L6.9 5.2L8.4 6.4L8.5 4.2L10.0 0.4L11.5 4.2L11.6 6.4L13.1 5.2L16.7 3.9L15.0 7.4L13.6 8.7L15.0 9.1L18.0 10.8L14.6 11.7L13.3 11.6L12.4 11.5L13.0 13.4L11.2 12.4Z" else if (o) "M9 12.4Q6.4 5.6 10.4 1.6L11 3.6L13.2 0.8L13.4 3.2L16.4 1.6L15.6 4.2L18.6 4L16.6 6.2L18.8 7.8L15.4 8.2L16 10.6L13 9.6L12.6 12L10.8 10.8Z" else "", "")
        "galleon" -> Triple(if (f) "M10 0.8V13M10 0.8L13.4 1.9L10 3" else if (o) "" else "M6.2 4.6Q10 3 13.8 4.6L12.8 15.4Q10 16.8 7.2 15.4ZM8.8 7.6V7.8M11.4 9.8V10M9.2 12.4V12.6", if (f) "M0.8 12.5L5 13.8H15L19.2 11.5Q18.6 18.8 14.5 18.8H5.5Q1.6 18.8 0.8 12.5ZM3.6 4Q10 5.4 16.4 4Q19 8.4 16.4 12Q10 10.4 3.6 12Q6 8 3.6 4Z" else if (o) "M2.5 7.5H13.5V18.5H2.5ZM2.2 6.5Q1.6 3.4 4.6 3.4Q5.8 1.2 8.2 2.2Q11 1 11.8 3.4Q14.6 3.4 13.8 6.5ZM14.5 9H16Q18.8 9 18.8 13Q18.8 17 16 17H14.5V15H15.6Q16.8 15 16.8 13Q16.8 11 15.6 11H14.5Z" else "", if (f) "" else if (o) "M6 10.5V15.5M10 10.5V15.5" else "")
        else -> Triple("", "", "")
    }
}
// the fin over the focused page's wave (Workspaces.qml's), in the 20-unit box
internal const val FIN = "M4 14Q9 10 11 2Q14 9 17 14Z"

// one page mark in a 20-unit box filling the canvas; `span` the units its cell spans either side of the box, for the
// route and the key board, which run through every page
internal fun DrawScope.shapePip(kind: String, focused: Boolean, full: Boolean, ink: Color, soft: Color, cut: Color, span: Float, red: Color = cut) =
    scale(size.width / 20f, pivot = Offset.Zero) {
        val (line, solid, mark) = pipPaths(kind, focused, full)
        val through = soft.copy(alpha = 0.6f * soft.alpha)
        if (kind == "route") drawLine(through, Offset(-span, 10f), Offset(20f + span, 10f), 1.5f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(2f, 2f)))
        if (kind == "keys") drawLine(through, Offset(-span, 2f), Offset(20f + span, 2f), 2f)
        if (kind == "rooms") { drawLine(through, Offset(-span, 10f), Offset(3f, 10f), 1.5f); drawLine(through, Offset(17f, 10f), Offset(20f + span, 10f), 1.5f) }
        val a = if (focused || full) 1f else 0.55f
        if (line.isNotEmpty()) drawPath(Pens.path(line), ink.copy(alpha = ink.alpha * a), style = Stroke(if (kind == "route" && focused) 2.5f else 1.5f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        if (solid.isNotEmpty()) drawPath(cutPath(kind, solid), ink)
        if (kind == "button" && mark.isNotEmpty()) drawPath(Pens.path(mark), red) // the red button, the only red one in its look
        else if (mark.isNotEmpty()) drawPath(Pens.path(mark), cut, style = Stroke(1.5f, cap = StrokeCap.Round))
    }
