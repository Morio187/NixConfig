package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherApps
import android.content.pm.ShortcutInfo
import android.os.Bundle
import android.os.UserManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Pinned shortcuts, as on the Pixel: an app's own shortcut (from its long-press menu, held) or one an app asks to pin
// (CONFIRM_PIN_SHORTCUT, ConfirmPin below) sits on home as "shortcut\t<package>\t<id>\t<user serial>". The system keeps
// the pin only while home holds it: sync() gives back the ones home let go of. New pins wait in prefs ("pinQueue") until
// home takes them onto its last page, and stay there until sync() sees them on home: a sync that ran before the drain
// (home not running when the pin was confirmed) would otherwise give the new pin back.
object Shortcuts {
    class Ref(val pkg: String, val id: String, val serial: Long)
    fun of(e: String): Ref? = e.split("\t").takeIf { it.size == 4 && it[0] == "shortcut" }?.let { p -> p[3].toLongOrNull()?.let { Ref(p[1], p[2], it) } }
    fun entry(ctx: Context, s: ShortcutInfo) = "shortcut\t${s.`package`}\t${s.id}\t${ctx.getSystemService(UserManager::class.java).getSerialNumberForUser(s.userHandle)}"

    val queued = mutableIntStateOf(0) // a new pin waits for home

    // every shortcut pinned by crema, by its entry (only the default home may ask)
    fun pinned(ctx: Context): Map<String, ShortcutInfo> {
        val la = ctx.getSystemService(LauncherApps::class.java)
        if (!la.hasShortcutHostPermission()) return emptyMap()
        val q = LauncherApps.ShortcutQuery().setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_PINNED)
        return la.profiles.flatMap { u -> try { la.getShortcuts(q, u).orEmpty() } catch (_: Exception) { emptyList() } }.associateBy { entry(ctx, it) }
    }

    private fun queue(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("pinQueue", "")!!.split("\n").filter { it.isNotEmpty() }

    // pin it with the system and queue it for home
    fun add(ctx: Context, s: ShortcutInfo, alreadyPinned: Boolean = false) {
        if (!alreadyPinned) {
            val la = ctx.getSystemService(LauncherApps::class.java)
            val have = pinned(ctx).values.filter { it.`package` == s.`package` && it.userHandle == s.userHandle }.map { it.id }
            la.pinShortcuts(s.`package`, (have + s.id).distinct(), s.userHandle)
        }
        synchronized(this) { // sync() edits the queue from another thread
            val q = queue(ctx) + entry(ctx, s)
            ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("pinQueue", q.distinct().joinToString("\n")).apply()
        }
        queued.intValue++
    }
    // the pins waiting for home; kept until sync() sees them there (home skips one it already has)
    fun drain(ctx: Context): List<String> = queue(ctx)

    // give back what home no longer holds: each package's pins become exactly the ones on home
    fun sync(ctx: Context, onHome: Collection<String>) {
        // a queued pin counts as held until home has it; one home has now leaves the queue
        val waiting = synchronized(this) {
            val q = queue(ctx)
            if (q.any { it in onHome }) ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("pinQueue", q.filter { it !in onHome }.joinToString("\n")).apply()
            q
        }
        val la = ctx.getSystemService(LauncherApps::class.java)
        if (!la.hasShortcutHostPermission()) return
        val kept = (onHome + waiting).mapNotNull { of(it) }
        pinned(ctx).values.groupBy { it.`package` to it.userHandle }.forEach { (pu, list) ->
            val serial = ctx.getSystemService(UserManager::class.java).getSerialNumberForUser(pu.second)
            val ids = kept.filter { it.pkg == pu.first && it.serial == serial }.map { it.id }
            if (ids.toSet() != list.map { it.id }.toSet()) la.pinShortcuts(pu.first, ids, pu.second)
        }
    }

    // its icon as the look's ink, as an app's (glyphOfIcon)
    fun glyph(ctx: Context, s: ShortcutInfo): androidx.compose.ui.graphics.ImageBitmap? {
        val d = ctx.getSystemService(LauncherApps::class.java).getShortcutIconDrawable(s, ctx.resources.displayMetrics.densityDpi) ?: return null
        return glyphOfIcon(d, (s.shortLabel ?: "").toString())
    }
}

// what the system opens when an app asks to pin a shortcut: the shortcut on the look's glass, Add to home or not
class ConfirmPin : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge() // the scrim reaches under the status bar, as home's does
        super.onCreate(savedInstanceState)
        val la = getSystemService(LauncherApps::class.java)
        val req = la.getPinItemRequest(intent)
        val s = req?.shortcutInfo
        if (req == null || !req.isValid || req.requestType != LauncherApps.PinItemRequest.REQUEST_TYPE_SHORTCUT || s == null) { finish(); return }
        val look = Looks.byId(this, getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", "") ?: "")
        val icon = Shortcuts.glyph(this, s)
        setContent {
            val p = look.palette(isSystemInDarkTheme())
            val shape = RoundedCornerShape((18 * look.world.round).dp)
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.35f)).clickable { finish() }, contentAlignment = Alignment.BottomCenter) {
                Column(Modifier.fillMaxWidth().padding(12.dp).background(p.raised, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape)
                    .clickable(enabled = false) {}.padding(20.dp).testTag("confirm-pin"), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(look.world.word("pinAsk", "Add to home screen"), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp.base)
                    Box(Modifier.padding(16.dp).size(52.dp).background(p.surface, RoundedCornerShape((14 * look.world.round).dp)), contentAlignment = Alignment.Center) {
                        if (icon != null) Image(icon, null, Modifier.size(30.dp), colorFilter = ColorFilter.tint(p.ink))
                    }
                    Text((s.shortLabel ?: "").toString(), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp)
                    Row(Modifier.fillMaxWidth().padding(top = 18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.End)) {
                        Text("Cancel", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 15.sp,
                            modifier = Modifier.clickable { finish() }.padding(horizontal = 14.dp, vertical = 10.dp))
                        Text("Add to home", color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp,
                            modifier = Modifier.background(p.accent, RoundedCornerShape((10 * look.world.round).dp)).clickable {
                                if (req.isValid && req.accept()) Shortcuts.add(this@ConfirmPin, s, alreadyPinned = true)
                                finish()
                            }.padding(horizontal = 14.dp, vertical = 10.dp))
                    }
                }
            }
        }
    }
}
