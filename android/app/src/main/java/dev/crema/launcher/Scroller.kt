package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.LazyGridState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

// The drawer's fast scroller, as the Pixel Launcher's: a thin thumb on the right edge shows where the list is; touch
// or drag along the edge and the list jumps letter by letter, with the letter in a bubble beside the finger and a
// tick of haptics per letter. The thumb's place is read in the draw phase only, so scrolling never recomposes it
fun sections(labels: List<String>): List<Pair<String, Int>> {
    val out = ArrayList<Pair<String, Int>>()
    labels.forEachIndexed { i, l ->
        val c = l.trim().firstOrNull()?.uppercaseChar()
        val s = if (c != null && c.isLetter()) c.toString() else "#"
        if (out.lastOrNull()?.first != s) out += s to i
    }
    return out
}

@Composable
fun FastScroller(grid: LazyGridState, labels: List<String>, look: Look, p: Palette, modifier: Modifier = Modifier, onHeld: (IntRange?) -> Unit = {}) {
    val secs = remember(labels) { sections(labels) }
    if (secs.size < 2) return
    var letter by remember { mutableStateOf<String?>(null) }
    // a list that fits on one screen has nothing to scroll: no scroller at all
    val scrolls by remember(grid) { derivedStateOf { grid.canScrollForward || grid.canScrollBackward } }
    if (!scrolls && letter == null) return
    var y by remember { mutableStateOf(0f) }
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val density = LocalDensity.current
    BoxWithConstraints(modifier.fillMaxHeight().width(32.dp).testTag("scroller")
        .pointerInput(secs) {
            awaitEachGesture {
                val down = awaitFirstDown()
                down.consume()
                fun at(py: Float) {
                    y = py.coerceIn(0f, size.height.toFloat())
                    val i = (y / size.height * secs.size).toInt().coerceIn(0, secs.lastIndex)
                    if (secs[i].first != letter) {
                        letter = secs[i].first
                        onHeld(secs[i].second until (secs.getOrNull(i + 1)?.second ?: labels.size))
                        Haptics.play(haptics, HapticFeedbackType.SegmentFrequentTick, "letter")
                        scope.launch { grid.scrollToItem(secs[i].second) }
                    }
                }
                at(down.position.y)
                while (true) {
                    val e = awaitPointerEvent()
                    val c = e.changes.firstOrNull { it.id == down.id } ?: break
                    if (!c.pressed) break
                    c.consume(); at(c.position.y)
                }
                letter = null
                onHeld(null)
            }
        }
        .drawBehind {
            // the thumb: where the first visible row sits in the whole list
            val info = grid.layoutInfo
            val total = info.totalItemsCount
            val seen = info.visibleItemsInfo.size
            if (total <= seen || letter != null) return@drawBehind
            val h = 40.dp.toPx(); val w = 4.dp.toPx()
            val f = grid.firstVisibleItemIndex.toFloat() / (total - seen).coerceAtLeast(1)
            drawRoundRect(p.inkFaint, Offset(size.width - w - 4.dp.toPx(), f.coerceIn(0f, 1f) * (size.height - h)), Size(w, h), CornerRadius(w / 2))
        }) {
        val l = letter
        if (l != null) {
            // the bubble, left of the edge at the finger's height
            val half = with(density) { 28.dp.toPx() }
            Box(Modifier.offset { IntOffset(-with(density) { 52.dp.roundToPx() }, (y - half).toInt().coerceIn(0, (constraints.maxHeight - 2 * half).toInt().coerceAtLeast(0))) }
                .requiredSize(56.dp).background(p.accent, CircleShape).testTag("scroller-letter"), contentAlignment = Alignment.Center) {
                Text(l, color = p.accentInk, fontFamily = look.world.display, fontSize = 26.sp.base)
            }
            // the track lights while held, so the finger's place reads
            Box(Modifier.align(Alignment.CenterEnd).fillMaxHeight().width(4.dp).background(p.accent.copy(alpha = 0.35f), RoundedCornerShape(2.dp)))
        }
    }
}
