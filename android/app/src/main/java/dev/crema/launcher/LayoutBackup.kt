package dev.crema.launcher

import android.app.Activity
import android.content.Context
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

// A layout file, read as the untrusted input it is: only the keys a layout is, each of the right shape and within
// bounds. No Android here, so the JVM tests check it as it is.
internal object LayoutFile {
    const val VERSION = 1
    const val MAX_CHARS = 512 * 1024 // a real layout is a few KB
    private const val MAX_ENTRY = 2048 // one app, shortcut or folder entry (a folder holds its apps' keys)
    private val widget = Regex("\\d{1,9}@\\d{1,3}:\\d{1,2}:\\d{1,2}") // Widgets.Spec.entry
    private val widgetCell = Regex("\\d{1,9}@\\d{1,2}:\\d{1,2}") // Widgets.Spec.cellEntry
    private val widgetStack = Regex("\\d{1,9}(\\|\\d{1,9}){1,31}") // a stack's ids in order (Widgets.stacks)
    private val lookId = Regex("[a-z0-9]{0,40}")

    // what was valid, by pref key, and the keys that were there but wrong (said to the user, never applied)
    class Parsed(val values: Map<String, Any>, val skipped: List<String>)

    private fun entry(v: Any?) = (v as? String)?.takeIf { it.isNotEmpty() && it.length <= MAX_ENTRY && '\n' !in it } // pins and the dock are stored one per line
    private fun list(v: Any?, max: Int, item: (Any?) -> String? = ::entry): List<String>? {
        val a = v as? JSONArray ?: return null
        if (a.length() > max) return null
        return (0 until a.length()).map { item(a.opt(it)) ?: return null }
    }

    fun parse(text: String): Parsed {
        require(text.length <= MAX_CHARS) { "That file is too large to be a crema layout" }
        val o = try { JSONObject(text) } catch (_: org.json.JSONException) { throw IllegalArgumentException("That file isn't a crema layout") }
        require(o.opt("app") == "crema") { "That file isn't a crema layout" }
        require(o.opt("version") == VERSION) { "That layout is from a newer crema" }
        val checks = mapOf<String, (Any?) -> Any?>(
            "pins" to { list(it, 64) },
            "dock" to { list(it, 10) },
            "blends" to { list(it, HomePrefs.SHELF) }, // the drawer's shelf
            "pages" to { v -> (v as? JSONArray)?.takeIf { it.length() in 1..50 }?.let { a -> (0 until a.length()).map { list(a.opt(it), 30) ?: return@let null } } },
            "widgets" to { list(it, 64) { w -> (w as? String)?.takeIf { widget.matches(it) } } },
            "widgetCells" to { list(it, 64) { w -> (w as? String)?.takeIf { widgetCell.matches(it) } } }, // where on its page each sits
            "widgetStacks" to { list(it, 64) { w -> (w as? String)?.takeIf { widgetStack.matches(it) } } },
            "columns" to { (it as? Int)?.takeIf { c -> c in 2..5 } },
            "hidden" to { list(it, 1000)?.toSet() },
            "unsuggested" to { list(it, 1000)?.toSet() }, // packages left out of the drawer's suggested row
            "dockIdeas" to { it as? Boolean }, // suggested apps in the dock's free places
            "weatherGlass" to { it as? Boolean }, // the control centre's weather glass
            "look" to { (it as? String)?.takeIf { l -> lookId.matches(l) } },
            "starLooks" to { list(it, 200) { s -> (s as? String)?.takeIf { l -> lookId.matches(l) } }?.toSet() }, // the looks picker's stars
        )
        val values = LinkedHashMap<String, Any>()
        val skipped = ArrayList<String>()
        for ((k, check) in checks) if (o.has(k)) { // unknown keys: never read
            val v = check(o.opt(k))
            if (v != null) values[k] = v else skipped.add(k)
        }
        return Parsed(values, skipped)
    }

    // the user's words for what a restore brought back
    private val names = mapOf("pins" to "page 1", "pages" to "app pages", "dock" to "dock", "widgets" to "widgets",
        "widgetCells" to "widget places", "widgetStacks" to "widget stacks", "columns" to "grid", "hidden" to "hidden apps", "unsuggested" to "apps left out of suggestions", "blends" to "drawer shelf",
        "dockIdeas" to "suggested apps in the dock", "weatherGlass" to "weather glass", "look" to "look", "starLooks" to "favourite looks")
    // lost: the file's widgets that couldn't come back (their ids belong to another phone or an earlier install).
    // say: the phone's language (Words), else English
    fun said(p: Parsed, lost: Int = 0, say: (String) -> String = { it }): String {
        val back = p.values.keys.filter { it != "widgetCells" && it != "widgetStacks" && (it != "widgets" || lost < (p.values["widgets"] as? List<*>)?.size ?: 0) } // places are part of the widgets
        fun list(keys: List<String>) = keys.joinToString(", ") { say(names[it]!!) }
        return (if (p.values.isEmpty()) say("Nothing to restore in that file") else if (back.isEmpty()) say("Nothing could be restored") else say("Restored %1\$s").format(list(back))) +
            (if (p.skipped.isEmpty()) "" else say("; left out, not valid: %1\$s").format(list(p.skipped))) +
            (if (lost == 0) "" else say(if (lost == 1) "; %1\$d widget couldn't come back" else "; %1\$d widgets couldn't come back").format(lost))
    }
}

// Back up, restore and reset home's layout (Home settings). The file goes where the user picks, through the system's
// document picker: no storage permission. Across a reinstall Android's own Auto Backup keeps the "crema" prefs
// (res/xml/crema_backup_rules.xml).
object LayoutBackup {
    private const val NAME = "crema"
    private val layoutKeys = listOf("pins", "pages", "dock", "widgets", "widgetCells", "widgetStacks", "columns", "hidden", "unsuggested", "blends", "dockIdeas", "weatherGlass")
    // the last result, by row: kept outside the sheet, since a restore relaunches home under it
    internal val said = mutableStateOf<Pair<Int, String>?>(null)

    fun write(ctx: Context): String {
        val p = ctx.getSharedPreferences(NAME, Context.MODE_PRIVATE)
        val o = JSONObject().put("app", "crema").put("version", LayoutFile.VERSION)
        fun lines(k: String, sep: String) = p.getString(k, null)?.let { s -> JSONArray(s.split(sep).filter { it.isNotEmpty() }) }
        lines("pins", "\n")?.let { o.put("pins", it) }
        lines("dock", "\n")?.let { o.put("dock", it) }
        lines("blends", "\n")?.let { o.put("blends", it) }
        p.getString("pages", null)?.let { runCatching { o.put("pages", JSONArray(it)) } }
        lines("widgets", ",")?.let { o.put("widgets", it) }
        lines("widgetCells", ",")?.let { o.put("widgetCells", it) }
        lines("widgetStacks", ",")?.let { o.put("widgetStacks", it) }
        if (p.contains("columns")) o.put("columns", p.getInt("columns", 4))
        p.getStringSet("hidden", null)?.let { o.put("hidden", JSONArray(it.sorted())) }
        p.getStringSet("unsuggested", null)?.let { o.put("unsuggested", JSONArray(it.sorted())) }
        for (k in listOf("dockIdeas", "weatherGlass")) if (p.contains(k)) o.put(k, p.getBoolean(k, false))
        p.getString("look", null)?.let { o.put("look", it) }
        p.getStringSet("starLooks", null)?.let { o.put("starLooks", JSONArray(it.sorted())) }
        return o.toString(2)
    }

    // read at most a byte past the limit, so a huge file is turned away without being held
    fun read(ctx: Context, uri: Uri): String = ctx.contentResolver.openInputStream(uri)!!.use { s ->
        val b = s.readNBytes(LayoutFile.MAX_CHARS * 4 + 1) // UTF-8: up to 4 bytes a char
        require(b.size <= LayoutFile.MAX_CHARS * 4) { "That file is too large to be a crema layout" }
        String(b, Charsets.UTF_8)
    }

    // the layout as the file had it; apps not installed keep their places as away entries, as home already keeps them.
    // Widgets come back only where their id is still crema's (ids don't survive another phone or a reinstall); when
    // none can, the widgets on home now stay. Returns how many of the file's widgets couldn't come back
    internal fun apply(ctx: Context, parsed: LayoutFile.Parsed): Int {
        var lost = 0
        val v = parsed.values
        val e = ctx.getSharedPreferences(NAME, Context.MODE_PRIVATE).edit()
        (v["pins"] as? List<*>)?.let { e.putString("pins", it.joinToString("\n")) }
        (v["dock"] as? List<*>)?.let { e.putString("dock", it.joinToString("\n")) }
        (v["blends"] as? List<*>)?.let { e.putString("blends", it.joinToString("\n")) }
        (v["pages"] as? List<*>)?.let { pages -> e.putString("pages", JSONArray(pages.map { JSONArray(it as List<*>) }).toString()) }
        (v["columns"] as? Int)?.let { e.putInt("columns", it) }
        @Suppress("UNCHECKED_CAST") (v["hidden"] as? Set<String>)?.let { e.putStringSet("hidden", it) }
        @Suppress("UNCHECKED_CAST") (v["unsuggested"] as? Set<String>)?.let { e.putStringSet("unsuggested", it) }
        for (k in listOf("dockIdeas", "weatherGlass")) (v[k] as? Boolean)?.let { e.putBoolean(k, it) }
        (v["look"] as? String)?.takeIf { !Looks.locked(Sync.looks(ctx), it) }?.let { e.putString("look", it) }
        @Suppress("UNCHECKED_CAST") (v["starLooks"] as? Set<String>)?.let { e.putStringSet("starLooks", it) }
        (v["widgets"] as? List<*>)?.let { w ->
            Widgets.init(ctx)
            val ours = Widgets.host.appWidgetIds.toSet()
            val listed = w.mapNotNull { Widgets.Spec.of(it as String) }
            val kept = listed.filter { it.id in ours }
            lost = listed.size - kept.size
            if (kept.isNotEmpty() || listed.isEmpty()) {
                // the file's stacks whose widgets are all still crema's, each on one kept widget
                val ids = kept.map { it.id }.toSet()
                val stacks = (v["widgetStacks"] as? List<*>)?.map { (it as String).split("|").map(String::toInt) }
                    ?.filter { g -> g.all { it in ours } && g.count { it in ids } == 1 }.orEmpty()
                val keep = ids + stacks.flatten()
                // the widgets on home now that the file doesn't place: let go, not left bound to nothing
                Widgets.ids(ctx).filter { it !in keep }.forEach { Widgets.host.deleteAppWidgetId(it) }
                e.putString("widgets", kept.joinToString(",") { it.entry() })
                e.putString("widgetStacks", stacks.joinToString(",") { it.joinToString("|") })
                // their places as the file had them; a file from before places has none: they settle into the top rows
                val cells = (v["widgetCells"] as? List<*>)?.map { it as String }?.filter { c -> c.substringBefore("@").toIntOrNull() in ids }
                if (cells != null) e.putString("widgetCells", cells.joinToString(",")) else e.remove("widgetCells")
            }
        }
        e.commit() // before home relaunches and reads them
        appPagesState.value = null // home's pages live outside the activity: read again from prefs
        return lost
    }

    // a fresh install's layout: page 1 bare, the dock and app pages made again from the apps, no widgets, a 4-wide grid,
    // nothing hidden. The look stays: it is the café, not the layout
    fun reset(ctx: Context) {
        Widgets.init(ctx)
        Widgets.ids(ctx).forEach { Widgets.host.deleteAppWidgetId(it) }
        val e = ctx.getSharedPreferences(NAME, Context.MODE_PRIVATE).edit()
        layoutKeys.forEach { e.remove(it) }
        e.commit()
        appPagesState.value = null
    }
}

// Home settings' three layout rows, drawn by the sheet's own row (Settings.kt passes it in) so they match the rest
@Composable
fun LayoutBackupRows(look: Look, p: Palette, row: @Composable (label: String, sub: String, tag: String, i: Int, onClick: () -> Unit) -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var confirm by remember { mutableStateOf(false) }
    val said = LayoutBackup.said.value
    val save = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) scope.launch {
            LayoutBackup.said.value = 0 to try {
                withContext(Dispatchers.IO) { ctx.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(LayoutBackup.write(ctx).toByteArray()) } }
                "Saved"
            } catch (e: Exception) { android.util.Log.w("crema", "layout backup", e); "Couldn't save to that file" }
        }
    }
    val open = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) scope.launch {
            val parsed = try { withContext(Dispatchers.IO) { LayoutFile.parse(LayoutBackup.read(ctx, uri)) } }
                catch (e: IllegalArgumentException) { LayoutBackup.said.value = 1 to (e.message ?: "That file isn't a crema layout"); return@launch }
                catch (e: Exception) { android.util.Log.w("crema", "layout restore", e); LayoutBackup.said.value = 1 to "Couldn't read that file"; return@launch }
            if (parsed.values.isEmpty()) { LayoutBackup.said.value = 1 to LayoutFile.said(parsed) { Words.of(ctx, it) }; return@launch }
            LayoutBackup.said.value = 1 to LayoutFile.said(parsed, LayoutBackup.apply(ctx, parsed)) { Words.of(ctx, it) }
            (ctx as Activity).recreate() // every layout state is read again; the settings sheet stays open
        }
    }
    fun sub(i: Int, plain: String) = said?.takeIf { it.first == i }?.second ?: plain
    row("Back up layout", sub(0, "Save home's layout to a file"), "layout-backup", 0) {
        save.launch("crema-layout-${java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.ROOT).format(java.util.Date())}.json")
    }
    row("Restore layout", sub(1, "From a saved file"), "layout-restore", 1) { open.launch(arrayOf("application/json", "text/plain", "application/octet-stream")) }
    row("Reset layout", sub(2, "Back to how home began"), "layout-reset", 2) { confirm = true }
    if (confirm) AlertDialog(
        onDismissRequest = { confirm = false },
        containerColor = p.raised, titleContentColor = p.ink, textContentColor = p.inkSoft,
        shape = RoundedCornerShape((20 * look.world.round).dp),
        title = { LookText(look) { Text(Words.of("Reset home's layout?"), fontFamily = look.world.display, fontSize = 22.sp.base) } }, // a dialog starts over from the system's density
        text = { LookText(look) { Text(Words.of("Page 1, the dock, the app pages and widgets go back to how they were at first, and hidden apps show again. Your look and apps stay."), fontFamily = look.world.ui, fontSize = 15.sp) } },
        dismissButton = { TextButton({ confirm = false }) { LookText(look) { Text(Words.of("Cancel"), color = p.inkSoft, fontFamily = look.world.ui) } } },
        confirmButton = {
            TextButton({
                confirm = false
                LayoutBackup.reset(ctx)
                LayoutBackup.said.value = 2 to "Reset"
                (ctx as Activity).recreate()
            }, modifier = androidx.compose.ui.Modifier.testTag("layout-reset-confirm")) { LookText(look) { Text(Words.of("Reset"), color = p.accent, fontFamily = look.world.ui) } }
        },
    )
}
