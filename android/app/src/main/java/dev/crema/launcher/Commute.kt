package dev.crema.launcher

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

// The commute (crema/services/Commute.qml): the next departures at stops the user picks by their BVG number, from
// v6.bvg.transport.rest, the laptop's source; only the stop numbers go out, never a place. Off until turned on.
// shortcut: departures only, not the laptop's door-to-door journeys (those need its routes, kept in commute.json on the laptop)
object Commute {
    const val HOST = "v6.bvg.transport.rest"
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun on(ctx: Context) = prefs(ctx).getBoolean("commuteOn", false)
    fun switch(ctx: Context, on: Boolean) = prefs(ctx).edit().putBoolean("commuteOn", on).apply()
    fun typed(ctx: Context) = prefs(ctx).getString("commuteStops", "")!!
    fun type(ctx: Context, s: String) = prefs(ctx).edit().putString("commuteStops", s).apply()
    // what was typed, as stop numbers: anything else never leaves the phone
    fun stops(typed: String): List<String> = typed.split(',', ' ', '\n').map { it.trim() }.filter { it.matches(Regex("\\d{3,12}")) }.distinct().take(4)
    fun url(stop: String) = "https://$HOST/stops/$stop/departures?duration=45&results=4&remarks=false"

    // one stop's board: its name and its next departures, "S5 → Wannsee 07:47 +4 min", as the laptop's bus line
    class Board(val name: String, val lines: List<String>)
    internal fun board(json: String, say: (String) -> String = { it }): Board {
        val deps = runCatching { JSONObject(json).getJSONArray("departures") }.getOrElse { JSONArray(json) } // v6 wraps them; older answers are the bare list
        val all = List(deps.length()) { deps.getJSONObject(it) }.sortedBy { it.optString("plannedWhen") }
        val name = all.firstOrNull()?.optJSONObject("stop")?.optString("name").orEmpty()
        return Board(place(name), all.map { d ->
            val delay = if (d.isNull("delay")) null else d.optInt("delay")
            val status = when { d.optBoolean("cancelled") -> say("cancelled"); delay == null -> say("scheduled"); kotlin.math.abs(delay) < 60 -> say("on time")
                else -> (if (delay > 0) "+" else "") + delay / 60 + " min" }
            listOf(d.optJSONObject("line")?.optString("name").orEmpty(), d.optString("direction").takeIf { it.isNotEmpty() && it != "null" }?.let { "→ " + place(it) },
                d.optString("plannedWhen").let { if (it.length >= 16) it.substring(11, 16) else "?" }, status).filterNotNull().filter { it.isNotEmpty() }.joinToString(" ")
        })
    }
    // "S Griebnitzsee Bhf" → "Griebnitzsee", as the laptop's place()
    internal fun place(name: String) = name.replace(Regex("^(S\\+U|S|U) "), "").replace(Regex(" \\(.*\\)$"), "").replace(Regex(" Bhf\\.?$"), "")

    // every picked stop's board, or null when any can't be read (offline, or BVG not answering)
    fun read(ctx: Context): List<Board>? = read(stops(typed(ctx))) { w -> Words.of(ctx, w) }
    internal fun read(stops: List<String>, say: (String) -> String): List<Board>? = runCatching { stops.map { board(fetch(url(it)), say) } }.getOrNull()
}
