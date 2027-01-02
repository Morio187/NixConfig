package dev.crema.launcher

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import android.view.View
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext

// Each look's still wallpaper (<files>/walls/<look>-<latte|espresso>.webp, made by tools/walls.js from the laptop's own
// wallpaper and grade), set behind home and the lock screen when the look or the day/night mode changes, unless the
// user turned "Wallpaper follows the look" off. Set only when it changes: a wallpaper set redraws the whole system.
object Walls {
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun on(ctx: Context) = prefs(ctx).getBoolean("wallFollows", true)
    val imported = androidx.compose.runtime.mutableIntStateOf(0) // WallImport: new stills came in, the worn look's is set again
    // the lock screen's own wallpaper: none (it shows home's), or an id the system gives each one set
    private fun lockId(ctx: Context) = WallpaperManager.getInstance(ctx).getWallpaperId(WallpaperManager.FLAG_LOCK)
    fun ours(id: Int, stored: Int) = id >= 0 && id == stored
    // may a look change set its still there? Over none or crema's own; over any other never. An install from before the
    // ids were kept (stored null) goes on once as it did, if crema had set a still at all
    fun mayLock(id: Int, stored: Int?, setBefore: Boolean) = id < 0 || if (stored == null) setBefore else id == stored
    // the lock screen has a picture that stays when the cat's switch goes on
    fun lockStays(ctx: Context) = lockId(ctx).let { it >= 0 && (!ours(it, prefs(ctx).getInt("wallLockId", -1)) || !on(ctx)) }
    // LiveCat switched: with it on the look's still leaves the lock screen, off it comes back, but never over another's picture
    fun again(ctx: Context) {
        if (!LiveCat.on(ctx) && lockId(ctx) >= 0) return
        prefs(ctx).edit().putString("wallSet", "").apply(); imported.intValue++
    }
    // the user's own photo is behind home or the lock screen: no look replaces it until they turn following back on
    fun own(ctx: Context) = prefs(ctx).getBoolean("wallOwn", false)
    // turning following on is the user choosing to give their photo up to the look's wallpaper
    fun follows(ctx: Context, on: Boolean) {
        val e = prefs(ctx).edit().putBoolean("wallFollows", on).putString("wallSet", "")
        if (on) e.putBoolean("wallOwn", false).putInt("wallLockId", lockId(ctx)) // the lock screen's too: it counts as crema's from here
        e.apply()
        if (on) imported.intValue++
    }

    // the still set last, by name, size and time: a regraded still pushed under the same name is set again
    fun stamp(f: java.io.File) = "${f.name}:${f.length()}:${f.lastModified()}"
    fun needed(on: Boolean, own: Boolean, set: String?, stamp: String) = on && !own && set != stamp

    private fun still(ctx: Context, lookId: String, dark: Boolean) = // pushed from the laptop, not shipped: third-party art
        java.io.File(ctx.getExternalFilesDir("walls"), "${lookId.ifEmpty { "house" }}-${if (dark) "espresso" else "latte"}.webp")

    fun due(ctx: Context, lookId: String, dark: Boolean) = still(ctx, lookId, dark).let { it.exists() && needed(on(ctx), own(ctx), prefs(ctx).getString("wallSet", ""), stamp(it)) }
    // the still a look change is about to set behind home, or null: none to set, or crema's moving wallpaper is home's
    fun next(ctx: Context, lookId: String, dark: Boolean): java.io.File? {
        val file = still(ctx, lookId, dark)
        if (!file.exists() || !needed(on(ctx), own(ctx), prefs(ctx).getString("wallSet", ""), stamp(file))) return null
        return file.takeIf { WallpaperManager.getInstance(ctx).wallpaperInfo?.packageName != ctx.packageName }
    }
    // that still decoded for home to draw itself at once: the system takes a second or more to put a new wallpaper up,
    // with a black frame between (WallpaperManagerService crops and stores it, then its wallpaper redraws)
    suspend fun decode(f: java.io.File): androidx.compose.ui.graphics.ImageBitmap? = withContext(Dispatchers.IO) {
        runCatching { android.graphics.BitmapFactory.decodeFile(f.path, android.graphics.BitmapFactory.Options().apply { inPreferredConfig = Bitmap.Config.RGB_565 })
            ?.asImageBitmap() }.getOrNull()
    }
    // until the system's new wallpaper is up: its colours are told once it is stored and decoded; then a moment for it
    // to draw (at most 5 s in all)
    suspend fun settled(ctx: Context) {
        kotlinx.coroutines.withTimeoutOrNull(4500) {
            kotlinx.coroutines.suspendCancellableCoroutine<Unit> { c ->
                val wm = WallpaperManager.getInstance(ctx)
                val l = WallpaperManager.OnColorsChangedListener { _, which -> if (which and WallpaperManager.FLAG_SYSTEM != 0 && c.isActive) c.resumeWith(Result.success(Unit)) }
                wm.addOnColorsChangedListener(l, android.os.Handler(android.os.Looper.getMainLooper()))
                c.invokeOnCancellation { wm.removeOnColorsChangedListener(l) }
            }
        }
        kotlinx.coroutines.delay(500)
    }

    suspend fun follow(ctx: Context, lookId: String, dark: Boolean) = withContext(Dispatchers.IO) {
        val prefs = prefs(ctx)
        val file = still(ctx, lookId, dark)
        if (!needed(on(ctx), own(ctx), prefs.getString("wallSet", ""), stamp(file))) return@withContext
        try {
            file.inputStream().use {
                val wm = WallpaperManager.getInstance(ctx)
                // with crema's moving wallpaper on, home is LiveWall's: only the lock screen takes the still
                val live = wm.wallpaperInfo?.packageName == ctx.packageName
                if (live && LiveCat.on(ctx)) { // the cat on it is for the lock screen: crema's own still there makes room
                    if (ours(lockId(ctx), prefs.getInt("wallLockId", -1))) wm.clear(WallpaperManager.FLAG_LOCK)
                } else {
                    val lock = mayLock(lockId(ctx), if (prefs.contains("wallLockId")) prefs.getInt("wallLockId", -1) else null, !prefs.getString("wallSet", "").isNullOrEmpty())
                    val which = (if (live) 0 else WallpaperManager.FLAG_SYSTEM) or (if (lock) WallpaperManager.FLAG_LOCK else 0)
                    if (which != 0) wm.setStream(it, null, true, which).let { id -> if (lock) prefs.edit().putInt("wallLockId", id).apply() }
                }
            }
            prefs.edit().putString("wallSet", stamp(file)).apply()
        } catch (_: java.io.IOException) {} // none on the phone for this look yet: the current one stays
    }

    // the user's photo, already cropped, behind home, the lock screen or both (`which`: FLAG_SYSTEM and/or FLAG_LOCK).
    // Following stops in the same step, so the next look picked leaves it be. Only a lock or only a home photo leaves
    // the other screen as it was: the system splits a shared wallpaper before replacing one half
    suspend fun setOwn(ctx: Context, photo: Bitmap, which: Int) = withContext(Dispatchers.IO) {
        val p = prefs(ctx)
        val follows = on(ctx); val own = own(ctx)
        // written first: the new wallpaper recolours the system and recreates home, whose look effect must find it off
        p.edit().putBoolean("wallFollows", false).putBoolean("wallOwn", true).commit()
        try { WallpaperManager.getInstance(ctx).setBitmap(photo, null, true, which) }
        catch (e: java.io.IOException) { p.edit().putBoolean("wallFollows", follows).putBoolean("wallOwn", own).commit(); throw e }
    }
}

// New system colours start every shown app anew: a video in picture-in-picture stops (measured 2026-12-31: two starts for
// each look). They come with crema's own colours (SystemColors) and, where Android takes its colours from the wallpaper,
// with a new wallpaper. So while anything plays both wait, until home is in front and nothing has played for 5 s: a
// film paused in full screen is not started anew under its viewer. Nothing playing: at once
suspend fun untilQuiet(ctx: Context, home: androidx.lifecycle.Lifecycle) = withContext(Dispatchers.IO) { // real time, off the main thread
    val audio = ctx.getSystemService(android.media.AudioManager::class.java)
    fun plays() = audio.isMusicActive || Media.now?.playing == true
    fun inFront() = home.currentState == androidx.lifecycle.Lifecycle.State.RESUMED
    var quiet = if (plays()) 0 else 5
    while (quiet < 5) {
        home.currentStateFlow.first { it == androidx.lifecycle.Lifecycle.State.RESUMED } // asleep while home is away
        kotlinx.coroutines.delay(1000)
        quiet = if (plays() || !inFront()) 0 else quiet + 1
    }
}

// Home's pages move the wallpaper, as the Pixel Launcher's do (its zoom with the drawer is a hidden call only the
// system's own launcher may make, so crema leaves it out). Fed from snapshotFlow, never composition:
// each call is a one-way call to the window manager, cheap enough per frame (Launcher3 does the same)
object WallMotion {
    @Volatile var x = 0.5f; private set // the last offset sent, for the tests

    // page: the pager's position, fractions mid-swipe. Page 1 is the wallpaper's left edge, the last its right
    fun scroll(view: View, page: Float, pages: Int) {
        val token = view.windowToken ?: return
        val wm = WallpaperManager.getInstance(view.context)
        val at = if (pages > 1) (page / (pages - 1)).coerceIn(0f, 1f) else 0.5f
        x = if (view.layoutDirection == View.LAYOUT_DIRECTION_RTL) 1f - at else at
        wm.setWallpaperOffsetSteps(if (pages > 1) 1f / (pages - 1) else 1f, 1f)
        wm.setWallpaperOffsets(token, x, 0.5f)
    }

    // home calls this once, beside its pager: it follows from snapshotFlow, so a swipe recomposes nothing
    @Composable
    fun Follow(pager: androidx.compose.foundation.pager.PagerState) {
        val view = LocalView.current
        LaunchedEffect(pager) { snapshotFlow { pager.currentPage + pager.currentPageOffsetFraction to pager.pageCount }.collect { (at, n) -> scroll(view, at, n) } }
    }
}

// How dark home lays a veil over the wallpaper, 0 to 0.5. A veil, not WallpaperManager's dim amount: that one needs
// SET_WALLPAPER_DIM_AMOUNT, a system permission a home app can't hold. Read in the draw phase only
object WallDim {
    private var loaded = false
    var amount by mutableFloatStateOf(0f); private set
    fun load(ctx: Context) { if (!loaded) { loaded = true; amount = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getFloat("wallDim", 0f) } }
    fun set(ctx: Context, v: Float) { amount = v.coerceIn(0f, 0.5f); ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putFloat("wallDim", amount).apply() }
}

// behind everything on home: a slider drag redraws this one rect, it recomposes nothing
fun Modifier.wallDim(ctx: Context): Modifier { WallDim.load(ctx); return drawBehind { if (WallDim.amount > 0f) drawRect(Color.Black, alpha = WallDim.amount) } }
