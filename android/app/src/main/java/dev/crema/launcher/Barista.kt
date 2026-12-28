package dev.crema.launcher

import android.app.NotificationManager
import android.content.Context
import android.content.Intent

// The laptop's barista modes (services/Live.qml), as far as a phone goes: Work and Game both turn on Do not disturb
// (the laptop's performance power, awake screen and hot corner have no phone twin). Leaving gives back the Do not
// disturb from before, kept in prefs so a restart of crema still gives it back, and never over a change made by hand
// meanwhile. Do not disturb needs the access the user turns on in Android's own page; without it a mode is on all
// the same and leaves Do not disturb alone.
object Barista {
    val modes = listOf("work", "game")
    val mode = androidx.compose.runtime.mutableStateOf<String?>(null) // null: no mode; read from prefs once (load)

    // what leaving sets Do not disturb to: what was there before, if it is still as the mode set it; null to leave it
    fun giveBack(before: Int?, set: Int?, now: Int): Int? = if (before != null && set != null && before != set && now == set) before else null

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private fun nm(ctx: Context) = ctx.getSystemService(NotificationManager::class.java)
    fun access(ctx: Context) = nm(ctx).isNotificationPolicyAccessGranted
    fun accessPage(): Intent = Intent(android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun load(ctx: Context) { if (mode.value == null) mode.value = prefs(ctx).getString("baristaMode", null)?.takeIf { it in modes } }

    // a mode on, another mode or none; switching between modes keeps the first one's "before"
    fun set(ctx: Context, m: String?) {
        load(ctx)
        val p = prefs(ctx)
        if (m == mode.value) return
        if (m == null) {
            val n = nm(ctx)
            val back = giveBack(p.getInt("dndBefore", -1).takeIf { it >= 0 }, p.getInt("dndSet", -1).takeIf { it >= 0 }, n.currentInterruptionFilter)
            if (back != null && access(ctx)) runCatching { n.setInterruptionFilter(back) }
            p.edit().remove("baristaMode").remove("dndBefore").remove("dndSet").apply()
        } else {
            val e = p.edit().putString("baristaMode", m)
            if (mode.value == null && access(ctx)) {
                val n = nm(ctx)
                val before = n.currentInterruptionFilter
                val on = if (before == NotificationManager.INTERRUPTION_FILTER_ALL) NotificationManager.INTERRUPTION_FILTER_PRIORITY else before
                if (on != before) runCatching { n.setInterruptionFilter(on) }
                e.putInt("dndBefore", before).putInt("dndSet", on)
            }
            e.apply()
        }
        mode.value = m
    }
}
