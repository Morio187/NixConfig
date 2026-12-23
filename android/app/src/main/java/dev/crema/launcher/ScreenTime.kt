package dev.crema.launcher

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

// Screen time, as the laptop's (crema/services/ScreenTime.qml): each app's time in front, per day, for the last seven
// days. Read from Android's own usage events (usage access, asked for only from its row); crema keeps nothing and
// sends nothing. Home itself doesn't count, as the laptop doesn't count its desktop.
object ScreenTime {
    // one event: the package, its kind (UsageEvents.Event's type) and when
    class Ev(val pkg: String, val type: Int, val at: Long)

    // each day's time per app: an app counts from it coming to the front until it leaves or the screen goes off;
    // a stretch over midnight is split between its days; one still in front counts until now
    internal fun tally(events: List<Ev>, now: Long, zone: ZoneId, skip: String): Map<LocalDate, Map<String, Long>> {
        val days = HashMap<LocalDate, HashMap<String, Long>>()
        fun add(pkg: String, from: Long, to: Long) {
            var a = from
            while (a < to) {
                val day = Instant.ofEpochMilli(a).atZone(zone).toLocalDate()
                val end = minOf(to, day.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli())
                days.getOrPut(day) { HashMap() }.merge(pkg, end - a, Long::plus)
                a = end
            }
        }
        var open: Pair<String, Long>? = null
        fun close(at: Long) { open?.let { (p, from) -> if (p != skip) add(p, from, at) }; open = null }
        for (e in events.sortedBy { it.at }) when (e.type) {
            UsageEvents.Event.ACTIVITY_RESUMED -> { if (open?.first != e.pkg) { close(e.at); open = e.pkg to e.at } }
            // PAUSED only: an app's screen stops a moment after its next screen has resumed, which would cut that one short
            UsageEvents.Event.ACTIVITY_PAUSED -> if (open?.first == e.pkg) close(e.at)
            UsageEvents.Event.SCREEN_NON_INTERACTIVE, UsageEvents.Event.KEYGUARD_SHOWN -> close(e.at)
        }
        close(now)
        return days
    }

    @Volatile var sample: Map<LocalDate, Map<String, Long>>? = null // the tests' week: the emulator has little history

    // the last seven days from the phone's usage events; empty without usage access
    fun week(ctx: Context): Map<LocalDate, Map<String, Long>> {
        sample?.let { return it }
        if (!DrawerSort.canUsage(ctx)) return emptyMap()
        val zone = ZoneId.systemDefault()
        val now = System.currentTimeMillis()
        val from = LocalDate.now(zone).minusDays(6).atStartOfDay(zone).toInstant().toEpochMilli()
        val q = ctx.getSystemService(UsageStatsManager::class.java).queryEvents(from, now)
        val out = ArrayList<Ev>()
        val e = UsageEvents.Event()
        while (q.hasNextEvent()) { q.getNextEvent(e); out += Ev(e.packageName, e.eventType, e.timeStamp) }
        return tally(out, now, zone, ctx.packageName)
    }

    // "2 h 14 min", "38 min", "under a minute"
    fun span(ms: Long): String {
        val m = ms / 60_000
        return when { m < 1 -> "under a minute"; m < 60 -> "$m min"; m % 60 == 0L -> "${m / 60} h"; else -> "${m / 60} h ${m % 60} min" }
    }
}
