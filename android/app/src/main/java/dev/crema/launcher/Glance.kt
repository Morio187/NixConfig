package dev.crema.launcher

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.LocationManager
import android.provider.CalendarContract
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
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
import org.json.JSONObject
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// The glance, as the laptop's bar shows it: the time, the date, the weather (Open-Meteo, the laptop's source and its
// kind words) and the next event today. Weather is for the phone's rough location once allowed, else the laptop's
// city; the next event needs calendar access. One tap on the glance asks for both.
private fun granted(ctx: Context, p: String) = ctx.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED

// crema/services/Weather.qml kindOf, in words
private fun kindOf(code: Int) = when {
    code == 0 -> "clear"; code <= 2 -> "partly cloudy"; code == 3 -> "cloudy"; code <= 48 -> "fog"; code <= 57 -> "drizzle"
    code <= 67 || code in 80..82 -> "rain"; code <= 86 -> "snow"; else -> "storm"
}

// the sky now, for the cat's place's window (CatRoom.qml reads Weather.kind and Weather.day): the laptop's kind ids
object Sky {
    var kind by androidx.compose.runtime.mutableStateOf<String?>(null) // null until fetched: a clear day, as the laptop's fallback
    var day by androidx.compose.runtime.mutableStateOf(true)
    fun of(code: Int) = kindOf(code).let { if (it == "partly cloudy") "partly" else it }
}

// a dead connection gives up (the plain URL read waited for good, and the clock with it)
internal fun fetch(url: String, timeoutMs: Int = 10_000): String = (URL(url).openConnection() as java.net.HttpURLConnection).run {
    connectTimeout = timeoutMs; readTimeout = timeoutMs
    try { inputStream.bufferedReader().use { it.readText() } } finally { disconnect() }
}

private suspend fun weather(ctx: Context): String? = withContext(Dispatchers.IO) {
    var lat = 52.52
    var lon = 13.41 // the laptop's city (crema/services/Weather.qml)
    if (granted(ctx, Manifest.permission.ACCESS_COARSE_LOCATION))
        ctx.getSystemService(LocationManager::class.java).getLastKnownLocation(LocationManager.NETWORK_PROVIDER)?.let { lat = it.latitude; lon = it.longitude }
    try {
        val c = JSONObject(fetch("https://api.open-meteo.com/v1/forecast?latitude=%.2f&longitude=%.2f&current=temperature_2m,weather_code,is_day".format(Locale.ROOT, lat, lon)))
            .getJSONObject("current")
        Sky.kind = Sky.of(c.getInt("weather_code")); Sky.day = c.optInt("is_day", 1) == 1
        "${Math.round(c.getDouble("temperature_2m"))}° · ${kindOf(c.getInt("weather_code"))}"
    } catch (_: Exception) { null } // offline: the line just stays away
}

private suspend fun nextEvent(ctx: Context): String? = withContext(Dispatchers.IO) {
    if (!granted(ctx, Manifest.permission.READ_CALENDAR)) return@withContext null
    val now = System.currentTimeMillis()
    val end = now + 24 * 3600_000L
    val uri = CalendarContract.Instances.CONTENT_URI.buildUpon().appendPath(now.toString()).appendPath(end.toString()).build()
    ctx.contentResolver.query(uri, arrayOf(CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN),
        "${CalendarContract.Instances.ALL_DAY} = 0 AND ${CalendarContract.Instances.BEGIN} >= ?", arrayOf(now.toString()),
        "${CalendarContract.Instances.BEGIN} ASC")?.use { c ->
        if (c.moveToFirst()) "${SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(c.getLong(1)))} ${c.getString(0)}" else null
    }
}

@Composable
fun Glance(look: Look, p: Palette, radius: Dp) {
    val ctx = LocalContext.current
    var now by remember { mutableStateOf(Date()) }
    var sky by remember { mutableStateOf<String?>(null) }
    var event by remember { mutableStateOf<String?>(null) }
    var asked by remember { mutableIntStateOf(0) }
    val prefs = remember { ctx.getSharedPreferences("crema", Context.MODE_PRIVATE) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { prefs.edit().putBoolean("glanceAsked", true).apply(); asked++ }
    val owner = LocalLifecycleOwner.current
    // the clock ticks once a minute, the weather and the calendar every 30, and only while home is on screen
    LaunchedEffect(owner, asked) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            var minutes = 0
            while (true) {
                now = Date()
                if (minutes % 30 == 0) launch { sky = weather(ctx); event = nextEvent(ctx) } // its own: the clock never waits on the network
                minutes++
                delay(60_000 - System.currentTimeMillis() % 60_000)
            }
        }
    }
    val caps = { s: String -> if (look.world.caps) s.uppercase() else s }
    val missing = listOf(Manifest.permission.READ_CALENDAR, Manifest.permission.ACCESS_COARSE_LOCATION).filter { !granted(ctx, it) }
    Column(
        Modifier.padding(top = 24.dp).background(p.glass, RoundedCornerShape(radius))
            .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.3f), RoundedCornerShape(radius))
            .clickable(enabled = missing.isNotEmpty()) { ask.launch(missing.toTypedArray()) }
            .padding(horizontal = 18.dp, vertical = 10.dp),
    ) {
        Text(SimpleDateFormat("HH:mm", Locale.getDefault()).format(now), color = p.ink, fontFamily = look.world.display, fontSize = 64.sp, letterSpacing = look.world.track.sp)
        Text(caps(SimpleDateFormat("EEEE, d MMMM", Locale.getDefault()).format(now)), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp)
        sky?.let { Text(caps(it), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp) }
        event?.let { Text(it, color = p.accent, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 1) }
        // the hint until access was asked for once or the glance already shows weather or an event; a tap still asks
        if (missing.isNotEmpty() && sky == null && event == null && !prefs.getBoolean("glanceAsked", false))
            Text(look.world.word("glanceAsk", "Tap for weather here and your next event"), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 2.dp))
    }
}
