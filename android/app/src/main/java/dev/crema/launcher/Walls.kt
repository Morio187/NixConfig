package dev.crema.launcher

import android.app.WallpaperManager
import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

// Each look's still wallpaper (<files>/walls/<look>-<latte|espresso>.webp, made by tools/walls.js from the laptop's own
// wallpaper and grade), set behind home and the lock screen when the look or the day/night mode changes, unless the
// user turned "Wallpaper follows the look" off. Set only when it changes: a wallpaper set redraws the whole system.
object Walls {
    fun on(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getBoolean("wallFollows", true)

    suspend fun follow(ctx: Context, lookId: String, dark: Boolean) = withContext(Dispatchers.IO) {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val name = "${lookId.ifEmpty { "house" }}-${if (dark) "espresso" else "latte"}.webp"
        val file = java.io.File(ctx.getExternalFilesDir("walls"), name) // pushed from the laptop, not shipped: third-party art
        if (!on(ctx) || prefs.getString("wallSet", "") == name) return@withContext
        try {
            file.inputStream().use {
                val wm = WallpaperManager.getInstance(ctx)
                // with crema's moving wallpaper on, home is LiveWall's: only the lock screen takes the still
                val live = wm.wallpaperInfo?.packageName == ctx.packageName
                wm.setStream(it, null, true, if (live) WallpaperManager.FLAG_LOCK else WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK)
            }
            prefs.edit().putString("wallSet", name).apply()
        } catch (_: java.io.IOException) {} // none on the phone for this look yet: the current one stays
    }
}
