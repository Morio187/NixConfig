package dev.crema.launcher

import android.content.Context
import android.content.Intent
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import android.provider.CalendarContract
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.temporal.ChronoUnit
import java.util.Locale

// The left-most page: crema's own stand-in for Google's Discover feed, which Google opens only to its own launcher (the
// feed's overlay service checks the caller's signature). A sheet over home, as the Pixel's feed is: today's greeting,
// what's coming up in the calendar, the open to-dos, the napkin, today's screen time and the latest apps, all from what
// crema already reads on the phone. Opened by pulling right past page 1, or from home's long-press menu
object Today {
    // home's pager at page 1 pulled further toward the start: what the pager can't scroll comes here, and past `reach` px
    // the sheet opens, once a pull. `back`: +1 when the start is to the left, -1 right to left
    class Pull(private val reach: Float, private val back: () -> Float, private val open: () -> Unit) : NestedScrollConnection {
        private var pulled = 0f
        override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
            if (source == NestedScrollSource.UserInput && pulled >= 0f) {
                pulled = if (available.x * back() > 0f) pulled + kotlin.math.abs(available.x) else 0f
                if (pulled > reach) { pulled = -1f; open() } // -1: opened, nothing more until the finger lifts
            }
            return Offset.Zero // the pager's own stretch still shows the pull
        }
        override suspend fun onPreFling(available: Velocity): Velocity { pulled = 0f; return Velocity.Zero }
    }

    // when an event starts, short: "Now", "Today 14:00", "Tomorrow", "Fri 09:30" ("Fri 9:30 AM" on a 12-hour phone). An
    // all-day event's times are midnight UTC
    internal fun whenOf(begin: Long, allDay: Boolean, now: Long, zone: ZoneId, locale: Locale = Locale.getDefault(), h24: Boolean = true, say: (String) -> String = { it }): String {
        if (!allDay && begin <= now) return say("Now")
        val at = Instant.ofEpochMilli(begin).atZone(if (allDay) ZoneOffset.UTC else zone)
        val days = ChronoUnit.DAYS.between(Instant.ofEpochMilli(now).atZone(zone).toLocalDate(), at.toLocalDate())
        val day = when { days <= 0 -> say("Today"); days == 1L -> say("Tomorrow"); else -> at.dayOfWeek.getDisplayName(java.time.format.TextStyle.SHORT, locale) }
        return if (allDay) day else if (h24) "%s %02d:%02d".format(day, at.hour, at.minute)
            else "$day ${at.format(java.time.format.DateTimeFormatter.ofPattern("h:mm a", locale))}"
    }
    // the day's top apps by screen time, only those the sheet lists (a hidden app stays hidden here too), most used first
    internal fun topApps(day: Map<String, Long>, listed: Set<String>, n: Int = 3): List<Pair<String, Long>> =
        day.filterKeys { it in listed }.toList().sortedByDescending { it.second }.take(n)
    // the to-dos not yet spiked (Spike.kt's pref: a line each, "-" open, "x" done)
    internal fun openTodos(spike: String): List<String> = spike.lines().filter { it.length > 1 && it[0] == '-' }.map { it.drop(1) }

    class Event(val title: String, val whenText: String, val open: Intent)
    // the next five events within a week, not yet over, soonest first; none without the calendar permission
    fun events(ctx: Context, now: Long = System.currentTimeMillis()): List<Event> {
        if (ctx.checkSelfPermission(android.Manifest.permission.READ_CALENDAR) != android.content.pm.PackageManager.PERMISSION_GRANTED) return emptyList()
        val today = LocalDate.now().atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        val h24 = android.text.format.DateFormat.is24HourFormat(ctx)
        val uri = CalendarContract.Instances.CONTENT_URI.buildUpon().appendPath((now - 86_400_000L).toString()).appendPath((now + 7 * 86_400_000L).toString()).build()
        return try {
            ctx.contentResolver.query(uri, arrayOf(CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.ALL_DAY),
                "(${CalendarContract.Instances.ALL_DAY} = 0 AND ${CalendarContract.Instances.END} >= ?) OR (${CalendarContract.Instances.ALL_DAY} = 1 AND ${CalendarContract.Instances.END} > ?)",
                arrayOf(now.toString(), today.toString()), "${CalendarContract.Instances.BEGIN} ASC")?.use { c ->
                buildList {
                    while (c.moveToNext() && size < 5) add(Event(c.getString(0) ?: "", whenOf(c.getLong(1), c.getInt(4) == 1, now, ZoneId.systemDefault(), h24 = h24) { Words.of(ctx, it) },
                        Intent(Intent.ACTION_VIEW, android.content.ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, c.getLong(3)))
                            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, c.getLong(1)).putExtra(CalendarContract.EXTRA_EVENT_END_TIME, c.getLong(2))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)))
                }
            }.orEmpty()
        } catch (e: Exception) { android.util.Log.w("crema-today", "calendar", e); emptyList() } // a calendar provider that fails: the page without it
    }
}

@Composable
fun TodaySheet(look: Look, p: Palette, radius: Dp, all: List<LauncherActivityInfo>, apps: LauncherApps, pinned: (LauncherActivityInfo) -> Boolean,
               onPin: (LauncherActivityInfo) -> Unit, todos: () -> Unit, napkin: () -> Unit, close: () -> Unit) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("crema", Context.MODE_PRIVATE) }
    var canCalendar by remember { mutableStateOf(ctx.checkSelfPermission(android.Manifest.permission.READ_CALENDAR) == android.content.pm.PackageManager.PERMISSION_GRANTED) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { canCalendar = it }
    val events by produceState(emptyList<Today.Event>(), canCalendar) { value = withContext(Dispatchers.IO) { Today.events(ctx) } }
    val screen by produceState<Map<String, Long>?>(null) { value = withContext(Dispatchers.IO) { runCatching { ScreenTime.week(ctx)[LocalDate.now()] }.getOrNull() } }
    val todo = remember { Today.openTodos(prefs.getString("spike", "")!!) }
    val note = remember { prefs.getString("napkin", "")!!.trim() }
    val recent = suggestedApps(all, 5)
    val menu by produceState(false to null as String?) { if (Mensa.on(ctx)) value = true to Mensa.load(ctx) } // asked: what is kept
    val shape = lookShape(look, radius)
    @Composable fun card(title: String, tag: String, onClick: (() -> Unit)? = null, body: @Composable () -> Unit) =
        Column(Modifier.fillMaxWidth().testTag(tag).background(p.raised, shape).lookSurface(look, p, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.3f), shape)
            .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier).lookInset(look).lookPad(look).padding(16.dp)) {
            Text(Words.of(title), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(bottom = 6.dp))
            body()
        }
    @Composable fun line(text: String, soft: Boolean = false, modifier: Modifier = Modifier) =
        Text(Words.of(text), color = if (soft) p.inkSoft else p.ink, fontFamily = look.world.ui, fontSize = 16.sp, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = modifier.padding(vertical = 3.dp))
    LazyColumn(Modifier.fillMaxSize().testTag("today").background(p.surface).pageInsets().padding(start = 16.dp, top = 16.dp, end = 16.dp), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        // the way back, as Clean up's and the settings pages' first row
        item {
            Text("‹  " + Words.of("Back"), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp, maxLines = 1,
                modifier = Modifier.fillMaxWidth().testTag("today-close").clip(RoundedCornerShape((20 * look.world.round).dp)).background(p.raised)
                    .clickable(role = Role.Button, onClick = close).padding(horizontal = 16.dp, vertical = 12.dp))
        }
        item {
            val now = java.time.LocalDateTime.now()
            Column(Modifier.padding(start = 6.dp, bottom = 6.dp)) {
                Text(Words.of(greeting(now.hour)), color = p.ink, fontFamily = look.world.display, fontSize = 28.sp.base)
                Text(java.text.SimpleDateFormat("EEEE d MMMM", Locale.getDefault()).format(java.util.Date()), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 15.sp)
            }
        }
        item {
            if (!canCalendar) card("Coming up", "today-calendar", onClick = { ask.launch(android.Manifest.permission.READ_CALENDAR) }) { line("Allow the calendar to see what's next", soft = true) }
            else card("Coming up", "today-calendar") {
                if (events.isEmpty()) line("Nothing in the next seven days", soft = true)
                for (e in events) Row(Modifier.fillMaxWidth().clickable { tryOpen(ctx, "No calendar app") { ctx.startActivity(e.open) } }, verticalAlignment = Alignment.CenterVertically) {
                    Text(e.whenText, color = p.accent, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.width(96.dp))
                    line(e.title, modifier = Modifier.weight(1f))
                }
            }
        }
        if (Mensa.on(ctx)) item {
            card("Mensa Griebnitzsee", "today-mensa") {
                val day = remember(menu) { menu.second?.let { runCatching { Mensa.pick(it, java.time.LocalDateTime.now()) }.getOrNull() } }
                if (day == null) line(if (!menu.first) "Reading the menu…" else if (menu.second == null) "No menu right now" else "Nothing served in the next days", soft = true)
                else {
                    val days = ChronoUnit.DAYS.between(LocalDate.now(), day.date)
                    line(if (days == 0L) "Today" else if (days == 1L) "Tomorrow" else java.text.SimpleDateFormat("EEEE d MMMM", Locale.getDefault()).format(java.sql.Date.valueOf(day.date.toString())), soft = true)
                    if (day.meals.isEmpty()) line("No menu right now", soft = true)
                    for (m in day.meals) Row(Modifier.fillMaxWidth().testTag("mensa-meal"), verticalAlignment = Alignment.CenterVertically) {
                        line(m.name, modifier = Modifier.weight(1f))
                        line(m.price, soft = true, modifier = Modifier.padding(start = 12.dp))
                    }
                }
            }
        }
        item {
            card("To-dos", "today-todos", onClick = todos) {
                if (todo.isEmpty()) line("Nothing on the spike", soft = true) else todo.take(5).forEach { line("•  $it") }
                if (todo.size > 5) line(Words.of(ctx, "and %1\$d more", todo.size - 5), soft = true)
            }
        }
        if (note.isNotEmpty()) item { card("Napkin", "today-napkin", onClick = napkin) { line(note.lines().take(3).joinToString("\n")) } }
        screen?.let { day -> item {
            card("Screen time today", "today-screen") {
                line(ScreenTime.span(day.values.sum()))
                val pm = ctx.packageManager
                Today.topApps(day, all.mapTo(HashSet()) { it.componentName.packageName }).forEach { (pkg, ms) ->
                    line("${runCatching { pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString() }.getOrDefault(pkg)}  ·  ${ScreenTime.span(ms)}", soft = true)
                }
            }
        } }
        if (recent.isNotEmpty()) item {
            card("Recent apps", "today-recent") {
                Row(Modifier.fillMaxWidth()) {
                    for (a in recent) Box(Modifier.weight(1f), contentAlignment = Alignment.TopCenter) { Tile(a, apps, look, p, label = true, pinned = pinned(a)) { onPin(a) } }
                    repeat(5 - recent.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
    }
}
