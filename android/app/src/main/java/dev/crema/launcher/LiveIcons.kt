package dev.crema.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.MutableFloatState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.Locale

// Live icons, as the Pixel Launcher's: the clock's hands tell the time, the calendar shows today, and an app that
// installs, updates or is archived says so on its plate. Tile draws LiveOverlay inside its plate.
object LiveIcons {
    enum class Kind { CLOCK, CALENDAR }

    // the time the faces show: set by the system's minute tick while home is resumed, read in draw
    internal val now = mutableStateOf(LocalDateTime.now())
    // an install session's progress per app (package#user). The map changes only when a session starts or ends;
    // progress moves only the float, which the ring reads in draw, so no tile recomposes as it fills
    internal val sessions = mutableStateMapOf<String, MutableFloatState>()
    internal var ticking = false; private set // a test checks the tick stops when home is not shown

    @Volatile private var clocks: Set<String>? = null
    @Volatile private var calendars: Set<String>? = null

    fun kind(ctx: Context, app: LauncherActivityInfo): Kind? {
        if (clocks == null) resolve(ctx)
        val pkg = app.componentName.packageName
        return when (pkg) { in clocks!! -> Kind.CLOCK; in calendars!! -> Kind.CALENDAR; else -> null }
    }

    // Google's apps, and whatever the phone opens for alarms and for its calendar (the resolver, "android", when
    // there is no default, is no app)
    private fun resolve(ctx: Context) {
        val pm = ctx.packageManager
        fun default(i: Intent) = pm.resolveActivity(i, PackageManager.MATCH_DEFAULT_ONLY)?.activityInfo?.packageName?.takeIf { it != "android" }
        clocks = setOfNotNull("com.google.android.deskclock", default(Intent(android.provider.AlarmClock.ACTION_SHOW_ALARMS)))
        calendars = setOfNotNull("com.google.android.calendar", default(Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_CALENDAR)))
    }

    private fun key(pkg: String, user: android.os.UserHandle) = pkg + "#" + user.hashCode()

    // the system's TIME_TICK lands on each minute: no loop of our own. A zone change carries its zone, which the
    // process's default may not have taken yet
    private val tick = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            val zone = i.getStringExtra(Intent.EXTRA_TIMEZONE)?.let { runCatching { ZoneId.of(it) }.getOrNull() } ?: ZoneId.systemDefault()
            now.value = LocalDateTime.now(zone)
        }
    }

    private var launcher: LauncherApps? = null
    private val ids = HashMap<Int, String>()
    private fun readSessions() {
        val all = launcher?.allPackageInstallerSessions.orEmpty().filter { it.appPackageName != null }
        ids.clear(); all.forEach { ids[it.sessionId] = key(it.appPackageName!!, it.user) }
        sessions.keys.retainAll(ids.values.toSet())
        all.forEach { s -> sessions.getOrPut(key(s.appPackageName!!, s.user)) { mutableFloatStateOf(0f) }.floatValue = s.progress }
    }
    private val sessionCb = object : PackageInstaller.SessionCallback() {
        override fun onCreated(id: Int) = readSessions()
        override fun onBadgingChanged(id: Int) {}
        override fun onActiveChanged(id: Int, active: Boolean) {}
        override fun onProgressChanged(id: Int, progress: Float) { ids[id]?.let { sessions[it] }?.let { it.floatValue = progress } ?: readSessions() }
        override fun onFinished(id: Int, success: Boolean) { ids.remove(id)?.let { k -> if (k !in ids.values) sessions.remove(k) } }
    }

    // counted over every live tile's lifecycle: one receiver and one session callback while any is resumed, none after
    private var resumed = 0
    private fun hold(ctx: Context, d: Int) {
        val was = resumed; resumed += d
        val app = ctx.applicationContext
        if (was == 0 && resumed > 0) {
            resolve(app) // the default clock or calendar may have changed while away
            now.value = LocalDateTime.now() // ticks were missed while away, midnight too
            app.registerReceiver(tick, IntentFilter().apply {
                addAction(Intent.ACTION_TIME_TICK); addAction(Intent.ACTION_TIME_CHANGED)
                addAction(Intent.ACTION_TIMEZONE_CHANGED); addAction(Intent.ACTION_DATE_CHANGED)
            }, Context.RECEIVER_NOT_EXPORTED) // system broadcasts still arrive
            launcher = app.getSystemService(LauncherApps::class.java).also {
                readSessions()
                it.registerPackageInstallerSessionCallback(app.mainExecutor, sessionCb)
            }
            ticking = true
        } else if (was > 0 && resumed == 0) {
            app.unregisterReceiver(tick)
            launcher?.unregisterPackageInstallerSessionCallback(sessionCb)
            ticking = false
        }
    }

    @Composable
    internal fun Watch() {
        val ctx = LocalContext.current
        val owner = LocalLifecycleOwner.current
        DisposableEffect(owner) {
            var on = false
            val o = LifecycleEventObserver { _, e ->
                if (e == Lifecycle.Event.ON_RESUME && !on) { on = true; hold(ctx, 1) }
                if (e == Lifecycle.Event.ON_PAUSE && on) { on = false; hold(ctx, -1) }
            }
            owner.lifecycle.addObserver(o) // a tile added to a resumed home gets ON_RESUME at once
            onDispose { owner.lifecycle.removeObserver(o); if (on) hold(ctx, -1) }
        }
    }

    internal fun sessionKey(app: LauncherActivityInfo) = key(app.componentName.packageName, app.user)
}

// The pure maths of the faces, free of Android so the JVM tests reach it
object LiveFace {
    // degrees clockwise from twelve; the hour hand creeps with the minutes, as a real clock's
    fun hourAngle(h: Int, m: Int) = (h % 12) * 30f + m * 0.5f
    fun minuteAngle(m: Int) = m * 6f
    // the weekday as a calendar page heads it ("TUE", German "DI" without its dot), and the day of the month
    fun dayText(d: LocalDate, locale: Locale): Pair<String, String> =
        d.dayOfWeek.getDisplayName(java.time.format.TextStyle.SHORT, locale).trimEnd('.').uppercase(locale) to d.dayOfMonth.toString()
}

// what a tile's plate shows over (or for the clock and calendar, instead of) its glyph
@Composable
fun BoxScope.LiveOverlay(app: LauncherActivityInfo, look: Look, p: Palette) {
    LiveIcons.Watch()
    val ctx = LocalContext.current
    val s = IconPrefs.of(ctx).scale // the faces grow with the plate (Home settings' icon size)
    when (LiveIcons.kind(ctx, app)) {
        LiveIcons.Kind.CLOCK -> Dial(p, app.label.toString(), s)
        LiveIcons.Kind.CALENDAR -> Day(look, p, app.label.toString(), s)
        null -> {}
    }
    val k = remember(app) { LiveIcons.sessionKey(app) }
    val progress by remember(k) { derivedStateOf { LiveIcons.sessions[k] } } // recomposes only when its own session comes or goes
    val archived = app.applicationInfo.isArchived
    if (progress == null && !archived) return
    // dimmed, as the Pixel greys an app that is not ready: the plate's own colour laid over the mark
    Box(Modifier.matchParentSize().clip(RoundedCornerShape(IconPrefs.corner(look, 52.dp * s))).background(p.raised.copy(alpha = 0.62f)))
    progress?.let { f ->
        Canvas(Modifier.size(42.dp * s).testTag("live-progress")) {
            val w = 2.5.dp.toPx()
            val at = Offset(w / 2, w / 2); val box = Size(size.width - w, size.height - w)
            drawArc(p.inkFaint.copy(alpha = 0.45f), 0f, 360f, false, at, box, style = Stroke(w))
            drawArc(p.accent, -90f, 360f * f.floatValue.coerceIn(0f, 1f), false, at, box, style = Stroke(w, cap = StrokeCap.Round))
        }
    }
    // archived: a cloud with a down arrow, a badge as the shortcut's; a tap opens it, and the system brings it back
    if (archived && progress == null) {
        val work = app.user != android.os.Process.myUserHandle() // the briefcase holds the bottom right
        Box(Modifier.align(if (work) Alignment.BottomStart else Alignment.BottomEnd).offset(if (work) (-4).dp else 4.dp, 4.dp).size(20.dp)
            .background(p.raised, RoundedCornerShape(10.dp)).border(1.dp, p.inkFaint.copy(alpha = 0.5f), RoundedCornerShape(10.dp))
            .testTag("live-archived"), contentAlignment = Alignment.Center) { Cloud(p.ink, p.raised) }
    }
}

// a plain dial, the plate its face: a thin ring, four hour marks, two hands and an accent pivot, all from the look
@Composable
private fun Dial(p: Palette, label: String, scale: Float) = Canvas(Modifier.size(32.dp * scale).testTag("live-clock").semantics { contentDescription = label }) {
    val t = LiveIcons.now.value // read in draw: once a minute only this canvas redraws, nothing recomposes
    val r = size.minDimension / 2; val c = center
    val ring = 1.4.dp.toPx()
    drawCircle(p.ink, r - ring / 2, c, style = Stroke(ring))
    for (i in 0 until 4) rotate(i * 90f, c) {
        drawLine(p.inkSoft, Offset(c.x, c.y - r + ring + 1.6.dp.toPx()), Offset(c.x, c.y - r + ring + 3.4.dp.toPx()), 1.2.dp.toPx(), StrokeCap.Round)
    }
    rotate(LiveFace.hourAngle(t.hour, t.minute), c) { drawLine(p.ink, c, Offset(c.x, c.y - r * 0.47f), 2.4.dp.toPx(), StrokeCap.Round) }
    rotate(LiveFace.minuteAngle(t.minute), c) { drawLine(p.ink, Offset(c.x, c.y + r * 0.12f), Offset(c.x, c.y - r * 0.72f), 1.6.dp.toPx(), StrokeCap.Round) }
    drawCircle(p.accent, 2.1.dp.toPx(), c)
    drawCircle(p.raised, 0.8.dp.toPx(), c)
}

// a calendar page: the weekday in the accent over the date in the look's display face, sized in dp as a picture is,
// so a large font setting cannot push it off the plate
@Composable
private fun Day(look: Look, p: Palette, label: String, s: Float) {
    val day by remember { derivedStateOf { LiveIcons.now.value.toLocalDate() } } // recomposes at midnight, not each minute
    val (week, date) = LiveFace.dayText(day, Locale.getDefault())
    val d = LocalDensity.current
    val tight = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.Both)
    Column(Modifier.testTag("live-calendar").semantics(mergeDescendants = true) { contentDescription = "$label, $week $date" },
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(1.dp)) {
        with(d) {
            BasicText(week, style = TextStyle(color = p.accent, fontFamily = look.world.ui, fontWeight = FontWeight.SemiBold, fontSize = (7.dp * s).toSp(),
                lineHeight = (7.dp * s).toSp(), letterSpacing = (0.6.dp * s).toSp(), lineHeightStyle = tight, textAlign = TextAlign.Center))
            BasicText(date, style = TextStyle(color = p.ink, fontFamily = look.world.display, fontSize = (18.dp * s).toSp(),
                lineHeight = (18.dp * s).toSp(), lineHeightStyle = tight, fontFeatureSettings = "tnum", textAlign = TextAlign.Center))
        }
    }
}

// three bumps on a flat base in one colour, and a down arrow cut through it in the badge's colour
@Composable
private fun Cloud(ink: Color, cut: Color) = Canvas(Modifier.size(12.dp, 9.dp)) {
    val w = size.width; val h = size.height
    drawCircle(ink, h * 0.30f, Offset(w * 0.30f, h * 0.62f))
    drawCircle(ink, h * 0.42f, Offset(w * 0.54f, h * 0.46f))
    drawCircle(ink, h * 0.28f, Offset(w * 0.76f, h * 0.66f))
    drawRoundRect(ink, Offset(w * 0.12f, h * 0.55f), Size(w * 0.76f, h * 0.39f), CornerRadius(h * 0.2f))
    val s = w * 0.09f; val x = w * 0.54f
    drawLine(cut, Offset(x, h * 0.34f), Offset(x, h * 0.80f), s, StrokeCap.Round)
    drawLine(cut, Offset(x - w * 0.13f, h * 0.62f), Offset(x, h * 0.80f), s, StrokeCap.Round)
    drawLine(cut, Offset(x + w * 0.13f, h * 0.62f), Offset(x, h * 0.80f), s, StrokeCap.Round)
}
