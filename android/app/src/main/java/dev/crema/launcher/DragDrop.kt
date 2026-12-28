package dev.crema.launcher

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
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
    // "home:<place>|<entry>", "dock:<i>", "grid:<i>", "cell:<p>:<i>", "remove", "uninstall": bounds. A plain map, not state: every tile writes
    // its place on every layout, which is every frame of a page swipe, and only a drop reads them
    val targets = HashMap<String, Rect>()
    val dragging get() = key != null
    // more apps taken along, as the Pixel's: a second finger's tap on an app while one is carried adds it, (key, its place)
    val extra = mutableStateListOf<Pair<String, String>>()
    fun carries(k: String) = key != null && (k == key || extra.any { it.first == k })
    // only apps from home's pages join: the dock and the drawer hold no places to fill, folders and shortcuts don't stack
    fun add(k: String, source: String): Boolean {
        val ok = key != null && !carries(k) && listOf(from, source).all { it.startsWith("grid:") || it.startsWith("cell:") } &&
            listOf(key!!, k).all { Folder.of(it) == null && Shortcuts.of(it) == null }
        if (ok) extra.add(k to source)
        return ok
    }

    var onEnterRemove: () -> Unit = {} // the Remove or Uninstall zone reached under the finger (a feel, in HomeActivity)
    private var overRemove: String? = null
    var grab = Offset.Zero // where on the plate it was taken: the lifted icon keeps that place under the finger
        private set
    var scale = 1f // the lifted plate's drawn scale (a full page on a large display draws its tiles smaller): the ghost's too
        private set
    fun start(k: String, source: String, at: Offset, grabbed: Offset = Offset.Zero, drawn: Float = 1f) { key = k; from = source; finger = at; liftAt = Offset.Unspecified; away = false; grab = grabbed; scale = drawn; overRemove = null; claimed = null; TouchCancel.now = false }
    // held and let go where it was lifted, a thing from home stays: no target counts until the finger is a touch slop
    // away from the lift (home shrinks as it lifts and Remove comes in over row 1, under a finger that has not moved)
    var slop = 0f // the touch slop, set by home
    private var liftAt = Offset.Unspecified // where the finger was when it lifted: its first carried place (the lift itself took a slop)
    private var away by mutableStateOf(false) // state: the highlight (a derived target) reads it
    private val stays get() = !away && from != "drawer" && from != "picker"
    fun move(to: Offset) {
        finger = to
        if (liftAt == Offset.Unspecified) liftAt = to
        if ((to - liftAt).getDistance() > slop) away = true
        if (stays) return
        val over = listOf("remove", "uninstall").firstOrNull { targets[it]?.contains(to) == true }
        if (over != null && over != overRemove) onEnterRemove()
        overRemove = over
    }
    // the page in view (0 is page 1, n is app page n - 1), set by home: the pages beside it stay composed, their places don't count
    var page = 0
    private fun inView(name: String): Boolean {
        val place = name.removePrefix("home:").substringBefore("|")
        return when {
            place.startsWith("grid:") -> page == 0
            place.startsWith("cell:") || place.startsWith("page:") -> place.split(":")[1].toIntOrNull() == page - 1
            else -> true
        }
    }
    // a place home claims for a carried app whatever is under the finger: over a widget's cells, the place that widget
    // moves aside for (HomeActivity's room); Remove and Uninstall still come first
    var claim: () -> String? = { null }
    // the stack a carried widget would join here ("stack:<id>"), home's: the finger on a widget's middle, the size fits
    var stackAt: () -> String? = { null }
    var claimed: String? = null // the claim the last carry was let go on, till its drop reads it (not a TalkBack move's)
    // where a carried entry would land, the one answer for the highlight and the drop: what is under the finger (the
    // smallest: Remove, Uninstall, a dock slot, an entry's middle for a folder, a place), else the nearest place on the
    // page in view or in the dock, so a release anywhere on home lands. A widget: Remove, a page or another widget under
    // the finger, else the app page in view (page 1 holds no widgets: there it is none)
    fun target(): String? {
        val k = key ?: return null
        if (stays) return null
        val widget = k.startsWith("widget:")
        // out of an open folder, the finger still over it: the place of the app under it there (FolderSheet), else the nearest
        if (from.startsWith("folder:") && targets["fold"]?.contains(finger) == true)
            return targets.entries.filter { it.key.startsWith("fold:") }.minByOrNull { (it.value.center - finger).getDistanceSquared() }?.key
        val under = targets.entries.filter { (name, r) -> r.contains(finger) && inView(name) &&
            (if (widget) name == "remove" || name == "uninstall" || name.startsWith("page:") || name.startsWith("cell:") || name.startsWith("widget:") else !name.startsWith("page:")) &&
            !(name.startsWith("home:") && carries(name.substringAfter("|"))) }
        val u = under.minByOrNull { it.value.width * it.value.height }?.key
        if (widget && u != "remove" && u != "uninstall") stackAt()?.let { return it } // let go: it joins that one's stack
        if (!widget && u != "remove" && u != "uninstall") claim()?.let { return it }
        u?.let { return it }
        if (widget) return if (page > 0 && from == "picker") "page:${page - 1}" else null // a placed one let go off a page stays where it was
        return targets.entries.filter { (name, r) -> (name.startsWith("grid:") || name.startsWith("cell:") || name.startsWith("dock:")) && inView(name) && !r.isEmpty }
            .minByOrNull { (_, r) -> (r.center - finger).getDistanceSquared() }?.key
    }
    // the plate's last place under the finger (window), for the app that glides from there into its place: (key, at, when)
    var landing: Triple<String, Offset, Long>? = null
    fun end(): Pair<String, String?>? { // (what, where it lands) — then idle again
        val k = key ?: return null
        if (TouchCancel.now) { cancel(); return null } // Android took the touch away: everything stays where it was
        val t = target()
        claimed = t?.takeIf { it == claim() }
        landing = Triple(k, finger - grab, android.os.SystemClock.uptimeMillis())
        key = null; Widgets.carried = null // a carried widget's picture goes with it, or every app ring after stays hidden
        return k to t
    }
    fun cancel() { key = null; extra.clear(); Widgets.carried = null }
    var onDrop: (from: String, key: String, target: String?) -> Unit = { _, _, _ -> } // home decides what a drop means
    // the stack lands together: the first where it was let go, each next one in the place after, into the same folder, or off home
    fun finish() {
        val src = from; val more = extra.toList()
        val (k, t) = end() ?: return
        extra.clear()
        onDrop(src, k, t)
        var to = t; var prev = k
        for ((e, place) in more) { to = stackNext(to, prev) ?: return; onDrop(place, e, to); prev = e }
    }
}

// Android took the touch away (ACTION_CANCEL, read by HomeActivity off the raw event before Compose has it): Compose hands
// a cancel on to a gesture as a let go, so a carry would drop where the finger last was
object TouchCancel { @Volatile var now = false }

// where the next app of a stack goes, once `prev` went to `t` (as home's drop reads it); null: it stays where it was
fun stackNext(t: String?, prev: String): String? = when {
    t == null -> null
    t == "remove" -> t
    t.startsWith("home:") -> {
        val at = t.removePrefix("home:").substringBefore("|"); val on = t.substringAfter("|")
        // onto a shortcut an app takes its place; onto an app or folder it joins, so the next joins the folder that made
        if (Shortcuts.of(on) != null) stackNext(at, prev)
        else "home:$at|" + (Folder.of(on)?.let { Folder(it.name, (it.keys - prev) + prev) } ?: Folder("", listOf(on, prev))).entry()
    }
    t.startsWith("grid:") -> "grid:" + (t.removePrefix("grid:").toInt() + 1)
    t.startsWith("cell:") -> t.substringBeforeLast(":") + ":" + (t.substringAfterLast(":").toInt() + 1)
    else -> null // a dock slot holds one app: the rest stay home
}

// whether the list or pages a tile sits in are moving: a touch that stops them only stops them, as on the Pixel
val LocalMoving = androidx.compose.runtime.staticCompositionLocalOf<() -> Boolean> { { false } }

// a layout's local points in the window's, through every layer above it: home shrinks while something is carried, so
// "where it sits + the touch's offset" would drift from the finger
class ToWindow : (Offset) -> Offset { var at: androidx.compose.ui.layout.LayoutCoordinates? = null
    override fun invoke(p: Offset): Offset = at?.takeIf { it.isAttached }?.localToWindow(p) ?: p }

// one tile's gesture: a tap opens, a hold shows the menu (with a haptic), and a hold then a move carries it. `origin`
// turns a local position into the window's
suspend fun PointerInputScope.tileGesture(
    onTap: () -> Unit, onHold: () -> Unit, onLift: (Offset) -> Unit, onCarry: (Offset) -> Unit, onDrop: () -> Unit, origin: (Offset) -> Offset,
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
        if (!carrying && (c.position - down.position).getDistance() > viewConfiguration.touchSlop) { carrying = true; onLift(origin(down.position)) } // lifted at the touched point: the plate keeps it under the finger, however far the first move went
        if (carrying) { c.consume(); onCarry(origin(c.position)) }
    }
    if (carrying) onDrop()
}

// a drop on the grid: the index of the grid place nearest the finger among the places that reported themselves
fun nearestPlace(targets: Map<String, Rect>, finger: Offset): Int? =
    targets.filterKeys { it.startsWith("grid:") }.minByOrNull { (_, r) -> abs(r.center.x - finger.x) + abs(r.center.y - finger.y) }
        ?.key?.removePrefix("grid:")?.toIntOrNull()
