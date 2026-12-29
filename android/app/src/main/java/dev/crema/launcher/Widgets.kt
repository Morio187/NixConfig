package dev.crema.launcher

import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.stateDescription
import kotlinx.coroutines.launch
import androidx.compose.ui.semantics.semantics
import android.app.Activity
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.Context
import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.draw.alpha
import androidx.compose.foundation.border
import androidx.compose.ui.unit.sp
import androidx.compose.ui.unit.coerceAtLeast
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.graphics.drawable.toBitmap
import androidx.core.view.drawToBitmap

// Widgets on home: an AppWidgetHost that listens while home is started (HomeActivity), the ids kept in prefs. Adding
// one goes through Android's own steps: the bind confirmation the first time a provider is used, then its configure
// screen if it has one.
object Widgets {
    lateinit var host: AppWidgetHost
    fun init(ctx: Context) { if (!::host.isInitialized) host = AppWidgetHost(ctx.applicationContext, 1024) }
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    // "id@page:w:h", page an app page (0 = home's second page), w and h in grid cells; a bare id (older) sits on page 0
    // at its provider's own size (w = 0: worked out when it is first drawn)
    // x, y: its top-left cell on the page, kept apart in "widgetCells" ("id@x:y"), since a layout file checks this entry
    // whole (LayoutFile); -1 = not placed yet: home settles it into the first free block (Grid.spot)
    data class Spec(val id: Int, val page: Int = 0, val w: Int = 0, val h: Int = 0, val x: Int = -1, val y: Int = -1) {
        fun entry() = "$id@$page:$w:$h"
        fun cellEntry() = "$id@$x:$y"
        companion object { fun of(s: String): Spec? {
            val (id, rest) = s.split("@").let { it[0].toIntOrNull() to it.getOrNull(1) }
            if (id == null) return null
            val n = rest?.split(":")?.mapNotNull { it.toIntOrNull() }.orEmpty()
            return Spec(id, n.getOrElse(0) { 0 }, n.getOrElse(1) { 0 }, n.getOrElse(2) { 0 })
        } }
    }
    fun specs(ctx: Context): List<Spec> = merged(prefs(ctx).getString("widgets", "")!!, prefs(ctx).getString("widgetCells", "")!!)
    fun save(ctx: Context, specs: List<Spec>) = put(prefs(ctx).edit(), specs).apply()
    // both keys in one edit (a settle also puts the pages in the same one)
    fun put(e: android.content.SharedPreferences.Editor, specs: List<Spec>): android.content.SharedPreferences.Editor =
        e.putString("widgets", specs.joinToString(",") { it.entry() }).putString("widgetCells", specs.filter { it.x >= 0 && it.y >= 0 }.joinToString(",") { it.cellEntry() })
    // the widgets with their cells: one without a valid cell entry stays unplaced (-1), nothing is dropped
    internal fun merged(widgets: String, cells: String): List<Spec> {
        val at = cells.split(",").mapNotNull { c ->
            val (id, xy) = c.split("@").takeIf { it.size == 2 } ?: return@mapNotNull null
            val n = xy.split(":").map { it.toIntOrNull() ?: return@mapNotNull null }
            if (n.size != 2 || n.any { it < 0 }) null else (id.toIntOrNull() ?: return@mapNotNull null) to (n[0] to n[1])
        }.toMap()
        return widgets.split(",").mapNotNull { Spec.of(it) }.map { s -> at[s.id]?.let { (x, y) -> s.copy(x = x, y = y) } ?: s }
    }
    // a new widget: dropped somewhere (a drop target, see place), else last on the page
    fun add(ctx: Context, id: Int, page: Int, at: String? = null) { if (at == null || !place(ctx, Spec(id, page), at)) save(ctx, specs(ctx) + Spec(id, page)) }
    // a widget onto a drop target: an app page's grid ("cell:<page>:<i>", or the page itself, "page:<page>") puts it last among that page's widgets, another
    // widget ("widget:<id>") just before that one. A page's widgets flow along its top in this order, so the order is
    // the place. False for anywhere else (page 1, the dock, nothing): page 1 stays as it is
    fun place(ctx: Context, spec: Spec, target: String?): Boolean {
        val rest = specs(ctx).filter { it.id != spec.id }
        val (page, before) = when {
            target == null -> return false
            target.startsWith("cell:") || target.startsWith("page:") -> (target.split(":").getOrNull(1)?.toIntOrNull() ?: return false) to null
            target.startsWith("widget:") -> rest.firstOrNull { it.id == target.removePrefix("widget:").toIntOrNull() }?.let { it.page to it.id } ?: return false
            else -> return false
        }
        val i = if (before != null) rest.indexOfFirst { it.id == before } else rest.indexOfLast { it.page == page }.let { if (it < 0) rest.size else it + 1 }
        save(ctx, rest.take(i) + spec.copy(page = page) + rest.drop(i))
        return true
    }
    // the picker's suggested widgets: the indexes of providers from the given packages, at most two an app and six in all
    fun suggested(packages: List<String>, from: Set<String>): List<Int> =
        packages.indices.filter { packages[it] in from }.groupBy { packages[it] }.values.flatMap { it.take(2) }.sorted().take(6)
    // a widget another app pinned (ConfirmWidgetPin): home reads its widgets again
    val added = androidx.compose.runtime.mutableIntStateOf(0)
    // a widget being carried: how home draws it under the finger (a snapshot of its view; the picker's preview for a new
    // one) and its size in cells, which also sizes the block lit where it would land
    // minW, minH: the smallest it can be (resize); stack: it is one, and joins none
    class Carried(val image: androidx.compose.ui.graphics.ImageBitmap?, val w: Int, val h: Int, val minW: Int = w, val minH: Int = h, val stack: Boolean = false)
    var carried by mutableStateOf<Carried?>(null)
    var cellDp: Pair<Float, Float>? = null // home's cell in dp (its first app page): the picker's widgets take their size at it

    // the look as Android 12's dynamic colour resources, for widgets drawn in the system's colours (Google's, and most
    // new ones): five tonal ramps, white (0) to black (1000), each in its base colour's hue
    fun colours(p: Palette): android.util.SparseIntArray {
        val out = android.util.SparseIntArray()
        val hsl = FloatArray(3)
        for ((ramp, base, neutral) in listOf(Triple("accent1", p.accent, false), Triple("accent2", p.accentSoft, false),
                Triple("accent3", p["sage"], false), Triple("neutral1", p.surface, true), Triple("neutral2", p.ink, true))) {
            androidx.core.graphics.ColorUtils.colorToHSL(base.toArgb(), hsl)
            if (neutral) hsl[1] = hsl[1].coerceAtMost(0.16f) // neutrals stay near grey, as Material's do
            for (t in intArrayOf(0, 10, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000)) {
                val id = runCatching { android.R.color::class.java.getField("system_${ramp}_$t").getInt(null) }.getOrNull() ?: continue // ids aren't in order: by name
                out.put(id, androidx.core.graphics.ColorUtils.HSLToColor(floatArrayOf(hsl[0], hsl[1], 1f - t / 1000f)))
            }
        }
        return out
    }
    fun remove(ctx: Context, id: Int) { members(ctx, id).forEach { host.deleteAppWidgetId(it) }; save(ctx, specs(ctx).filter { it.id != id }) }

    // stacks: widgets in one place, one shown at a time, swiped through (as iOS's and One UI's). "widgetStacks" holds
    // each as its ids in order ("5|9|12", groups by ","); the one of them in "widgets" is the stack's place on the grid
    // (its anchor), the others live only here. A stack comes only from the user's own drop
    fun stacks(ctx: Context): Map<Int, List<Int>> {
        val placed = specs(ctx).map { it.id }.toSet()
        return prefs(ctx).getString("widgetStacks", "")!!.split(",").mapNotNull { g ->
            val ids = g.split("|").mapNotNull { it.toIntOrNull() }
            ids.singleOrNull { it in placed }?.takeIf { ids.size > 1 }?.let { it to ids }
        }.toMap()
    }
    fun members(ctx: Context, id: Int) = stacks(ctx)[id] ?: listOf(id)
    // every id home holds: the grid's and the stacks' others
    fun ids(ctx: Context) = specs(ctx).flatMap { members(ctx, it.id) }
    private fun saveStacks(e: android.content.SharedPreferences.Editor, m: Map<Int, List<Int>>) =
        e.putString("widgetStacks", m.values.filter { it.size > 1 }.joinToString(",") { it.joinToString("|") })
    // `id` (a placed single widget, or a new one) into the stack or widget `onto`, shown last; it takes that place's size
    fun join(ctx: Context, onto: Int, id: Int) {
        if (id == onto || stacks(ctx).containsKey(id)) return
        val m = stacks(ctx).toMutableMap()
        m[onto] = members(ctx, onto).filter { it != id } + id
        saveStacks(put(prefs(ctx).edit(), specs(ctx).filter { it.id != id }), m).apply()
    }
    // `id` out of the stack placed as `anchor`: gone (remove; its host id is the caller's, for Undo), or back on the grid
    // as `out`. When the anchor itself leaves, the next one takes its place; one left is a single widget again
    fun leave(ctx: Context, anchor: Int, id: Int, out: Spec? = null) {
        val m = stacks(ctx).toMutableMap()
        val rest = (m.remove(anchor) ?: return).filter { it != id }
        val next = if (id == anchor) rest.first() else anchor
        if (rest.size > 1) m[next] = rest
        val specs = specs(ctx).map { if (it.id == anchor) it.copy(id = next) else it } + listOfNotNull(out)
        saveStacks(put(prefs(ctx).edit(), specs), m).apply()
    }
    // the stack's order: `id` one place earlier (by -1) or later (+1)
    fun shift(ctx: Context, anchor: Int, id: Int, by: Int) {
        val l = members(ctx, anchor).toMutableList(); val i = l.indexOf(id); val j = i + by
        if (i < 0 || j !in l.indices) return
        l.add(j, l.removeAt(i))
        saveStacks(prefs(ctx).edit(), stacks(ctx) + (anchor to l)).apply()
    }
    fun update(ctx: Context, spec: Spec) = save(ctx, specs(ctx).map { if (it.id == spec.id) spec else it })

    // a provider's size in cells: its own (min) size, and the smallest it can be resized to
    fun cells(info: AppWidgetProviderInfo, density: Float, cellW: Float, cellH: Float, columns: Int): IntArray {
        fun span(px: Int, cell: Float, max: Int) = kotlin.math.ceil(px / density / cell).toInt().coerceIn(1, max)
        return intArrayOf(span(info.minWidth, cellW, columns), span(info.minHeight, cellH, 6),
            span(info.minResizeWidth.takeIf { it > 0 } ?: info.minWidth, cellW, columns),
            span(info.minResizeHeight.takeIf { it > 0 } ?: info.minHeight, cellH, 6))
    }

    // the widget's view under the finger at the last down, and that down in the window: home's swipes (Gestures.kt)
    // clear it at each down and leave a vertical drag to a widget whose content can scroll that way, as the Pixel's do
    // weak: a view kept here would keep its home alive after a recreate (aRecreatedHomeIsLetGo)
    var under: Pair<java.lang.ref.WeakReference<android.view.View>, androidx.compose.ui.geometry.Offset>? = null
    // the down was on a stack: a vertical swipe there goes through the stack, not to the drawer or the shade
    var stackUnder = false
    // whether the view under window point x, y, or one inside it, can scroll its content in dir (as canScrollVertically)
    fun scrolls(v: android.view.View, x: Float, y: Float, dir: Int): Boolean {
        val at = IntArray(2).also { v.getLocationInWindow(it) }
        if (!v.isShown || x < at[0] || y < at[1] || x >= at[0] + v.width || y >= at[1] + v.height) return false
        return v.canScrollVertically(dir) || (v is android.view.ViewGroup && (0 until v.childCount).any { scrolls(v.getChildAt(it), x, y, dir) })
    }
}

// one placed widget, `w` x `h` grid cells, on the look's glass. A tap is the widget's own; a hold frames it with four
// handles that resize it cell by cell (as the Pixel Launcher's do) and chips to remove or set it up again; a hold
// and a move carries it (DragDrop.kt), to another page or to Remove. One whose provider is gone draws nothing at all
@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
fun WidgetView(spec: Widgets.Spec, columns: Int, cellW: androidx.compose.ui.unit.Dp, cellH: androidx.compose.ui.unit.Dp,
               look: Look, p: Palette, radius: androidx.compose.ui.unit.Dp, editing: Boolean, drag: DragState,
               moves: List<Pair<String, () -> Unit>> = emptyList(), members: List<Int> = listOf(spec.id), stackHot: Boolean = false,
               onStack: (what: String, id: Int) -> Unit = { _, _ -> },
               onEdit: (Boolean) -> Unit, onResize: (Widgets.Spec) -> Unit, onRemove: () -> Unit) {
    val ctx = LocalContext.current
    val mgr = remember { AppWidgetManager.getInstance(ctx) }
    val info = remember(spec.id) { mgr.getAppWidgetInfo(spec.id) } ?: return
    // a stack: its widgets one above the other, one shown; a vertical swipe goes through them, the dots show only then
    val stack = members.size > 1
    val count = androidx.compose.runtime.rememberUpdatedState(members.size)
    val pager = androidx.compose.foundation.pager.rememberPagerState { count.value }
    val shown = members.getOrElse(pager.currentPage) { spec.id }
    val shownInfo = remember(shown) { mgr.getAppWidgetInfo(shown) } ?: info
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    // a finger moving the stack (a raw scroll isn't the pager's own "in progress"), till it has settled
    var moving by remember { mutableStateOf(false) }
    // what a stack offers in its frame and to TalkBack: the shown one earlier or later, out onto the page
    fun stackActs() = buildList<Pair<String, () -> Unit>> {
        val n = pager.currentPage
        // the pager keeps the shown one in view by its key as the order changes
        if (n > 0) add("Move earlier" to { onStack("earlier", shown) })
        if (n < members.size - 1) add("Move later" to { onStack("later", shown) })
        add("Take out of stack" to { onStack("out", shown) })
    }
    val density = ctx.resources.displayMetrics.density
    val c = remember(spec.id, cellW, cellH) { Widgets.cells(info, density, cellW.value, cellH.value, columns) }
    val w = (if (spec.w > 0) spec.w else c[0]).coerceIn(1, columns)
    val h = (if (spec.h > 0) spec.h else c[1]).coerceIn(1, 6)
    // a stack resizes as one: only the way all of its widgets can
    val infos = remember(members) { members.mapNotNull { mgr.getAppWidgetInfo(it) } }
    val canW = infos.all { it.resizeMode and AppWidgetProviderInfo.RESIZE_HORIZONTAL != 0 }
    val canH = infos.all { it.resizeMode and AppWidgetProviderInfo.RESIZE_VERTICAL != 0 }
    // the size being dragged to, in cells, while a handle is held
    var live by remember(spec) { mutableStateOf(w to h) }
    val haptics = androidx.compose.ui.platform.LocalHapticFeedback.current
    val origin = remember { arrayOf(androidx.compose.ui.geometry.Offset.Zero) }
    val toWindow = remember { ToWindow() } // home shrinks while carrying: the finger through the layer, not beside it
    val views = remember { HashMap<Int, android.view.View>() }
    val view = arrayOf(views[shown])
    val (lw, lh) = live
    val shape = RoundedCornerShape(radius)
    val keyFocus = androidx.compose.ui.platform.LocalFocusManager.current
    androidx.compose.foundation.layout.Box(
        Modifier.testTag("widget-${spec.id}").size(cellW * lw, cellH * lh).padding(4.dp)
            // TalkBack: what the frame's handles and a carry do, as actions: a cell wider or narrower, taller or shorter
            // within what the widget allows, another page (Moves.kt), Remove
            .semantics { if (stack) stateDescription = Words.of(ctx, "Widget %1\$d of %2\$d").format(pager.currentPage + 1, members.size)
                customActions = buildList {
                fun size(label: String, nw: Int, nh: Int, ok: Boolean) { if (ok) add(androidx.compose.ui.semantics.CustomAccessibilityAction(Words.of(ctx, label)) { onResize(spec.copy(w = nw, h = nh)); true }) }
                size("Wider", w + 1, h, canW && w < columns); size("Narrower", w - 1, h, canW && w > c[2])
                size("Taller", w, h + 1, canH && h < 6); size("Shorter", w, h - 1, canH && h > c[3])
                moves.forEach { (l, act) -> add(androidx.compose.ui.semantics.CustomAccessibilityAction(l) { act(); true }) }
                if (stack) for ((label, act) in stackActs()) add(androidx.compose.ui.semantics.CustomAccessibilityAction(Words.of(ctx, label)) { act(); true })
                add(androidx.compose.ui.semantics.CustomAccessibilityAction(Words.of(ctx, "Remove")) { if (stack) onStack("remove", shown) else onRemove(); true })
            } }
            .onGloballyPositioned { origin[0] = it.positionInWindow(); toWindow.at = it }
            // a keyboard: Enter goes into the widget's own views, Menu frames it as a hold does (Keys.kt)
            .keyStop(p, radius, { keyFocus.moveFocus(androidx.compose.ui.focus.FocusDirection.Enter) }) { onEdit(true) }
            // a stack's vertical swipe, seen before the widget's own view (which then gets a cancel) and after home's
            // swipes, which leave it to the stack (stackUnder); a sideways one stays the pager's. A list in the widget
            // shown scrolls first: only once it is at its end that way does a swipe move the stack, which goes round
            // (the last's next is the first), so a pull down at a list's top always reaches another widget
            .then(if (!stack) Modifier else Modifier.pointerInput(spec.id) {
                awaitEachGesture {
                    val pass = androidx.compose.ui.input.pointer.PointerEventPass.Initial
                    val down = awaitFirstDown(requireUnconsumed = false, pass = pass)
                    Widgets.stackUnder = true
                    val vt = androidx.compose.ui.input.pointer.util.VelocityTracker()
                    var total = androidx.compose.ui.geometry.Offset.Zero
                    var swiping = false
                    var from = 0 // the page the swipe began on
                    while (true) {
                        val ch = awaitPointerEvent(pass).changes.firstOrNull { it.id == down.id } ?: break
                        vt.addPosition(ch.uptimeMillis, ch.position)
                        if (!ch.pressed) break
                        val d = ch.position - ch.previousPosition
                        total += d
                        if (!swiping && kotlin.math.abs(total.y) > viewConfiguration.touchSlop && kotlin.math.abs(total.y) > kotlin.math.abs(total.x) * 1.2f) {
                            val v = views[members.getOrElse(pager.currentPage) { spec.id }]
                            val at = origin[0] + down.position
                            if (v != null && Widgets.scrolls(v, at.x, at.y, if (total.y < 0) 1 else -1)) return@awaitEachGesture // the list's
                            swiping = true; from = pager.currentPage
                        }
                        else if (!swiping && kotlin.math.abs(total.x) > viewConfiguration.touchSlop) return@awaitEachGesture
                        if (swiping) { ch.consume(); moving = true; pager.dispatchRawDelta(-d.y) }
                    }
                    if (swiping) {
                        // far enough (a fifth of the widget) or quick enough: the next one that way, round the ends
                        val vy = vt.calculateVelocity().y
                        val go = kotlin.math.abs(total.y) > size.height / 5f || kotlin.math.abs(vy) > 600f
                        val to = if (go) (from + (if (total.y < 0) 1 else -1)).mod(count.value) else from
                        scope.launch { try { pager.animateScrollToPage(to) } finally { moving = false } }
                    }
                }
            })
            // seen before the widget's own view: a hold is home's, anything shorter is the widget's
            .pointerInput(spec.id, drag) {
                awaitEachGesture {
                    val pass = androidx.compose.ui.input.pointer.PointerEventPass.Initial
                    val down = awaitFirstDown(requireUnconsumed = false, pass = pass)
                    views[members.getOrElse(pager.currentPage) { spec.id }]?.let { Widgets.under = java.lang.ref.WeakReference(it) to origin[0] + down.position } // after home's swipes saw this down: they ask on their slop
                    val held = withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
                        while (true) {
                            val ch = awaitPointerEvent(pass).changes.firstOrNull { it.id == down.id } ?: return@withTimeoutOrNull
                            if (!ch.pressed || (ch.position - down.position).getDistance() > viewConfiguration.touchSlop) return@withTimeoutOrNull
                        }
                    } == null
                    if (!held) return@awaitEachGesture
                    Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress, "hold")
                    onEdit(true)
                    var carrying = false
                    while (true) {
                        val ch = awaitPointerEvent(pass).changes.firstOrNull { it.id == down.id } ?: break
                        ch.consume() // the widget's view gets a cancel: the hold is home's now
                        if (!ch.pressed) break
                        if (!carrying && !HomePrefs.locked(ctx) && (ch.position - down.position).getDistance() > viewConfiguration.touchSlop) {
                            carrying = true; onEdit(false)
                            Widgets.carried = Widgets.Carried(views[members.getOrElse(pager.currentPage) { spec.id }]?.takeIf { it.width > 0 && it.height > 0 }?.let { v -> runCatching { v.drawToBitmap().asImageBitmap() }.getOrNull() }, w, h,
                                c[2], c[3], stack)
                            drag.start("widget:${spec.id}", "page", toWindow(ch.position), down.position + androidx.compose.ui.geometry.Offset(4.dp.toPx(), 4.dp.toPx())) // where in its cells (inside its 4 dp inset): the cell taken lands under the finger
                        }
                        if (carrying) drag.move(toWindow(ch.position))
                    }
                    if (carrying) drag.finish()
                }
            }
            .graphicsLayer { alpha = if (drag.key == "widget:${spec.id}") 0.35f else 1f },
    ) {
        androidx.compose.foundation.layout.Box(Modifier.fillMaxSize().background(p.glass, shape).padding(6.dp)) {
            val colours = remember(p) { Widgets.colours(p) }
            @Composable fun one(id: Int, i: AppWidgetProviderInfo) = AndroidView(
                factory = { Widgets.host.createView(it.applicationContext, id, i).also { v -> views[id] = v } },
                update = { v ->
                    v.updateAppWidgetSize(android.os.Bundle(), listOf(android.util.SizeF((cellW * lw).value - 20f, (cellH * lh).value - 20f)))
                    v.setColorResources(colours) // the same colours again are a no-op in AppWidgetHostView
                },
                onRelease = { views.remove(id) },
                // the look's corners, inside the glass's: a widget's own background follows the look, not the system's radius
                modifier = Modifier.fillMaxSize().clip(RoundedCornerShape((radius - 6.dp).coerceAtLeast(0.dp))),
            )
            if (!stack) one(spec.id, info)
            else androidx.compose.foundation.pager.VerticalPager(pager, Modifier.fillMaxSize(), userScrollEnabled = false, key = { members.getOrElse(it) { -it } }) { n ->
                val id = members.getOrElse(n) { return@VerticalPager }
                val i = remember(id) { mgr.getAppWidgetInfo(id) } ?: return@VerticalPager // its provider is gone: an empty place
                androidx.compose.foundation.layout.Box(Modifier.fillMaxSize().testTag("stack-page-$id")) { one(id, i) }
            }
            // the dots, on the stack's end edge, only while it moves
            val on = moving || pager.isScrollInProgress
            val dots by androidx.compose.animation.core.animateFloatAsState(if (stack && on) 1f else 0f, androidx.compose.animation.core.tween(if (on) 120 else 400), label = "dots")
            if (stack && dots > 0f) Column(Modifier.align(Alignment.CenterEnd).testTag("stack-dots").alpha(dots).padding(end = 2.dp)
                .background(p.raised.copy(alpha = 0.7f), RoundedCornerShape(6.dp)).padding(horizontal = 3.dp, vertical = 4.dp),
                verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(4.dp)) {
                members.indices.forEach { n -> androidx.compose.foundation.layout.Box(Modifier.size(6.dp).background(if (n == pager.currentPage) p.accent else p.inkFaint.copy(alpha = 0.6f), RoundedCornerShape(3.dp))) }
            }
        }
        // a widget carried over this one's middle: let go and it joins (DragDrop's "stack:")
        if (stackHot) androidx.compose.foundation.layout.Box(Modifier.fillMaxSize().testTag("stack-hot").border(4.dp, androidx.compose.ui.graphics.Color.Black.copy(alpha = 0.55f), shape).padding(1.dp).border(3.dp, p.accent, shape))
        if (editing) {
            // the frame and its handles: drag one and the widget grows or shrinks a whole cell at a time
            androidx.compose.foundation.layout.Box(Modifier.fillMaxSize().border(2.dp, p.accent, shape))
            @Composable fun handle(tag: String, align: Alignment, show: Boolean, dx: Int, dy: Int) {
                if (!show) return
                // measured in the window: the right and bottom handles move as the widget grows under the finger
                val at = remember { arrayOf(androidx.compose.ui.geometry.Offset.Zero) }
                androidx.compose.foundation.layout.Box(Modifier.align(align).testTag(tag).size(28.dp)
                    .onGloballyPositioned { at[0] = it.positionInWindow() }
                    .pointerInput(spec, tag) { // the spec changes only when a drag ends
                        var start = androidx.compose.ui.geometry.Offset.Zero
                        var from = w to h
                        detectDragGestures(
                            onDragStart = { start = at[0] + it; from = live },
                            onDragEnd = { // the left and top handles move that edge: the other one stays where it was
                                onResize(spec.copy(w = live.first, h = live.second, x = if (dx < 0) maxOf(0, spec.x - (live.first - w)) else spec.x,
                                    y = if (dy < 0) maxOf(0, spec.y - (live.second - h)) else spec.y)) },
                        ) { ch, _ ->
                            ch.consume()
                            val moved = at[0] + ch.position - start
                            val nw = if (dx != 0) (from.first + kotlin.math.round(dx * moved.x / cellW.toPx()).toInt()).coerceIn(c[2], columns) else live.first
                            val nh = if (dy != 0) (from.second + kotlin.math.round(dy * moved.y / cellH.toPx()).toInt()).coerceIn(c[3], 6) else live.second
                            if ((nw to nh) != live) { live = nw to nh; Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.SegmentTick, "cell") }
                        }
                    }, contentAlignment = Alignment.Center) {
                    androidx.compose.foundation.layout.Box(Modifier.size(14.dp).background(p.accent, RoundedCornerShape(7.dp)).border(2.dp, p.accentInk, RoundedCornerShape(7.dp)))
                }
            }
            handle("handle-left", Alignment.CenterStart, canW, -1, 0)
            handle("handle-right", Alignment.CenterEnd, canW, 1, 0)
            handle("handle-top", Alignment.TopCenter, canH, 0, -1)
            handle("handle-bottom", Alignment.BottomCenter, canH, 0, 1)
        }
    }
    // the frame's buttons on one card off the widget: under it, or above it when there's no room below, side by side and
    // wrapping, inside the screen; never on the widget's content or its handles (it may cover apps while the frame is open)
    if (editing) {
        val dens = androidx.compose.ui.platform.LocalDensity.current
        val safe = androidx.compose.foundation.layout.WindowInsets.safeDrawing
        val top = safe.getTop(dens); val bottom = safe.getBottom(dens)
        val gap = with(dens) { 8.dp.roundToPx() }; val margin = with(dens) { 12.dp.roundToPx() }
        val place = remember(top, bottom, gap, margin) { object : androidx.compose.ui.window.PopupPositionProvider {
            override fun calculatePosition(anchorBounds: androidx.compose.ui.unit.IntRect, windowSize: androidx.compose.ui.unit.IntSize,
                                           layoutDirection: androidx.compose.ui.unit.LayoutDirection, popupContentSize: androidx.compose.ui.unit.IntSize): androidx.compose.ui.unit.IntOffset {
                val x = anchorBounds.left.coerceIn(margin, maxOf(margin, windowSize.width - margin - popupContentSize.width))
                val below = anchorBounds.bottom + gap
                val y = if (below + popupContentSize.height <= windowSize.height - bottom - margin) below
                    else maxOf(top + margin, anchorBounds.top - gap - popupContentSize.height)
                return androidx.compose.ui.unit.IntOffset(x, y)
            }
        } }
        val wide = androidx.compose.ui.platform.LocalConfiguration.current.screenWidthDp.dp - 24.dp
        androidx.compose.ui.window.Popup(popupPositionProvider = place, properties = androidx.compose.ui.window.PopupProperties(focusable = false)) { LookText(look) {
            androidx.compose.foundation.layout.FlowRow(Modifier.widthIn(max = wide).testTag("widget-chips").background(p.raised, shape)
                .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape).padding(8.dp),
                horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                @Composable fun chip(label: String, tag: String = "", act: () -> Unit) = Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
                    modifier = Modifier.then(if (tag.isEmpty()) Modifier else Modifier.testTag(tag)).background(p.sunken, RoundedCornerShape(radius))
                        .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape(radius)).clickable(onClick = act).padding(horizontal = 14.dp, vertical = 8.dp))
                // in a stack: the widget shown (Remove, its settings), its place in the stack, and out of it
                if (stack) chip("Remove") { onStack("remove", shown) } else chip("Remove", act = onRemove)
                if (shownInfo.configure != null && shownInfo.widgetFeatures and AppWidgetProviderInfo.WIDGET_FEATURE_RECONFIGURABLE != 0)
                    chip("Widget settings") { tryOpen(ctx, "Widget settings aren't available") { Widgets.host.startAppWidgetConfigureActivityForResult(ctx as Activity, shown, 0, 0, null) } }
                if (stack) stackActs().forEach { (l, act) -> chip(l, act = act) }
                chip("Done", "chip-done") { onEdit(false) }
            }
        } }
    }
}

// the picker: every installed widget by its app, with its preview, found by a search. A tap allocates, binds,
// configures and places it on the page on screen; a hold lifts it, the picker steps away, and it drops where the finger
// lets go on home (Widgets.place), as on the Pixel. Let go anywhere else and the picker comes back
@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
fun WidgetPicker(look: Look, p: Palette, drag: DragState, close: (Int?, String?) -> Unit) {
    val ctx = LocalContext.current
    val mgr = remember { AppWidgetManager.getInstance(ctx) }
    val pm = ctx.packageManager
    // labels read once: the search filters on every key
    val providers = remember { mgr.getInstalledProvidersForProfile(null).map { Triple(it, it.loadLabel(pm), pm.getApplicationLabel(pm.getApplicationInfo(it.provider.packageName, 0)).toString()) }.sortedBy { it.second } }
    var query by remember { mutableStateOf("") }
    val shown = providers.filter { (_, label, app) -> query.isBlank() || label.contains(query.trim(), true) || app.contains(query.trim(), true) }
    var pending by remember { mutableStateOf(-1) }
    var pendingAt by remember { mutableStateOf<String?>(null) } // where a dropped one goes, through bind and configure
    val configure = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        if (r.resultCode == Activity.RESULT_OK) close(pending, pendingAt) else { Widgets.host.deleteAppWidgetId(pending); close(null, null) }
    }
    fun placed(id: Int, info: AppWidgetProviderInfo) {
        if (info.configure != null) {
            // a setup screen the app didn't export can't be opened: the widget is let go, not crema
            if (!tryOpen(ctx, "Widget isn't available") { configure.launch(Intent(AppWidgetManager.ACTION_APPWIDGET_CONFIGURE).setComponent(info.configure).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)) }) { Widgets.host.deleteAppWidgetId(id); close(null, null) }
        } else close(id, pendingAt)
    }
    val bind = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val info = mgr.getAppWidgetInfo(pending)
        if (r.resultCode == Activity.RESULT_OK && info != null) placed(pending, info) else { Widgets.host.deleteAppWidgetId(pending); close(null, null) }
    }
    fun pick(info: AppWidgetProviderInfo, at: String?) {
        val id = Widgets.host.allocateAppWidgetId()
        pending = id; pendingAt = at
        if (mgr.bindAppWidgetIdIfAllowed(id, info.provider)) placed(id, info)
        else bind.launch(Intent(AppWidgetManager.ACTION_APPWIDGET_BIND).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, info.provider))
    }
    val haptics = androidx.compose.ui.platform.LocalHapticFeedback.current
    val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    val focus = androidx.compose.ui.platform.LocalFocusManager.current
    val carrying = drag.dragging && drag.from == "picker" // home shows through while one is carried
    val shape = RoundedCornerShape((12 * look.world.round).dp)
    // suggested first, as the Pixel's picker: crema's own and those of the apps in the dock (the phone's everyday ones),
    // only while nothing is searched
    val everyday = remember { ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("dock", "")!!.lines().map { it.substringBefore("/") }.toSet() + ctx.packageName }
    val suggested = if (query.isBlank()) Widgets.suggested(providers.map { it.first.provider.packageName }, everyday).map { providers[it] } else emptyList()
    @Composable fun row(info: AppWidgetProviderInfo, label: String, app: String, tag: String) {
        val preview = remember(info) { (info.loadPreviewImage(ctx, 0) ?: info.loadIcon(ctx, 0))?.toBitmap(240, 160)?.asImageBitmap() }
        val origin = remember { arrayOf(androidx.compose.ui.geometry.Offset.Zero) }
        Row(Modifier.fillMaxWidth().testTag("$tag-${info.provider.className}")
            // a hold is the lift's, never a tap; outside the lift's detector, which must see the hold first (inside,
            // the long click took it and the lift was cancelled)
            .combinedClickable(onLongClick = {}) { pick(info, null) }
            .onGloballyPositioned { origin[0] = it.positionInWindow() }
            .pointerInput(info) {
                // lifted at the hold, carried from the first move: a hold let go in place drops nothing
                var lifted = false
                detectDragGesturesAfterLongPress(
                    onDragStart = { lifted = false; Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress, "hold") },
                    onDrag = { ch, _ ->
                        ch.consume()
                        if (!lifted) { lifted = true; keyboard?.hide(); focus.clearFocus()
                            val c = Widgets.cellDp?.let { (cw, chh) -> Widgets.cells(info, ctx.resources.displayMetrics.density, cw, chh, ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getInt("columns", 4)) }
                            Widgets.carried = Widgets.Carried(preview, c?.get(0) ?: 2, c?.get(1) ?: 2, c?.get(2) ?: 2, c?.get(3) ?: 2)
                            drag.start("widget:new", "picker", origin[0] + ch.position) } // the keyboard would cover home
                        drag.move(origin[0] + ch.position)
                    },
                    onDragEnd = { if (lifted) drag.end()?.second?.takeIf { it.startsWith("cell:") || it.startsWith("page:") || it.startsWith("widget:") || it.startsWith("stack:") }?.let { pick(info, it) } },
                    onDragCancel = { if (lifted) drag.cancel() },
                )
            }
            .padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            if (preview != null) Image(preview, null, Modifier.size(96.dp, 64.dp).background(p.sunken, RoundedCornerShape(8.dp)))
            Spacer(Modifier.width(14.dp))
            Column {
                Text(label, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                Text(app, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
            }
        }
    }
    LazyColumn(Modifier.fillMaxSize().testTag("widgets").graphicsLayer { alpha = if (carrying) 0f else 1f }.background(Veil.of(p)).pageInsets().padding(start = 16.dp, top = 16.dp, end = 16.dp), contentPadding = pageEnd()) {
        item { Text("Widgets", color = p.ink, fontFamily = look.world.display, fontSize = 26.sp.base, modifier = Modifier.padding(bottom = 12.dp)) }
        item {
            androidx.compose.foundation.text.BasicTextField(query, { query = it }, singleLine = true,
                textStyle = androidx.compose.ui.text.TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp),
                cursorBrush = androidx.compose.ui.graphics.SolidColor(p.accent),
                modifier = Modifier.fillMaxWidth().testTag("widget-search").background(p.sunken, shape).padding(horizontal = 16.dp, vertical = 12.dp),
                decorationBox = { field -> if (query.isEmpty()) Text(look.world.word("widgetSearch", "Search widgets"), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 16.sp); field() })
            Spacer(Modifier.height(8.dp))
        }
        if (shown.isEmpty()) item { Text("No widgets match", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(vertical = 16.dp)) }
        if (suggested.isNotEmpty()) {
            item { Text(Words.of("Suggested"), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(top = 8.dp, bottom = 4.dp)) }
            items(suggested, key = { "s:" + it.first.provider.flattenToString() }) { (info, label, app) -> row(info, label, app, "widget-suggest") }
            item { Text(Words.of("All widgets"), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(top = 12.dp, bottom = 4.dp)) }
        }
        items(shown, key = { it.first.provider.flattenToString() }) { (info, label, app) -> row(info, label, app, "widget-pick") }
    }
}
