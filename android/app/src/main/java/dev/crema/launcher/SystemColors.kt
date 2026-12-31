package dev.crema.launcher

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import org.json.JSONObject

// The phone's own colours (the shade, Settings, other apps) follow the look: Android's theme setting gets the look's
// seed and theme style (looks.json "system", chosen by MonetTable to land on the look's palette). Writing it needs
// WRITE_SECURE_SETTINGS, which only a one-time grant from the laptop gives (README): without it nothing here runs.
// The user's own value is kept on the first write and put back when this is switched off or crema stops being home.
object SystemColors {
    const val KEY = "theme_customization_overlay_packages"
    private const val P = "android.theme.customization."
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)

    fun can(ctx: Context) = ctx.checkSelfPermission(android.Manifest.permission.WRITE_SECURE_SETTINGS) == PackageManager.PERMISSION_GRANTED
    fun on(ctx: Context) = can(ctx) && prefs(ctx).getBoolean("systemColors", true)

    private fun set(ctx: Context) = runCatching { JSONObject(Settings.Secure.getString(ctx.contentResolver, KEY) ?: "{}") }.getOrDefault(JSONObject())
    // the system's colours are a set choice, not taken from the wallpaper: a new wallpaper changes none of them
    fun own(ctx: Context) = set(ctx).optString(P + "color_source") == "preset"
    fun due(ctx: Context, look: Look) = on(ctx) && look.seed.isNotEmpty() &&
        !(own(ctx) && set(ctx).let { it.optString(P + "system_palette") == look.seed && it.optString(P + "accent_color") == look.seed && it.optString(P + "theme_style") == look.style })

    fun follow(ctx: Context, look: Look) {
        if (!due(ctx, look)) return
        val cr = ctx.contentResolver
        val now = Settings.Secure.getString(cr, KEY)
        val p = prefs(ctx)
        if (!p.contains("systemBefore")) p.edit().putString("systemBefore", now ?: "").commit()
        val o = runCatching { JSONObject(now ?: "{}") }.getOrDefault(JSONObject()) // the keys crema doesn't set stay
        o.put(P + "system_palette", look.seed).put(P + "accent_color", look.seed).put(P + "theme_style", look.style)
            .put(P + "color_source", "preset").put("_applied_timestamp", System.currentTimeMillis())
        Settings.Secure.putString(cr, KEY, o.toString())
    }

    fun restore(ctx: Context) {
        val p = prefs(ctx)
        if (!can(ctx) || !p.contains("systemBefore")) return
        Settings.Secure.putString(ctx.contentResolver, KEY, p.getString("systemBefore", "")!!.ifEmpty { null })
        p.edit().remove("systemBefore").commit()
    }

    fun switch(ctx: Context, on: Boolean, look: Look) {
        prefs(ctx).edit().putBoolean("systemColors", on).commit()
        if (on) follow(ctx, look) else restore(ctx)
    }

    // another app is home now: the user's colours go back (seen from Dots, which stays bound when crema is not home)
    fun checkHome(ctx: Context) {
        if (!prefs(ctx).contains("systemBefore")) return
        val home = ctx.packageManager.resolveActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY)
        if (home?.activityInfo?.packageName != ctx.packageName) restore(ctx)
    }
}
