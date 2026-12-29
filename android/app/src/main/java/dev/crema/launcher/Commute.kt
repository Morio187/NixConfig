package dev.crema.launcher

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

// The commute (crema/services/Commute.qml): the next departures at stops the user finds by name, from
// v6.bvg.transport.rest, the laptop's source; out go only a name the user searches for (on pressing search) and the
// picked stops' numbers, never a place. The numbers stay inside: kept, never shown. Off until turned on.
// shortcut: departures only, not the laptop's door-to-door journeys (those need its routes, kept in commute.json on the laptop)
object Commute {
    const val HOST = "v6.bvg.transport.rest"
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun on(ctx: Context) = prefs(ctx).getBoolean("commuteOn", false)
    fun switch(ctx: Context, on: Boolean) = prefs(ctx).edit().putBoolean("commuteOn", on).apply()
    class Stop(val id: String, val name: String)
    // the picked stops; numbers typed before the search came (commuteStops) count, nameless until their board is read
    fun picked(ctx: Context): List<Stop> = prefs(ctx).getString("commutePicked", null)?.let { s -> runCatching { JSONArray(s).let { a ->
        List(a.length()) { a.getJSONObject(it).let { o -> Stop(o.getString("id"), o.optString("name")) } } } }.getOrNull() }
        ?: stops(prefs(ctx).getString("commuteStops", "")!!).map { Stop(it, "") }
    fun pick(ctx: Context, all: List<Stop>) = prefs(ctx).edit().putString("commutePicked",
        JSONArray(all.map { JSONObject().put("id", it.id).put("name", it.name) }).toString()).remove("commuteStops").apply()
    // stop numbers only: anything else never goes into an address
    fun stops(typed: String): List<String> = typed.split(',', ' ', '\n').map { it.trim() }.filter { it.matches(Regex("\\d{3,12}")) }.distinct().take(4)
    fun url(stop: String) = "https://$HOST/stops/$stop/departures?duration=45&results=4&remarks=false"
    fun searchUrl(name: String) = "https://$HOST/locations?query=" + java.net.URLEncoder.encode(name.trim().take(60), "UTF-8") + "&results=6&poi=false&addresses=false"
    // the stops BVG finds by a name, or null when it can't be asked; only stops with a stop number come back
    fun search(name: String): List<Stop>? = runCatching { JSONArray(fetch(searchUrl(name))).let { a -> List(a.length()) { a.getJSONObject(it) } }
        .filter { it.optString("type") in setOf("stop", "station") }.map { Stop(it.optString("id"), it.optString("name")) }
        .filter { stops(it.id) == listOf(it.id) && it.name.isNotBlank() }.distinctBy { it.id } }.getOrNull()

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
    fun read(ctx: Context): List<Board>? = read(picked(ctx).map { it.id }) { w -> Words.of(ctx, w) }
    internal fun read(stops: List<String>, say: (String) -> String): List<Board>? = runCatching { stops.map { board(fetch(url(it)), say) } }.getOrNull()
}
