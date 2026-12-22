package dev.crema.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.LauncherApps
import android.os.Process
import android.os.UserHandle
import android.os.UserManager
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

// The work profile, as the Pixel Launcher shows it: its apps under a Work tab in the drawer, each with a briefcase,
// and a switch to pause them all (the system's quiet mode; a home app may ask for it)
object Work {
    fun user(ctx: Context): UserHandle? =
        ctx.getSystemService(LauncherApps::class.java).profiles.firstOrNull { it != Process.myUserHandle() }
    fun paused(ctx: Context, u: UserHandle) = ctx.getSystemService(UserManager::class.java).isQuietModeEnabled(u)
    fun pause(ctx: Context, u: UserHandle, on: Boolean) =
        runCatching { ctx.getSystemService(UserManager::class.java).requestQuietModeEnabled(on, u) }.getOrDefault(false)

    // the dock as stored after a change: the five shown as they now are, with each app that is away (its profile paused,
    // or disabled) back in the slot it held, so it is there again when it returns. Where the shown ones fill the dock,
    // an away one has no slot left: it is returned to go on the app pages, never dropped
    fun keepAway(shown: List<String>, stored: List<String>, away: (String) -> Boolean): Pair<List<String>, List<String>> {
        val dock = shown.take(5).toMutableList()
        val off = mutableListOf<String>()
        stored.forEachIndexed { i, e -> if (away(e) && e !in dock) { if (dock.size < 5) dock.add(i.coerceAtMost(dock.size), e) else off.add(e) } }
        return dock to off
    }
}

// whether work apps are paused, kept current by the system's profile broadcasts
@Composable
fun workPaused(u: UserHandle?): State<Boolean> {
    val ctx = LocalContext.current
    val state = remember(u) { mutableStateOf(u != null && Work.paused(ctx, u)) }
    DisposableEffect(u) {
        if (u == null) return@DisposableEffect onDispose {}
        val r = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { state.value = Work.paused(ctx, u) } }
        val f = IntentFilter().apply {
            addAction(Intent.ACTION_MANAGED_PROFILE_AVAILABLE); addAction(Intent.ACTION_MANAGED_PROFILE_UNAVAILABLE)
            addAction(Intent.ACTION_MANAGED_PROFILE_UNLOCKED)
        }
        androidx.core.content.ContextCompat.registerReceiver(ctx, r, f, androidx.core.content.ContextCompat.RECEIVER_NOT_EXPORTED)
        onDispose { ctx.unregisterReceiver(r) }
    }
    return state
}

// a small briefcase, drawn in the given ink
@Composable
fun Briefcase(ink: Color, size: Dp = 10.dp) = Canvas(Modifier.size(size)) {
    val w = this.size.width
    drawRoundRect(ink, Offset(0f, w * 0.3f), Size(w, w * 0.62f), CornerRadius(w * 0.12f))
    drawRoundRect(ink, Offset(w * 0.32f, w * 0.08f), Size(w * 0.36f, w * 0.3f), CornerRadius(w * 0.08f), style = Stroke(w * 0.1f))
}
