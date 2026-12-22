package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherActivityInfo
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Home settings, as the Pixel Launcher keeps them under a long-press on home: the app grid's size, notification dots,
// rotation, the phone's colours, pairing with the laptop, and the apps hidden from the drawer. One sheet in the look's
// own surface and faces, like the looks picker; hidden apps open as a second list on the same sheet
object HomePrefs {
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun hidden(ctx: Context): Set<String> = prefs(ctx).getStringSet("hidden", emptySet())!!.toSet()
    fun hide(ctx: Context, key: String, on: Boolean) = prefs(ctx).edit().putStringSet("hidden", if (on) hidden(ctx) + key else hidden(ctx) - key).apply()
    fun rotates(ctx: Context) = prefs(ctx).getBoolean("rotate", false)
    // home stands upright unless rotation is allowed, as on the Pixel Launcher (off by default)
    fun orientation(ctx: Context) = if (rotates(ctx)) android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_USER else android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
}

@Composable
fun HomeSettings(look: Look, dark: Boolean, all: List<LauncherActivityInfo>, key: (LauncherActivityInfo) -> String,
                 columns: Int, onColumns: (Int) -> Unit, hidden: Set<String>, onHidden: (Set<String>) -> Unit,
                 onRotate: () -> Unit, onPair: () -> Unit) {
    val ctx = LocalContext.current
    val p = look.palette(dark)
    val shape = RoundedCornerShape((12 * look.world.round).dp)
    var hiddenList by remember { mutableStateOf(false) }
    val title = @Composable { s: String -> Text(s, color = p.ink, fontFamily = look.world.display, fontSize = 26.sp, modifier = Modifier.padding(start = 6.dp, bottom = 12.dp)) }
    @Composable fun row(label: String, sub: String? = null, tag: String = "", onClick: (() -> Unit)? = null, end: @Composable () -> Unit = {}) =
        Row(Modifier.fillMaxWidth().testTag(tag).background(p.raised, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.3f), shape)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier).padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(label, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                if (sub != null) Text(sub, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
            }
            end()
        }
    val switchColors = SwitchDefaults.colors(checkedThumbColor = p.accentInk, checkedTrackColor = p.accent, uncheckedThumbColor = p.inkSoft, uncheckedTrackColor = p.sunken, uncheckedBorderColor = p.inkFaint)
    LazyColumn(Modifier.fillMaxSize().testTag("settings").background(p.surface).safeDrawingPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (hiddenList) {
            item { row("‹  Home settings", onClick = { hiddenList = false }) }
            item { title("Hidden apps"); Text("Hidden apps stay installed and keep working; they only leave the drawer and its search.", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 8.dp)) }
            items(all, key = key) { a ->
                val k = key(a)
                row(a.label.toString(), tag = "hide-$k", onClick = { onHidden(if (k in hidden) hidden - k else hidden + k) }) {
                    Switch(k in hidden, { onHidden(if (it) hidden + k else hidden - k) }, colors = switchColors)
                }
            }
            return@LazyColumn
        }
        item { title("Home settings") }
        item {
            // the app pages' grid, 4 or 5 across (the user's Pixel Launcher had 4)
            row("App grid", "Apps across each app page") {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    for (n in listOf(4, 5)) Text("$n", color = if (n == columns) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 16.sp,
                        modifier = Modifier.testTag("columns-$n").background(if (n == columns) p.accent else p.sunken, shape).clickable { onColumns(n) }.padding(horizontal = 16.dp, vertical = 8.dp))
                }
            }
        }
        item {
            // dots need notification access, which is the system's to give: this row says where it stands and goes there
            val on = androidx.core.app.NotificationManagerCompat.getEnabledListenerPackages(ctx).contains(ctx.packageName)
            row("Notification dots", if (on) "On: apps with a notification wear a dot" else "Off: needs notification access", tag = "dots", onClick = {
                ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, android.content.ComponentName(ctx, Dots::class.java).flattenToString()))
            })
        }
        item {
            var rotate by remember { mutableStateOf(HomePrefs.rotates(ctx)) }
            row("Allow home screen rotation", "Home turns with the phone") {
                Switch(rotate, { rotate = it; ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("rotate", it).commit(); onRotate() },
                    colors = switchColors, modifier = Modifier.testTag("rotate"))
            }
        }
        if (SystemColors.can(ctx)) item {
            var system by remember { mutableStateOf(SystemColors.on(ctx)) }
            row("Phone colours follow the look", "The shade, Settings and other apps") {
                Switch(system, { system = it; SystemColors.switch(ctx, it, look) }, colors = switchColors, modifier = Modifier.testTag("system-colours"))
            }
        }
        item { row(if (Sync.paired(ctx)) "Paired with the laptop" else "Pair with the laptop", "The look, the cat and the café, kept in step", onClick = onPair) }
        item { row("Hidden apps", if (hidden.isEmpty()) "None" else "${hidden.size} hidden", tag = "hidden-apps", onClick = { hiddenList = true }) }
    }
}
