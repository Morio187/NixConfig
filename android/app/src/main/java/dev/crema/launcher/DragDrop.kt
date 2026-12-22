package dev.crema.launcher

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.pointer.PointerInputScope
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.math.abs

// Drag and drop on home, as the Pixel Launcher does it: hold an app, its menu shows; move the finger and the menu goes
// and the app comes with it. It drops onto another app (a folder), a folder (into it), a dock slot (they swap), a place
// on the grid (it moves there) or the Remove zone at the top. Every drop target reports where it sits (`at`), in the
// window's coordinates, and the drop goes to whatever is under the finger.
class DragState {
    var key by mutableStateOf<String?>(null) // what is being carried: a home entry or an app key from the drawer
        private set
    var from by mutableStateOf("") // the place it was taken from: "grid:i" (page 1), "cell:p:i", "dock", "drawer" or "folder:…"
        private set
    var finger by mutableStateOf(Offset.Zero)
        private set
    // "home:<place>|<entry>", "dock:<i>", "grid:<i>", "cell:<p>:<i>", "remove": bounds. A plain map, not state: every tile writes
    // its place on every layout, which is every frame of a page swipe, and only a drop reads them
    val targets = HashMap<String, Rect>()
    val dragging get() = key != null

    var onEnterRemove: () -> Unit = {} // the Remove zone reached under the finger (a feel, in HomeActivity)
    private var overRemove = false
    var grab = Offset.Zero // where on the plate it was taken: the lifted icon keeps that place under the finger
        private set
    fun start(k: String, source: String, at: Offset, grabbed: Offset = Offset.Zero) { key = k; from = source; finger = at; grab = grabbed; overRemove = false }
    fun move(to: Offset) {
        finger = to
        val over = targets["remove"]?.contains(to) == true
        if (over && !overRemove) onEnterRemove()
        overRemove = over
    }
    fun end(): Pair<String, String?>? { // (what, the target under the finger) — then idle again
        val k = key ?: return null
        // the smallest target under the finger wins: a cell before the page area around it
        val under = targets.entries.filter { (name, r) -> r.contains(finger) && !(name.startsWith("home:") && name.endsWith("|$k")) }
        val t = under.minByOrNull { it.value.width * it.value.height }?.key
        key = null
        return k to t
    }
    fun cancel() { key = null }
    var onDrop: (from: String, key: String, target: String?) -> Unit = { _, _, _ -> } // home decides what a drop means
    fun finish() { val src = from; end()?.let { (k, t) -> onDrop(src, k, t) } }
}

// whether the list or pages a tile sits in are moving: a touch that stops them only stops them, as on the Pixel
val LocalMoving = androidx.compose.runtime.staticCompositionLocalOf<() -> Boolean> { { false } }

// one tile's gesture: a tap opens, a hold shows the menu (with a haptic), and a hold then a move carries it. `origin`
// turns a local position into the window's
suspend fun PointerInputScope.tileGesture(
    onTap: () -> Unit, onHold: () -> Unit, onLift: (Offset) -> Unit, onCarry: (Offset) -> Unit, onDrop: () -> Unit, origin: () -> Offset,
    moving: () -> Boolean = { false },
) = awaitEachGesture {
    val down = awaitFirstDown(requireUnconsumed = false)
    val stopping = moving() // read at the touch, before the list's own handler (the parent's, after ours) stops it
    down.consume() // a touch that starts on an app is the app's: home's own long-press must not fire under it
    // a hold: no lift and no move past the touch slop before the long-press time
    val upEarly = withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
        while (true) {
            val c = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: return@withTimeoutOrNull true
            if (!c.pressed) return@withTimeoutOrNull true
            if ((c.position - down.position).getDistance() > viewConfiguration.touchSlop) return@withTimeoutOrNull false
        }
        false // never reached: the loop only returns
    }
    when (upEarly) {
        true -> { if (!stopping) onTap(); return@awaitEachGesture }
        false -> return@awaitEachGesture // moved before the hold: a swipe or scroll, not ours
        null -> onHold()
    }
    var carrying = false
    while (true) {
        val c = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
        if (!c.pressed) break
        if (!carrying && (c.position - down.position).getDistance() > viewConfiguration.touchSlop) { carrying = true; onLift(origin() + c.position) }
        if (carrying) { c.consume(); onCarry(origin() + c.position) }
    }
    if (carrying) onDrop()
}

// a drop on the grid: the index of the grid place nearest the finger among the places that reported themselves
fun nearestPlace(targets: Map<String, Rect>, finger: Offset): Int? =
    targets.filterKeys { it.startsWith("grid:") }.minByOrNull { (_, r) -> abs(r.center.x - finger.x) + abs(r.center.y - finger.y) }
        ?.key?.removePrefix("grid:")?.toIntOrNull()
