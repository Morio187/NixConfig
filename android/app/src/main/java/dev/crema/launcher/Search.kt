package dev.crema.launcher

import android.content.Context
import android.content.Intent
import android.provider.ContactsContract
import android.provider.Settings
import android.content.pm.LauncherApps
import android.os.Process
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyGridScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// The drawer's search beyond apps, as the Pixel Launcher's: the answer to a sum or a measure (Sums.kt), the
// phone's contacts (once the user lets crema read them), the Settings pages a word names, and the web. Everything
// stays on the phone except a web search the user starts.
object Search {
    // the Settings pages people look for, with the words they look for them by, in English and German
    internal val pages = listOf(
        Triple("Wi-Fi", "wifi wlan internet network netzwerk", Settings.ACTION_WIFI_SETTINGS),
        Triple("Bluetooth", "bluetooth headphones pair kopfhörer koppeln", Settings.ACTION_BLUETOOTH_SETTINGS),
        Triple("Mobile network", "mobile data sim roaming mobilfunknetz mobilfunk daten", Settings.ACTION_NETWORK_OPERATOR_SETTINGS),
        Triple("Display", "display brightness dark theme screen anzeige helligkeit dunkel bildschirm", Settings.ACTION_DISPLAY_SETTINGS),
        Triple("Sound & vibration", "sound volume ringtone vibration ton lautstärke klingelton", Settings.ACTION_SOUND_SETTINGS),
        Triple("Notifications", "notifications alerts benachrichtigungen mitteilungen", Settings.ACTION_NOTIFICATION_ASSISTANT_SETTINGS),
        // the past tickets: Android keeps the cleared ones itself, so crema stores none
        Triple("Notification history", "history past tickets cleared verlauf mitteilungsverlauf benachrichtigungsverlauf", "android.settings.NOTIFICATION_HISTORY"),
        Triple("Battery", "battery power saver akku energiesparmodus", Intent.ACTION_POWER_USAGE_SUMMARY),
        Triple("Apps", "apps applications default anwendungen standard", Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS),
        Triple("Storage", "storage space files speicher speicherplatz dateien", Settings.ACTION_INTERNAL_STORAGE_SETTINGS),
        Triple("Location", "location gps standort", Settings.ACTION_LOCATION_SOURCE_SETTINGS),
        Triple("Security & privacy", "security privacy lock password fingerprint sicherheit datenschutz sperre passwort fingerabdruck", Settings.ACTION_SECURITY_SETTINGS),
        Triple("Accessibility", "accessibility talkback font size bedienungshilfen schriftgröße", Settings.ACTION_ACCESSIBILITY_SETTINGS),
        Triple("Date & time", "date time clock zone datum uhrzeit uhr zeitzone", Settings.ACTION_DATE_SETTINGS),
        Triple("Languages", "language keyboard input sprachen sprache tastatur eingabe", Settings.ACTION_LOCALE_SETTINGS),
        Triple("Wallpaper & style", "wallpaper style colours colors theme hintergrund stil farben", Intent.ACTION_SET_WALLPAPER),
        Triple("Hotspot & tethering", "hotspot tethering share teilen", "android.settings.TETHER_SETTINGS"),
        Triple("NFC", "nfc tap pay bezahlen", Settings.ACTION_NFC_SETTINGS),
        Triple("About phone", "about phone android version über telefon handy", Settings.ACTION_DEVICE_INFO_SETTINGS),
    )
    internal val cleanWords = listOf("clean up", "cleanup", "sort downloads", "sort files", "storage", "free space",
        "aufräumen", "speicher", "downloads sortieren", "dateien sortieren", "speicherplatz")
    internal val syncWords = listOf("sync", "pairing", "pair with the laptop", "unpair", "laptop",
        "synchronisierung", "synchronisieren", "koppeln", "kopplung", "entkoppeln")
    fun settings(q: String): List<Pair<String, String>> {
        val s = q.trim().lowercase()
        if (s.length < 2) return emptyList()
        return pages.filter { (label, words, _) -> label.lowercase().startsWith(s) || words.split(' ').any { it.startsWith(s) } }.map { it.first to it.third }.take(4)
    }

    // "emoji cat": the emoji whose Unicode name has every word typed, whole names' starts first. Only after the word
    // "emoji", or every app search would drag pictures along
    internal fun emoji(q: String): List<Pair<String, String>> {
        val words = q.trim().lowercase().split(' ').filter { it.isNotEmpty() }
        if (words.size < 2 || words[0] !in listOf("emoji", "emojis")) return emptyList()
        val want = words.drop(1)
        return emojis.filter { (_, name) -> want.all { w -> name.split(' ', '-').any { it.startsWith(w) } } }
            .sortedBy { (_, name) -> if (name.startsWith(want[0])) 0 else 1 }.take(6)
    }
    private val emojis by lazy { (0x231A..0x1FAFF).filter { Character.isEmojiPresentation(it) }
        .mapNotNull { c -> Character.getName(c)?.let { String(Character.toChars(c)) to it.lowercase() } } }

    // the searches that led out of home (an app, a contact, the web), newest first, five, kept on the phone only
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun recents(ctx: Context) = prefs(ctx).getString("recentSearches", "")!!.split('\n').filter { it.isNotBlank() }
    // set by every opening (tryOpen, a result row); home's stop keeps the typed search only after one: text left in the
    // field when the screen went off or Recents came up stays unsaved (it can be private)
    var opened = false
    fun keep(ctx: Context, q: String) { if (opened && q.isNotBlank()) prefs(ctx).edit().putString("recentSearches", recent(recents(ctx), q).joinToString("\n")).apply() }
    fun forget(ctx: Context) = prefs(ctx).edit().remove("recentSearches").apply()
    internal fun recent(list: List<String>, q: String): List<String> { val t = q.trim(); return (listOf(t) + list.filter { !it.equals(t, true) }).take(5) }

    // the apps' own shortcuts (static and dynamic, every profile), read once a drawer opening; only the default home may
    fun shortcuts(ctx: Context): List<android.content.pm.ShortcutInfo> {
        val la = ctx.getSystemService(LauncherApps::class.java)
        if (!la.hasShortcutHostPermission()) return emptyList()
        val q = LauncherApps.ShortcutQuery().setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_DYNAMIC or LauncherApps.ShortcutQuery.FLAG_MATCH_MANIFEST)
        return la.profiles.flatMap { u -> runCatching { la.getShortcuts(q, u).orEmpty() }.getOrDefault(emptyList()) }.filter { it.isEnabled }
    }
    // the best n of items for a search, by rank(), ties kept in their order
    internal fun <T> ranked(items: List<T>, label: (T) -> String, q: String, n: Int): List<T> {
        val s = q.trim().lowercase()
        if (s.length < 2) return emptyList()
        return items.mapNotNull { i -> rank(label(i).lowercase(), s).takeIf { it >= 0 }?.let { it to i } }.sortedBy { it.first }.map { it.second }.take(n)
    }

    // where an app's name ranks for a search, both lower case: 0 starts with it, 1 a word does, 2 anywhere, 3 a word
    // starts one typo off (a wrong, missing, extra or swapped letter; from 4 letters on: shorter, too much is one off), -1 not at all
    internal fun rank(n: String, s: String): Int {
        val words = n.split(' ', '-', '.')
        return when {
            n.startsWith(s) -> 0
            words.any { it.startsWith(s) } -> 1
            s in n -> 2
            s.length >= 4 && words.any { w -> (s.length - 1..s.length + 1).any { k -> k <= w.length && typos(w.take(k), s) <= 1 } } -> 3
            else -> -1
        }
    }
    // the app category a search names (Android's own, as the app declares it), from its first 3 letters: "gam" finds the
    // games; each word in its longest form, so the singular and the plural both start it
    internal fun category(s: String): Int? = if (s.length < 3) null else categories.entries.firstOrNull { (w, _) -> w.startsWith(s) }?.value
    private val categories = mapOf("games" to android.content.pm.ApplicationInfo.CATEGORY_GAME, "music" to android.content.pm.ApplicationInfo.CATEGORY_AUDIO,
        "audio" to android.content.pm.ApplicationInfo.CATEGORY_AUDIO, "videos" to android.content.pm.ApplicationInfo.CATEGORY_VIDEO,
        "photos" to android.content.pm.ApplicationInfo.CATEGORY_IMAGE, "images" to android.content.pm.ApplicationInfo.CATEGORY_IMAGE,
        "social" to android.content.pm.ApplicationInfo.CATEGORY_SOCIAL, "news" to android.content.pm.ApplicationInfo.CATEGORY_NEWS,
        "maps" to android.content.pm.ApplicationInfo.CATEGORY_MAPS, "navigation" to android.content.pm.ApplicationInfo.CATEGORY_MAPS,
        "productivity" to android.content.pm.ApplicationInfo.CATEGORY_PRODUCTIVITY,
        "accessibility" to android.content.pm.ApplicationInfo.CATEGORY_ACCESSIBILITY)
    // edits between two words, a swap of neighbours counting as one (optimal string alignment)
    private fun typos(a: String, b: String): Int {
        val d = Array(a.length + 1) { i -> IntArray(b.length + 1) { j -> if (i == 0) j else if (j == 0) i else 0 } }
        for (i in 1..a.length) for (j in 1..b.length) {
            d[i][j] = minOf(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + if (a[i - 1] == b[j - 1]) 0 else 1)
            if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) d[i][j] = minOf(d[i][j], d[i - 2][j - 2] + 1)
        }
        return d[a.length][b.length]
    }

    fun canReadContacts(ctx: Context) = ctx.checkSelfPermission(android.Manifest.permission.READ_CONTACTS) == android.content.pm.PackageManager.PERMISSION_GRANTED
    // up to five people whose name matches, with what opens their card and their first number (for Call and Message)
    fun contacts(ctx: Context, q: String): List<Triple<String, android.net.Uri, String?>> {
        if (q.isBlank() || !canReadContacts(ctx)) return emptyList()
        val uri = android.net.Uri.withAppendedPath(ContactsContract.Contacts.CONTENT_FILTER_URI, android.net.Uri.encode(q.trim()))
        return ctx.contentResolver.query(uri, arrayOf(ContactsContract.Contacts._ID, ContactsContract.Contacts.LOOKUP_KEY, ContactsContract.Contacts.DISPLAY_NAME_PRIMARY), null, null, null)?.use { c ->
            buildList { while (c.moveToNext() && size < 5) add(Triple(c.getString(2), ContactsContract.Contacts.getLookupUri(c.getLong(0), c.getString(1)), number(ctx, c.getLong(0)))) }
        }.orEmpty()
    }
    private fun number(ctx: Context, id: Long): String? = ctx.contentResolver.query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
        arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER), "${ContactsContract.CommonDataKinds.Phone.CONTACT_ID} = ?", arrayOf(id.toString()),
        "${ContactsContract.CommonDataKinds.Phone.IS_SUPER_PRIMARY} DESC")?.use { if (it.moveToFirst()) it.getString(0) else null }
    // up to three calendar events whose title holds the search, not over yet and up to three months on, soonest first: the
    // title, when, and what opens it in the calendar app; none until the user lets crema read the calendar (the glance asks)
    fun events(ctx: Context, q: String): List<Triple<String, String, Intent>> {
        val t = q.trim()
        if (t.length < 2 || ctx.checkSelfPermission(android.Manifest.permission.READ_CALENDAR) != android.content.pm.PackageManager.PERMISSION_GRANTED) return emptyList()
        val now = System.currentTimeMillis()
        // not yet over: a timed one by its end; an all-day one ends at midnight UTC after its last day, so against today's date there
        val today = java.time.LocalDate.now().atStartOfDay(java.time.ZoneOffset.UTC).toInstant().toEpochMilli()
        val uri = android.provider.CalendarContract.Instances.CONTENT_URI.buildUpon().appendPath((now - 86_400_000L).toString()).appendPath((now + 90 * 86_400_000L).toString()).build()
        return ctx.contentResolver.query(uri, arrayOf(android.provider.CalendarContract.Instances.TITLE, android.provider.CalendarContract.Instances.BEGIN, android.provider.CalendarContract.Instances.END, android.provider.CalendarContract.Instances.EVENT_ID, android.provider.CalendarContract.Instances.ALL_DAY), "${android.provider.CalendarContract.Instances.TITLE} LIKE ? ESCAPE '\\' AND ((${android.provider.CalendarContract.Instances.ALL_DAY} = 0 AND ${android.provider.CalendarContract.Instances.END} >= ?) OR (${android.provider.CalendarContract.Instances.ALL_DAY} = 1 AND ${android.provider.CalendarContract.Instances.END} > ?))",
            arrayOf("%" + t.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%", now.toString(), today.toString()), "${android.provider.CalendarContract.Instances.BEGIN} ASC")?.use { c ->
            buildList {
                while (c.moveToNext() && size < 3) {
                    val day = c.getInt(4) == 1
                    // an all-day event's times are midnight UTC: its date read there, not in the phone's zone
                    val f = java.text.SimpleDateFormat(if (day) "EEE d MMM" else "EEE d MMM, HH:mm", java.util.Locale.getDefault()).apply { if (day) timeZone = java.util.TimeZone.getTimeZone("UTC") }
                    add(Triple(c.getString(0) ?: "", f.format(java.util.Date(c.getLong(1))),
                        Intent(Intent.ACTION_VIEW, android.content.ContentUris.withAppendedId(android.provider.CalendarContract.Events.CONTENT_URI, c.getLong(3)))
                            .putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME, c.getLong(1)).putExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME, c.getLong(2))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)))
                }
            }
        }.orEmpty()
    }
    // up to five files whose name holds the search, newest first: name, folder, what opens it; only with All files access
    // (Clean up's): without it the store shows crema only its own files, so none at all. Names stay on the phone
    class Found(val name: String, val where: String, val uri: android.net.Uri, val mime: String)
    fun files(ctx: Context, q: String): List<Found> {
        val t = q.trim()
        if (t.length < 2 || !CleanUp.allowed()) return emptyList()
        val M = android.provider.MediaStore.Files.FileColumns.DISPLAY_NAME
        val all = android.provider.MediaStore.Files.getContentUri(android.provider.MediaStore.VOLUME_EXTERNAL)
        return ctx.contentResolver.query(all, arrayOf(android.provider.MediaStore.Files.FileColumns._ID, M, android.provider.MediaStore.Files.FileColumns.RELATIVE_PATH, android.provider.MediaStore.Files.FileColumns.MIME_TYPE),
            "$M LIKE ? ESCAPE '\\' AND ${android.provider.MediaStore.Files.FileColumns.MIME_TYPE} IS NOT NULL", arrayOf("%" + t.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"),
            "${android.provider.MediaStore.Files.FileColumns.DATE_MODIFIED} DESC")?.use { c ->
            buildList { while (c.moveToNext() && size < 5) add(Found(c.getString(1) ?: "", (c.getString(2) ?: "").trimEnd('/'), android.content.ContentUris.withAppendedId(all, c.getLong(0)), c.getString(3) ?: "*/*")) }
        }.orEmpty()
    }
    fun open(ctx: Context, f: Found) = tryOpen(ctx, Words.of(ctx, "No app opens %1\$s").format(f.name)) {
        ctx.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(f.uri, f.mime).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)); opened = true
    }
    // the dialer with the number typed (the user presses call there: crema asks for no phone permission), or a new message
    fun call(ctx: Context, number: String) = tryOpen(ctx, "No app can call") { ctx.startActivity(Intent(Intent.ACTION_DIAL, android.net.Uri.fromParts("tel", number, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    fun message(ctx: Context, number: String) = tryOpen(ctx, "No app can send messages") { ctx.startActivity(Intent(Intent.ACTION_SENDTO, android.net.Uri.fromParts("smsto", number, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }

    // no browser, or one that is switched off: say so instead of crashing home
    // the phone's app store, its search for an app that isn't installed (as the Pixel's drawer offers); null with no store
    private fun storeSearch(q: String) = Intent(Intent.ACTION_VIEW, android.net.Uri.parse("market://search?q=" + android.net.Uri.encode(q) + "&c=apps")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    fun store(ctx: Context): String? = ctx.packageManager.resolveActivity(storeSearch("x"), 0)?.activityInfo?.packageName?.takeIf { it != "android" } // "android": the chooser, more than one store
    fun storeSearch(ctx: Context, q: String, pkg: String) = tryOpen(ctx, "No app store") { ctx.startActivity(storeSearch(q).setPackage(pkg)) }
    // the search field's Voice and Lens buttons, each opening the installed app that does it (as the Pixel's drawer);
    // no button where nothing answers. Lens: the Google app's own link, as other launchers open it
    private const val GOOGLE = "com.google.android.googlequicksearchbox"
    // the Google app's voice entry where it has one, as the Pixel's mic; else any voice search (the Pixel 2026-12-23: Google
    // and Alexa both answer that, a chooser, and Google's own web search screen closes itself at once)
    private fun voiceIntent(ctx: Context): Intent {
        val any = Intent(android.speech.RecognizerIntent.ACTION_WEB_SEARCH).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val google = Intent("android.intent.action.VOICE_ASSIST").setPackage(GOOGLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return if (ctx.packageManager.resolveActivity(google, 0) != null) google else any
    }
    // without lens_data the link opens and closes itself at once (the Pixel 2026-12-23)
    private val lensIntent get() = Intent(Intent.ACTION_VIEW, android.net.Uri.parse("googleapp://lens?lens_data=KAw")).setPackage(GOOGLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    fun canVoice(ctx: Context) = ctx.packageManager.resolveActivity(voiceIntent(ctx), 0) != null
    fun canLens(ctx: Context) = ctx.packageManager.resolveActivity(lensIntent, 0) != null // on the Pixel: the Google app's LensDeeplink
    fun voice(ctx: Context) = tryOpen(ctx, "Voice search isn't available") { ctx.startActivity(voiceIntent(ctx)) }
    fun lens(ctx: Context) = tryOpen(ctx, "Lens isn't available") { ctx.startActivity(lensIntent) }

    fun web(ctx: Context, q: String) {
        tryOpen(ctx, "No app can search the web") { ctx.startActivity(Intent(Intent.ACTION_WEB_SEARCH).putExtra(android.app.SearchManager.QUERY, q).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    // Android shows what was copied by itself
    fun copy(ctx: Context, text: String) = ctx.getSystemService(android.content.ClipboardManager::class.java).setPrimaryClip(android.content.ClipData.newPlainText("crema", text))
}

// the sections under the apps in the drawer while a query is typed, full width, in the look's surfaces
fun LazyGridScope.searchResults(ctx: Context, q: String, people: List<Triple<String, android.net.Uri, String?>>, look: Look, p: Palette,
                                radius: androidx.compose.ui.unit.Dp, club: (() -> Unit)?, place: (() -> Unit)?, wall: (() -> Unit)?, clean: (() -> Unit)?, store: String?,
                                shortcuts: List<android.content.pm.ShortcutInfo>, appName: (android.content.pm.ShortcutInfo) -> String?, events: List<Triple<String, String, Intent>>, sync: (() -> Unit)? = null, files: List<Search.Found> = emptyList(), counter: (() -> Unit)? = null, taste: ((Search.Found) -> Unit)? = null, web: List<String> = emptyList(), askContacts: () -> Unit) {
    if (q.isBlank()) return
    val shape = RoundedCornerShape(radius)
    // a group is one rounded container, its rows split by hairlines, as in Home settings; one grid item, so the
    // drawer's row spacing stays outside it. Every row leads with a mark on the look's plate, as the hidden-apps rows do
    // tail: small buttons at the row's end (a contact's Call and Message), each with what TalkBack says for it
    class Tail(val tag: String, val say: String, val mark: @Composable () -> Unit, val act: () -> Unit)
    class Hit(val tag: String, val label: String, val sub: String?, val lead: @Composable () -> Unit, val tail: List<Tail> = emptyList(), val act: () -> Unit)
    fun group(name: String?, hits: List<Hit>) = item(span = { GridItemSpan(maxLineSpan) }) {
        Column {
            if (name != null) Text(Words.of(name), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 16.dp, bottom = 8.dp))
            Column(Modifier.fillMaxWidth().clip(shape).background(p.raised)) {
                hits.forEachIndexed { i, h ->
                    Row(Modifier.fillMaxWidth().testTag(h.tag).clickable(onClick = h.act).padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(36.dp).background(p.sunken, RoundedCornerShape((10 * look.world.round).dp)), contentAlignment = Alignment.Center) { h.lead() }
                        Spacer(Modifier.width(16.dp))
                        Column(Modifier.weight(1f)) {
                            Text(h.label, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp, maxLines = if (h.tag == "answer") 3 else 1, overflow = TextOverflow.Ellipsis)
                            if (h.sub != null) Text(h.sub, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                        }
                        for (t in h.tail) Box(Modifier.size(44.dp).testTag(t.tag).clip(RoundedCornerShape((10 * look.world.round).dp))
                            .clickable(role = androidx.compose.ui.semantics.Role.Button, onClick = t.act)
                            .semantics { contentDescription = Words.of(ctx, t.say) }, contentAlignment = Alignment.Center) { t.mark() }
                    }
                    if (i < hits.lastIndex) Box(Modifier.padding(start = 68.dp).fillMaxWidth().height(1.dp).background(p.inkFaint.copy(alpha = 0.25f)))
                }
            }
        }
    }
    val ink = p.ink
    // what was typed, worked out: the top row, as on the laptop (a sum or a question matches no app)
    // a currency first ("20 usd in eur"): its day's table is fetched once a currency is asked (Rates.kt)
    (Rates.answer(q, Rates.table.value, fetching = Rates.fetching, say = { Words.of(ctx, it) }) ?: Sums.answer(q, say = { Words.of(ctx, it) }))?.let { a ->
        val worked = a.text.any { it.isDigit() } // the line without rates copies nothing
        group("Answer", listOf(Hit("answer", a.text, if (worked) "${a.sub} · " + Words.of(ctx, "Tap to copy") else a.sub, { Equals(ink) }) { if (worked) Search.copy(ctx, a.text) })) }
    // a question handed to the Claude app (else the app the user picks), and words to a translator: only on a tap (HandOff.kt)
    HandOff.question(q)?.let { ask -> group("crema", listOf(Hit("ask-barista", Words.of(ctx, "Ask the barista: “%1\$s”").format(ask),
        Words.of(ctx, if (HandOff.hasClaude(ctx)) "Hands it to the Claude app" else "You pick the app"), {
            androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }) { HandOff.ask(ctx, ask) })) }
    HandOff.toTranslate(q)?.let { words -> HandOff.translator(ctx)?.let { t -> group("crema", listOf(Hit("translate", Words.of(ctx, "Translate “%1\$s”").format(words), t.name, { Globe(ink) }) {
        tryOpen(ctx) { ctx.startActivity(t.intent(words).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } })) } }
    // "send …": the words go to the laptop, on a tap (SendText.kt)
    if (SendText.on(ctx) && sync != null && Sync.paired(ctx)) SendText.toSend(q)?.let { words -> group("crema", listOf(Hit("send-laptop", Words.of(ctx, "Send to the laptop: “%1\$s”").format(words), null, {
        androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }) { SendText.send(ctx, words) })) }
    // apps come first (the grid above), then Settings, contacts and the web, as on the Pixel
    // crema's own: the café club, once the laptop's has synced
    val t = q.trim().lowercase()
    if (club != null && t.length >= 2 && listOf("café club", "cafe club", "club").any { it.startsWith(t) || t.startsWith(it) })
        group("crema", listOf(Hit("search-club", Words.of(ctx, "Café club"), Words.of(ctx, "Level, collection and achievements"), {
            androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }, act = club)))
    if (counter != null && t.length >= 3 && listOf("the counter", "counter", "serve", "barista", "coffee game", "theke").any { it.startsWith(t) || t.startsWith(it) })
        group("crema", listOf(Hit("search-counter", Words.of(ctx, "The counter"), Words.of(ctx, "Serve the café's customers by hand"), {
            androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }, act = counter)))
    if (place != null && t.length >= 2 && listOf("the cat's place", "cat's place", "cat place", "cat").any { it.startsWith(t) || t.startsWith(it) })
        group("crema", listOf(Hit("search-place", Words.of(ctx, "The cat's place"), Words.of(ctx, "Treats, the laser dot and a pet"), {
            androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }, act = place)))
    if (wall != null && t.length >= 3 && listOf("wallpapers", "background").any { it.startsWith(t) })
        group("crema", listOf(Hit("search-wall", Words.of(ctx, "Wallpaper"), Words.of(ctx, "crema's wallpapers and your own photos"), {
            androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }, act = wall)))
    // Clean up, in English and German
    if (clean != null && t.length >= 3 && Search.cleanWords.any { it.startsWith(t) || t.startsWith(it) })
        group("crema", listOf(Hit("search-clean", Words.of(ctx, "Clean up"), Words.of(ctx, "Sort files, find unused folders, empty the trash"), {
            androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }, act = clean)))
    // the sync with the laptop (Home settings' page), in English and German
    if (sync != null && t.length >= 3 && Search.syncWords.any { it.startsWith(t) || t.startsWith(it) })
        group("crema", listOf(Hit("search-sync", Words.of(ctx, "Sync with the laptop"), Sync.headline(Sync.paired(ctx), null) { Words.of(ctx, it) }, {
            androidx.compose.foundation.Canvas(Modifier.size(22.dp)) { coffee(Markers.cup, false, ink, ink) } }, act = sync)))
    // the slips on the spike, as the laptop's "@" searches them; a tap opens one, or copies the words of one that opens nothing
    if (Tickets.allowed(ctx)) Tickets.found(Tickets.slips.value, q, { "${it.app} ${it.title} ${it.text}" }, { it.time }).take(if (t.startsWith("@")) 20 else 4).let { slips ->
        if (slips.isNotEmpty()) group("Notifications", slips.mapIndexed { i, s ->
            val ago = android.text.format.DateUtils.getRelativeTimeSpanString(s.time, System.currentTimeMillis(), android.text.format.DateUtils.MINUTE_IN_MILLIS)
            Hit("search-ticket-$i", s.title.ifBlank { s.text }, listOf(s.app, ago, s.text.replace('\n', ' ').take(80)).filter { it.isNotBlank() }.joinToString(" · "),
                { Bubble(ink) }) { if (s.open != null) Tickets.open(ctx, s) else Search.copy(ctx, "${s.title}\n${s.text}".trim()) }
        })
    }
    val emoji = Search.emoji(q)
    if (emoji.isNotEmpty()) group("Emoji", emoji.map { (c, name) ->
        Hit("emoji-$name", name.replaceFirstChar { it.uppercase() }, Words.of(ctx, "Tap to copy"), { Text(c, fontSize = 20.sp) }) { Search.copy(ctx, c) } })
    // the apps' shortcuts whose name matches, under the apps, as on the Pixel
    val hits = Search.ranked(shortcuts, { (it.shortLabel ?: it.longLabel ?: "").toString() }, q, 4)
    if (hits.isNotEmpty()) group("Shortcuts", hits.map { sc ->
        Hit("sc-${sc.`package`}-${sc.id}", (sc.shortLabel ?: sc.longLabel ?: "").toString(), appName(sc), { ShortcutMark(sc, ink) }) {
            tryOpen(ctx, "Shortcut isn't available") { ctx.getSystemService(LauncherApps::class.java).startShortcut(sc, null, null) } } })
    val pages = Search.settings(q)
    if (pages.isNotEmpty()) group("Settings", pages.map { (label, action) ->
        Hit("setting-$label", Words.of(ctx, label), null, { SettingsMark(ink) }) { runCatching { ctx.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); Search.opened = true } } })
    if (people.isNotEmpty()) group("Contacts", people.map { (name, uri, number) ->
        Hit("contact-$name", name, null, { Text(name.trim().take(1).uppercase(), color = ink, fontFamily = look.world.display, fontSize = 18.sp.base) },
            if (number == null) emptyList() else listOf(Tail("call-$name", Words.of(ctx, "Call %1\$s").format(name), { Handset(ink) }) { Search.call(ctx, number) }, Tail("message-$name", Words.of(ctx, "Message %1\$s").format(name), { Bubble(ink) }) { Search.message(ctx, number) })) {
            ctx.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); Search.opened = true } })
    else if (!Search.canReadContacts(ctx)) group(null, listOf(Hit("ask-contacts", Words.of(ctx, "Search your contacts too"), Words.of(ctx, "crema reads them on the phone only"), { Person(ink) }, act = askContacts)))
    if (events.isNotEmpty()) group("Calendar", events.mapIndexed { i, (title, at, open) ->
        Hit("event-$i", title, at, { CalendarMark(ink) }) { tryOpen(ctx, "No calendar app") { ctx.startActivity(open) } } })
    // files by name, a picture or film with its thumbnail (the laptop's Taste spoon, as a phone can); without All files access, a row to allow it
    // a tap opens it as before; the spoon at the row's end tastes it first (Taste.kt)
    if (files.isNotEmpty()) group("Files", files.mapIndexed { i, f -> Hit("file-$i", f.name, f.where.ifEmpty { null }, { FileMark(ink, f) },
        tail = if (taste == null) emptyList() else listOf(Tail("file-$i-taste", "Taste spoon", { SpoonMark(ink) }) { taste(f) })) { Search.open(ctx, f) } })
    else if (q.trim().length >= 2 && !CleanUp.allowed()) group(null, listOf(Hit("ask-files", Words.of(ctx, "Search your files too"), Words.of(ctx, "With All files access, as Clean up uses; on the phone only"), { FileMark(ink, null) }) { CleanUp.ask(ctx) }))
    group("Web", listOfNotNull(Hit("web", Words.of(ctx, "Search the web for “%1\$s”").format(q.trim()), null, { if (look.world.house) HouseGlyph("travel_explore", ink, 22.dp) else Globe(ink) }) { Search.web(ctx, q.trim()) },
        store?.let { pkg -> Hit("store", Words.of(ctx, "Search apps for “%1\$s”").format(q.trim()), Words.of(ctx, "In the app store"), { SettingsMark(ink, pkg) }) { Search.storeSearch(ctx, q.trim(), pkg) } }) +
        // DuckDuckGo's suggestions, last: they come late and move nothing above them
        web.mapIndexed { i, s -> Hit("web-suggest-$i", s, null, { Globe(ink) }) { Search.web(ctx, s) } })
}

// the Settings app's own glyph (glyphOf), or another app's (the store), in the look's ink; a person or globe drawn in the same ink for the rest
@Composable
private fun SettingsMark(ink: Color, pkg: String = "com.android.settings") {
    val ctx = LocalContext.current
    val app = remember(pkg) { ctx.getSystemService(LauncherApps::class.java).getActivityList(pkg, Process.myUserHandle()).firstOrNull() }
    val g = app?.let { glyph(it) }
    if (g != null) Image(g, null, Modifier.size(22.dp), colorFilter = ColorFilter.tint(ink)) else Globe(ink)
}

// a shortcut's own icon as the look's ink (Shortcuts.glyph), else the globe
@Composable
private fun ShortcutMark(sc: android.content.pm.ShortcutInfo, ink: Color) {
    val ctx = LocalContext.current
    val g = remember(sc.`package`, sc.id) { runCatching { Shortcuts.glyph(ctx, sc) }.getOrNull() }
    if (g != null) Image(g, null, Modifier.size(22.dp), colorFilter = ColorFilter.tint(ink)) else Globe(ink)
}

// a handset and a speech bubble, in the look's ink, for a contact's Call and Message
@Composable
private fun Handset(ink: Color) = Canvas(Modifier.size(20.dp)) {
    // the receiver, Material's "call" outline (Apache 2.0) on its 24-unit grid; a drawn arc of our own read as a C (shots 2026-12-23)
    scale(size.width / 24f, androidx.compose.ui.geometry.Offset.Zero) { drawPath(handset, ink) }
}
private val handset by lazy { androidx.compose.ui.graphics.vector.PathParser().parsePathString(
    "M6.62,10.79c1.44,2.83 3.76,5.14 6.59,6.59l2.2,-2.2c0.27,-0.27 0.67,-0.36 1.02,-0.24 1.12,0.37 2.33,0.57 3.57,0.57 0.55,0 1,0.45 1,1V20c0,0.55 -0.45,1 -1,1 -9.39,0 -17,-7.61 -17,-17 0,-0.55 0.45,-1 1,-1h3.5c0.55,0 1,0.45 1,1 0,1.25 0.2,2.45 0.57,3.57 0.11,0.35 0.03,0.74 -0.25,1.02l-2.2,2.2z").toPath() }
@Composable
private fun Bubble(ink: Color) = Canvas(Modifier.size(20.dp)) {
    val w = size.width; val st = Stroke(1.6.dp.toPx())
    drawRoundRect(ink, Offset(w * 0.08f, w * 0.12f), Size(w * 0.84f, w * 0.6f), androidx.compose.ui.geometry.CornerRadius(w * 0.18f), style = st)
    drawLine(ink, Offset(w * 0.3f, w * 0.72f), Offset(w * 0.22f, w * 0.92f), st.width)
}

// a microphone and a lens, in the look's ink, for the search field's Voice and Lens buttons
@Composable
fun MicMark(ink: Color) = Canvas(Modifier.size(20.dp)) {
    val w = size.width; val st = Stroke(1.6.dp.toPx(), cap = androidx.compose.ui.graphics.StrokeCap.Round)
    drawRoundRect(ink, Offset(w * 0.36f, w * 0.05f), Size(w * 0.28f, w * 0.5f), androidx.compose.ui.geometry.CornerRadius(w * 0.14f))
    drawArc(ink, 0f, 180f, false, Offset(w * 0.22f, w * 0.22f), Size(w * 0.56f, w * 0.5f), style = st)
    drawLine(ink, Offset(w / 2, w * 0.72f), Offset(w / 2, w * 0.92f), st.width, cap = androidx.compose.ui.graphics.StrokeCap.Round)
}
@Composable
fun LensMark(ink: Color) = Canvas(Modifier.size(20.dp)) {
    val w = size.width; val st = Stroke(1.6.dp.toPx())
    drawRoundRect(ink, Offset(w * 0.08f, w * 0.08f), Size(w * 0.84f, w * 0.84f), androidx.compose.ui.geometry.CornerRadius(w * 0.26f), style = st)
    drawCircle(ink, w * 0.17f, center, style = st)
    drawCircle(ink, w * 0.06f, Offset(w * 0.72f, w * 0.72f))
}

// a file: a picture's or film's own thumbnail where the phone makes one, else a page with its corner turned, in the look's ink
@Composable
private fun FileMark(ink: Color, f: Search.Found?) {
    val ctx = LocalContext.current
    val thumb by androidx.compose.runtime.produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, f?.uri) {
        if (f != null && (f.mime.startsWith("image/") || f.mime.startsWith("video/")))
            value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { runCatching { ctx.contentResolver.loadThumbnail(f.uri, android.util.Size(96, 96), null).asImageBitmap() }.getOrNull() }
    }
    val t = thumb
    if (t != null) Image(t, null, Modifier.size(30.dp).clip(RoundedCornerShape(6.dp)), contentScale = androidx.compose.ui.layout.ContentScale.Crop)
    else Canvas(Modifier.size(22.dp)) {
        val w = size.width; val st = Stroke(1.6.dp.toPx())
        val page = androidx.compose.ui.graphics.Path().apply { moveTo(w * 0.2f, w * 0.08f); lineTo(w * 0.6f, w * 0.08f); lineTo(w * 0.8f, w * 0.28f); lineTo(w * 0.8f, w * 0.92f); lineTo(w * 0.2f, w * 0.92f); close() }
        drawPath(page, ink, style = st)
        drawLine(ink, Offset(w * 0.6f, w * 0.08f), Offset(w * 0.6f, w * 0.28f), st.width); drawLine(ink, Offset(w * 0.6f, w * 0.28f), Offset(w * 0.8f, w * 0.28f), st.width)
    }
}

// a calendar page, in the look's ink, for the search's events
@Composable
private fun CalendarMark(ink: Color) = Canvas(Modifier.size(22.dp)) {
    val w = size.width; val st = Stroke(1.6.dp.toPx())
    drawRoundRect(ink, Offset(w * 0.12f, w * 0.18f), Size(w * 0.76f, w * 0.7f), androidx.compose.ui.geometry.CornerRadius(w * 0.1f), style = st)
    drawLine(ink, Offset(w * 0.12f, w * 0.38f), Offset(w * 0.88f, w * 0.38f), st.width)
    for (x in listOf(0.32f, 0.68f)) drawLine(ink, Offset(w * x, w * 0.08f), Offset(w * x, w * 0.26f), st.width)
}

@Composable
private fun Equals(ink: Color) = Canvas(Modifier.size(22.dp)) {
    val w = size.width
    for (y in listOf(0.36f, 0.64f)) drawLine(ink, Offset(w * 0.18f, w * y), Offset(w * 0.82f, w * y), 2.dp.toPx())
}

@Composable
private fun Person(ink: Color) = Canvas(Modifier.size(22.dp)) {
    val w = size.width
    drawCircle(ink, w * 0.2f, Offset(w / 2, w * 0.3f))
    drawArc(ink, 180f, 180f, true, Offset(w * 0.14f, w * 0.6f), Size(w * 0.72f, w * 0.72f))
}

@Composable
private fun Globe(ink: Color) = Canvas(Modifier.size(22.dp)) {
    val w = size.width; val st = Stroke(1.6.dp.toPx())
    drawCircle(ink, w * 0.45f, center, style = st)
    drawOval(ink, Offset(w * 0.3f, w * 0.05f), Size(w * 0.4f, w * 0.9f), style = st)
    drawLine(ink, Offset(w * 0.05f, w / 2), Offset(w * 0.95f, w / 2), st.width)
}
