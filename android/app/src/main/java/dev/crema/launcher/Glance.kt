package dev.crema.launcher

import android.Manifest
import android.app.ActivityOptions
import android.app.AlarmManager
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.camera2.CameraManager
import android.location.LocationManager
import android.os.BatteryManager
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.provider.ContactsContract
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import kotlin.math.PI
import kotlin.math.sin
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.platform.LocalDensity
import kotlin.math.roundToInt
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONObject
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// The glance, as the laptop's bar shows it: the time, the date, the weather (Open-Meteo, the laptop's source and its
// kind words) and the next event today. Weather is for the phone's rough location once allowed, else the laptop's
// city; the next event needs calendar access. The first tap on the glance asks for both; from then on the date, the
// weather, the next alarm and the event each open their app, as the Pixel's At a Glance does.
private fun granted(ctx: Context, p: String) = ctx.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED

// the glance's words follow the language its dates are written in; the kind ids below stay English
private fun say(en: String, de: String) = if (Locale.getDefault().language == "de") de else en
private fun kindWord(kind: String) = say(kind, mapOf("clear" to "klar", "partly cloudy" to "leicht bewölkt", "cloudy" to "bewölkt", "fog" to "Nebel",
    "drizzle" to "Nieselregen", "rain" to "Regen", "snow" to "Schnee", "storm" to "Gewitter").getValue(kind))

// crema/services/Weather.qml kindOf, in words
private fun kindOf(code: Int) = when {
    code == 0 -> "clear"; code <= 2 -> "partly cloudy"; code == 3 -> "cloudy"; code <= 48 -> "fog"; code <= 57 -> "drizzle"
    code <= 67 || code in 80..82 -> "rain"; code <= 86 -> "snow"; else -> "storm"
}

// the sky now, for the cat's place's window (CatRoom.qml reads Weather.kind and Weather.day): the laptop's kind ids
object Sky {
    var kind by androidx.compose.runtime.mutableStateOf<String?>(null) // null until fetched: a clear day, as the laptop's fallback
    var day by androidx.compose.runtime.mutableStateOf(true)
    var temp by androidx.compose.runtime.mutableStateOf<Double?>(null) // °C, null until fetched: neither cold nor hot for the cat
    fun of(code: Int) = kindOf(code).let { if (it == "partly cloudy") "partly" else it }
}

// a dead connection gives up (the plain URL read waited for good, and the clock with it)
@Volatile internal var fetchForTests: ((String) -> String)? = null // the tests' answers in place of the services; never set in the app
internal fun fetch(url: String, timeoutMs: Int = 10_000): String = fetchForTests?.invoke(url) ?: (URL(url).openConnection() as java.net.HttpURLConnection).run {
    connectTimeout = timeoutMs; readTimeout = timeoutMs
    try { inputStream.bufferedReader().use { it.readText() } } finally { disconnect() }
}

// the weather line, and what may be close: the rain's start and the sun's times, in epoch seconds
internal class Weather(val line: String, val rainAt: Long?, val sun: List<Pair<String, Long>>)

// when rain starts, from Open-Meteo's 15-minute sums (each covers the 15 minutes before its time); null when it rains already or stays dry
internal fun rainStart(times: List<Long>, mm: List<Double>, now: Long, code: Int = 0): Long? {
    if (kindOf(code) in listOf("rain", "storm")) return null // the line says it already, though the sums may start later
    val wet = times.zip(mm).filter { it.first > now }.firstOrNull { it.second >= 0.1 } ?: return null
    return (wet.first - 900).takeIf { it > now }
}

// one short addition to the weather line, and only when it is near: rain within 2 hours, else sunrise or sunset within one
internal fun soon(rainAt: Long?, sun: List<Pair<String, Long>>, now: Long): String? {
    if (rainAt != null && rainAt - now in 1..7200) return say("rain", "Regen") + " in ${mins(rainAt - now)}"
    return sun.firstOrNull { it.second - now in 1..3600 }?.let { "${say(it.first, if (it.first == "sunrise") "Sonnenaufgang" else "Sonnenuntergang")} ${hhmm(it.second * 1000)}" }
}

internal fun mins(sec: Long) = ((sec + 59) / 60).let { if (it < 60) "$it min" else "${it / 60} h" + if (it % 60 > 0) " ${it % 60} min" else "" }

private fun here(ctx: Context): Pair<Double, Double> =
    (if (granted(ctx, Manifest.permission.ACCESS_COARSE_LOCATION)) ctx.getSystemService(LocationManager::class.java).getLastKnownLocation(LocationManager.NETWORK_PROVIDER) else null)
        ?.let { it.latitude to it.longitude } ?: (52.52 to 13.41) // the laptop's city (crema/services/Weather.qml)

// a weather warning in force or due within 12 hours, times in epoch seconds
internal class Warning(val name: String, val severity: String, val from: Long, val until: Long?)

// the worst of them in one line: "Heavy rain from 23:00", or "Heavy rain until 05:00" once it has begun
internal fun warningLine(all: List<Warning>, now: Long): String? {
    val w = all.filter { (it.until ?: Long.MAX_VALUE) > now && it.from - now <= 12 * 3600 }
        .maxByOrNull { listOf("minor", "moderate", "severe", "extreme").indexOf(it.severity) } ?: return null
    val at = if (w.from > now) w.from else w.until
    val day = if (at != null && at - now >= 24 * 3600) SimpleDateFormat("EEE ", Locale.getDefault()).format(Date(at * 1000)) else ""
    return say("Warning", "Warnung") + ": ${w.name}" + if (at == null) "" else (if (w.from > now) say(" from ", " ab ") else say(" until ", " bis ")) + day + hhmm(at * 1000)
}

// the German weather service's warnings, as on the laptop; elsewhere the service knows no place and the line stays away
internal suspend fun warning(ctx: Context): String? = withContext(Dispatchers.IO) {
    val (lat, lon) = here(ctx)
    try {
        val a = JSONObject(fetch("https://api.brightsky.dev/alerts?lat=%.2f&lon=%.2f".format(Locale.ROOT, lat, lon))).getJSONArray("alerts")
        fun at(o: JSONObject, k: String) = if (o.isNull(k)) null else java.time.OffsetDateTime.parse(o.getString(k)).toEpochSecond()
        warningLine(List(a.length()) { a.getJSONObject(it) }.map { Warning(it.getString(say("event_en", "event_de")), it.optString("severity"), at(it, "onset") ?: at(it, "effective") ?: 0, at(it, "expires")) },
            System.currentTimeMillis() / 1000)
    } catch (_: Exception) { null }
}

// the European air quality index, named only from "poor" on
internal fun airLine(index: Int) = when { index > 100 -> say("Air: extremely poor", "Luft: extrem schlecht"); index > 80 -> say("Air: very poor", "Luft: sehr schlecht"); index > 60 -> say("Air: poor", "Luft: schlecht"); else -> null }
internal suspend fun air(ctx: Context): String? = withContext(Dispatchers.IO) {
    val (lat, lon) = here(ctx)
    try {
        airLine(JSONObject(fetch("https://air-quality-api.open-meteo.com/v1/air-quality?latitude=%.2f&longitude=%.2f&current=european_aqi".format(Locale.ROOT, lat, lon)))
            .getJSONObject("current").getInt("european_aqi"))
    } catch (_: Exception) { null }
}

// 0 today, 1 tomorrow, else null; contacts store "1990-05-03", or "--05-03" without a year
internal fun birthdayIn(stored: String, today: java.time.LocalDate): Int? {
    val md = runCatching { java.time.MonthDay.parse("--" + stored.takeLast(5)) }.getOrNull() ?: return null
    return (0..1).firstOrNull { today.plusDays(it.toLong()).let { d -> md.atYear(d.year) == d } }
}

// the birthdays of today and tomorrow, only where crema may already read contacts (the app search asks for that)
internal suspend fun birthdays(ctx: Context): Pair<String, Intent>? = withContext(Dispatchers.IO) {
    if (!granted(ctx, Manifest.permission.READ_CONTACTS)) return@withContext null
    val today = java.time.LocalDate.now()
    val near = ctx.contentResolver.query(ContactsContract.Data.CONTENT_URI,
        arrayOf(ContactsContract.Data.DISPLAY_NAME_PRIMARY, ContactsContract.CommonDataKinds.Event.START_DATE, ContactsContract.Data.CONTACT_ID, ContactsContract.Data.LOOKUP_KEY),
        "${ContactsContract.Data.MIMETYPE} = ? AND ${ContactsContract.CommonDataKinds.Event.TYPE} = ${ContactsContract.CommonDataKinds.Event.TYPE_BIRTHDAY}",
        arrayOf(ContactsContract.CommonDataKinds.Event.CONTENT_ITEM_TYPE), null)?.use { c ->
        buildList { while (c.moveToNext()) birthdayIn(c.getString(1) ?: "", today)?.let { add(Triple(it, c.getString(0) ?: "", ContactsContract.Contacts.getLookupUri(c.getLong(2), c.getString(3)))) } }
    }.orEmpty().filter { it.second.isNotBlank() }.distinctBy { it.third }
    val day = near.minOfOrNull { it.first } ?: return@withContext null
    val who = near.filter { it.first == day }
    "${if (day == 0) say("Birthday today", "Geburtstag heute") else say("Birthday tomorrow", "Geburtstag morgen")}: ${who.joinToString { it.second }}" to Intent(Intent.ACTION_VIEW, who.first().third)
}

internal suspend fun weather(ctx: Context): Weather? = withContext(Dispatchers.IO) {
    val (lat, lon) = here(ctx)
    try {
        val o = JSONObject(fetch(("https://api.open-meteo.com/v1/forecast?latitude=%.2f&longitude=%.2f&current=temperature_2m,weather_code,is_day" +
            "&minutely_15=precipitation&forecast_minutely_15=12&daily=sunrise,sunset&forecast_days=2&timezone=auto&timeformat=unixtime").format(Locale.ROOT, lat, lon)))
        val c = o.getJSONObject("current")
        Sky.kind = Sky.of(c.getInt("weather_code")); Sky.day = c.optInt("is_day", 1) == 1; Sky.temp = c.getDouble("temperature_2m")
        val rain = o.getJSONObject("minutely_15"); val days = o.getJSONObject("daily")
        fun longs(a: JSONArray) = List(a.length()) { a.optLong(it) }
        val mm = rain.getJSONArray("precipitation")
        Weather("${Math.round(c.getDouble("temperature_2m"))}° · ${kindWord(kindOf(c.getInt("weather_code")))}",
            rainStart(longs(rain.getJSONArray("time")), List(mm.length()) { mm.optDouble(it, 0.0) }, System.currentTimeMillis() / 1000, c.getInt("weather_code")),
            listOf("sunrise", "sunset").flatMap { k -> longs(days.getJSONArray(k)).map { k to it } })
    } catch (_: Exception) { null } // offline: the line just stays away
}

internal suspend fun nextEvent(ctx: Context): Pair<String, Intent>? = withContext(Dispatchers.IO) {
    if (!granted(ctx, Manifest.permission.READ_CALENDAR)) return@withContext null
    val now = System.currentTimeMillis()
    val end = now + 24 * 3600_000L
    val uri = CalendarContract.Instances.CONTENT_URI.buildUpon().appendPath(now.toString()).appendPath(end.toString()).build()
    ctx.contentResolver.query(uri, arrayOf(CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.EVENT_ID),
        "${CalendarContract.Instances.ALL_DAY} = 0 AND ${CalendarContract.Instances.BEGIN} >= ?", arrayOf(now.toString()),
        "${CalendarContract.Instances.BEGIN} ASC")?.use { c ->
        if (c.moveToFirst()) "${hhmm(c.getLong(1))} ${c.getString(0)}" to
            Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, c.getLong(3)))
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, c.getLong(1)).putExtra(CalendarContract.EXTRA_EVENT_END_TIME, c.getLong(2)) else null
    }
}

// " · in 12 min" in the last hour; the glance's own, a widget redraws too rarely for it
private fun countdown(open: Intent) = (open.getLongExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, 0) - System.currentTimeMillis())
    .let { if (it in 1 until 3600_000L) " · in ${mins(it / 1000)}" else "" }

private fun hhmm(t: Long) = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(t))

// the phone's next alarm, when it rings within a day
private fun nextAlarm(ctx: Context) = ctx.getSystemService(AlarmManager::class.java).nextAlarmClock?.takeIf { it.triggerTime - System.currentTimeMillis() in 0..24 * 3600_000L }

// only while it charges: the level, and the time to full once Android can tell
private fun charging(ctx: Context): String? = ctx.getSystemService(BatteryManager::class.java).run {
    if (!isCharging) return null
    val left = computeChargeTimeRemaining()
    say("Charging", "Lädt") + " ${getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)}%" + if (left > 0) say(" · full in ", " · voll in ") + mins(left / 1000) else ""
}

// connected Bluetooth devices with their battery, as the laptop bar's to-go cups (crema/services/Bt.qml), read on the phone
// only. BluetoothDevice.getBatteryLevel is hidden API: called by reflection; missing, refused or no level (-1, or off) gives null
internal fun btLevel(d: Any): Int? = runCatching { d.javaClass.getMethod("getBatteryLevel").invoke(d) as Int }.getOrNull()?.takeIf { it in 0..100 }
internal fun btLine(levels: List<Pair<String, Int?>>): String? = levels.mapNotNull { (n, l) -> l?.let { "$n $it%" } }.ifEmpty { null }?.joinToString(" · ")
@android.annotation.SuppressLint("MissingPermission") // checked first
private fun bluetooth(ctx: Context): String? = if (!granted(ctx, Manifest.permission.BLUETOOTH_CONNECT)) null else runCatching {
    btLine(ctx.getSystemService(android.bluetooth.BluetoothManager::class.java).adapter?.bondedDevices.orEmpty().map { (it.alias ?: it.name ?: "") to btLevel(it) })
}.getOrNull()

private fun Context.open(i: Intent) { runCatching { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } } // no app for it: nothing happens

// the clock app itself: Android's "show alarms" page would need a permission of its own
internal fun clockApp(ctx: Context) = ctx.packageManager.resolveActivity(Intent(AlarmClock.ACTION_SHOW_ALARMS), 0)?.activityInfo?.packageName
private fun openClock(ctx: Context) = clockApp(ctx)?.let { ctx.packageManager.getLaunchIntentForPackage(it) }?.let { ctx.open(it) }

// the camera whose light is on, or null; Android tells it at once and at every change, without a permission
@Composable
private fun torch(): String? {
    val cams = LocalContext.current.getSystemService(CameraManager::class.java)
    var lit by remember { mutableStateOf<String?>(null) }
    DisposableEffect(cams) {
        val heard = object : CameraManager.TorchCallback() {
            override fun onTorchModeChanged(id: String, on: Boolean) { if (on) lit = id else if (lit == id) lit = null }
            override fun onTorchModeUnavailable(id: String) { if (lit == id) lit = null }
        }
        cams.registerTorchCallback(heard, null)
        onDispose { cams.unregisterTorchCallback(heard) }
    }
    return lit
}

private fun openWeather(ctx: Context) = ctx.packageManager.getLaunchIntentForPackage("com.google.android.apps.weather")?.let { ctx.open(it) }
    ?: runCatching { Search.web(ctx, "weather") }

// a tap that leaves the press itself alone: `clickable` takes it, and a hold on the glance no longer opened home's menu
@Composable
private fun Modifier.tap(tag: String, onTap: () -> Unit): Modifier {
    val act by rememberUpdatedState(onTap)
    return testTag(tag).semantics { role = Role.Button; onClick { act(); true } }.pointerInput(Unit) {
        awaitEachGesture {
            awaitFirstDown()
            withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) { waitForUpOrCancellation() }?.let { it.consume(); act() }
        }
    }
}

// Home settings, "At a glance": which lines stand under the date. One that is off isn't looked up and asks for nothing
object GlanceLines {
    private val turned = mutableIntStateOf(0) // home reads the switch behind the open settings
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun on(ctx: Context, id: String): Boolean { turned.intValue; return prefs(ctx).getBoolean("glance-$id", id != "bluetooth") } // Bluetooth battery: off until turned on, it asks for access
    fun switch(ctx: Context, id: String, on: Boolean) { prefs(ctx).edit().putBoolean("glance-$id", on).apply(); turned.intValue++ }
}

// given: a fixed time and weather to show, for a picture of the card that is the same on every day
@Composable
internal fun Glance(look: Look, p: Palette, radius: Dp, given: Pair<Date, Weather>? = null) {
    val ctx = LocalContext.current
    var clock by remember { mutableStateOf(Date()) }
    var heard by remember { mutableStateOf<Weather?>(null) }
    val now = given?.first ?: clock; val sky = given?.second ?: heard
    var charge by remember { mutableStateOf<String?>(null) }
    var bt by remember { mutableStateOf<String?>(null) }
    var event by remember { mutableStateOf<Pair<String, Intent>?>(null) }
    var alarm by remember { mutableStateOf<AlarmManager.AlarmClockInfo?>(null) }
    var warn by remember { mutableStateOf<String?>(null) }
    var air by remember { mutableStateOf<String?>(null) }
    var birthday by remember { mutableStateOf<Pair<String, Intent>?>(null) }
    val warnOn = GlanceLines.on(ctx, "warning"); val airOn = GlanceLines.on(ctx, "air"); val birthdayOn = GlanceLines.on(ctx, "birthday")
    var asked by remember { mutableIntStateOf(0) }
    val skyOn = GlanceLines.on(ctx, "weather"); val alarmOn = GlanceLines.on(ctx, "alarm")
    val btOn = GlanceLines.on(ctx, "bluetooth")
    val chargeOn = GlanceLines.on(ctx, "charge"); val eventOn = GlanceLines.on(ctx, "event")
    val prefs = remember { ctx.getSharedPreferences("crema", Context.MODE_PRIVATE) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { prefs.edit().putBoolean("glanceAsked", true).apply(); asked++ }
    val owner = LocalLifecycleOwner.current
    // the clock, the alarm, the battery and the calendar go by the minute, the weather every 30, and only while home is on screen
    LaunchedEffect(owner, asked, skyOn, eventOn, warnOn, airOn, birthdayOn, btOn) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            var minutes = 0
            while (true) {
                clock = Date()
                alarm = nextAlarm(ctx)
                charge = charging(ctx)
                bt = if (btOn) bluetooth(ctx) else null
                if (eventOn) launch { event = nextEvent(ctx)?.let { (text, open) -> text + countdown(open) to open } }
                if (skyOn && minutes % 30 == 0) launch { heard = weather(ctx) } // its own: the clock never waits on the network
                if (warnOn && minutes % 30 == 0) launch { warn = warning(ctx) }
                if (airOn && minutes % 30 == 0) launch { air = air(ctx) }
                if (birthdayOn && minutes % 30 == 0) launch { birthday = birthdays(ctx) }
                minutes++
                delay(60_000 - System.currentTimeMillis() % 60_000)
            }
        }
    }
    val caps = { s: String -> if (look.world.caps) s.uppercase() else s }
    val missing = listOfNotNull(Manifest.permission.READ_CALENDAR.takeIf { eventOn }, Manifest.permission.ACCESS_COARSE_LOCATION.takeIf { skyOn }).filter { !granted(ctx, it) }
    // never asked yet: any tap asks first
    val first = missing.isNotEmpty() && !prefs.getBoolean("glanceAsked", false)
    val askOr = { go: () -> Unit -> if (first) ask.launch(missing.toTypedArray()) else go() }
    // a body face whose letters reach past its own line box (Linden Hill's tall ascenders and old-style figures) gets the room
    // they need, so the lines never touch; a face that stays inside its box keeps its spacing
    @Suppress("DEPRECATION") val glanceLine = androidx.compose.material3.LocalTextStyle.current.copy(platformStyle = androidx.compose.ui.text.PlatformTextStyle(includeFontPadding = true))
    Column(
        Modifier.padding(top = 24.dp).background(p.glass, homeShape(look, radius)).lookInk(look, p, homeShape(look, radius))
            .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.3f), homeShape(look, radius)).lookPad(look).cornerRoom(look)
            .tap("glance") { if (missing.isNotEmpty()) ask.launch(missing.toTypedArray()) }
            .padding(horizontal = 18.dp, vertical = 10.dp),
    ) {
        Text(SimpleDateFormat("HH:mm", Locale.getDefault()).format(now), color = p.ink, fontFamily = look.world.digits, fontSize = 64.sp.base, letterSpacing = look.world.track.sp.base, modifier = Modifier.clockRoom(look).tap("glance-clock") { askOr { openClock(ctx) } })
        Text(caps(SimpleDateFormat("EEEE, d MMMM", Locale.getDefault()).format(now)), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.tap("glance-date") {
            askOr { ctx.open(Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(CalendarContract.CONTENT_URI.buildUpon().appendPath("time").build(), System.currentTimeMillis()))) } })
        sky?.takeIf { skyOn }?.let { w -> Text(caps(listOfNotNull(w.line, soon(w.rainAt, w.sun, now.time / 1000)).joinToString(" · ")), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.tap("glance-weather") { askOr { openWeather(ctx) } }) }
        warn?.takeIf { warnOn }?.let { Text(caps(it), color = p.accent, style = glanceLine, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 2, modifier = Modifier.tap("glance-warning") { openWeather(ctx) }) }
        air?.takeIf { airOn }?.let { Text(caps(it), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.tap("glance-air") { openWeather(ctx) }) }
        alarm?.takeIf { alarmOn }?.let { a -> Text(caps("${say("Alarm", "Wecker")} ${hhmm(a.triggerTime)}"), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.tap("glance-alarm") {
            // the clock app's own page for it; the sender has to allow the start since Android 14
            runCatching { a.showIntent?.send(ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle()) } }) }
        charge?.takeIf { chargeOn }?.let { Text(caps(it), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.tap("glance-charge") { ctx.open(Intent(Intent.ACTION_POWER_USAGE_SUMMARY)) }) }
        bt?.takeIf { btOn }?.let { Text(caps(it), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, maxLines = 2, overflow = TextOverflow.Ellipsis,
            modifier = Modifier.tap("glance-bluetooth") { ctx.open(Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS)) }) }
        Dots.timer.value?.takeIf { GlanceLines.on(ctx, "timer") }?.let { Text(caps("${say("Timer until", "Timer bis")} ${hhmm(it)}"), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.tap("glance-timer") { openClock(ctx) }) }
        torch()?.takeIf { GlanceLines.on(ctx, "torch") }?.let { id -> Text(caps(say("Flashlight on · tap to turn off", "Taschenlampe an · zum Ausschalten tippen")), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.tap("glance-torch") {
            runCatching { ctx.getSystemService(CameraManager::class.java).setTorchMode(id, false) } }) } // refused while a camera app holds it
        Dots.playing.value?.takeIf { GlanceLines.on(ctx, "playing") }?.let { m -> Text(caps(m.line), color = p.inkSoft, style = glanceLine, fontFamily = look.world.ui, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.tap("glance-playing") {
            ctx.packageManager.getLaunchIntentForPackage(m.pkg)?.let { ctx.open(it) } }.then(steam(p.inkSoft))) }
        birthday?.takeIf { birthdayOn }?.let { (text, open) -> Text(text, color = p.accent, style = glanceLine, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.tap("glance-birthday") { ctx.open(open) }) }
        event?.takeIf { eventOn }?.let { (text, open) -> Text(text, color = p.accent, style = glanceLine, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 1, modifier = Modifier.tap("glance-event") { ctx.open(open) }) }
        // the hint until access was asked for once or the glance already shows weather or an event; a tap still asks
        if (first && (sky == null || !skyOn) && (event == null || !eventOn))
            Text(if (!eventOn) say("Tap for weather here", "Tippen für das Wetter hier") else if (!skyOn) say("Tap for your next event", "Tippen für deinen nächsten Termin") else look.world.word("glanceAsk", say("Tap for weather here and your next event", "Tippen für das Wetter hier und deinen nächsten Termin")), color = p.inkFaint, style = glanceLine, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 2.dp))
    }
}

// crema/modules/lock/Lock.qml greet(): the day's first look at home prints the morning menu: when the doors opened, the
// date, the weather and the battery
internal fun greeting(hour: Int) = if (hour < 12) say("Good morning", "Guten Morgen") else if (hour < 18) say("Good afternoon", "Guten Tag") else say("Good evening", "Guten Abend")
internal fun menu(time: String, date: String, sky: String?, percent: Int, charging: Boolean) =
    listOfNotNull(say("Doors open at $time on $date.", "Geöffnet ab $time Uhr, $date."), sky?.let { "${it.replace(" · ", ", ")}." }, if (percent > 0) say("Battery", "Akku") + " $percent%${if (charging) say(", charging", ", lädt") else ""}." else null).joinToString(" ")

// its day starts at five: a phone still in hand past midnight hasn't had its morning
internal fun menuDay(t: Long): String = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(Date(t - 5 * 3600_000L))

// a card for eight seconds, once a day. It takes no taps: they go to what lies under it
@Composable
fun Morning(look: Look, p: Palette, radius: Dp, modifier: Modifier) {
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    var card by remember { mutableStateOf("" to "") } // stays while it fades out
    var shown by remember { mutableStateOf(false) }
    LaunchedEffect(owner) {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            val now = Date()
            val day = menuDay(now.time)
            if (prefs.getString("greeted", "") == day) return@repeatOnLifecycle
            val sky = withTimeoutOrNull(3000) { weather(ctx) }?.line
            val b = ctx.getSystemService(BatteryManager::class.java)
            card = greeting(SimpleDateFormat("H", Locale.ROOT).format(now).toInt()) to
                menu(hhmm(now.time), SimpleDateFormat("EEEE d MMMM", Locale.getDefault()).format(now), sky, b.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY), b.isCharging)
            prefs.edit().putString("greeted", day).apply()
            try { shown = true; delay(8000) } finally { shown = false }
        }
    }
    AnimatedVisibility(shown, modifier, enter = fadeIn(tween(160)) + slideInVertically(tween(200)) { it / 2 }, exit = fadeOut(tween(160))) {
        Column(Modifier.fillMaxWidth().testTag("morning").semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
            .background(p.raised, homeShape(look, radius)).lookMarks(look, p, homeShape(look, radius)).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), homeShape(look, radius))
            .lookPad(look).cornerRoom(look).padding(horizontal = 16.dp, vertical = 12.dp)) {
            Text(card.first, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
            Text(card.second, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(top = 2.dp))
        }
    }
}

// The laptop bar's steam: six thin wisps after what plays now.
// shortcut: they rise by a fixed rhythm, the real loudness would need the microphone permission
@Composable private fun steam(tint: Color): Modifier {
    // Less motion holds the wisps still, as it does the dock garland's sway
    val t = if (Calm.still(LocalContext.current)) null
        else rememberInfiniteTransition(label = "steam").animateFloat(0f, 1f, infiniteRepeatable(tween(2400, easing = LinearEasing)), label = "steam")
    // each height's path is built once and only moved to its place, on whole pixels: on the Pixel every new path is a new mask
    // in the graphics memory, and six a frame filled it by some 700 a second for as long as something played
    val density = LocalDensity.current
    val paths = remember(density) { HashMap<Int, Path>() }
    return Modifier.drawBehind {
        val foot = (size.height / 2 + 9.dp.toPx()).roundToInt().toFloat()
        repeat(6) { i ->
            val step = wispStep(wisp(t?.value ?: 0f, i).dp.toPx())
            val path = paths.getOrPut(step) { Path().apply { val h = step / 3f; val bend = 2.dp.toPx(); moveTo(0f, 0f); cubicTo(bend, -h * .35f, -bend, -h * .65f, 0f, -h) } }
            translate((size.width - (34 - i * 6).dp.toPx()).roundToInt().toFloat(), foot) { drawPath(path, tint, style = Stroke(1.5.dp.toPx(), cap = StrokeCap.Round)) }
        }
    }.padding(end = 40.dp)
}

// a wisp's height in thirds of a pixel: finer than the eye sees it move, and few enough to keep a path of each
internal fun wispStep(px: Float) = (px * 3).roundToInt()

// a wisp's height in dp at time t (0..1 of the loop): 3 to 18 as the laptop's, the odd ones twice as fast
internal fun wisp(t: Float, i: Int) = 3 + 7.5f * (1 + sin(2 * PI.toFloat() * (t * (1 + i % 2) + i * .37f)))
