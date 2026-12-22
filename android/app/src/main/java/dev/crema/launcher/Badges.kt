package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherApps
import android.os.Process
import android.os.UserHandle
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.core.graphics.drawable.toBitmap

// A profile's badge on its apps, as on the Pixel: a work app wears crema's briefcase in the look's accent; any other
// profile (a cloned app's, the private space) wears the system's own badge for it, so it reads as Android says.
// Instant apps get none: launchers never list them (LauncherApps returns installed apps only), and Play ended them.
object Badges {
    private val types = HashMap<UserHandle, String?>()
    private val marks = HashMap<UserHandle, ImageBitmap?>()

    // the profile's kind, e.g. "android.os.usertype.profile.CLONE"; null when the system will not say
    fun type(ctx: Context, u: UserHandle): String? = types.getOrPut(u) {
        runCatching { ctx.getSystemService(LauncherApps::class.java).getLauncherUserInfo(u)?.userType }.getOrNull()
    }

    // the system's badge alone: drawn onto a blank icon, then cut to where it landed. Null when the profile has none
    fun mark(ctx: Context, u: UserHandle): ImageBitmap? = marks.getOrPut(u) {
        val n = 192
        val blank = android.graphics.drawable.BitmapDrawable(ctx.resources, android.graphics.Bitmap.createBitmap(n, n, android.graphics.Bitmap.Config.ARGB_8888))
        val b = ctx.packageManager.getUserBadgedIcon(blank, u).toBitmap(n, n)
        val px = IntArray(n * n).also { b.getPixels(it, 0, n, 0, 0, n, n) }
        var l = n; var t = n; var r = -1; var bt = -1
        for (y in 0 until n) for (x in 0 until n) if (px[y * n + x] ushr 24 != 0) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > bt) bt = y }
        if (r < 0) null else android.graphics.Bitmap.createBitmap(b, l, t, r - l + 1, bt - t + 1).asImageBitmap()
    }
}

@Composable
fun BoxScope.ProfileBadge(u: UserHandle, p: Palette) {
    if (u == Process.myUserHandle()) return
    val ctx = LocalContext.current
    val type = remember(u) { Badges.type(ctx, u) }
    // the managed profile's type, spelled out: unknown profiles count as work, as before badges knew more
    if (type == null || type == "android.os.usertype.profile.MANAGED") {
        Box(Modifier.align(Alignment.BottomEnd).offset(4.dp, 4.dp).size(18.dp).background(p.accent, RoundedCornerShape(9.dp)).testTag("work-badge"), contentAlignment = Alignment.Center) { Briefcase(p.accentInk) }
        return
    }
    val mark = remember(u) { Badges.mark(ctx, u) } ?: return
    Image(mark, contentDescription = null, modifier = Modifier.align(Alignment.BottomEnd).offset(4.dp, 4.dp).size(18.dp).testTag("profile-badge"))
}
