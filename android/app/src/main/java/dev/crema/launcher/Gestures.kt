package dev.crema.launcher

import android.content.Context
import androidx.compose.animation.core.animate
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.animation.core.spring
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.unit.Velocity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

// The drawer as the Pixel Launcher moves it: it follows the finger up from home, and down again from the top of its
// list; let go, it settles open or shut by the fling's speed, or by how far it came when the finger was slow, on a
// critically damped spring. One progress value, 0 shut to 1 open, drives the drawer and the home fading behind it.
class DrawerMotion(private val scope: CoroutineScope) {
    var progress by mutableFloatStateOf(0f)
        private set
    var height = 1f // px the drawer travels: the screen's height
    private var settling: Job? = null
    // derived: a reader recomposes only when the drawer goes from shut to open or back, not on every frame of a drag
    private val openState = androidx.compose.runtime.derivedStateOf { progress > 0f }
    val open get() = openState.value
    // heading shut: from the moment a close starts (any settle or call to 0, or the finger moving it down) until it
    // heads open again; the drawer's keyboard leaves on it, so it goes with the drawer and never after it
    var closing by androidx.compose.runtime.mutableStateOf(false)
        private set
    // at rest fully open: the settle ended there, no finger on it. The drawer's keyboard comes up on it (once an opening),
    // never mid-swipe and never on a half swipe that falls back
    var restedOpen by androidx.compose.runtime.mutableStateOf(false)
        private set

    var forSearch = false // opened by "Swipe down opens: Search": its keyboard comes whatever Home settings say
    var onOpenPoint: () -> Unit = {} // the finger carried it past where a slow release opens it (a feel, in HomeActivity)

    fun dragBy(dyPx: Float) { // finger moved by dy (down is positive)
        settling?.cancel()
        restedOpen = false
        if (dyPx != 0f) closing = dyPx > 0
        val was = progress
        progress = (progress - dyPx / height).coerceIn(0f, 1f)
        if (opens(was, progress)) onOpenPoint()
    }

    fun shut() { settling?.cancel(); restedOpen = false; closing = true; progress = 0f } // at once: home left for an app, as the Pixel's rest state

    // velocity: px/s, down positive. Fast flings decide; slow releases go to the nearer end
    fun settle(velocity: Float) = to(when {
        velocity < -FLING -> 1f
        velocity > FLING -> 0f
        else -> if (progress > OPEN_AT) 1f else 0f
    }, velocity)

    fun to(target: Float, velocity: Float = 0f) {
        settling?.cancel()
        restedOpen = false
        closing = target == 0f
        settling = scope.launch {
            // stiffness 800: about the Pixel Launcher's settle, a flick is open in a frame or two
            animate(progress, target, initialVelocity = -velocity / height, animationSpec = spring(dampingRatio = 1f, stiffness = 800f)) { v, _ -> progress = v }
            restedOpen = target == 1f // after the last frame: the keyboard's own motion never overlaps the drawer's
        }
    }

    // the drawer's list: a pull down at its top closes the drawer, and while it is not fully open, scrolling up opens it
    val nested = object : NestedScrollConnection {
        override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
            if (source == NestedScrollSource.UserInput && available.y < 0 && progress < 1f) { dragBy(available.y); return Offset(0f, available.y) }
            return Offset.Zero
        }
        override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
            if (source == NestedScrollSource.UserInput && available.y > 0) { dragBy(available.y); return Offset(0f, available.y) }
            return Offset.Zero
        }
        override suspend fun onPreFling(available: Velocity): Velocity {
            if (progress < 1f) { settle(available.y); return available }
            return Velocity.Zero
        }
    }

    companion object {
        const val FLING = 1000f // px/s, about where the Pixel Launcher takes a flick as a decision
        const val OPEN_AT = 0.35f // a slow drag a third of the way up means open
        // on the way up only: the Pixel ticks once as the drawer commits, not again as it is pulled back
        fun opens(from: Float, to: Float) = from <= OPEN_AT && to > OPEN_AT
    }
}

// swipe down on home: the notification shade, as the Pixel Launcher opens it (StatusBarManager's own call, allowed to
// apps holding EXPAND_STATUS_BAR; quietly nothing where a phone refuses it). "expandSettingsPanel": quick settings
fun expandShade(ctx: Context, panel: String = "expandNotificationsPanel") {
    try {
        val sb = ctx.getSystemService("statusbar")
        sb.javaClass.getMethod(panel).invoke(sb)
    } catch (e: Exception) {
        android.util.Log.w("crema", "shade", e)
    }
}

// a swipe down on home: two fingers, quick settings; one, the shade or the drawer with its search (it raises the
// keyboard once at rest, DrawerMotion.restedOpen), as Home settings' "Swipe down opens" has it
fun pullDown(ctx: Context, drawer: DrawerMotion, fingers: Int) = when {
    fingers > 1 -> expandShade(ctx, "expandSettingsPanel")
    HomePrefs.swipeDown(ctx) == "search" -> { drawer.forSearch = true; drawer.to(1f) }
    else -> expandShade(ctx)
}

// an app opens out of its tapped icon: the system's scale-up from the icon's bounds, the open motion Android 16 still
// lets a launcher that isn't the system's ask for (short: about 200 ms). The way back is not ours: going home, back or
// the swipe, the system runs its own close (the launcher's remote transitions need signature permissions), so none is faked.
// `inView`: the icon in the view's own pixels (boundsInRoot); returns the icon on screen (the app's sourceBounds) and the options
fun openFrom(view: android.view.View, inView: androidx.compose.ui.geometry.Rect): Pair<android.graphics.Rect, android.os.Bundle> {
    val r = android.graphics.Rect(kotlin.math.round(inView.left).toInt(), kotlin.math.round(inView.top).toInt(), kotlin.math.round(inView.right).toInt(), kotlin.math.round(inView.bottom).toInt())
    val opts = android.app.ActivityOptions.makeScaleUpAnimation(view, r.left, r.top, r.width(), r.height()).toBundle()
    val at = IntArray(2).also { view.getLocationOnScreen(it) }
    r.offset(at[0], at[1])
    return r to opts
}

// whether a release after a home drag was a swipe down to the shade rather than a slip of the finger
fun isPullDown(totalDy: Float, velocity: Float) = totalDy > 60f && (velocity > 300f || totalDy > 160f)

// home's vertical swipes, seen in the Initial pass so children never take them first. Only while the drawer is shut:
// once open, its own list (DrawerMotion.nested) moves it
suspend fun androidx.compose.ui.input.pointer.PointerInputScope.homeSwipes(drawer: DrawerMotion, carrying: () -> Boolean, covered: () -> Boolean, onShade: (fingers: Int) -> Unit) {
    val pass = androidx.compose.ui.input.pointer.PointerEventPass.Initial
    awaitEachGesture {
        val down = awaitFirstDown(requireUnconsumed = false, pass = pass)
        Widgets.under = null; Widgets.stackUnder = false // a widget under this down sets it again, after this (its own Initial pass runs below home's)
        if (drawer.open || covered()) return@awaitEachGesture
        val vt = androidx.compose.ui.input.pointer.util.VelocityTracker().apply { addPosition(down.uptimeMillis, down.position) }
        var total = Offset.Zero
        var dragging = false
        var moving = 0f // the velocity through the moves: the lift itself often lands on the last move's spot later, reading 0
        var fingers = 1 // the most down at once: two on a swipe down mean quick settings
        while (true) {
            val e = awaitPointerEvent(pass)
            fingers = maxOf(fingers, e.changes.count { it.pressed })
            val c = e.changes.firstOrNull { it.id == down.id } ?: break
            if (carrying()) { if (dragging) drawer.settle(0f); break } // an app is being carried: the finger is the drag's now
            if (!dragging && c.uptimeMillis - down.uptimeMillis > viewConfiguration.longPressTimeoutMillis) break // a hold, not a swipe
            vt.addPosition(c.uptimeMillis, c.position)
            if (!c.pressed) {
                if (dragging) {
                    val vy = vt.calculateVelocity().y.takeIf { it != 0f } ?: moving
                    if (drawer.progress == 0f && isPullDown(total.y, vy)) onShade(fingers) else drawer.settle(vy)
                }
                break
            }
            val d = c.position - c.previousPosition
            total += d
            vt.calculateVelocity().y.let { if (it != 0f) moving = it }
            if (!dragging && kotlin.math.abs(total.y) > viewConfiguration.touchSlop && kotlin.math.abs(total.y) > kotlin.math.abs(total.x) * 1.2f) {
                // a list widget that can scroll this way scrolls, as the Pixel's do: consumed here, its view would get a cancel
                if (Widgets.stackUnder || Widgets.under?.let { (v, at) -> v.get()?.let { Widgets.scrolls(it, at.x, at.y, if (total.y < 0) 1 else -1) } } == true) break
                dragging = true
            }
            if (dragging) {
                c.consume()
                if (total.y < 0 || drawer.open) drawer.dragBy(d.y)
            }
        }
    }
}
