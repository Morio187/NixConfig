package dev.crema.launcher

import android.content.Context
import androidx.compose.runtime.mutableStateOf
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

// Web suggestions under the search's own results, from DuckDuckGo. Off until turned on in Home settings, whose row says that
// what is typed goes there. Asked once typing has paused, never for a contact, a sum or a command, nor for a pasted text
// as it was pasted; no key, no cookie, nothing that names the phone. A failure shows nothing
object WebSuggest {
    const val PAUSE = 400L
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val switched = mutableStateOf<Boolean?>(null) // so the switch and the search follow it at once
    fun on(ctx: Context) = switched.value ?: prefs(ctx).getBoolean("webSuggest", false)
    fun switch(ctx: Context, on: Boolean) { switched.value = on; prefs(ctx).edit().putBoolean("webSuggest", on).apply() }

    // the text to ask for, or null: from three letters on; a line that starts as a number or sum, an address and what crema answers
    // or hands on itself are kept here, and so is a pasted text until its words change
    internal fun wants(q: String, pasted: String? = null): String? {
        val t = q.trim()
        if (t == pasted?.trim()) return null
        if (t.count { it.isLetter() } < 3 || t.length > 80 || !t.first().isLetter() || '@' in t || "://" in t || t.count { it.isDigit() } > 4) return null
        if (HandOff.question(t) != null || HandOff.isCommand(t) || Sums.answer(t, say = { it }) != null || Rates.answer(t, null) != null) return null
        return t
    }
    internal fun url(t: String) = "https://duckduckgo.com/ac/?type=list&q=" + URLEncoder.encode(t, "UTF-8")
    // DuckDuckGo's answer, ["asked", ["one", "two"]]: the first three that say more than what is typed
    internal fun parse(json: String, t: String): List<String> = JSONArray(json).getJSONArray(1).let { a -> List(a.length()) { a.getString(it).trim() } }
        .filter { it.isNotEmpty() && !it.equals(t, true) }.distinct().take(3)

    // what one open search keeps, in memory only, and lets go when it closes: its answers, what the Paste chip put in, and the
    // words of the contacts' names
    class Open { var pasted: String? = null; val answers = HashMap<String, List<String>>(); internal var names: Set<String>? = null }
    // a contact's name anywhere in the text ("anna birthday"), or the start of one at its end ("flowers for ann"). Without contact
    // access crema can't know: the switch says so
    internal fun named(t: String, names: Set<String>): Boolean { val w = words(t); return w.any { it in names } || w.lastOrNull()?.let { l -> names.any { it.startsWith(l) } } == true }
    // without accents, so "mull" is the start of Müller
    internal fun words(s: String) = java.text.Normalizer.normalize(s.lowercase(), java.text.Normalizer.Form.NFD).replace(Regex("\\p{Mn}+"), "").split(Regex("[^\\p{L}]+")).filter { it.length > 1 }
    private fun names(ctx: Context): Set<String> = if (!Search.canReadContacts(ctx)) emptySet() else
        ctx.contentResolver.query(android.provider.ContactsContract.Contacts.CONTENT_URI, arrayOf(android.provider.ContactsContract.Contacts.DISPLAY_NAME_PRIMARY), null, null, null)
            ?.use { c -> buildSet { while (c.moveToNext()) addAll(words(c.getString(0).orEmpty())) } }.orEmpty()

    // the suggestions for q. The pause and the request end at once with the caller (the next letter typed)
    suspend fun of(ctx: Context, q: String, open: Open): List<String> {
        if (!on(ctx) || SendText.on(ctx) && SendText.toSend(q) != null) return emptyList()
        val t = wants(q, open.pasted) ?: return emptyList()
        open.answers[t]?.let { return it }
        delay(PAUSE)
        val names = open.names ?: (withContext(Dispatchers.IO) { runCatching { names(ctx) }.getOrNull() } ?: return emptyList()).also { open.names = it }
        if (named(t, names)) return emptyList()
        return (get(url(t))?.let { s -> runCatching { parse(s, t) }.getOrNull() } ?: return emptyList()).also { open.answers[t] = it }
    }

    // null when it failed. Cancelled, the connection is closed, so the request ends too
    private suspend fun get(url: String): String? = suspendCancellableCoroutine { c ->
        val con = if (fetchForTests == null) URL(url).openConnection() as HttpURLConnection else null
        c.invokeOnCancellation { if (con != null) kotlin.concurrent.thread { con.disconnect() } }
        kotlin.concurrent.thread {
            val s = runCatching {
                if (con == null) fetchForTests!!(url) else con.run {
                    connectTimeout = 4000; readTimeout = 4000; useCaches = false; instanceFollowRedirects = false
                    setRequestProperty("User-Agent", "Mozilla/5.0") // Android's own names the phone and its build
                    try { inputStream.bufferedReader().use { it.readText() } } finally { disconnect() }
                }
            }.getOrNull()
            c.resumeWith(Result.success(s)) // after a cancel this does nothing
        }
    }
}
