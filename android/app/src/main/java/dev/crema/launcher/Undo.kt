package dev.crema.launcher

import android.content.Context
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

// Undo after a removal, as the Pixel's "Item removed · Undo": the layout as it was (page 1's pins, the app pages, the
// dock, the widgets) is kept for about five seconds. A removed widget's id stays with the host until then, so Undo
// brings back the same widget, set up as it was.
object Undo {
    class Layout(val prefs: Map<String, String?>, val widgets: List<Widgets.Spec>)
    var before by mutableStateOf<Layout?>(null)
        private set
    private var widget = emptyList<Int>() // a removed widget's ids (a stack's all), let go when the window ends
    private val keys = listOf("pins", "pages", "dock", "widgetStacks")

    // `remove` takes something off home; the layout before it is kept, and the bar offers it back
    fun removing(ctx: Context, widgetIds: List<Int> = emptyList(), remove: () -> Unit) {
        settle()
        val p = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val b = Layout(keys.associateWith { p.getString(it, null) }, Widgets.specs(ctx))
        remove()
        before = b; widget = widgetIds
    }
    // the window is over, or a new change began: the removal stands
    fun settle() { widget.forEach { Widgets.host.deleteAppWidgetId(it) }; widget = emptyList(); before = null }
    // the layout as it was; home then reads it again
    fun undo(ctx: Context) {
        val b = before ?: return
        val e = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit()
        b.prefs.forEach { (k, v) -> if (v == null) e.remove(k) else e.putString(k, v) }
        e.apply()
        Widgets.save(ctx, b.widgets)
        widget = emptyList(); before = null
    }
}

// the bar: "Item removed" and Undo, on the look's glass, for about five seconds; a new carry ends it, as on the Pixel
// shortcut: another change in those five seconds (a menu's Add to home, a rename) is undone with it; settle on every save if that bites
@Composable
fun UndoBar(look: Look, p: Palette, radius: Dp, drag: DragState, modifier: Modifier = Modifier, restored: () -> Unit) {
    val ctx = LocalContext.current
    val b = Undo.before
    LaunchedEffect(b) { if (b != null) { delay(5000); if (Undo.before === b) Undo.settle() } }
    LaunchedEffect(drag.dragging) { if (drag.dragging) Undo.settle() }
    AnimatedVisibility(b != null, modifier, enter = fadeIn(tween(160)) + slideInVertically(tween(200)) { it / 2 }, exit = fadeOut(tween(160))) {
        Row(Modifier.fillMaxWidth().testTag("undo-bar").background(p.raised, RoundedCornerShape(radius))
            .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape(radius)).padding(start = 16.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
            verticalAlignment = Alignment.CenterVertically) {
            Text(look.world.word("removed", "Item removed"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.weight(1f))
            Text(look.world.word("undo", "Undo"), color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp,
                modifier = Modifier.testTag("undo").background(p.accent, RoundedCornerShape((10 * look.world.round).dp))
                    .clickable { Undo.undo(ctx); restored() }.padding(horizontal = 14.dp, vertical = 10.dp))
        }
    }
}

// what a carried app can be let go on at the top: Remove (off home; not from the drawer, it was never on home) and
// Uninstall (an app the user installed), as on the Pixel. Each turns the look's cherry under the finger
@Composable
fun CarryTargets(look: Look, p: Palette, radius: Dp, drag: DragState, remove: Boolean, uninstall: Boolean) {
    if (!remove && !uninstall) return
    Row(Modifier.fillMaxWidth().safeDrawingPadding().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        for ((name, label) in listOfNotNull(("remove" to look.world.word("remove", "Remove")).takeIf { remove }, ("uninstall" to look.world.word("uninstall", "Uninstall")).takeIf { uninstall })) key(name) {
            DisposableEffect(name) { onDispose { drag.targets.remove(name) } }
            Box(Modifier.testTag(name).weight(1f).height(56.dp)
                .onGloballyPositioned { drag.targets[name] = it.boundsInWindow() }
                .background(if (drag.targets[name]?.contains(drag.finger) == true) p["cherry"].copy(alpha = 0.85f) else p.glass, RoundedCornerShape(radius)),
                contentAlignment = Alignment.Center) {
                Text(label, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
            }
        }
    }
}
