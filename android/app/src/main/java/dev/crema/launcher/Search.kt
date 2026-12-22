package dev.crema.launcher

import android.content.Context
import android.content.Intent
import android.provider.ContactsContract
import android.provider.Settings
import androidx.compose.foundation.background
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// The drawer's search beyond apps, as the Pixel Launcher's: the phone's contacts (once the user lets crema read them),
// the Settings pages a word names, and the web. Everything stays on the phone except a web search the user starts.
object Search {
    // the Settings pages people look for, with the words they look for them by
    private val pages = listOf(
        Triple("Wi-Fi", "wifi wlan internet network", Settings.ACTION_WIFI_SETTINGS),
        Triple("Bluetooth", "bluetooth headphones pair", Settings.ACTION_BLUETOOTH_SETTINGS),
        Triple("Mobile network", "mobile data sim roaming", Settings.ACTION_NETWORK_OPERATOR_SETTINGS),
        Triple("Display", "display brightness dark theme screen", Settings.ACTION_DISPLAY_SETTINGS),
        Triple("Sound & vibration", "sound volume ringtone vibration", Settings.ACTION_SOUND_SETTINGS),
        Triple("Notifications", "notifications alerts", Settings.ACTION_NOTIFICATION_ASSISTANT_SETTINGS),
        Triple("Battery", "battery power saver", Intent.ACTION_POWER_USAGE_SUMMARY),
        Triple("Apps", "apps applications default", Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS),
        Triple("Storage", "storage space files", Settings.ACTION_INTERNAL_STORAGE_SETTINGS),
        Triple("Location", "location gps", Settings.ACTION_LOCATION_SOURCE_SETTINGS),
        Triple("Security & privacy", "security privacy lock password fingerprint", Settings.ACTION_SECURITY_SETTINGS),
        Triple("Accessibility", "accessibility talkback font size", Settings.ACTION_ACCESSIBILITY_SETTINGS),
        Triple("Date & time", "date time clock zone", Settings.ACTION_DATE_SETTINGS),
        Triple("Languages", "language keyboard input", Settings.ACTION_LOCALE_SETTINGS),
        Triple("Wallpaper & style", "wallpaper style colours colors theme", Intent.ACTION_SET_WALLPAPER),
        Triple("Hotspot & tethering", "hotspot tethering share", "android.settings.TETHER_SETTINGS"),
        Triple("NFC", "nfc tap pay", Settings.ACTION_NFC_SETTINGS),
        Triple("About phone", "about phone android version", Settings.ACTION_DEVICE_INFO_SETTINGS),
    )
    fun settings(q: String): List<Pair<String, String>> {
        val s = q.trim().lowercase()
        if (s.length < 2) return emptyList()
        return pages.filter { (label, words, _) -> label.lowercase().startsWith(s) || words.split(' ').any { it.startsWith(s) } }.map { it.first to it.third }.take(4)
    }

    fun canReadContacts(ctx: Context) = ctx.checkSelfPermission(android.Manifest.permission.READ_CONTACTS) == android.content.pm.PackageManager.PERMISSION_GRANTED
    // up to five people whose name matches, with what opens their card
    fun contacts(ctx: Context, q: String): List<Pair<String, android.net.Uri>> {
        if (q.isBlank() || !canReadContacts(ctx)) return emptyList()
        val uri = android.net.Uri.withAppendedPath(ContactsContract.Contacts.CONTENT_FILTER_URI, android.net.Uri.encode(q.trim()))
        return ctx.contentResolver.query(uri, arrayOf(ContactsContract.Contacts._ID, ContactsContract.Contacts.LOOKUP_KEY, ContactsContract.Contacts.DISPLAY_NAME_PRIMARY), null, null, null)?.use { c ->
            buildList { while (c.moveToNext() && size < 5) add(c.getString(2) to ContactsContract.Contacts.getLookupUri(c.getLong(0), c.getString(1))) }
        }.orEmpty()
    }

    fun web(ctx: Context, q: String) = ctx.startActivity(Intent(Intent.ACTION_WEB_SEARCH).putExtra(android.app.SearchManager.QUERY, q).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
}

// the sections under the apps in the drawer while a query is typed, full width, in the look's surfaces
fun LazyGridScope.searchResults(ctx: Context, q: String, people: List<Pair<String, android.net.Uri>>, look: Look, p: Palette,
                                radius: androidx.compose.ui.unit.Dp, askContacts: () -> Unit) {
    if (q.isBlank()) return
    val shape = RoundedCornerShape(radius)
    // a group is one rounded container, its rows split by hairlines, as in Home settings; one grid item, so the
    // drawer's row spacing stays outside it
    class Hit(val tag: String, val label: String, val sub: String?, val act: () -> Unit)
    fun group(name: String?, hits: List<Hit>) = item(span = { GridItemSpan(maxLineSpan) }) {
        Column {
            if (name != null) Text(name, color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 16.dp, bottom = 8.dp))
            Column(Modifier.fillMaxWidth().clip(shape).background(p.raised)) {
                hits.forEachIndexed { i, h ->
                    Column(Modifier.fillMaxWidth().testTag(h.tag).clickable(onClick = h.act).padding(horizontal = 16.dp, vertical = 12.dp)) {
                        Text(h.label, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        if (h.sub != null) Text(h.sub, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    }
                    if (i < hits.lastIndex) Box(Modifier.padding(start = 16.dp).fillMaxWidth().height(1.dp).background(p.inkFaint.copy(alpha = 0.25f)))
                }
            }
        }
    }
    if (people.isNotEmpty()) group("Contacts", people.map { (name, uri) ->
        Hit("contact-$name", name, null) { ctx.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } })
    else if (!Search.canReadContacts(ctx)) group(null, listOf(Hit("ask-contacts", "Search your contacts too", "crema reads them on the phone only", askContacts)))
    val pages = Search.settings(q)
    if (pages.isNotEmpty()) group("Settings", pages.map { (label, action) ->
        Hit("setting-$label", label, null) { runCatching { ctx.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } } })
    group("Web", listOf(Hit("web", "Search the web for “${q.trim()}”", null) { Search.web(ctx, q.trim()) }))
}
