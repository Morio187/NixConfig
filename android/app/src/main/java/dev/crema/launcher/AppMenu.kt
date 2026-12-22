package dev.crema.launcher

import android.content.Intent
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import android.content.pm.ShortcutInfo
import android.net.Uri
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.combinedClickable
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.drawable.toBitmap

// open an app, a shortcut, a setup screen or the web, as the Pixel does: one that can't open now (disabled, removed,
// nothing to handle it, not exported) shows a short note instead of crashing home; false when it failed
fun tryOpen(ctx: android.content.Context, note: String = "App isn't available", open: () -> Unit): Boolean =
    try { open(); true } catch (e: Exception) {
        android.util.Log.w("crema-open", note, e)
        android.widget.Toast.makeText(ctx, note, android.widget.Toast.LENGTH_SHORT).show(); false
    }

// the system's uninstall dialog for an app (from its menu, or let go on Uninstall while carried)
fun uninstall(ctx: android.content.Context, app: LauncherActivityInfo) =
    ctx.startActivity(Intent(Intent.ACTION_DELETE, Uri.fromParts("package", app.componentName.packageName, null))
        .putExtra(Intent.EXTRA_USER, app.user).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))

// Long-press on an app: its own shortcuts (static, dynamic and pinned, as the Pixel Launcher lists them; only the
// default home app may read them), then pin or unpin on home, app info and uninstall.
private fun shortcutsOf(apps: LauncherApps, app: LauncherActivityInfo): List<ShortcutInfo> {
    if (!apps.hasShortcutHostPermission()) return emptyList()
    val q = LauncherApps.ShortcutQuery()
        .setPackage(app.componentName.packageName)
        .setActivity(app.componentName)
        .setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_DYNAMIC or LauncherApps.ShortcutQuery.FLAG_MATCH_MANIFEST or LauncherApps.ShortcutQuery.FLAG_MATCH_PINNED)
    return try {
        apps.getShortcuts(q, app.user).orEmpty().sortedWith(compareBy({ !it.isDeclaredInManifest }, { it.rank })).take(4)
    } catch (_: SecurityException) { emptyList() }
}

@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
fun AppMenu(open: Boolean, app: LauncherActivityInfo, apps: LauncherApps, look: Look, p: Palette, pinned: Boolean, onPin: () -> Unit,
            extra: List<Pair<String, () -> Unit>> = emptyList(), close: () -> Unit) {
    val ctx = LocalContext.current
    val shortcuts = remember(open, app) { if (open) shortcutsOf(apps, app) else emptyList() }
    val text = @Composable { s: String -> Text(s, color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp) }
    if (!open) return
    // above the pressed icon with a small gap, kept inside the screen; below it only where there is no room above
    val gap = with(androidx.compose.ui.platform.LocalDensity.current) { 8.dp.roundToPx() }
    androidx.compose.ui.window.Popup(
        popupPositionProvider = object : androidx.compose.ui.window.PopupPositionProvider {
            override fun calculatePosition(anchor: androidx.compose.ui.unit.IntRect, window: androidx.compose.ui.unit.IntSize,
                                           dir: androidx.compose.ui.unit.LayoutDirection, size: androidx.compose.ui.unit.IntSize) =
                androidx.compose.ui.unit.IntOffset(
                    (anchor.center.x - size.width / 2).coerceIn(gap, (window.width - size.width - gap).coerceAtLeast(gap)),
                    (anchor.top - size.height - gap).let { if (it >= gap) it else anchor.bottom + gap })
        },
        onDismissRequest = close,
        properties = androidx.compose.ui.window.PopupProperties(focusable = true),
    ) {
    androidx.compose.foundation.layout.Column(Modifier.width(androidx.compose.foundation.layout.IntrinsicSize.Max)
        .background(p.raised, RoundedCornerShape((10 * look.world.round).dp))
        .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape((10 * look.world.round).dp)).padding(vertical = 6.dp)) {
        for (s in shortcuts) {
            // a tap opens it; a hold pins it on home (Shortcuts.kt), with the feel of a drop
            val feel = androidx.compose.ui.platform.LocalHapticFeedback.current
            Row(Modifier.fillMaxWidth().height(48.dp).combinedClickable(
                    onClick = { close(); tryOpen(ctx, "Shortcut isn't available") { apps.startShortcut(s, null, null) } },
                    onLongClick = { Haptics.play(feel, androidx.compose.ui.hapticfeedback.HapticFeedbackType.Confirm, "pin"); close(); Shortcuts.add(ctx, s) })
                .padding(horizontal = 12.dp).testTag("shortcut-" + s.id), verticalAlignment = Alignment.CenterVertically) {
                val icon = remember(s) { apps.getShortcutIconDrawable(s, 0)?.toBitmap(72, 72)?.asImageBitmap() }
                if (icon != null) Image(icon, null, Modifier.size(22.dp)) else Spacer(Modifier.width(22.dp))
                Spacer(Modifier.width(12.dp))
                text((s.shortLabel ?: s.longLabel ?: "").toString())
            }
        }
        if (shortcuts.isNotEmpty()) HorizontalDivider(color = p.inkFaint.copy(alpha = 0.3f), modifier = Modifier.padding(vertical = 4.dp))
        DropdownMenuItem(text = { text(if (pinned) "Remove from home" else "Add to home") }, onClick = { close(); onPin() })
        for ((label, act) in extra) DropdownMenuItem(text = { text(label) }, onClick = { close(); act() })
        DropdownMenuItem(text = { text("App info") }, onClick = { close(); tryOpen(ctx) { apps.startAppDetailsActivity(app.componentName, app.user, null, null) } })
        if (app.applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_SYSTEM == 0)
            DropdownMenuItem(text = { text("Uninstall") }, onClick = {
                close(); uninstall(ctx, app)
            })
        // install date, and size when usage access allows it (DrawerSort.facts): read off the main thread, shown under the actions
        val facts = androidx.compose.runtime.produceState<String?>(null, app) {
            value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { DrawerSort.facts(ctx, app) } }.value
        if (facts != null) Text(facts, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp).testTag("app-facts"))
    }
    }
}

