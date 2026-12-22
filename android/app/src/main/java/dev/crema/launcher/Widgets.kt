package dev.crema.launcher

import androidx.compose.ui.platform.testTag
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

// Widgets on home: an AppWidgetHost that listens while home is started (HomeActivity), the ids kept in prefs. Adding
// one goes through Android's own steps: the bind confirmation the first time a provider is used, then its configure
// screen if it has one.
object Widgets {
    lateinit var host: AppWidgetHost
    fun init(ctx: Context) { if (!::host.isInitialized) host = AppWidgetHost(ctx.applicationContext, 1024) }
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    // "id@page:w:h", page an app page (0 = home's second page), w and h in grid cells; a bare id (older) sits on page 0
    // at its provider's own size (w = 0: worked out when it is first drawn)
    data class Spec(val id: Int, val page: Int = 0, val w: Int = 0, val h: Int = 0) {
        fun entry() = "$id@$page:$w:$h"
        companion object { fun of(s: String): Spec? {
            val (id, rest) = s.split("@").let { it[0].toIntOrNull() to it.getOrNull(1) }
            if (id == null) return null
            val n = rest?.split(":")?.mapNotNull { it.toIntOrNull() }.orEmpty()
            return Spec(id, n.getOrElse(0) { 0 }, n.getOrElse(1) { 0 }, n.getOrElse(2) { 0 })
        } }
    }
    fun specs(ctx: Context): List<Spec> = prefs(ctx).getString("widgets", "")!!.split(",").mapNotNull { Spec.of(it) }
    fun save(ctx: Context, specs: List<Spec>) = prefs(ctx).edit().putString("widgets", specs.joinToString(",") { it.entry() }).apply()
    fun add(ctx: Context, id: Int, page: Int) = save(ctx, specs(ctx) + Spec(id, page))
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
    val view = remember { arrayOfNulls<android.view.View>(1) }
    val (lw, lh) = live
    val shape = RoundedCornerShape(radius)
    androidx.compose.foundation.layout.Box(
        Modifier.testTag("widget-${spec.id}").size(cellW * lw, cellH * lh).padding(4.dp)
            .onGloballyPositioned { origin[0] = it.positionInWindow() }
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
                        if (!carrying && (ch.position - down.position).getDistance() > viewConfiguration.touchSlop) {
                            carrying = true; onEdit(false); drag.start("widget:${spec.id}", "page", origin[0] + ch.position)
                        }
                        if (carrying) drag.move(origin[0] + ch.position)
                    }
                    if (carrying) drag.finish()
                }
            }
            .graphicsLayer { alpha = if (drag.key == "widget:${spec.id}") 0.35f else 1f },
    ) {
        androidx.compose.foundation.layout.Box(Modifier.fillMaxSize().background(p.glass, shape).padding(6.dp)) {
            AndroidView(
                factory = { Widgets.host.createView(it.applicationContext, spec.id, info).also { v -> view[0] = v } },
                update = { v -> v.updateAppWidgetSize(android.os.Bundle(), listOf(android.util.SizeF((cellW * lw).value - 20f, (cellH * lh).value - 20f))) },
                modifier = Modifier.fillMaxSize(),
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
                            onDragEnd = { onResize(spec.copy(w = live.first, h = live.second)) },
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
        @Composable fun chip(label: String, act: () -> Unit) = Text(label, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
            modifier = Modifier.background(p.raised, RoundedCornerShape(radius)).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape(radius))
                .clickable(onClick = act).padding(horizontal = 14.dp, vertical = 8.dp))
        chip("Remove", onRemove)
        if (info.configure != null && info.widgetFeatures and AppWidgetProviderInfo.WIDGET_FEATURE_RECONFIGURABLE != 0)
            chip("Widget settings") { tryOpen(ctx, "Widget settings aren't available") { Widgets.host.startAppWidgetConfigureActivityForResult(ctx as Activity, spec.id, 0, 0, null) } }
        chip("Done") { onEdit(false) }
    }
}

// the picker: every installed widget by its app, with its preview; a pick allocates, binds, configures and places it
@Composable
fun WidgetPicker(look: Look, p: Palette, close: (Int?) -> Unit) {
    val ctx = LocalContext.current
    val mgr = remember { AppWidgetManager.getInstance(ctx) }
    val providers = remember { mgr.getInstalledProvidersForProfile(null).sortedBy { it.loadLabel(ctx.packageManager) } }
    var pending by remember { mutableStateOf(-1) }
    val configure = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        if (r.resultCode == Activity.RESULT_OK) close(pending) else { Widgets.host.deleteAppWidgetId(pending); close(null) }
    }
    fun placed(id: Int, info: AppWidgetProviderInfo) {
        if (info.configure != null)
            // a setup screen the app didn't export can't be opened: the widget is let go, not crema
            if (!tryOpen(ctx, "Widget isn't available") { configure.launch(Intent(AppWidgetManager.ACTION_APPWIDGET_CONFIGURE).setComponent(info.configure).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)) }) { Widgets.host.deleteAppWidgetId(id); close(null) }
        else close(id)
    }
    val bind = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val info = mgr.getAppWidgetInfo(pending)
        if (r.resultCode == Activity.RESULT_OK && info != null) placed(pending, info) else { Widgets.host.deleteAppWidgetId(pending); close(null) }
    }
    LazyColumn(Modifier.fillMaxSize().testTag("widgets").background(Veil.of(p)).safeDrawingPadding().padding(16.dp)) {
        item { Text("Widgets", color = p.ink, fontFamily = look.world.display, fontSize = 26.sp, modifier = Modifier.padding(bottom = 12.dp)) }
        items(providers, key = { it.provider.flattenToString() }) { info ->
            val preview = remember(info) { (info.loadPreviewImage(ctx, 0) ?: info.loadIcon(ctx, 0))?.toBitmap(240, 160)?.asImageBitmap() }
            Row(Modifier.fillMaxWidth().clickable {
                val id = Widgets.host.allocateAppWidgetId()
                pending = id
                if (mgr.bindAppWidgetIdIfAllowed(id, info.provider)) placed(id, info)
                else bind.launch(Intent(AppWidgetManager.ACTION_APPWIDGET_BIND).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, info.provider))
            }.padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (preview != null) Image(preview, null, Modifier.size(96.dp, 64.dp).background(p.sunken, RoundedCornerShape(8.dp)))
                Spacer(Modifier.width(14.dp))
                Column {
                    Text(info.loadLabel(ctx.packageManager), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                    Text(ctx.packageManager.getApplicationLabel(ctx.packageManager.getApplicationInfo(info.provider.packageName, 0)).toString(),
                        color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                }
            }
        }
    }
}
