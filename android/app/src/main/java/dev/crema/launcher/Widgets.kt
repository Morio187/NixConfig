package dev.crema.launcher

import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.customActions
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
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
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
    class Carried(val image: androidx.compose.ui.graphics.ImageBitmap?, val w: Int, val h: Int)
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
    fun remove(ctx: Context, id: Int) { host.deleteAppWidgetId(id); save(ctx, specs(ctx).filter { it.id != id }) }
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
@Composable
fun WidgetView(spec: Widgets.Spec, columns: Int, cellW: androidx.compose.ui.unit.Dp, cellH: androidx.compose.ui.unit.Dp,
               look: Look, p: Palette, radius: androidx.compose.ui.unit.Dp, editing: Boolean, drag: DragState,
               moves: List<Pair<String, () -> Unit>> = emptyList(),
               onEdit: (Boolean) -> Unit, onResize: (Widgets.Spec) -> Unit, onRemove: () -> Unit) {
    val ctx = LocalContext.current
    val info = remember(spec.id) { AppWidgetManager.getInstance(ctx).getAppWidgetInfo(spec.id) } ?: return
    val density = ctx.resources.displayMetrics.density
    val c = remember(spec.id, cellW, cellH) { Widgets.cells(info, density, cellW.value, cellH.value, columns) }
    val w = (if (spec.w > 0) spec.w else c[0]).coerceIn(1, columns)
    val h = (if (spec.h > 0) spec.h else c[1]).coerceIn(1, 6)
    val canW = info.resizeMode and AppWidgetProviderInfo.RESIZE_HORIZONTAL != 0
    val canH = info.resizeMode and AppWidgetProviderInfo.RESIZE_VERTICAL != 0
    // the size being dragged to, in cells, while a handle is held
    var live by remember(spec) { mutableStateOf(w to h) }
    val haptics = androidx.compose.ui.platform.LocalHapticFeedback.current
    val origin = remember { arrayOf(androidx.compose.ui.geometry.Offset.Zero) }
    val toWindow = remember { ToWindow() } // home shrinks while carrying: the finger through the layer, not beside it
    val view = remember { arrayOfNulls<android.view.View>(1) }
    val (lw, lh) = live
    val shape = RoundedCornerShape(radius)
    val keyFocus = androidx.compose.ui.platform.LocalFocusManager.current
    androidx.compose.foundation.layout.Box(
        Modifier.testTag("widget-${spec.id}").size(cellW * lw, cellH * lh).padding(4.dp)
            // TalkBack: what the frame's handles and a carry do, as actions: a cell wider or narrower, taller or shorter
            // within what the widget allows, another page (Moves.kt), Remove
            .semantics { customActions = buildList {
                fun size(label: String, nw: Int, nh: Int, ok: Boolean) { if (ok) add(androidx.compose.ui.semantics.CustomAccessibilityAction(Words.of(ctx, label)) { onResize(spec.copy(w = nw, h = nh)); true }) }
                size("Wider", w + 1, h, canW && w < columns); size("Narrower", w - 1, h, canW && w > c[2])
                size("Taller", w, h + 1, canH && h < 6); size("Shorter", w, h - 1, canH && h > c[3])
                moves.forEach { (l, act) -> add(androidx.compose.ui.semantics.CustomAccessibilityAction(l) { act(); true }) }
                add(androidx.compose.ui.semantics.CustomAccessibilityAction(Words.of(ctx, "Remove")) { onRemove(); true })
            } }
            .onGloballyPositioned { origin[0] = it.positionInWindow(); toWindow.at = it }
            // a keyboard: Enter goes into the widget's own views, Menu frames it as a hold does (Keys.kt)
            .keyStop(p, radius, { keyFocus.moveFocus(androidx.compose.ui.focus.FocusDirection.Enter) }) { onEdit(true) }
            // seen before the widget's own view: a hold is home's, anything shorter is the widget's
            .pointerInput(spec.id, drag) {
                awaitEachGesture {
                    val pass = androidx.compose.ui.input.pointer.PointerEventPass.Initial
                    val down = awaitFirstDown(requireUnconsumed = false, pass = pass)
                    view[0]?.let { Widgets.under = java.lang.ref.WeakReference(it) to origin[0] + down.position } // after home's swipes saw this down: they ask on their slop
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
                            Widgets.carried = Widgets.Carried(view[0]?.takeIf { it.width > 0 && it.height > 0 }?.let { v -> runCatching { v.drawToBitmap().asImageBitmap() }.getOrNull() }, w, h)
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
            AndroidView(
                factory = { Widgets.host.createView(it.applicationContext, spec.id, info).also { v -> view[0] = v } },
                update = { v ->
                    v.updateAppWidgetSize(android.os.Bundle(), listOf(android.util.SizeF((cellW * lw).value - 20f, (cellH * lh).value - 20f)))
                    v.setColorResources(colours) // the same colours again are a no-op in AppWidgetHostView
                },
                // the look's corners, inside the glass's: a widget's own background follows the look, not the system's radius
                modifier = Modifier.fillMaxSize().clip(RoundedCornerShape((radius - 6.dp).coerceAtLeast(0.dp))),
            )
        }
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
    if (editing) Row(Modifier.padding(start = 4.dp, bottom = 6.dp), horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
        @Composable fun chip(label: String, act: () -> Unit) = Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
            modifier = Modifier.background(p.raised, RoundedCornerShape(radius)).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape(radius))
                .clickable(onClick = act).padding(horizontal = 14.dp, vertical = 8.dp))
        chip("Remove", onRemove)
        if (info.configure != null && info.widgetFeatures and AppWidgetProviderInfo.WIDGET_FEATURE_RECONFIGURABLE != 0)
            chip("Widget settings") { tryOpen(ctx, "Widget settings aren't available") { Widgets.host.startAppWidgetConfigureActivityForResult(ctx as Activity, spec.id, 0, 0, null) } }
        chip("Done") { onEdit(false) }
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
                            Widgets.carried = Widgets.Carried(preview, c?.get(0) ?: 2, c?.get(1) ?: 2)
                            drag.start("widget:new", "picker", origin[0] + ch.position) } // the keyboard would cover home
                        drag.move(origin[0] + ch.position)
                    },
                    onDragEnd = { if (lifted) drag.end()?.second?.takeIf { it.startsWith("cell:") || it.startsWith("page:") || it.startsWith("widget:") }?.let { pick(info, it) } },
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
    LazyColumn(Modifier.fillMaxSize().testTag("widgets").graphicsLayer { alpha = if (carrying) 0f else 1f }.background(Veil.of(p)).safeDrawingPadding().padding(16.dp)) {
        item { Text("Widgets", color = p.ink, fontFamily = look.world.display, fontSize = 26.sp, modifier = Modifier.padding(bottom = 12.dp)) }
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
