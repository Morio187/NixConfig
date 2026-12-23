package dev.crema.launcher

import android.content.Context

// A look for the day and one for the night: the phone's light or dark theme decides which is worn, and a look picked
// (here or on the laptop) belongs to the side it was picked in. The change at dusk stays on this phone: it isn't pushed
object DayLook {
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private fun side(dark: Boolean) = if (dark) "lookNight" else "lookDay"
    fun on(ctx: Context) = prefs(ctx).getBoolean("lookByDay", false)
    fun switch(ctx: Context, on: Boolean, dark: Boolean) = prefs(ctx).edit().putBoolean("lookByDay", on).putBoolean("lookDark", dark)
        .putString(side(dark), prefs(ctx).getString("look", "")).apply()

    // the look to change into, or null to keep `look`; a side without one yet takes the look worn as it begins
    fun turn(ctx: Context, dark: Boolean, look: String): String? {
        val p = prefs(ctx)
        if (!on(ctx)) return null
        val kept = p.getString(side(dark), null)
        val e = p.edit().putBoolean("lookDark", dark)
        if (p.getBoolean("lookDark", dark) != dark && kept != null && kept != look) { e.putString("look", kept).apply(); return kept }
        e.putString(side(dark), look).apply()
        return null
    }

    // the laptop's look counts when it is news: one already seen must not undo the change at dusk
    fun news(ctx: Context, theirs: String) = !on(ctx) || prefs(ctx).getString("lookSeen", null) != theirs
    fun seen(ctx: Context, id: String) = prefs(ctx).edit().putString("lookSeen", id).apply()
}
