package dev.crema.launcher

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.LocationManager
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.BatteryManager
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONObject
import java.util.Locale

// What the laptop's bar reads from the machine, read here from what Android gives any app without asking: the battery
// (the sticky ACTION_BATTERY_CHANGED), memory, heat and storage, the brew timer, what is playing (through the
// notification access the dots already have) and the next hours' weather (Open-Meteo, the glance's own source).

// the battery as the mug shows it, from the sticky broadcast: no receiver, no permission
class PowerNow(val level: Float, val charging: Boolean, val plugged: Boolean, val tempC: Float, val volts: Float, val health: Int, val cycles: Int)

object Power {
    fun of(i: Intent?): PowerNow? {
        i ?: return null
        val lvl = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1); val scale = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
        if (lvl < 0 || scale <= 0) return null
        val status = i.getIntExtra(BatteryManager.EXTRA_STATUS, 0)
        return PowerNow(lvl / scale.toFloat(), status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL,
            i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0, i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10f,
            i.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0) / 1000f, i.getIntExtra(BatteryManager.EXTRA_HEALTH, 0), i.getIntExtra(BatteryManager.EXTRA_CYCLE_COUNT, -1))
    }
    fun read(ctx: Context) = runCatching { of(ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))) }.getOrNull()

    // the battery's own word for its state (BatteryManager.BATTERY_HEALTH_*)
    fun healthWord(h: Int) = when (h) {
        2 -> "Good"; 3 -> "Too hot"; 4 -> "Worn out"; 5 -> "Over voltage"; 6 -> "Failing"; 7 -> "Too cold"; else -> "Not reported"
    }
    // ms to full while charging, from Android's own estimate; null when it has none (time to empty is not public)
    fun toFull(ctx: Context): Long? = runCatching { ctx.getSystemService(BatteryManager::class.java).computeChargeTimeRemaining() }.getOrNull()?.takeIf { it > 0 }
    // the charge flowing in (+) or out (−) now, in mA; null when the phone doesn't say
    fun current(ctx: Context): Int? = runCatching { ctx.getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW) }
        .getOrNull()?.takeIf { it != Int.MIN_VALUE && it != 0 }?.let { if (kotlin.math.abs(it) > 20_000) it / 1000 else it } // µA on most phones, mA on some

    // the day's charge for the coffee level glass: (epoch s, percent, on the charger), one a change, a week kept.
    // shortcut: noted only while crema's process runs (Android keeps no charge history an app may read); a gap is a straight line
    fun note(ctx: Context, now: PowerNow, at: Long = System.currentTimeMillis() / 1000) {
        val pct0 = Math.round(now.level * 100)
        if (pct0 == lastPct && now.charging == lastCharging) return // the broadcast comes for every change of heat and voltage too
        lastPct = pct0; lastCharging = now.charging
        val p = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val kept = decode(p.getString("charge", "")!!)
        val pct = Math.round(now.level * 100)
        if (kept.lastOrNull()?.let { it.second == pct && it.third == now.charging } == true) return
        p.edit().putString("charge", encode(keep(kept + Triple(at, pct, now.charging), at))).apply()
    }
    private var lastPct = -1; private var lastCharging = false
    fun history(ctx: Context) = decode(ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("charge", "")!!)
    internal fun keep(l: List<Triple<Long, Int, Boolean>>, now: Long) = l.filter { it.first > now - 7 * 86400 }.takeLast(2000)
    internal fun encode(l: List<Triple<Long, Int, Boolean>>) = l.joinToString(";") { "${it.first},${it.second},${if (it.third) 1 else 0}" }
    internal fun decode(s: String) = s.split(";").mapNotNull { e -> e.split(",").takeIf { it.size == 3 }?.let { runCatching { Triple(it[0].toLong(), it[1].toInt(), it[2] == "1") }.getOrNull() } }
}

// the pressure gauge's three dials, 0…1: memory in use, the processor's heat (Android's thermal headroom: 1 is where it
// starts to slow itself), storage used. The load itself is closed to apps since Android 8 (/proc/stat), so heat stands for it
object Gauges {
    fun memory(ctx: Context): Float = runCatching {
        val m = android.app.ActivityManager.MemoryInfo().also { ctx.getSystemService(android.app.ActivityManager::class.java).getMemoryInfo(it) }
        1f - m.availMem.toFloat() / m.totalMem
    }.getOrDefault(0f)
    fun heat(ctx: Context): Float? = runCatching { ctx.getSystemService(android.os.PowerManager::class.java).getThermalHeadroom(10) }.getOrNull()?.takeIf { !it.isNaN() }
    fun storage(ctx: Context): Float = runCatching { android.os.StatFs(ctx.filesDir.path).run { 1f - availableBytes.toFloat() / totalBytes } }.getOrDefault(0f)
}

// The brew timer (crema/services/Brew.qml): a countdown from the bar cup, a ticket when it ends. Pomodoro: 25 minutes on,
// 5 off, round and round until stopped. The end is an alarm, so it rings with home closed.
// The end is exact once the user allows exact alarms (SCHEDULE_EXACT_ALARM, Android's own page, from the brew timer's line);
// without it the alarm stays inexact, so the ticket may come a little late in deep sleep. While something brews an ongoing
// notification counts down to the end; it goes when the brew ends or is stopped
// shortcut: a restart drops the alarm, so a brew running then never rings (the cup still drains, from the kept end); a
// BOOT_COMPLETED receiver setting it again (one more permission) if brews must outlive a restart
object Brew {
    var end by mutableStateOf(0L); private set // ms since epoch, 0 when none runs
    var minutes by mutableStateOf(0); private set
    var pomodoro by mutableStateOf(false); private set
    var resting by mutableStateOf(false); private set
    private var loaded = false
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun of(ctx: Context): Brew {
        if (!loaded) { loaded = true; val p = prefs(ctx); end = p.getLong("brewEnd", 0); minutes = p.getInt("brewMin", 0); pomodoro = p.getBoolean("brewPomo", false); resting = p.getBoolean("brewRest", false) }
        return this
    }
    fun running(now: Long = System.currentTimeMillis()) = end > now
    fun left(now: Long = System.currentTimeMillis()) = ((end - now + 999) / 1000).coerceAtLeast(0)
    fun level(now: Long = System.currentTimeMillis()) = if (minutes > 0) left(now) / (minutes * 60f) else 0f

    fun start(ctx: Context, min: Int, pomo: Boolean = pomodoro, rest: Boolean = false, from: Long = System.currentTimeMillis()) {
        of(ctx); minutes = min; end = from + min * 60_000L; pomodoro = pomo; resting = rest; save(ctx)
        runCatching { ctx.getSystemService(AlarmManager::class.java).run {
            if (exact(ctx)) setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, alarm(ctx)) else setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, alarm(ctx)) } }
            .onFailure { android.util.Log.w("crema-brew", "no alarm", it) }
        brewing(ctx)
    }
    fun exact(ctx: Context) = ctx.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
    // the countdown while it brews: ongoing, quiet, a chronometer counting down to the end (none without notifications allowed)
    private fun brewing(ctx: Context) = runCatching {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("brewing", Words.of(ctx, "Brewing now"), NotificationManager.IMPORTANCE_LOW))
        val title = if (!pomodoro) Words.of(ctx, "%1\$d-minute brew").format(minutes) else Words.of(ctx, if (resting) "Pomodoro · break" else "Pomodoro · work")
        nm.notify(BREWING, android.app.Notification.Builder(ctx, "brewing").setSmallIcon(R.drawable.ic_crema_mono).setContentTitle(title)
            .setOngoing(true).setOnlyAlertOnce(true).setWhen(end).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
            .setContentIntent(PendingIntent.getActivity(ctx, 0, Intent(ctx, HomeActivity::class.java), PendingIntent.FLAG_IMMUTABLE)).build())
    }
    const val BREWING = 8
    fun stop(ctx: Context) {
        of(ctx); end = 0; minutes = 0; pomodoro = false; resting = false; save(ctx)
        runCatching { ctx.getSystemService(AlarmManager::class.java).cancel(alarm(ctx)) }
        runCatching { ctx.getSystemService(NotificationManager::class.java).cancel(BREWING) }
    }
    private fun save(ctx: Context) = prefs(ctx).edit().putLong("brewEnd", end).putInt("brewMin", minutes).putBoolean("brewPomo", pomodoro).putBoolean("brewRest", resting).apply()
    private fun alarm(ctx: Context) = PendingIntent.getBroadcast(ctx, 7, Intent(ctx, BrewDone::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    // what the end of a brew says, and the next round's minutes (null: it stops), as Brew.qml's tick; say: the phone's language
    internal fun ended(minutes: Int, pomodoro: Boolean, resting: Boolean, lateMs: Long, say: (String) -> String = { it }): Triple<String, String, Int?> = when {
        pomodoro && lateMs > 60_000 -> Triple(say("Pomodoro stopped"), say("The phone slept through the end of a round, so the pomodoro stopped there."), null)
        pomodoro -> if (resting) Triple(say("Back to work"), say("The break is over. Another 25 minutes are brewing."), 25) else Triple(say("Time for a break"), say("25 minutes done, take 5."), 5)
        else -> Triple(say("Your brew is ready"), say("The %1\$d-minute timer is done.").format(minutes), null)
    }

    fun ring(ctx: Context, now: Long = System.currentTimeMillis()) {
        of(ctx)
        if (end == 0L || now < end - 1000) return // stopped, or an old alarm
        val (title, text, next) = ended(minutes, pomodoro, resting, now - end) { Words.of(ctx, it) }
        val nm = ctx.getSystemService(NotificationManager::class.java)
        runCatching {
            nm.createNotificationChannel(NotificationChannel("brew", Words.of(ctx, "Brew timer"), NotificationManager.IMPORTANCE_HIGH))
            nm.notify(7, android.app.Notification.Builder(ctx, "brew").setSmallIcon(R.drawable.ic_crema_mono).setContentTitle(title).setContentText(text)
                .setStyle(android.app.Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(ctx, 0, Intent(ctx, HomeActivity::class.java), PendingIntent.FLAG_IMMUTABLE)).build())
        }.onFailure { android.util.Log.w("crema-brew", "no ticket (notifications not allowed?)", it) }
        if (next != null) start(ctx, next, pomo = true, rest = next == 5, from = now) else stop(ctx)
    }
}

class BrewDone : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) = Brew.ring(ctx)
}

// what is playing, from the first active media session; null without notification access or with nothing playing
class Playing(val title: String, val artist: String, val playing: Boolean, val art: android.graphics.Bitmap?, val duration: Long,
              val position: Long, val at: Long, val speed: Float, val controller: MediaController) {
    // the position now, run on from the last report while it plays
    fun now(t: Long = android.os.SystemClock.elapsedRealtime()) = (if (playing) position + ((t - at) * speed).toLong() else position).coerceIn(0, duration.coerceAtLeast(0).takeIf { it > 0 } ?: Long.MAX_VALUE)
}

object Media {
    var now by mutableStateOf<Playing?>(null); private set
    private var sessions: MediaSessionManager? = null
    private var listening: MediaController? = null
    private val callback = object : MediaController.Callback() {
        override fun onPlaybackStateChanged(state: PlaybackState?) = read()
        override fun onMetadataChanged(metadata: android.media.MediaMetadata?) = read()
        override fun onSessionDestroyed() = read()
    }
    private var app: Context? = null
    private val changed = MediaSessionManager.OnActiveSessionsChangedListener { read() }

    fun allowed(ctx: Context) = ctx.getSystemService(NotificationManager::class.java).isNotificationListenerAccessGranted(ComponentName(ctx, Dots::class.java))

    // started with home, on the main thread, at each resume: follows the sessions as they come and go. The listener goes on
    // anew each time, as access taken away and given back (in Settings, while home sleeps) may have left the old one deaf
    fun start(ctx: Context) {
        val c = ctx.applicationContext
        if (!allowed(c)) { read(); return }
        app = c
        runCatching { sessions?.removeOnActiveSessionsChangedListener(changed) }
        runCatching {
            sessions = c.getSystemService(MediaSessionManager::class.java).also { it.addOnActiveSessionsChangedListener(changed, ComponentName(c, Dots::class.java)) }
        }.onFailure { android.util.Log.w("crema-media", "no sessions", it) }
        read()
    }

    // the widget's buttons: the first session, found fresh (home's process may have only just started for this)
    fun act(ctx: Context, what: String) = runCatching {
        val ctl = ctx.getSystemService(MediaSessionManager::class.java).getActiveSessions(ComponentName(ctx, Dots::class.java)).firstOrNull() ?: return@runCatching
        val t = ctl.transportControls
        when (what) {
            "prev" -> t.skipToPrevious(); "next" -> t.skipToNext()
            else -> if (ctl.playbackState?.state == PlaybackState.STATE_PLAYING) t.pause() else t.play()
        }
    }.onFailure { android.util.Log.w("crema-media", "no session to $what", it) }

    fun read() {
        val c = app ?: return
        val ctl = runCatching { sessions?.getActiveSessions(ComponentName(c, Dots::class.java))?.firstOrNull() }.getOrNull()
        if (ctl?.sessionToken != listening?.sessionToken) {
            listening?.unregisterCallback(callback); listening = ctl
            ctl?.registerCallback(callback, android.os.Handler(android.os.Looper.getMainLooper()))
        }
        val m = ctl?.metadata; val s = ctl?.playbackState
        val title = m?.getString(android.media.MediaMetadata.METADATA_KEY_TITLE)
        now = if (ctl == null || title.isNullOrBlank()) null else Playing(title, m.getString(android.media.MediaMetadata.METADATA_KEY_ARTIST).orEmpty(),
            s?.state == PlaybackState.STATE_PLAYING, m.getBitmap(android.media.MediaMetadata.METADATA_KEY_ALBUM_ART) ?: m.getBitmap(android.media.MediaMetadata.METADATA_KEY_ART),
            m.getLong(android.media.MediaMetadata.METADATA_KEY_DURATION), s?.position ?: 0, s?.lastPositionUpdateTime ?: 0, s?.playbackSpeed ?: 1f, ctl)
        runCatching { CremaWidgets.music(c) }
    }
}

// the next six hours for the forecast board, from the glance's own source (Open-Meteo): fetched as the board opens
class Hour(val hour: String, val kind: String, val day: Boolean, val temp: Int)

object Forecast {
    internal fun parse(json: String, now: Long): List<Hour> {
        val h = JSONObject(json).getJSONObject("hourly")
        val t = h.getJSONArray("time"); val temp = h.getJSONArray("temperature_2m"); val code = h.getJSONArray("weather_code"); val day = h.getJSONArray("is_day")
        val off = JSONObject(json).optInt("utc_offset_seconds", 0)
        return (0 until t.length()).filter { t.getLong(it) + 3600 > now }.take(6).map {
            Hour("%02d".format(Locale.ROOT, ((t.getLong(it) + off) / 3600 % 24 + 24) % 24), Sky.of(code.getInt(it)), day.optInt(it, 1) == 1, Math.round(temp.getDouble(it)).toInt())
        }
    }
    fun next(ctx: Context): List<Hour> {
        var lat = 52.52; var lon = 13.41 // the laptop's city, as the glance
        if (ctx.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED)
            runCatching { ctx.getSystemService(LocationManager::class.java).getLastKnownLocation(LocationManager.NETWORK_PROVIDER) }.getOrNull()?.let { lat = it.latitude; lon = it.longitude }
        return runCatching {
            parse(fetch(("https://api.open-meteo.com/v1/forecast?latitude=%.2f&longitude=%.2f&hourly=temperature_2m,weather_code,is_day" +
                "&forecast_hours=8&timezone=auto&timeformat=unixtime").format(Locale.ROOT, lat, lon)), System.currentTimeMillis() / 1000)
        }.getOrDefault(emptyList()) // offline: no board
    }
}
