package dev.crema.launcher

import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import androidx.compose.runtime.BroadcastFrameClock
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.yield
import org.json.JSONObject
import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos

// The worn cat asleep low on crema's moving wallpaper (LiveWall): on the lock screen, and behind another launcher; gone
// while crema's own home shows, whose dock has it. It breathes in 8 steps, and once when it appears and then every 2–4
// minutes it yawns or stretches. Drawn as home last kept it (CatView), with moves baked in by tools/export.js: no
// sandbox, no sync. Off unless turned on.
object LiveCat {
    val home = MutableStateFlow(0) // crema's homes started (two for a moment while one is re-created)
    @Volatile internal var paints = 0 // tests: pictures of it drawn
    @Volatile internal var moves = 0
    @Volatile internal var every = 0L // tests: ms to its next move

    fun on(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getBoolean("liveCat", false)
    fun lives(ctx: Context) = WallpaperManager.getInstance(ctx).wallpaperInfo?.packageName == ctx.packageName

    // it lives on the moving wallpaper alone: where another is set, the system's own page to pick it opens
    fun set(ctx: Context, on: Boolean) {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("liveCat", on).apply()
        if (lives(ctx)) Walls.again(ctx)
        else if (on) try {
            ctx.startActivity(Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, ComponentName(ctx, LiveWall::class.java)))
        } catch (e: android.content.ActivityNotFoundException) { android.util.Log.w("crema-wall", "no live wallpaper page", e) }
    }

    private const val CAT = 96 // dp across
    private const val K = CAT / 30f // dp a cat unit
    private const val SIDE = 10f; private const val OVER = 17f; private const val UNDER = 2f // units of room round its 30 × 16: a stretch, a hat, a raised tail
    const val FOOT = 112 // dp from the screen's lower edge to its feet: over the lock screen's corner button
    const val EDGE = 4 // dp from its picture to the screen's right edge: where home's dock has it, clear of the lock and the fingerprint ring in the middle
    fun under(density: Float) = (UNDER * K * density).toInt()

    // from the first still picture until cancelled; still: that picture alone, no timer. `send` returns once the picture is up
    suspend fun live(ctx: Context, dark: Boolean, still: () -> Boolean, send: suspend (Bitmap) -> Unit) = coroutineScope {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val kept = ctx.getSharedPreferences("crema-cat", Context.MODE_PRIVATE)
        val skin = prefs.getString("skin", "house")!!
        val lk = kept.getString("look:$skin", null)?.let { JSONObject(it) } ?: CatDefault.look(ctx)
        val asleep = JSONObject(kept.getString("asleep:$skin", null) ?: CatDefault.asleep(ctx))
        val shadow = Looks.byId(ctx, prefs.getString("look", "")!!).palette(dark)["shadow"]
        val clock = BroadcastFrameClock()
        val rig = CatRig(CoroutineScope(coroutineContext + clock)).apply {
            // curled up is its rest here
            init(JSONObject(kept.getString("rest", null) ?: CatDefault.rest(ctx)).also { r -> for (k in asleep.keys()) r.put(k, asleep.get(k)) }.toString())
            wake = CatDefault.wake(ctx)
        }
        val u = K * ctx.resources.displayMetrics.density
        val b = Bitmap.createBitmap(ceil((30 + 2 * SIDE) * u).toInt(), ceil((16 + OVER + UNDER) * u).toInt(), Bitmap.Config.ARGB_8888) // one, drawn over and over
        val canvas = androidx.compose.ui.graphics.Canvas(b.asImageBitmap())
        suspend fun paint(breath: Float = 0f) {
            b.eraseColor(0)
            CanvasDrawScope().draw(Density(1f), LayoutDirection.Ltr, canvas, Size(b.width.toFloat(), b.height.toFloat())) {
                // a bad skin or move must never take the wallpaper down with it
                scale(u, u, pivot = Offset.Zero) { translate(SIDE, OVER) { try { drawCat(rig, lk, shadow, breath, dark) } catch (e: Exception) { android.util.Log.e("crema-wall", "cat", e) } } }
            }
            paints++
            send(b)
        }
        paint()
        val all = CatDefault.live(ctx)
        var next = 2_000L // the screen has just come on: it stirs
        var last = -1
        while (!still()) {
            var t = 0L
            while (t < next) { // a breath: in, out, and a rest
                for (i in 1..8) { val ms = if (i <= 4) 375L else 475L; delay(ms); t += ms; paint(((1 - cos(PI * i / 4)) / 2).toFloat()) }
                delay(700); t += 700
            }
            next = every.takeIf { it > 0 } ?: (120_000 + Math.random() * 120_000).toLong()
            val i = (0 until all.length()).filter { it != last }.random().also { last = it }
            val m = all.getJSONObject(i)
            moves++
            rig.play(m.getJSONArray("s"), m.optBoolean("lies")) { null }
            frames(rig, clock) { paint() }
        }
    }
}

// the rig's frames where there is no screen to give them: 15 a second while it plays, `paint` when its pose changed, then none
internal suspend fun frames(rig: CatRig, clock: BroadcastFrameClock, paint: suspend () -> Unit) {
    var drawn = rig.key()
    while (rig.busy || clock.hasAwaiters) {
        delay(Breath.STEP)
        clock.sendFrame(System.nanoTime())
        yield() // the parts take their new values first
        val k = rig.key()
        if (k != drawn) { drawn = k; paint() }
    }
}
