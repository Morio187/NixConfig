package dev.crema.launcher

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

// Text and links to and from the laptop, inside the sealed sync state; the twin of the laptop's services/Send.js, which
// says how the four fields work. Off until turned on on the sync page. Only a tap sends, and what comes in is shown as
// text: copied, opened (http and https only) or removed on a tap. The laptop's texts leave the state once taken here
object SendText {
    const val LONGEST = 4000
    const val MOST = 10
    private const val OURS = "send.json:fromPhone"
    private const val THEIRS = "send.json:fromLaptop"
    private const val WE_GOT = "send.json:gotPhone"
    private const val THEY_GOT = "send.json:gotLaptop"
    data class Item(val t: Long, val text: String)

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private val switched = mutableStateOf<Boolean?>(null) // so the page and the search follow it at once
    val turn = mutableIntStateOf(0) // goes up when the received texts change
    fun on(ctx: Context) = switched.value ?: prefs(ctx).getBoolean("sendText", false)
    fun switch(ctx: Context, on: Boolean) {
        switched.value = on; prefs(ctx).edit().putBoolean("sendText", on).apply()
        // crema stands in Android's share sheet only while this is on
        ctx.packageManager.setComponentEnabledSetting(ComponentName(ctx, SendToLaptop::class.java),
            if (on) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
        val app = ctx.applicationContext // the page may close at once
        CoroutineScope(Dispatchers.Default).launch { if (on) take(app) else if (Sync.doc(app) != null) // what the laptop has not taken yet is taken back
            Sync.change(app) { doc, device -> if (waiting(field(doc, OURS), 0).isEmpty()) null else set(doc, OURS, "[]", device)?.let { JSONObject().put("doc", it) } } }
    }

    // ---- the rules, as in Send.js ----
    private fun field(doc: String, id: String): Any? = JSONObject(doc).getJSONObject("fields").optJSONObject(id)?.opt("v")
    private fun got(doc: String, id: String) = (field(doc, id) as? Number)?.toLong() ?: 0L
    private fun set(doc: String, id: String, json: String, device: String) = Sync.set(doc, id, json, device, System.currentTimeMillis())
    // what is still to be taken: well-formed, newer than `got`, oldest first
    internal fun waiting(list: Any?, got: Long): List<Item> = (list as? JSONArray)?.let { a -> List(a.length()) { a.optJSONObject(it) } }.orEmpty()
        .mapNotNull { o -> val t = o?.opt("t") as? Number; val s = o?.opt("text") as? String; if (t == null || s == null) null else Item(t.toLong(), s.take(LONGEST)) }
        .filter { it.t > got }.sortedBy { it.t }
    internal fun json(l: List<Item>) = JSONArray(l.map { JSONObject().put("t", it.t).put("text", it.text) }).toString()
    // why a text can't go, or null
    internal fun wrong(waiting: List<Item>, text: String): String? = when {
        text.isBlank() -> "There is no text to send"
        text.length > LONGEST -> "Not sent: longer than 4,000 characters"
        waiting.size >= MOST -> "Not sent: 10 texts are waiting for the laptop already"
        else -> null
    }
    internal fun next(waiting: List<Item>, got: Long, now: Long) = maxOf(now, got + 1, (waiting.lastOrNull()?.t ?: -1) + 1)
    // the first web address in a text, http and https only, without the sentence's own full stop; null for none
    internal fun link(text: String): String? = Regex("\\bhttps?://[^\\s<>\"]+", RegexOption.IGNORE_CASE).find(text)?.value?.trimEnd('.', ',', ';', ':', '!', '?', ')', ']', '}', '\'')
    // "send …" in the search
    private val words = Regex("^(send|sende|schick|schicke)\\s*:?\\s+(.+)$", RegexOption.IGNORE_CASE)
    internal fun toSend(q: String): String? = words.find(q.trim())?.groupValues?.get(2)

    // ---- out, on a tap ----
    fun send(ctx: Context, text: String) {
        val app = ctx.applicationContext
        CoroutineScope(Dispatchers.Main).launch {
            var why: String? = "Not sent: the phone hasn't synced with the laptop yet"
            // just paired, or shared before home's first pull was through: that pull is made here, a new text needs its state
            if (on(app) && Sync.doc(app) == null) try { CatJs.open(app)?.let { Sync.pull(app, it) } } catch (e: Exception) { android.util.Log.w("crema-sync", "pull for a text", e) }
            if (on(app) && Sync.doc(app) != null) Sync.change(app) { doc, device ->
                val got = got(doc, THEY_GOT); val w = waiting(field(doc, OURS), got)
                why = wrong(w, text)
                if (why != null) null else set(doc, OURS, json(w + Item(next(w, got, System.currentTimeMillis()), text)), device)?.let { JSONObject().put("doc", it) }
            }
            Toast.makeText(app, Words.of(app, why ?: "On its way to the laptop"), Toast.LENGTH_SHORT).show()
        }
    }

    // ---- in, after each pull ----
    suspend fun take(ctx: Context) {
        if (!on(ctx) || Sync.doc(ctx) == null) return
        var news = emptyList<Item>()
        Sync.change(ctx) { doc, device ->
            news = waiting(field(doc, THEIRS), got(doc, WE_GOT))
            val ours = waiting(field(doc, OURS), 0); val left = ours.filter { it.t > got(doc, THEY_GOT) }
            if (news.isEmpty() && left.size == ours.size) return@change null
            if (news.isNotEmpty()) keep(ctx, (received(ctx) + news).distinctBy { it.t }) // first: a text is kept here before the laptop hears it was taken
            var d = doc
            if (news.isNotEmpty()) d = set(d, WE_GOT, news.last().t.toString(), device) ?: d
            if (left.size != ours.size) d = set(d, OURS, json(left), device) ?: d
            JSONObject().put("doc", d)
        }
        if (news.isNotEmpty()) tell(ctx, news)
    }
    // the last texts from the laptop, newest last; on this phone only
    fun received(ctx: Context): List<Item> = waiting(runCatching { JSONArray(prefs(ctx).getString("received", "[]")) }.getOrNull(), 0)
    fun forget(ctx: Context, t: Long) = keep(ctx, received(ctx).filter { it.t != t })
    private fun keep(ctx: Context, l: List<Item>) { prefs(ctx).edit().putString("received", json(l.takeLast(MOST))).commit(); turn.intValue++ }

    private fun tell(ctx: Context, news: List<Item>) = runCatching {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("laptop", Words.of(ctx, "From the laptop"), NotificationManager.IMPORTANCE_DEFAULT))
        val text = news.last().text
        nm.notify(TOLD, Notification.Builder(ctx, "laptop").setSmallIcon(R.drawable.ic_crema_mono).setContentTitle(Words.of(ctx, "From the laptop")).setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text)).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(ctx, TOLD, Intent(ctx, HomeActivity::class.java).putExtra("sync", true), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)).build())
    }
    private const val TOLD = 9
}

// "crema" in Android's share sheet, for text: shows what would go and sends it on a tap. It asks, because any app may
// open this page with a text of its own
class SendToLaptop : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val text = intent?.takeIf { it.action == Intent.ACTION_SEND }?.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
        if (text.isNullOrBlank() || !SendText.on(this)) { finish(); return }
        val look = Looks.byId(this, getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", "") ?: "")
        setContent {
            val p = look.palette(isSystemInDarkTheme())
            val shape = RoundedCornerShape((18 * look.world.round).dp)
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.35f)).clickable { finish() }.navigationBarsPadding(), contentAlignment = Alignment.BottomCenter) {
                Column(Modifier.fillMaxWidth().padding(12.dp).background(p.raised, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape)
                    .clickable(enabled = false) {}.padding(20.dp).testTag("send-laptop-ask")) {
                    Text(Words.of("Send to the laptop"), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp.base)
                    Text(text, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 8, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 12.dp))
                    Row(Modifier.fillMaxWidth().padding(top = 18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.End)) {
                        Text(Words.of("Cancel"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.clickable { finish() }.padding(horizontal = 14.dp, vertical = 10.dp))
                        Text(Words.of("Send"), color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.testTag("send-laptop-yes")
                            .background(p.accent, RoundedCornerShape((10 * look.world.round).dp)).clickable { SendText.send(this@SendToLaptop, text); finish() }.padding(horizontal = 14.dp, vertical = 10.dp))
                    }
                }
            }
        }
    }
}
