package dev.crema.launcher

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.roundToLong
import kotlin.math.sin

// "Wallpaper follows the day", as the laptop's WallTint: a thin wash over the wallpaper, drawn by home under its own
// content, rose-gold at dawn, nothing by day, amber at dusk, a deep roast at night. Dawn and dusk are the 45 min each side
// of Berlin's sunrise and sunset (the laptop's Theme.sunTimes). It never sets or changes the wallpaper itself, so a
// photo of the user's stays theirs and "Another look at night" (DayLook) is left alone. Off unless turned on.
object DayWash {
    private var loaded = false
    var on by mutableStateOf(false); private set
    @Volatile var at: LocalDateTime? = null // the tests' clock; null: now
    fun load(ctx: Context) { if (!loaded) { loaded = true; on = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getBoolean("wallTint", false) } }
    fun set(ctx: Context, v: Boolean) { on = v; ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("wallTint", v).apply() }

    // the sunrise equation (Wikipedia) for Berlin, as the laptop's: [sunrise, sunset] in minutes after local midnight
    fun sunTimes(day: LocalDate, zone: ZoneId = ZoneId.systemDefault()): Pair<Int, Int> {
        val r = Math.PI / 180; val lat = 52.52; val lon = 13.405
        val noon = day.atTime(12, 0).atZone(zone).toInstant().toEpochMilli()
        val n = Math.round(noon / 86400000.0 + 2440587.5 - 2451545 + 0.0008).toDouble()
        val j = n - lon / 360
        val m = (357.5291 + 0.98560028 * j) % 360
        val c = 1.9148 * sin(m * r) + 0.02 * sin(2 * m * r) + 0.0003 * sin(3 * m * r)
        val l = (m + c + 180 + 102.9372) % 360
        val transit = 2451545 + j + 0.0053 * sin(m * r) - 0.0069 * sin(2 * l * r)
        val dec = asin(sin(l * r) * sin(23.4397 * r))
        val w = acos((sin(-0.833 * r) - sin(lat * r) * sin(dec)) / (cos(lat * r) * cos(dec))) / r
        fun local(jd: Double): Int { val t = Instant.ofEpochMilli(((jd - 2440587.5) * 86400000).roundToLong()).atZone(zone); return t.hour * 60 + t.minute }
        return local(transit - w / 360) to local(transit + w / 360)
    }

    // minutes apart around the clock; when dawn and dusk overlap across midnight the nearer one wins
    private fun apart(a: Int, b: Int): Int { val d = Math.abs(a - b); return minOf(d, 1440 - d) }
    fun phase(t: LocalDateTime, zone: ZoneId = ZoneId.systemDefault()): String {
        val (rise, fall) = sunTimes(t.toLocalDate(), zone)
        val now = t.hour * 60 + t.minute
        val toRise = apart(now, rise); val toFall = apart(now, fall)
        return when {
            toRise < 45 && toRise <= toFall -> "dawn"
            toFall < 45 -> "dusk"
            now in (rise + 1) until fall -> "day"
            else -> "night"
        }
    }
    fun wash(phase: String): Color = when (phase) {
        "dawn" -> Color(0.91f, 0.63f, 0.48f, 0.14f)
        "dusk" -> Color(0.85f, 0.47f, 0.23f, 0.18f)
        "night" -> Color(0.08f, 0.05f, 0.10f, 0.38f)
        else -> Color.Transparent
    }
    fun now(): LocalDateTime = at ?: LocalDateTime.now()
}
