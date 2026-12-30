package dev.crema.launcher

import android.content.Context
import androidx.compose.runtime.mutableStateOf
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.Locale

// The Mensa Griebnitzsee menu on the left-most page (crema/services/Mensa.qml's rules): openmensa.org, canteen 62, today's
// until 15:00, then the next open day's; Angebot 1 to 4 at the student price. Off until turned on in Home settings. All
// the days come in one request, asked at most once a day, as the page opens, and kept
object Mensa {
    const val URL = "https://openmensa.org/api/v2/canteens/62/meals"
    class Meal(val name: String, val price: String)
    class Day(val date: LocalDate, val meals: List<Meal>)

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val switched = mutableStateOf<Boolean?>(null) // so the switch and the page follow it at once
    fun on(ctx: Context) = switched.value ?: prefs(ctx).getBoolean("mensa", false)
    fun switch(ctx: Context, on: Boolean) { switched.value = on; prefs(ctx).edit().putBoolean("mensa", on).apply() }

    // the day to show; null when none of the kept days is open
    internal fun pick(json: String, now: LocalDateTime): Day? {
        val days = JSONArray(json); val today = now.toLocalDate()
        for (i in 0 until days.length()) {
            val d = days.getJSONObject(i); val date = LocalDate.parse(d.getString("date"))
            if (d.optBoolean("closed") || date < today || (date == today && now.hour >= 15)) continue
            val all = d.getJSONArray("meals").let { a -> List(a.length()) { a.getJSONObject(it) } }
            return Day(date, (1..4).mapNotNull { n -> all.firstOrNull { it.optString("category") == "Angebot $n" } }.map {
                val price = it.optJSONObject("prices")?.optDouble("students") ?: Double.NaN
                Meal(it.getString("name").substringBefore(",").replace(Regex("\\s+"), " ").trim(), // the dish, not its sides
                    if (price.isNaN()) "–" else "%.2f".format(Locale.ROOT, price).replace(".", ","))
            })
        }
        return null
    }
    // what is kept, asked anew when it is not from today; a failed ask leaves what was kept, null when nothing is
    suspend fun load(ctx: Context, today: LocalDate = LocalDate.now()): String? = withContext(Dispatchers.IO) {
        val p = prefs(ctx)
        if (p.getString("mensaDay", null) != today.toString()) runCatching {
            val s = fetch(URL); JSONArray(s)
            p.edit().putString("mensaDays", s).putString("mensaDay", today.toString()).apply()
        }.onFailure { android.util.Log.w("crema-mensa", "menu", it) }
        p.getString("mensaDays", null)
    }
}
