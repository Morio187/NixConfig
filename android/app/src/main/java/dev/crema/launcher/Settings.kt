package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherActivityInfo
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.Box
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Home settings, as the Pixel Launcher keeps them under a long-press on home: the app grid's size, notification dots,
// rotation, the phone's colours, pairing with the laptop, and the apps hidden from the drawer. One sheet in the look's
// own surface and faces, like the looks picker; hidden apps open as a second list on the same sheet
object HomePrefs {
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun hidden(ctx: Context): Set<String> = prefs(ctx).getStringSet("hidden", emptySet())!!.toSet()
    fun hide(ctx: Context, key: String, on: Boolean) = prefs(ctx).edit().putStringSet("hidden", if (on) hidden(ctx) + key else hidden(ctx) - key).apply()
    fun rotates(ctx: Context) = prefs(ctx).getBoolean("rotate", false)
    // home stands upright unless rotation is allowed, as on the Pixel Launcher (off by default)
    // a swipe down on home: "shade" (the notifications, as the Pixel's default) or "search" (the drawer, its search ready)
    fun swipeDown(ctx: Context) = prefs(ctx).getString("swipeDown", "shade")!!
    fun orientation(ctx: Context) = if (rotates(ctx)) android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_USER else android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    // read at each lift, not kept: nothing on home is lifted while on; a hold still shows the menu
    fun locked(ctx: Context) = prefs(ctx).getBoolean("locked", false)
    // a new install joins the last app page unless turned off
    fun addsNew(ctx: Context) = prefs(ctx).getBoolean("addNew", true) // on, as the Pixel's and as crema always did
    // the drawer's keyboard comes as it rests open (on, as since 33daf311); off, a tap on the search brings it
    fun drawerKeyboard(ctx: Context) = prefs(ctx).getBoolean("drawerKeyboard", true)
    // the drawer's suggested row (needs usage access; without it, none), on as the Pixel's
    fun suggests(ctx: Context) = prefs(ctx).getBoolean("drawerSuggest", true)
    // the dock's free places hold suggested apps (needs usage access; without it, none), off by default: home stays as it was. Snapshot state, as sleeps
    private var dockIdeasState: androidx.compose.runtime.MutableState<Boolean>? = null
    fun dockIdeas(ctx: Context) = (dockIdeasState ?: mutableStateOf(prefs(ctx).getBoolean("dockIdeas", false)).also { dockIdeasState = it }).value
    fun dockIdeas(ctx: Context, on: Boolean) { dockIdeas(ctx); dockIdeasState!!.value = on; prefs(ctx).edit().putBoolean("dockIdeas", on).apply() }
    // apps the user asked never to be suggested (an app's menu in the row: "Don't suggest this app"), by package; the row
    // reads `unsuggestedTurn` so it drops one at once
    val unsuggestedTurn = androidx.compose.runtime.mutableIntStateOf(0)
    fun unsuggested(ctx: Context): Set<String> = prefs(ctx).getStringSet("unsuggested", emptySet())!!.toSet()
    fun unsuggest(ctx: Context, pkg: String) { prefs(ctx).edit().putStringSet("unsuggested", unsuggested(ctx) + pkg).commit(); unsuggestedTurn.intValue++ }
    // the laptop's house blends: up to five apps kept on a shelf above the drawer's list, in the order they were put there
    const val SHELF = 5
    val blendsTurn = androidx.compose.runtime.mutableIntStateOf(0)
    fun blends(ctx: Context): List<String> = prefs(ctx).getString("blends", null)?.split("\n")?.filter { it.isNotEmpty() } ?: emptyList()
    fun setBlends(ctx: Context, keys: List<String>) { prefs(ctx).edit().putString("blends", keys.joinToString("\n")).commit(); blendsTurn.intValue++ }
    // the drawer's own folders (DrawerFolders), one Folder.entry() a line; only on this phone, never on home or in the sync
    val drawerFoldersTurn = androidx.compose.runtime.mutableIntStateOf(0)
    fun drawerFolders(ctx: Context): List<Folder> = prefs(ctx).getString("drawerFolders", null)?.split("\n")?.mapNotNull { Folder.of(it) } ?: emptyList()
    fun setDrawerFolders(ctx: Context, l: List<Folder>) { prefs(ctx).edit().putString("drawerFolders", l.joinToString("\n") { it.entry() }).commit(); drawerFoldersTurn.intValue++ }
    fun suggestAllAgain(ctx: Context) { prefs(ctx).edit().remove("unsuggested").commit(); unsuggestedTurn.intValue++ }
    // double tap on home to sleep (Sleep.kt), off by default. Snapshot state: home's tap detector is keyed on it
    private var sleepState: androidx.compose.runtime.MutableState<Boolean>? = null
    fun sleeps(ctx: Context) = (sleepState ?: mutableStateOf(prefs(ctx).getBoolean("doubleTapSleep", false)).also { sleepState = it }).value
    fun sleep(ctx: Context, on: Boolean) { sleeps(ctx); sleepState!!.value = on; prefs(ctx).edit().putBoolean("doubleTapSleep", on).apply() }
    // the Pixel's search bar under the dock (HomeSearch.kt), off by default: home stays as it was. Snapshot state, as sleeps
    private var barState: androidx.compose.runtime.MutableState<Boolean>? = null
    fun searchBar(ctx: Context) = (barState ?: mutableStateOf(prefs(ctx).getBoolean("searchBar", false)).also { barState = it }).value
    fun searchBar(ctx: Context, on: Boolean) { searchBar(ctx); barState!!.value = on; prefs(ctx).edit().putBoolean("searchBar", on).apply() }
}

// how app tiles are drawn everywhere (Tile, TileLabel): size, plate shape, names on or off, one line or two. Snapshot
// state, so a change in settings redraws the tiles; the defaults draw them exactly as before
object IconPrefs {
    var scale by androidx.compose.runtime.mutableFloatStateOf(1f); private set
    var shape by mutableStateOf("look"); private set // "look" (the look's own corners), "circle", "rounded", "square"
    var labels by mutableStateOf(true); private set
    var lines by androidx.compose.runtime.mutableIntStateOf(1); private set // a long name: one line ending in "…" (the Pixel's), or two
    private var loaded = false
    fun of(ctx: Context): IconPrefs {
        if (!loaded) { loaded = true; val p = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
            scale = p.getFloat("iconScale", 1f); shape = p.getString("iconShape", "look")!!; labels = p.getBoolean("labels", true); lines = p.getInt("labelLines", 1) }
        return this
    }
    fun set(ctx: Context, scale: Float? = null, shape: String? = null, labels: Boolean? = null, lines: Int? = null) {
        of(ctx) // first: what is not changed keeps its saved value
        scale?.let { this.scale = it }; shape?.let { this.shape = it }; labels?.let { this.labels = it }; lines?.let { this.lines = it }
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putFloat("iconScale", this.scale).putString("iconShape", this.shape)
            .putBoolean("labels", this.labels).putInt("labelLines", this.lines).apply()
    }
    // the plate's corner for a plate of the given side; the look's own grows with the plate
    fun corner(look: Look, side: androidx.compose.ui.unit.Dp, shape: String = this.shape) = when (shape) {
        "circle" -> side / 2; "rounded" -> side * 0.3f; "square" -> side * 0.12f
        else -> (14 * look.world.round * scale).dp
    }
}

// an app page holds columns × 6; a new grid size flows every app (and gap) on through the pages in order, so none
// falls off a page that no longer has room. Empty pages go; there is always one
object Grid {
    const val ROWS = 6
    // a page added in Home settings holds only this mark until it has an app: never drawn, and an empty page that holds it stays
    const val ADDED = "+"
    fun reflow(pages: List<List<String>>, columns: Int): List<List<String>> =
        pages.flatten().filter { it != ADDED }.dropLastWhile { it == "~" }.chunked(columns * ROWS).ifEmpty { listOf(emptyList()) }
    // a page as kept: trailing gaps go, and the mark goes once something else is there
    fun trim(page: List<String>): List<String> = if (page == listOf(ADDED)) page else page.filter { it != ADDED }.dropLastWhile { it == "~" }
    // an entry let go at place `at` of an app page, counted as the page shows it (gaps count, an app that is away doesn't):
    // a gap there is filled, else it goes in before what is there, and a place past the end fills up with gaps to it. A
    // page past `cap` places gives up its first gap after the drop, else its nearest before it (the place a moved app
    // left: the apps between close up toward it and the app keeps the place it was let go at, as the Pixel's), else its
    // last entry goes to the front of the next page, and on: nothing is pushed out of sight
    fun drop(pages: List<List<String>>, page: Int, at: Int, k: String, cap: Int, shown: (String) -> Boolean): List<List<String>> =
        drop(pages, page, at, k, { cap }, shown)
    // cap by page: a page's widgets take some of its places (room)
    fun drop(pages: List<List<String>>, page: Int, at: Int, k: String, cap: (Int) -> Int, shown: (String) -> Boolean): List<List<String>> {
        val out = pages.map { it.toMutableList() }.toMutableList()
        while (out.size <= page) out.add(mutableListOf())
        val l = out[page]
        val places = l.indices.filter { l[it] == "~" || shown(l[it]) }
        val raw = places.getOrNull(at) ?: (l.size + at - places.size)
        while (l.size < raw) l.add("~")
        if (l.getOrNull(raw) == "~") l[raw] = k else l.add(raw, k)
        var p = page; var from = raw + 1
        while (out[p].count { it == "~" || shown(it) } > cap(p)) {
            val cur = out[p]
            val gap = (from until cur.size).firstOrNull { cur[it] == "~" }
            if (gap != null) { cur.removeAt(gap); break }
            val before = if (p == page) (raw - 1 downTo 0).firstOrNull { cur[it] == "~" } else null
            if (before != null) { cur.removeAt(before); cur.add(raw, cur.removeAt(raw - 1)); break }
            val e = cur.removeAt(cur.indexOfLast(shown))
            if (p + 1 == out.size) out.add(mutableListOf())
            out[p + 1].add(0, e); p++; from = 1
        }
        return out
    }

    // Widgets in cells. A page is columns × ROWS cells; its widgets cover blocks of them, and its entries fill the
    // others in reading order: entry k (gaps count, an app that is away doesn't) sits in the k-th uncovered cell, so a
    // page without widgets is placed exactly as before

    // the cells a page's placed widgets cover
    fun covered(columns: Int, specs: List<Widgets.Spec>): Set<Int> = specs.filter { it.x >= 0 && it.y >= 0 }.flatMap { s ->
        (s.y until minOf(s.y + s.h, ROWS)).flatMap { y -> (s.x until minOf(s.x + s.w, columns)).map { x -> y * columns + x } }
    }.toSet()
    fun free(columns: Int, specs: List<Widgets.Spec>): List<Int> = covered(columns, specs).let { c -> (0 until columns * ROWS).filter { it !in c } }
    // the top-left cell of a free w × h block: the first in reading order, or the one nearest `near` (ties: reading order)
    fun spot(columns: Int, taken: Set<Int>, w: Int, h: Int, near: Int? = null): Int? {
        if (w < 1 || h < 1 || w > columns || h > ROWS) return null
        val fits = (0..ROWS - h).flatMap { y -> (0..columns - w).map { x -> y * columns + x } }
            .filter { c -> (0 until h).all { dy -> (0 until w).all { dx -> c + dy * columns + dx !in taken } } }
        if (near == null) return fits.firstOrNull()
        fun d(c: Int) = (c % columns - near % columns).let { it * it } + (c / columns - near / columns).let { it * it }
        return fits.minWithOrNull(compareBy<Int>({ d(it) }, { it }))
    }
    // each page down to its room: its gaps go first (the last first), then its last apps to the front of the next page,
    // and on; nothing is lost, nothing comes twice, the order stays
    fun fit(pages: List<List<String>>, cap: (Int) -> Int, shown: (String) -> Boolean): List<List<String>> {
        val out = pages.map { it.toMutableList() }.toMutableList()
        var p = 0
        while (p < out.size) {
            val l = out[p]
            while (l.count { it == "~" || shown(it) } > cap(p)) {
                val gap = l.lastIndexOf("~")
                if (gap >= 0) { l.removeAt(gap); continue }
                val e = l.removeAt(l.indexOfLast(shown))
                if (p + 1 == out.size) out.add(mutableListOf())
                out[p + 1].add(0, e)
            }
            p++
        }
        return out
    }
    // a widget put on `page` with its top-left at cell `at` (moved in so it fits), or with no cell in the page's first
    // free block. The widgets it covers move to the nearest free block of that page, else to a later page; then every
    // page fits its room (Grid.fit). Drop, picker, resize and TalkBack all come here. Third: a widget went on to a later
    // page than it was put on, which home tells the user
    // a w × h block's top-left at cell `at`, moved in so all of it is on the page: the drop and its lit block both use this
    fun clampCell(columns: Int, at: Int, w: Int, h: Int): Int =
        (at / columns).coerceIn(0, ROWS - h.coerceIn(1, ROWS)) * columns + (at % columns).coerceIn(0, columns - w.coerceIn(1, columns))
    fun placeWidget(pages: List<List<String>>, specs: List<Widgets.Spec>, columns: Int, shown: (String) -> Boolean,
                    spec: Widgets.Spec, page: Int, at: Int?): Triple<List<List<String>>, List<Widgets.Spec>, Boolean> {
        val w = spec.w.coerceIn(1, columns); val h = spec.h.coerceIn(1, ROWS)
        val out = specs.filter { it.id != spec.id }.toMutableList()
        var pageCount = maxOf(pages.size, page + 1)
        var away = false
        fun onPage(p: Int) = out.filter { it.page == p && it.x >= 0 }
        // the first page from `from` on with a free w × h block (a new one at the end if none)
        fun later(from: Int, w: Int, h: Int): Pair<Int, Int> {
            var p = from
            while (true) { spot(columns, covered(columns, onPage(p)), w, h)?.let { return p to it }; p++; if (p >= pageCount) pageCount = p + 1 }
        }
        val (pg, cell) = if (at != null) page to clampCell(columns, at, w, h)
            else later(page, w, h).also { if (it.first != page) away = true }
        val placed = spec.copy(page = pg, w = w, h = h, x = cell % columns, y = cell / columns)
        val mine = covered(columns, listOf(placed))
        val pushed = onPage(pg).filter { covered(columns, listOf(it)).any { c -> c in mine } }
        out.removeAll(pushed)
        for (o0 in pushed) {
            val o = o0.copy(w = o0.w.coerceIn(1, columns), h = o0.h.coerceIn(1, ROWS)) // one kept wider than the page (columns just went down) still fits somewhere
            val s = spot(columns, covered(columns, onPage(pg) + placed), o.w, o.h, near = o.y * columns + o.x)
            val moved = if (s != null) o.copy(x = s % columns, y = s / columns)
                else { away = true; val (p2, s2) = later(pg + 1, o.w, o.h); o.copy(page = p2, x = s2 % columns, y = s2 / columns) }
            out.add(moved)
        }
        out.add(placed)
        val byId = out.associateBy { it.id }
        val ordered = specs.mapNotNull { byId[it.id] } + (if (specs.none { it.id == spec.id }) listOf(placed) else emptyList())
        val grown = pages + List(maxOf(0, pageCount - pages.size)) { emptyList() }
        val room = { p: Int -> columns * ROWS - covered(columns, ordered.filter { it.page == p }).size }
        return Triple(fit(grown, room, shown), ordered, away)
    }
    // an app carried over cell `at` of `page`: the widget covering it moves to the nearest free block that leaves `at`
    // free, the page's other widgets staying (same size, same page: its room and the apps' order stay). Null when no
    // widget covers `at`, or that one has no such block: the app is refused there, as on the Pixel
    fun makeRoom(specs: List<Widgets.Spec>, columns: Int, page: Int, at: Int): List<Widgets.Spec>? {
        val mine = specs.filter { it.page == page && it.x >= 0 && it.y >= 0 }
        val w = mine.firstOrNull { at in covered(columns, listOf(it)) } ?: return null
        val s = spot(columns, covered(columns, mine.filter { it.id != w.id }) + at, w.w.coerceIn(1, columns), w.h.coerceIn(1, ROWS), near = w.y * columns + w.x) ?: return null
        return specs.map { if (it.id == w.id) it.copy(x = s % columns, y = s / columns) else it }
    }
    // the app pages as saved ("pages": a JSON array of arrays of entries); null when there are none or they don't read
    fun saved(json: String?): List<List<String>>? = json?.let { j -> runCatching { org.json.JSONArray(j) }.getOrNull()?.let { a -> (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } } }
    // widgets without a valid place get one, once: each keeps its saved size (the provider's own only when it has
    // none, `size`; none known, e.g. its app updating: it stays as it is, unplaced, covering nothing). Placed in order,
    // in the first free block of its page, else of a later page, else of a new one; then every page fits its room.
    // Null when nothing needed placing
    fun settle(pages: List<List<String>>, specs: List<Widgets.Spec>, columns: Int, shown: (String) -> Boolean,
               size: (Widgets.Spec) -> Pair<Int, Int>?): Pair<List<List<String>>, List<Widgets.Spec>>? {
        val placed = ArrayList<Widgets.Spec>()
        val waiting = ArrayList<Widgets.Spec>()
        for (s in specs) {
            val ok = s.x >= 0 && s.y >= 0 && s.w >= 1 && s.h >= 1 && s.x + s.w <= columns && s.y + s.h <= ROWS &&
                covered(columns, placed.filter { it.page == s.page }).intersect(covered(columns, listOf(s))).isEmpty()
            if (ok) placed.add(s) else waiting.add(s)
        }
        val known = waiting.map { s -> s to (if (s.w >= 1 && s.h >= 1) minOf(s.w, columns) to minOf(s.h, ROWS) else size(s)) }
        if (known.none { it.second != null } && waiting.none { it.x >= 0 }) return null
        var pageCount = pages.size
        val out = ArrayList(placed)
        for ((s, wh) in known) {
            if (wh == null) { out.add(s.copy(x = -1, y = -1)); continue }
            val (w, h) = wh
            var page = s.page; var at: Int? = null
            while (at == null) {
                at = spot(columns, covered(columns, out.filter { it.page == page }), w, h)
                if (at == null) { page++; if (page >= pageCount) pageCount = page + 1 }
            }
            out.add(s.copy(page = page, w = w, h = h, x = at % columns, y = at / columns))
        }
        val grown = pages + List(maxOf(0, pageCount - pages.size)) { emptyList() }
        val room = { p: Int -> columns * ROWS - covered(columns, out.filter { it.page == p }).size }
        // the widgets in their old order: the list order is what Undo and the picker know
        val byId = out.associateBy { it.id }
        return fit(grown, room, shown) to specs.map { byId.getValue(it.id) }
    }
}

@Composable
fun HomeSettings(look: Look, dark: Boolean, all: List<LauncherActivityInfo>, key: (LauncherActivityInfo) -> String,
                 columns: Int, onColumns: (Int) -> Unit, hidden: Set<String>, onHidden: (Set<String>) -> Unit,
                 onRotate: () -> Unit, onPair: () -> Unit, pages: List<List<String>>, onPages: (List<List<String>>) -> Unit, onClean: () -> Unit = {}, syncFirst: Boolean = false) {
    val ctx = LocalContext.current
    val p = look.palette(dark)
    val feel = androidx.compose.ui.platform.LocalHapticFeedback.current
    val shape = RoundedCornerShape((12 * look.world.round).dp)
    val r = (20 * look.world.round).dp
    var hiddenList by remember { mutableStateOf(false) }
    var pagesList by remember { mutableStateOf(false) }
    var screenTimePage by remember { mutableStateOf(false) }
    var uninstallPage by remember { mutableStateOf(false) }
    var syncPage by remember { mutableStateOf(syncFirst) } // search's "sync" opens settings here
    var licencesPage by remember { mutableStateOf(false) }
    var licence by remember { mutableStateOf<Pair<String, String>?>(null) } // the part and its licence's asset, open over the list
    // Back from a page goes to Home settings, not out of them (home's own handler closes settings); from a licence, to the list
    androidx.activity.compose.BackHandler(hiddenList || pagesList || screenTimePage || uninstallPage || syncPage || licencesPage) {
        if (licence != null) licence = null else { hiddenList = false; pagesList = false; screenTimePage = false; uninstallPage = false; syncPage = false; licencesPage = false } }
    // each page opens at its top; the main list keeps its place for the way back
    val mainList = androidx.compose.foundation.lazy.rememberLazyListState()
    val pageList = remember(hiddenList, pagesList, screenTimePage, uninstallPage, syncPage, licencesPage, licence) { androidx.compose.foundation.lazy.LazyListState() }
    // the week's screen time, read off the main thread as settings open, as the page does, and back from the system's
    // usage access screen; null until read
    var resumed by remember { mutableStateOf(0) }
    androidx.lifecycle.compose.LifecycleEventEffect(androidx.lifecycle.Lifecycle.Event.ON_RESUME) { resumed++ }
    val week by androidx.compose.runtime.produceState<Map<java.time.LocalDate, Map<String, Long>>?>(null, screenTimePage, resumed) {
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { runCatching { ScreenTime.week(ctx) }.getOrDefault(emptyMap()) }
    }
    var deleting by remember { mutableStateOf<Int?>(null) } // the app page waiting on its delete's confirm
    // Uninstall apps: the ticked packages, then one system dialog at a time; what is still installed afterwards decides
    // what stays ticked (a cancelled one does), never the dialog's answer
    val ticked = remember { androidx.compose.runtime.mutableStateListOf<String>() }
    val queue = remember { androidx.compose.runtime.mutableStateListOf<String>() }
    var asking by remember { mutableStateOf<String?>(null) }
    fun installed(pkg: String) = runCatching { ctx.packageManager.getPackageInfo(pkg, 0); true }.getOrDefault(false)
    val deleter = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult()) {
        asking?.let { if (!installed(it)) ticked.remove(it) }; asking = null
    }
    androidx.compose.runtime.LaunchedEffect(queue.size, asking) {
        if (asking != null || queue.isEmpty()) return@LaunchedEffect
        val pkg = queue.removeAt(0); asking = pkg
        runCatching { deleter.launch(android.content.Intent(android.content.Intent.ACTION_DELETE, android.net.Uri.fromParts("package", pkg, null)).putExtra(android.content.Intent.EXTRA_RETURN_RESULT, true)) }
            .onFailure { android.util.Log.w("crema-uninstall", "the system's dialog didn't open for $pkg", it); asking = null }
    }
    // leaving the page forgets what was ticked: a page that deletes things never opens with apps already chosen
    androidx.compose.runtime.LaunchedEffect(uninstallPage) { if (!uninstallPage) { ticked.clear(); queue.clear() } }
    var bySize by remember { mutableStateOf(false) }
    // each app's install date, read off the main thread as the page opens; null until read, and no rows till then, so the
    // list never reorders under a finger
    val dates by androidx.compose.runtime.produceState<Map<String, Long>?>(null, uninstallPage, all) {
        if (!uninstallPage) { value = null; return@produceState }
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { all.map { it.componentName.packageName }.distinct().associateWith { DrawerSort.installTime(ctx, it) } }
    }
    // app sizes need usage access: read only once it is given, never asked for on opening the page
    val sizes by androidx.compose.runtime.produceState<Map<String, Long>?>(null, uninstallPage, resumed) {
        if (!uninstallPage || !DrawerSort.canUsage(ctx)) { value = null; return@produceState }
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            val stats = ctx.getSystemService(android.app.usage.StorageStatsManager::class.java)
            all.map { it.componentName.packageName }.distinct().associateWith { pkg ->
                runCatching { stats.queryStatsForPackage(android.os.storage.StorageManager.UUID_DEFAULT, pkg, android.os.Process.myUserHandle()).let { it.appBytes + it.dataBytes } }.getOrDefault(-1L)
            }
        }
    }
    val title = @Composable { s: String -> Text(Words.of(s), color = p.ink, fontFamily = look.world.display, fontSize = 26.sp.base, modifier = Modifier.padding(start = 6.dp, bottom = 4.dp)) }
    // a group's name over its container, as Android's settings head theirs
    val header = @Composable { s: String -> Text(Words.of(s), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 16.dp, top = 20.dp, bottom = 8.dp)) }
    // row i of a group of n: the group is one rounded container, its rows split by hairlines; nav rows end in a chevron
    @Composable fun row(label: String, sub: String? = null, tag: String = "", i: Int = 0, n: Int = 1, nav: Boolean = false,
                        onClick: (() -> Unit)? = null, lead: (@Composable () -> Unit)? = null,
                        checked: Boolean? = null, switchTag: String = "", onCheck: (Boolean) -> Unit = {}, end: @Composable () -> Unit = {}) {
        val seg = RoundedCornerShape(topStart = if (i == 0) r else 0.dp, topEnd = if (i == 0) r else 0.dp,
            bottomStart = if (i == n - 1) r else 0.dp, bottomEnd = if (i == n - 1) r else 0.dp)
        // a switch row switches from anywhere on it, as Android's settings do, and reads as one switch; a row that also opens
        // something (onClick) keeps its tap for that and its switch for itself
        val whole = when {
            checked != null && onClick == null -> Modifier.toggleable(checked, role = androidx.compose.ui.semantics.Role.Switch, onValueChange = onCheck)
            onClick != null -> Modifier.clickable(onClick = onClick)
            else -> Modifier
        }
        // one control, one name: a switch row without its own tag answers to its switch's
        Column(Modifier.fillMaxWidth().testTag(if (tag.isEmpty() && checked != null) switchTag else tag).clip(seg).background(p.raised).then(whole)) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                if (lead != null) { lead(); Spacer(Modifier.width(16.dp)) }
                // at a large font the row's own controls go under its words, which would otherwise wrap a letter a line
                val stack = LocalDensity.current.fontScale >= 1.5f
                Column(Modifier.weight(1f)) {
                    Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp) // a setting's name wraps, never ends in "…"
                    if (sub != null) Text(Words.of(sub), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    if (stack) Box(Modifier.padding(top = 8.dp)) { end() }
                }
                if (checked != null) Switch(checked, if (onClick == null) null else onCheck, colors = switchColors(p), modifier = if (tag.isEmpty()) Modifier else Modifier.testTag(switchTag))
                if (!stack) end()
                if (nav) Text("›", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 24.sp, modifier = Modifier.padding(start = 12.dp))
            }
            if (i < n - 1) Box(Modifier.padding(start = 16.dp).fillMaxWidth().height(1.dp).background(p.inkFaint.copy(alpha = 0.25f)))
        }
    }
    // a row's choices as chips, the picked one in the accent
    @Composable fun <T> chips(options: List<Pair<T, String>>, picked: T, tag: String, onPick: (T) -> Unit) =
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            for ((v, text) in options) Text(Words.of(text), color = if (v == picked) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 16.sp,
                modifier = Modifier.testTag("$tag-$v").background(if (v == picked) p.accent else p.sunken, shape).clickable { onPick(v) }.padding(horizontal = 14.dp, vertical = 8.dp))
        }
    // Android's Night Light page, asked for once: null on a phone whose settings have none
    val nightPage = remember { android.content.Intent(android.provider.Settings.ACTION_NIGHT_DISPLAY_SETTINGS).takeIf { it.resolveActivity(ctx.packageManager) != null } }
    // which page shows, read here once: read in the list's items, a flip would reach them before the list gets its state and
    // measure the main list against a short page, losing the user's place
    val showHidden = hiddenList; val showPages = pagesList; val showScreenTime = screenTimePage; val showUninstall = uninstallPage; val showSync = syncPage; val showLicences = licencesPage
    // the sync's state, read again whenever a sync is tried, the pairing changes or the doc is saved, and each half minute for "2 min ago"
    val now by androidx.compose.runtime.produceState(System.currentTimeMillis()) { while (true) { kotlinx.coroutines.delay(30_000); value = System.currentTimeMillis() } }
    val syncTurn = Sync.state.intValue + Sync.saved.intValue
    val paired = remember(syncTurn) { Sync.paired(ctx) }
    val synced = remember(syncTurn) { Sync.synced(ctx) }
    val failed = remember(syncTurn) { Sync.failed(ctx) }
    val dirty = remember(syncTurn) { Sync.waiting(ctx) }
    val laptop by androidx.compose.runtime.produceState<String?>(null, syncTurn) {
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            Sync.laptop(Sync.doc(ctx), ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).getString("device", null)) }
    }
    val texts = remember(SendText.turn.intValue) { SendText.received(ctx).reversed() }
    // unpairing asks twice: the first tap arms it for three seconds (CleanUp's, the laptop's Grounds page)
    var unpairArmed by remember { mutableStateOf(false) }
    val say = { en: String -> Words.of(ctx, en) } // the sync's lines, built from parts, in the phone's language
    androidx.compose.runtime.LaunchedEffect(unpairArmed) { if (unpairArmed) { kotlinx.coroutines.delay(3000); unpairArmed = false } }
    // pairing deletes the phone's copy (Sync.pair): with changes waiting, it asks twice too, as unpairing does
    var pairArmed by remember { mutableStateOf(false) }
    androidx.compose.runtime.LaunchedEffect(pairArmed) { if (pairArmed) { kotlinx.coroutines.delay(3000); pairArmed = false } }
    val pair: () -> Unit = { if (!dirty || pairArmed) { pairArmed = false; onPair() } else pairArmed = true }
    // the Licences page's list and the open licence's text, small assets read as the page opens
    val licenceParts = remember(showLicences) { if (!showLicences) emptyList() else openSourceParts(runCatching { ctx.assets.open("licences/fonts/index.tsv").bufferedReader().use { it.readText() } }.getOrDefault("")) }
    val licenceText = remember(licence) { licence?.let { l -> runCatching { ctx.assets.open(l.second).bufferedReader().use { it.readText() } }.getOrDefault("") } ?: "" }
    LazyColumn(state = if (showHidden || showPages || showScreenTime || showUninstall || showSync || showLicences) pageList else mainList, contentPadding = pageEnd(), modifier = Modifier.fillMaxSize().testTag("settings").background(p.surface).pageInsets().padding(start = 16.dp, top = 16.dp, end = 16.dp)) {
        if (showHidden) {
            val apps = all.filter { it.componentName.packageName != ctx.packageName } // crema can't hide itself
            item { row("‹  Home settings", onClick = { hiddenList = false }) }
            item { Spacer(Modifier.height(16.dp)); title("Hidden apps"); Text(Words.of("Hidden apps stay installed and keep working; they only leave the drawer and its search."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 16.dp)) }
            itemsIndexed(apps, key = { _, a -> key(a) }) { i, a ->
                val k = key(a)
                row(a.label.toString(), tag = "hide-$k", i = i, n = apps.size, onClick = { Haptics.toggle(feel, k !in hidden); onHidden(if (k in hidden) hidden - k else hidden + k) }, lead = {
                    // the app's glyph on the look's plate, as in the drawer
                    Box(Modifier.size(36.dp).background(p.sunken, RoundedCornerShape((10 * look.world.round).dp)), contentAlignment = Alignment.Center) {
                        glyph(a)?.let { Image(it, contentDescription = null, modifier = Modifier.size(22.dp), colorFilter = ColorFilter.tint(p.ink)) }
                    }
                }, checked = k in hidden, onCheck = { Haptics.toggle(feel, it); onHidden(if (it) hidden + k else hidden - k) })
            }
            return@LazyColumn
        }
        if (showUninstall) {
            // the user's own apps, one row a package: not crema, not the system's (an updated one would only lose its
            // update). Work apps go from their own menu: the system's dialog is surest there
            val me = android.os.Process.myUserHandle()
            val sys = android.content.pm.ApplicationInfo.FLAG_SYSTEM or android.content.pm.ApplicationInfo.FLAG_UPDATED_SYSTEM_APP
            val own = all.filter { it.user == me && it.componentName.packageName != ctx.packageName && it.applicationInfo.flags and sys == 0 }
                .distinctBy { it.componentName.packageName }
            val sz = sizes
            val dt = dates
            val list = if (dt == null) emptyList() else if (bySize && sz != null) own.sortedByDescending { sz[it.componentName.packageName] ?: 0L } else own.sortedByDescending { dt[it.componentName.packageName] ?: 0L }
            val n = list.count { it.componentName.packageName in ticked }
            item { row("‹  Home settings", onClick = { uninstallPage = false }) }
            item { Spacer(Modifier.height(16.dp)); title("Uninstall apps")
                Text(Words.of("Tick the apps to go; Android asks about each one in turn. Work apps: hold one and choose Uninstall."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 12.dp)) }
            item {
                Row(Modifier.fillMaxWidth().padding(bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (sz != null) chips(listOf(false to "Newest", true to "Largest"), bySize, "uninstall-sort") { bySize = it }
                    Spacer(Modifier.weight(1f))
                    Box(Modifier.testTag("uninstall-go").heightIn(min = 48.dp).background(if (n > 0) p.accent else p.sunken, shape)
                        .clickable(enabled = n > 0 && asking == null, role = androidx.compose.ui.semantics.Role.Button) { queue.clear(); queue.addAll(list.map { it.componentName.packageName }.filter { it in ticked }) }
                        .padding(horizontal = 18.dp), contentAlignment = Alignment.Center) {
                        Text(if (n == 0) Words.of("Uninstall") else Words.of(ctx, "Uninstall %1\$d", n), color = if (n > 0) p.accentInk else p.inkFaint, fontFamily = look.world.ui, fontSize = 16.sp)
                    }
                }
            }
            if (sz == null) item { row("App sizes", "Needs usage access: tap to allow, then each app shows its size", tag = "uninstall-sizes", nav = true, onClick = { DrawerSort.askUsage(ctx) }) ; Spacer(Modifier.height(12.dp)) }
            itemsIndexed(list, key = { _, a -> a.componentName.packageName }) { i, a ->
                val pkg = a.componentName.packageName
                val date = dt?.get(pkg)?.takeIf { it > 0 }?.let { java.time.format.DateTimeFormatter.ofPattern("d MMM yyyy").format(java.time.Instant.ofEpochMilli(it).atZone(java.time.ZoneId.systemDefault())) }
                val size = sz?.get(pkg)?.takeIf { it >= 0 }?.let { android.text.format.Formatter.formatShortFileSize(ctx, it) }
                row(a.label.toString(), listOfNotNull(date?.let { Words.of(ctx, "Installed %1\$s").format(it) }, size).joinToString(" · ").ifEmpty { null }, tag = "uninstall-$pkg", i = i, n = list.size,
                    onClick = { Haptics.toggle(feel, pkg !in ticked); if (pkg in ticked) ticked.remove(pkg) else ticked.add(pkg) }, lead = {
                    Box(Modifier.size(36.dp).background(p.sunken, RoundedCornerShape((10 * look.world.round).dp)), contentAlignment = Alignment.Center) {
                        glyph(a)?.let { Image(it, contentDescription = null, modifier = Modifier.size(22.dp), colorFilter = ColorFilter.tint(p.ink)) }
                    }
                }) {
                    androidx.compose.material3.Checkbox(pkg in ticked, { Haptics.toggle(feel, it); if (it) ticked.add(pkg) else ticked.remove(pkg) },
                        colors = androidx.compose.material3.CheckboxDefaults.colors(checkedColor = p.accent, uncheckedColor = p.inkSoft, checkmarkColor = p.accentInk))
                }
            }
            if (dt == null) item { Text(Words.of("Reading your apps…"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp)) }
            else if (list.isEmpty()) item { row("No apps of your own to uninstall", tag = "uninstall-none", i = 0, n = 1) }
            return@LazyColumn
        }
        if (showScreenTime) {
            // the laptop's page: today's total, the last seven days as cups, then today's apps that had it longest
            val today = java.time.LocalDate.now()
            val days = (6 downTo 0).map { today.minusDays(it.toLong()) }
            val w = week
            val totals = days.map { d -> w?.get(d)?.values?.sum() ?: 0L }
            val most = maxOf(3_600_000L, totals.max())
            item { row("‹  Home settings", onClick = { screenTimePage = false }) }
            item { Spacer(Modifier.height(16.dp)); title("Screen time")
                Text(Words.of("From Android's own usage record; crema keeps nothing and sends nothing."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 16.dp)) }
            if (w == null) return@LazyColumn // still reading: nothing that would say "none"
            item { Text(ScreenTime.span(totals.last()), color = p.ink, fontFamily = look.world.digits, fontSize = 40.sp.base, modifier = Modifier.padding(start = 6.dp).testTag("screen-time-today")) }
            item {
                Row(Modifier.fillMaxWidth().height(140.dp).padding(top = 16.dp, bottom = 8.dp), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.Bottom) {
                    for ((i, d) in days.withIndex()) Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clearAndSetSemantics {
                        contentDescription = "${d.dayOfWeek.getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.getDefault())}, ${ScreenTime.span(totals[i])}" }) {
                        Box(Modifier.width(22.dp).height((90 * totals[i] / most).toInt().coerceAtLeast(2).dp)
                            .background(if (d == today) p.accent else p.inkFaint.copy(alpha = 0.5f), RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp, bottomStart = 8.dp, bottomEnd = 8.dp)))
                        Text(d.dayOfWeek.getDisplayName(java.time.format.TextStyle.NARROW, java.util.Locale.getDefault()), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 4.dp))
                    }
                }
            }
            val apps = (w[today] ?: emptyMap()).entries.sortedByDescending { it.value }.take(8)
            item { header("Today") }
            itemsIndexed(apps) { i, (pkg, ms) ->
                val name = remember(pkg) { runCatching { ctx.packageManager.getApplicationLabel(ctx.packageManager.getApplicationInfo(pkg, 0)).toString() }.getOrDefault(pkg) }
                row(name, ScreenTime.span(ms), tag = "screen-time-$pkg", i = i, n = apps.size)
            }
            if (apps.isEmpty()) item { row("Nothing yet today", i = 0, n = 1) }
            return@LazyColumn
        }
        if (showLicences) {
            val open = licence
            if (open != null) {
                item { row("‹  Licences", onClick = { licence = null }) }
                item { Spacer(Modifier.height(16.dp)); title(open.first) }
                item { androidx.compose.foundation.text.selection.SelectionContainer { Text(licenceText, color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.testTag("licence-text").padding(horizontal = 6.dp)) } }
            } else {
                item { row("‹  Home settings", onClick = { licencesPage = false }) }
                item { Spacer(Modifier.height(16.dp)); title("Licences") }
                itemsIndexed(licenceParts) { i, part -> row(part.first, tag = "licence-$i", i = i, n = licenceParts.size, nav = true, onClick = { licence = part }) }
            }
            return@LazyColumn
        }
        if (showSync) {
            val note = @Composable { t: String -> Text(Words.of(t), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, end = 6.dp, top = 12.dp)) }
            item { row("‹  Home settings", onClick = { syncPage = false }) }
            item { Spacer(Modifier.height(16.dp)); title("Sync with the laptop")
                Text(Words.of("The look, the cat and the café, kept in step through crema's server, sealed so that only your devices can read them."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 16.dp)) }
            if (paired) {
                item { row(Sync.headline(true, laptop, say), Sync.lastLine(synced, failed, now, say), tag = "sync-status", i = 0, n = 2) }
                item { row(Sync.pending(dirty, synced, say), if (dirty) "Made on this phone and kept here; they go at the next sync" else null, tag = "sync-pending", i = 1, n = 2) }
                item { header("Text and links") }
                item { row("Send text and links", "To and from the laptop: share a text to crema, or type “send” and the words in the search. What the laptop sends arrives when home is next open", checked = SendText.on(ctx), switchTag = "send-text",
                        onCheck = { Haptics.toggle(feel, it); SendText.switch(ctx, it) }) }
                // what the laptop sent: a tap copies it, a link opens only from its own button
                if (texts.isNotEmpty()) item { header("From the laptop") }
                itemsIndexed(texts, key = { _, x -> "text-${x.t}" }) { _, x ->
                    Column(Modifier.fillMaxWidth().padding(bottom = 8.dp).testTag("laptop-text").clip(shape).background(p.raised).clickable(onClickLabel = Words.of("Copy")) { Search.copy(ctx, x.text) }.padding(horizontal = 16.dp, vertical = 12.dp)) {
                        Text(x.text, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp, maxLines = 8, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis) // a long one must not bury its buttons; Copy takes all of it
                        Row(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            val small = @Composable { label: String, tag: String, act: () -> Unit -> Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
                                modifier = Modifier.testTag(tag).clip(shape).background(p.sunken).clickable(role = androidx.compose.ui.semantics.Role.Button, onClick = act).padding(horizontal = 14.dp, vertical = 12.dp)) }
                            small("Copy", "laptop-text-copy") { Search.copy(ctx, x.text) }
                            SendText.link(x.text)?.let { u -> small("Open link", "laptop-text-open") { tryOpen(ctx, "No app opens this link") { ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(u)).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)) } } }
                            small("Remove", "laptop-text-remove") { SendText.forget(ctx, x.t) }
                        }
                    }
                }
                item { header("This phone") }
                item { row(if (pairArmed) "Tap again to pair" else "Pair again or with a new laptop", if (pairArmed) "The changes waiting on this phone will be lost" else "Scan the laptop's code; the phone then takes the laptop's copy", tag = "sync-pair", nav = true, onClick = pair) }
                item {
                    Box(Modifier.fillMaxWidth().padding(top = 12.dp).testTag("sync-unpair").heightIn(min = 52.dp).clip(shape).background(if (unpairArmed) p["cherry"] else p.sunken)
                        .clickable(role = androidx.compose.ui.semantics.Role.Button) {
                            if (unpairArmed) { unpairArmed = false; Sync.unpair(ctx); Haptics.play(feel, androidx.compose.ui.hapticfeedback.HapticFeedbackType.Confirm, "unpaired") } else unpairArmed = true
                        }.padding(horizontal = 16.dp, vertical = 12.dp), contentAlignment = Alignment.CenterStart) {
                        Text(Words.of(if (!unpairArmed) "Unpair this phone" else if (dirty) "Tap again to unpair; the changes waiting stay on this phone only" else "Tap again to unpair"),
                            color = if (unpairArmed) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                    }
                }
                item { note("Unpairing forgets the laptop on this phone only: the look, the cat and the café stay here as they are. Nothing is sent, and nothing changes on the laptop or the server. Pairing again later starts from the laptop's copy: changes that never reached it stay behind.") }
            } else {
                item { row("Not paired", "The look, the cat and the café stay on this phone", tag = "sync-status", i = 0, n = 1) }
                item { Spacer(Modifier.height(12.dp)); row(if (pairArmed) "Tap again to pair" else "Pair with the laptop", if (pairArmed) "The changes waiting on this phone will be lost" else "Scan the code crema's pairing shows on the laptop", tag = "sync-pair", nav = true, onClick = pair) }
                item { note("Pairing starts from the laptop's copy: its look, its cat and its café replace this phone's.") }
            }
            return@LazyColumn
        }
        if (showPages) {
            // app pages 2 and on, as a list: moved a step at a time or deleted; page 1 is not here, it never moves
            // a page's widgets go with it, and go when it does
            fun arrange(order: List<Int>) {
                Widgets.init(ctx)
                Widgets.specs(ctx).forEach { w -> val n = order.indexOf(w.page)
                    if (n < 0 && w.page in pages.indices) Widgets.remove(ctx, w.id) else if (n >= 0 && n != w.page) Widgets.update(ctx, w.copy(page = n)) }
                onPages(order.map { pages[it] })
            }
            fun swap(a: Int, b: Int) = arrange(pages.indices.toMutableList().apply { java.util.Collections.swap(this, a, b) })
            fun holds(i: Int) = pages[i].any { it != "~" && it != Grid.ADDED } || Widgets.specs(ctx).any { it.page == i }
            item { row("‹  Home settings", onClick = { pagesList = false }) }
            item { Spacer(Modifier.height(16.dp)); title("App pages"); Text(Words.of("Page 1 always comes first. A deleted page's apps leave home and stay in the drawer."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 16.dp)) }
            itemsIndexed(pages) { i, l ->
                val n = l.count { it != "~" && it != Grid.ADDED }
                row(Words.of(ctx, "Page %1\$d", i + 2), if (n == 0) "Empty" else Words.of(ctx, "%1\$d on it", n), tag = "page-$i", i = i, n = pages.size + 1) {
                    chips(listOfNotNull(("up" to "↑").takeIf { i > 0 }, ("down" to "↓").takeIf { i < pages.lastIndex }, "delete" to "Delete"), "", "page-$i") { c ->
                        Haptics.play(feel, androidx.compose.ui.hapticfeedback.HapticFeedbackType.SegmentTick, "page")
                        when (c) { "up" -> swap(i, i - 1); "down" -> swap(i, i + 1); else -> if (holds(i)) deleting = i else arrange(pages.indices - i) }
                    }
                }
            }
            item { row("Add page", "An empty page at the end", tag = "page-add", i = pages.size, n = pages.size + 1, onClick = { onPages(pages + listOf(listOf(Grid.ADDED))) }) }
            item {
                deleting?.let { d -> androidx.compose.material3.AlertDialog(
                    onDismissRequest = { deleting = null },
                    containerColor = p.raised, titleContentColor = p.ink, textContentColor = p.inkSoft,
                    shape = RoundedCornerShape((20 * look.world.round).dp),
                    title = { LookText(look) { Text(Words.of(ctx, "Delete page %1\$d?", d + 2), fontFamily = look.world.display, fontSize = 22.sp.base) } }, // a dialog starts over from the system's density
                    text = { LookText(look) { Text(Words.of("Its apps, folders and widgets leave home. The apps stay installed, in the drawer."), fontFamily = look.world.ui, fontSize = 15.sp) } },
                    dismissButton = { androidx.compose.material3.TextButton({ deleting = null }) { LookText(look) { Text(Words.of("Cancel"), color = p.inkSoft, fontFamily = look.world.ui) } } },
                    confirmButton = { androidx.compose.material3.TextButton({ deleting = null; if (d in pages.indices) arrange(pages.indices - d) }, modifier = Modifier.testTag("page-delete-confirm")) {
                        LookText(look) { Text(Words.of("Delete"), color = p.accent, fontFamily = look.world.ui) } } },
                ) }
            }
            return@LazyColumn
        }
        item { title("Home settings") }
        item { header("Layout") }
        item {
            // the app pages' grid, 2 to 5 across (the user's Pixel Launcher had 4; it offers smaller ones too)
            row("App grid", "Apps across each app page", i = 0, n = 7) { chips(listOf(2, 3, 4, 5).map { it to "$it" }, columns, "columns") { onColumns(it) } }
        }
        item {
            var rotate by remember { mutableStateOf(HomePrefs.rotates(ctx)) }
            row("Allow home screen rotation", "Home turns with the phone", i = 1, n = 7, checked = rotate, switchTag = "rotate", onCheck = { rotate = it; Haptics.toggle(feel, it); ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("rotate", it).commit(); onRotate() })
        }
        item {
            var locked by remember { mutableStateOf(HomePrefs.locked(ctx)) }
            row("Lock home screen layout", "Apps and widgets can't be dragged; a hold still shows the menu", i = 2, n = 7, checked = locked, switchTag = "lock-layout", onCheck = { locked = it; Haptics.toggle(feel, it); ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("locked", it).commit() })
        }
        item {
            var addNew by remember { mutableStateOf(HomePrefs.addsNew(ctx)) }
            row("Add new apps to home", "A new install goes on the last app page", i = 3, n = 7, checked = addNew, switchTag = "add-new-apps", onCheck = { addNew = it; Haptics.toggle(feel, it); ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("addNew", it).commit() })
        }
        item { row("App pages", "Order, add or delete them", tag = "app-pages", i = 4, n = 7, nav = true, onClick = { pagesList = true }) }
        item {
            val bar = HomePrefs.searchBar(ctx)
            row("Search bar on home", "Under the dock: a tap opens the search", i = 5, n = 7, checked = bar, switchTag = "search-bar", onCheck = { Haptics.toggle(feel, it); HomePrefs.searchBar(ctx, it) })
        }
        item { row("Mensa menu", "Griebnitzsee, on the page left of home; from openmensa.org, once a day", i = 6, n = 7, checked = Mensa.on(ctx), switchTag = "mensa-on", onCheck = { Haptics.toggle(feel, it); Mensa.switch(ctx, it) }) }
        item { header("Gestures") }
        item {
            var down by remember { mutableStateOf(HomePrefs.swipeDown(ctx)) }
            row("Swipe down opens", "Two fingers: quick settings", i = 0, n = 2) {
                chips(listOf("shade" to "Notifications", "search" to "Search"), down, "swipe-down") {
                    down = it; ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("swipeDown", it).apply() }
            }
        }
        item {
            // locking needs crema's accessibility service, which only the system's settings turn on: the row says why and goes there
            var live by remember { mutableStateOf(SleepService.on(ctx)) }
            androidx.lifecycle.compose.LifecycleEventEffect(androidx.lifecycle.Lifecycle.Event.ON_RESUME) { live = SleepService.on(ctx) }
            val sleep = HomePrefs.sleeps(ctx)
            row("Double tap to sleep", if (sleep && !live) "Needs crema's accessibility service: Android lets a home screen lock the phone only that way, and fingerprint unlock keeps working. It reads nothing on screen"
                else "Double tap an empty spot to lock the screen", tag = "sleep-row", i = 1, n = 2, onClick = if (sleep && !live) { { SleepService.ask(ctx) } } else null, checked = sleep, switchTag = "sleep", onCheck = { Haptics.toggle(feel, it); HomePrefs.sleep(ctx, it); if (it && !live) SleepService.ask(ctx) })
        }
        item { header("Icons") }
        item {
            val ip = IconPrefs.of(ctx)
            Column {
                row("Icon size", i = 0, n = 4) { chips(listOf(0.85f to "S", 1f to "M", 1.15f to "L"), ip.scale, "icon-size") { IconPrefs.set(ctx, scale = it) } }
                // the look's own shape unless the user picks one
                // each choice a small plate of that shape, so the row says what it does without words
                row("Icon shape", i = 1, n = 4) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        for (sh in listOf("look", "circle", "rounded", "square")) {
                            val on = sh == ip.shape
                            val c = if (sh == "look") (14 * look.world.round * 20 / 52f).dp else IconPrefs.corner(look, 20.dp, sh)
                            Box(Modifier.testTag("icon-shape-$sh").background(if (on) p.accent else p.sunken, shape).clickable { IconPrefs.set(ctx, shape = sh) }.padding(8.dp)) {
                                Box(Modifier.size(20.dp).border(1.5.dp, if (on) p.accentInk else p.ink, RoundedCornerShape(c)))
                            }
                        }
                    }
                }
                row("App names", "Names under the apps", i = 2, n = 4, checked = ip.labels, switchTag = "labels", onCheck = { Haptics.toggle(feel, it); IconPrefs.set(ctx, labels = it) })
                row("Long names", if (ip.lines == 1) "One line, ending in …" else "Up to two lines", i = 3, n = 4) { chips(listOf(1 to "1", 2 to "2"), ip.lines, "label-lines") { IconPrefs.set(ctx, lines = it) } }
            }
        }
        item { header("Backup") }
        item { LayoutBackupRows(look, p) { label, sub, tag, i, onClick -> row(label, sub, tag = tag, i = i, n = 3, nav = true, onClick = onClick) } }
        item { header("Look") }
        val lookRows = if (SystemColors.can(ctx)) 6 else 5 // the last is the wallpapers' import
        item {
            val calm = Calm.on(ctx)
            // home starts again: how fast it moves is set when it is built
            row("Less motion", "Panels snap into place; the cat's idle moves rest", i = 0, n = lookRows, checked = calm, switchTag = "less-motion",
                onCheck = { Haptics.toggle(feel, it); ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("still", it).commit()
                    (ctx as? android.app.Activity)?.recreate() })
        }
        item {
            // home recolours at once: every palette goes through Contrast.of
            row("High contrast", "Full ink, solid glass, names on a plate", i = 1, n = lookRows, checked = Contrast.on(ctx), switchTag = "high-contrast",
                onCheck = { Haptics.toggle(feel, it); Contrast.set(ctx, it) })
        }
        item {
            var byDay by remember { mutableStateOf(DayLook.on(ctx)) }
            row("Another look at night", "Pick one while the phone is dark, one while it is light", i = 2, n = lookRows, checked = byDay, switchTag = "look-by-day", onCheck = { byDay = it; Haptics.toggle(feel, it); DayLook.switch(ctx, it, dark) })
        }
        item {
            var cat by remember { mutableStateOf(LiveCat.on(ctx)) }
            row("Cat on the wallpaper", if (cat && LiveCat.lives(ctx) && Walls.lockStays(ctx)) "The lock screen keeps its own picture, so the cat doesn't show there. To change that, turn Wallpaper follows the look off and on"
                else "Asleep on the lock screen. Needs crema's moving wallpaper, a picture doesn't show it", i = 3, n = lookRows, checked = cat, switchTag = "live-cat", onCheck = { cat = it; Haptics.toggle(feel, it); LiveCat.set(ctx, it) })
        }
        if (lookRows == 6) {
            item {
                var system by remember { mutableStateOf(SystemColors.on(ctx)) }
                row("Phone colours follow the look", "The shade, Settings and other apps", i = 4, n = lookRows, checked = system, switchTag = "system-colours", onCheck = { system = it; Haptics.toggle(feel, it); SystemColors.switch(ctx, it, look) })
            }
        }
        item { WallImportRow { label, sub, tag, onClick -> row(label, sub, tag = tag, i = lookRows - 1, n = lookRows, nav = true, onClick = onClick) } }
        item { header("At a glance") }
        listOf(Triple("weather", "Weather", "Here and now, rain soon, sunrise and sunset"), Triple("alarm", "Next alarm", "From the clock app"),
            Triple("charge", "Charging", "The level and when it is full, while it charges"), Triple("event", "Next event", "From the phone's calendar"),
            Triple("timer", "Running timer", "From the clock app, needs notification access"), Triple("torch", "Flashlight left on", "A tap on the line turns it off"),
            Triple("warning", "Weather warnings", "Germany only, as on the laptop"), Triple("air", "Bad air", "Only while the air here is poor"),
            Triple("playing", "Now playing", "Needs notification access"), Triple("birthday", "Birthdays", "Today's and tomorrow's, once the app search may read contacts"),
            Triple("bluetooth", "Bluetooth battery", "Turned on, it asks for Bluetooth access, only to read your connected devices' battery here")).forEachIndexed { i, (id, label, sub) ->
            item {
                val on = GlanceLines.on(ctx, id)
                // Bluetooth battery asks for its access as it is turned on; refused, the line stays empty and this says so
                var btTurn by remember { androidx.compose.runtime.mutableIntStateOf(0) }
                val btAsk = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { btTurn++ }
                val refused = btTurn.let { id == "bluetooth" && on && ctx.checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT) != android.content.pm.PackageManager.PERMISSION_GRANTED }
                row(label, if (refused) "Bluetooth access was refused, so no levels show" else sub, i = i, n = 11, checked = on, switchTag = "glance-on-$id", onCheck = { Haptics.toggle(feel, it); GlanceLines.switch(ctx, id, it)
                    if (id == "bluetooth" && it) btAsk.launch(android.Manifest.permission.BLUETOOTH_CONNECT) })
            }
        }
        item { Column(Modifier.padding(top = 8.dp)) { row("Weather on the glass", "Raindrops, frost and fog over the glance", i = 0, n = 1, checked = weatherGlass(ctx), switchTag = "weather-glass-on", onCheck = { Haptics.toggle(feel, it); weatherGlass(ctx, it) }) } }
        item { header("Sounds") }
        item {
            var v by remember { mutableStateOf(Sounds.volume(ctx)) }
            row("Volume", "Quiet while the phone is on silent or Do not disturb", i = 0, n = 4) {
                androidx.compose.material3.Slider(v, { v = it }, Modifier.width(140.dp).testTag("sound-volume").semantics { this.contentDescription = Words.of(ctx, "Volume of crema's sounds") },
                    onValueChangeFinished = { Sounds.volume(ctx, v); Sounds.play(ctx, "chirp", sample = true) },
                    colors = androidx.compose.material3.SliderDefaults.colors(thumbColor = p.accent, activeTrackColor = p.accent, inactiveTrackColor = p.sunken))
            }
        }
        listOf(Triple("cat", "The cat", "Purrs when stroked, chirps at a catch"), Triple("club", "The club", "A chime for an achievement"),
            Triple("taps", "Panels and pages", "A click as one opens, a whoosh between pages")).forEachIndexed { i, (id, label, sub) ->
            item {
                var on by remember { mutableStateOf(Sounds.on(ctx, id)) }
                row(label, sub, i = i + 1, n = 4, checked = on, switchTag = "sound-$id", onCheck = { on = it; Haptics.toggle(feel, it); Sounds.switch(ctx, id, it) })
            }
        }
        item { header("App drawer") }
        item {
            val sort = DrawerSort.of(ctx)
            // back from the system's usage access screen: refused, and the drawer goes back to names
            androidx.lifecycle.compose.LifecycleEventEffect(androidx.lifecycle.Lifecycle.Event.ON_RESUME) {
                sort.recheck(ctx); if (sort.order == "used" && !sort.granted) DrawerSort.set(ctx, "name")
            }
            row("Sort apps", if (sort.order == "used") "Most recently used first" else if (sort.order == "installed") "Newest install first" else if (sort.order == "kind") "One shelf per kind" else "By name", i = 0, n = 3) {
                chips(listOf("name" to "A–Z", "used" to "Used", "installed" to "New", "kind" to "Kind"), sort.order, "drawer-sort") {
                    DrawerSort.set(ctx, it)
                    if (it == "used" && !sort.granted) DrawerSort.askUsage(ctx) // asked only now, by the system's own screen
                }
            }
        }
        item {
            var kb by remember { mutableStateOf(HomePrefs.drawerKeyboard(ctx)) }
            row("Keyboard with the drawer", if (kb) "Comes up as the drawer opens" else "Comes up on a tap on the search", i = 1, n = 3, checked = kb, switchTag = "drawer-keyboard", onCheck = { kb = it; Haptics.toggle(feel, it); ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("drawerKeyboard", it).commit() })
        }
        item {
            val sort = DrawerSort.of(ctx)
            var on by remember { mutableStateOf(HomePrefs.suggests(ctx)) }
            val left = HomePrefs.unsuggestedTurn.intValue.let { HomePrefs.unsuggested(ctx).size } // apps left out from their menu in the row
            row("Suggested apps", if (!on) "Off" else if (sort.granted) "Your latest apps above the list" else "Needs usage access", i = 2, n = if (left > 0) 5 else 4, checked = on, switchTag = "drawer-suggest", onCheck = { on = it; Haptics.toggle(feel, it); ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("drawerSuggest", it).commit()
                    if (it && !sort.granted) DrawerSort.askUsage(ctx) }) // asked only now, by the system's own screen
        }
        item {
            val sort = DrawerSort.of(ctx)
            val left = HomePrefs.unsuggestedTurn.intValue.let { HomePrefs.unsuggested(ctx).size }
            val on = HomePrefs.dockIdeas(ctx)
            row("Suggested apps in the dock", if (!on) "Off" else if (sort.granted) "Your latest apps in the dock's free places" else "Needs usage access", i = 3, n = if (left > 0) 5 else 4, checked = on, switchTag = "dock-ideas",
                onCheck = { Haptics.toggle(feel, it); HomePrefs.dockIdeas(ctx, it); if (it && !sort.granted) DrawerSort.askUsage(ctx) })
        }
        item {
            // the way back from "Don't suggest this app": shown only while some are left out
            val left = HomePrefs.unsuggestedTurn.intValue.let { HomePrefs.unsuggested(ctx).size }
            if (left > 0) row("Suggest all apps again", Words.of(ctx, "%1\$d left out of the suggested row", left), tag = "suggest-again", i = 4, n = 5, onClick = { HomePrefs.suggestAllAgain(ctx) })
        }
        item {
            // Search text in photos: its reason shows under the switch before anything is asked; turned on, it asks for the
            // photos (all, or only the ones picked) and stays off if refused. Off, or deleted: the whole index goes at once
            var on by remember { mutableStateOf(PhotoText.on(ctx)) }
            var refused by remember { mutableStateOf(false) }
            val ask = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions()) {
                refused = !PhotoText.allowed(ctx); on = !refused; PhotoText.switch(ctx, on)
            }
            Column(Modifier.padding(top = 8.dp)) {
                row("Search text in photos", if (refused) "Photo access was refused, so it stays off" else "Asks for your photos; read on the phone while it charges, never sent",
                    i = 0, n = 2, checked = on, switchTag = "photo-text", onCheck = { Haptics.toggle(feel, it)
                        if (!it) { on = false; PhotoText.switch(ctx, false) } else if (PhotoText.allowed(ctx)) { on = true; refused = false; PhotoText.switch(ctx, true) }
                        else ask.launch(arrayOf(android.Manifest.permission.READ_MEDIA_IMAGES, android.Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED)) })
                row("Delete photo text index", tag = "photo-text-delete", i = 1, n = 2, onClick = { PhotoText.forget(ctx) })
            }
        }
        item { Column(Modifier.padding(top = 8.dp)) {
            row("Web suggestions", if (Search.canReadContacts(ctx)) "What you type in the search goes to DuckDuckGo; contacts and sums don't" else "What you type in the search goes to DuckDuckGo, names too: crema can't see your contacts",
                i = 0, n = 1, checked = WebSuggest.on(ctx), switchTag = "web-suggest-on", onCheck = { Haptics.toggle(feel, it); WebSuggest.switch(ctx, it) })
        } }
        item { header("Apps") }
        item {
            // dots need notification access, which is the system's to give: this row says where it stands and goes there
            val on = androidx.core.app.NotificationManagerCompat.getEnabledListenerPackages(ctx).contains(ctx.packageName)
            row("Notification dots", if (on) "On: apps with a notification wear a dot" else "Off: needs notification access", tag = "dots", i = 0, n = 5, nav = true, onClick = {
                ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, android.content.ComponentName(ctx, Dots::class.java).flattenToString()))
            })
        }
        item { row("Hidden apps", if (hidden.isEmpty()) "None" else Words.of(ctx, "%1\$d hidden", hidden.size), tag = "hidden-apps", i = 1, n = 5, nav = true, onClick = { hiddenList = true }) }
        item {
            // usage access is the system's to give: asked for from here, by its own screen
            val granted = DrawerSort.canUsage(ctx)
            row("Screen time", if (!granted) "Needs usage access" else week?.let { Words.of(ctx, "%1\$s today").format(ScreenTime.span(it[java.time.LocalDate.now()]?.values?.sum() ?: 0L)) }, tag = "screen-time", i = 2, n = 5, nav = true,
                onClick = { if (granted) screenTimePage = true else DrawerSort.askUsage(ctx) })
        }
        item { row("Uninstall apps", "Several at once, with their install dates and sizes", tag = "uninstall-apps", i = 3, n = 5, nav = true, onClick = { uninstallPage = true }) }
        item { row("Clean up", "Sort files, find unused folders, empty the trash", tag = "clean-up-row", i = 4, n = 5, nav = true, onClick = onClean) }
        // night light is Android's own: crema opens its page (its warmth and schedule) and sets nothing itself. The laptop
        // runs its own 21:00–07:00 warm screen; hidden on a phone whose settings have no such page
        if (nightPage != null) {
            item { header("Screen") }
            item { row("Night light", "Android's warm screen and its schedule", tag = "night-light", nav = true,
                onClick = { tryOpen(ctx, "Night light isn't available") { ctx.startActivity(nightPage) } }) }
        }
        item { header("Laptop") }
        item { if (paired) row(Sync.headline(true, laptop, say), Sync.lastLine(synced, failed, now, say), tag = "sync-row", nav = true, onClick = { syncPage = true })
            else row("Pair with the laptop", "The look, the cat and the café, kept in step", tag = "sync-row", nav = true, onClick = { syncPage = true }) }
        item { Spacer(Modifier.height(20.dp)); row("Licences", "The open-source parts crema is made with", tag = "licences", nav = true, onClick = { licencesPage = true }) }
    }
}

// the open-source parts crema ships, each with its licence's asset: the photo text search's, then the looks' fonts, one row
// a licence ([fontIndex]: font file, tab, licence file), named by the fonts it covers
internal fun openSourceParts(fontIndex: String): List<Pair<String, String>> = listOf(
    "Tesseract" to "licences/tesseract.txt", "Tesseract4Android" to "licences/tesseract4android.txt", "Leptonica" to "licences/leptonica.txt",
    "libjpeg-turbo" to "licences/libjpeg-turbo.txt", "libpng" to "licences/libpng.txt", "tessdata_fast language data" to "tessdata/LICENSE",
) + fontIndex.lines().mapNotNull { l -> l.split('\t').takeIf { it.size == 2 } }.groupBy({ it[1] }, { it[0].substringBeforeLast('.').trim('_').replace('_', ' ') })
    .map { (lic, fonts) -> fonts.joinToString(", ") to "licences/fonts/$lic" }

// every switch in crema wears the look, never Material's purple
@Composable
internal fun switchColors(p: Palette) = SwitchDefaults.colors(checkedThumbColor = p.accentInk, checkedTrackColor = p.accent, uncheckedThumbColor = p.inkSoft, uncheckedTrackColor = p.sunken, uncheckedBorderColor = p.inkFaint)

// a full page's list: its ground runs on under the gesture bar to the screen's edge, and the list's end scrolls 16 dp clear
// of the bar (the bar's inset is the list's content padding, not the page's). The keyboard still lifts the list, as before
@Composable fun Modifier.pageInsets() = windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal)).imePadding()
@Composable fun pageEnd() = PaddingValues(bottom = WindowInsets.systemBars.union(WindowInsets.displayCutout).only(WindowInsetsSides.Bottom).asPaddingValues().calculateBottomPadding() + 16.dp)
