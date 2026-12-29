package dev.crema.launcher

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.provider.MediaStore
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

// Clean up (the laptop's Downloads page and its Storage Sense, on the phone): the space left, a sort of every folder the
// user made into the phone's own folders by type, with undo, and what no longer seems used, for the trash. Nothing runs
// on its own and nothing is ticked: the user ticks, sees how many and how much, and confirms. File names stay on the
// phone: none is logged or synced. Reaches shared storage only with All files access, which the user turns on.
object CleanUp {
    @Volatile var testRoot: File? = null // the tests' throwaway tree, in crema's own folder: never the user's files
    fun root(): File = testRoot ?: Environment.getExternalStorageDirectory()
    fun allowed() = testRoot != null || Environment.isExternalStorageManager()
    fun journal(ctx: Context) = File(testRoot ?: ctx.filesDir, ".sorted.json")
    fun trash() = File(root(), Clean.TRASH)
    fun ask(ctx: Context) = tryOpen(ctx, "All files access isn't available") {
        ctx.startActivity(Intent(android.provider.Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.fromParts("package", ctx.packageName, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    fun system(ctx: Context) = tryOpen(ctx, "Storage settings aren't available") {
        ctx.startActivity(Intent(android.provider.Settings.ACTION_INTERNAL_STORAGE_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    // the phone's internal storage: its size and what is free (no permission needed)
    fun space(ctx: Context): Pair<Long, Long> = runCatching {
        val s = ctx.getSystemService(android.app.usage.StorageStatsManager::class.java)
        s.getTotalBytes(android.os.storage.StorageManager.UUID_DEFAULT) to s.getFreeBytes(android.os.storage.StorageManager.UUID_DEFAULT)
    }.getOrElse { android.os.StatFs(Environment.getDataDirectory().path).let { it.totalBytes to it.availableBytes } }
    fun installed(ctx: Context) = ctx.packageManager.getInstalledPackages(0).map { it.packageName }.toSet()
    // the gallery and music apps follow each move: the media index forgets the old path and reads the new one
    fun scan(ctx: Context, a: File, b: File) = android.media.MediaScannerConnection.scanFile(ctx, arrayOf(a.path, b.path), null, null)

    // a photo, video or song the media index knows: it goes to Android's own trash, which keeps it 30 days
    fun mediaUri(ctx: Context, f: File): Uri? {
        if (testRoot != null) return null
        val files = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL)
        return runCatching {
            ctx.contentResolver.query(files, arrayOf(MediaStore.Files.FileColumns._ID, MediaStore.Files.FileColumns.MEDIA_TYPE), "${MediaStore.MediaColumns.DATA} = ?", arrayOf(f.path), null)?.use { c ->
                if (!c.moveToFirst()) null else typed(c.getLong(0), c.getInt(1))
            }
        }.getOrNull()
    }
    private fun typed(id: Long, type: Int): Uri? = when (type) {
        MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE -> MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL, id)
        MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO -> MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL, id)
        MediaStore.Files.FileColumns.MEDIA_TYPE_AUDIO -> MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL, id)
        else -> null
    }
    // what already sits in Android's trash; Android empties each one itself when its 30 days are up
    class Trashed(val uri: Uri, val name: String, val size: Long, val expires: Long)
    fun systemTrash(ctx: Context): List<Trashed> = runCatching {
        val args = android.os.Bundle().apply { putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, MediaStore.MATCH_ONLY) }
        val cols = arrayOf(MediaStore.Files.FileColumns._ID, MediaStore.Files.FileColumns.MEDIA_TYPE, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_EXPIRES)
        ctx.contentResolver.query(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL), cols, args, null)?.use { c ->
            buildList { while (c.moveToNext()) typed(c.getLong(0), c.getInt(1))?.let { add(Trashed(it, c.getString(2) ?: "", c.getLong(3), c.getLong(4) * 1000)) } }
        }.orEmpty()
    }.getOrDefault(emptyList())

    class Scan(val plan: Clean.Plan, val items: List<Clean.Item>, val binned: List<Clean.Binned>, val binSize: Map<String, Long>,
               val sys: List<Trashed>, val runs: List<Clean.Run>, val sizes: Map<String, Long>)
    fun scan(ctx: Context): Scan {
        val root = root(); val now = System.currentTimeMillis(); val apps = installed(ctx)
        val tree = Clean.read(root)
        val sizes = HashMap<String, Long>()
        fun all(n: Clean.Node) { if (!n.isDir) sizes[n.path] = n.size; n.children.forEach(::all) }
        all(tree)
        val binned = Clean.binned(trash())
        return Scan(Clean.plan(tree, apps) { Words.of(ctx, it) }, Clean.find(tree, now, apps), binned, binned.associate { it.at to Clean.read(File(it.at)).total },
            if (testRoot != null) emptyList() else systemTrash(ctx), Clean.runs(journal(ctx)), sizes)
    }

    // each reason as the page says it, in its language through say (English without)
    fun said(w: Clean.Why, note: String, say: (String) -> String = { it }) = when (w) {
        Clean.Why.EMPTY -> say("Empty")
        Clean.Why.LEFTOVER -> say("Left by %1\$s, which isn't installed").format(note)
        Clean.Why.GUESS -> say("Guess: maybe left by %1\$s, not installed").format(note)
        Clean.Why.STALE -> say("Nothing changed for %1\$d days").format(Clean.STALE_DAYS)
        Clean.Why.INSTALLER -> say("Installer file")
        Clean.Why.LARGE -> say("Large, unchanged for %1\$d days").format(Clean.LARGE_DAYS)
        Clean.Why.DUPLICATE -> say("Same as %1\$s").format(note)
    }
}

@Composable
fun CleanUpPage(look: Look, dark: Boolean, close: () -> Unit) {
    val ctx = LocalContext.current
    val p = look.palette(dark)
    val feel = androidx.compose.ui.platform.LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    androidx.activity.compose.BackHandler { close() }
    var resumed by remember { mutableIntStateOf(0) }
    androidx.lifecycle.compose.LifecycleEventEffect(androidx.lifecycle.Lifecycle.Event.ON_RESUME) { resumed++ }
    val allowed = remember(resumed) { CleanUp.allowed() } // back from the system's screen: asked again
    var turn by remember { mutableIntStateOf(0) } // each change done: read again
    var busy by remember { mutableStateOf(false) }
    val space by produceState<Pair<Long, Long>?>(null, turn) { value = withContext(Dispatchers.IO) { CleanUp.space(ctx) } }
    val scan by produceState<CleanUp.Scan?>(null, turn, allowed) {
        value = null
        if (allowed) value = withContext(Dispatchers.IO) { runCatching { CleanUp.scan(ctx) }.getOrNull() }
    }
    // nothing is ticked until the user ticks it; after each read, only what is still offered stays ticked
    val sortTicks = remember { mutableStateListOf<String>() }
    val opened = remember { mutableStateListOf<String>() }
    val binTicks = remember { mutableStateListOf<String>() }
    val trashTicks = remember { mutableStateListOf<String>() }
    val sysTicks = remember { mutableStateListOf<String>() }
    LaunchedEffect(scan) {
        val s = scan ?: return@LaunchedEffect
        sortTicks.retainAll(s.plan.moves.map { it.from }.toSet()); binTicks.retainAll(s.items.map { it.node.path }.toSet())
        trashTicks.retainAll(s.binned.map { it.at }.toSet()); sysTicks.retainAll(s.sys.map { it.uri.toString() }.toSet())
    }
    // a step that moves things asks twice: the first tap arms it for three seconds (the laptop's Grounds page)
    var armed by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(armed) { if (armed != null) { delay(3000); armed = null } }
    fun confirm(key: String, act: () -> Unit) { if (armed == key) { armed = null; act() } else armed = key }
    val system = androidx.activity.compose.rememberLauncherForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { turn++ }
    fun work(job: suspend () -> Unit) { busy = true; scope.launch { runCatching { job() }; busy = false; turn++ } }
    fun size(n: Long) = android.text.format.Formatter.formatShortFileSize(ctx, n)
    val dated = java.time.format.DateTimeFormatter.ofPattern("d MMM yyyy")
    fun day(ms: Long) = dated.format(java.time.Instant.ofEpochMilli(ms).atZone(java.time.ZoneId.systemDefault()))
    fun toggle(list: MutableList<String>, k: String) { Haptics.toggle(feel, k !in list); if (k in list) list.remove(k) else list.add(k) }

    val r = (20 * look.world.round).dp
    val shape = RoundedCornerShape((12 * look.world.round).dp)
    val title = @Composable { s: String -> Text(Words.of(s), color = p.ink, fontFamily = look.world.display, fontSize = 26.sp.base, modifier = Modifier.padding(start = 6.dp, bottom = 4.dp)) }
    val header = @Composable { s: String -> Text(Words.of(s), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 16.dp, top = 20.dp, bottom = 8.dp)) }
    val note = @Composable { s: String -> Text(Words.of(s), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, end = 6.dp, bottom = 12.dp)) }
    // Home settings' rows: one rounded container a group, hairlines between
    @Composable fun row(label: String, sub: String? = null, tag: String = "", i: Int = 0, n: Int = 1, nav: Boolean = false,
                        onClick: (() -> Unit)? = null, end: @Composable () -> Unit = {}) {
        val seg = RoundedCornerShape(topStart = if (i == 0) r else 0.dp, topEnd = if (i == 0) r else 0.dp,
            bottomStart = if (i == n - 1) r else 0.dp, bottomEnd = if (i == n - 1) r else 0.dp)
        Column(Modifier.fillMaxWidth().testTag(tag).clip(seg).background(p.raised).then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)) {
            Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 8.dp, top = 12.dp, bottom = 12.dp).heightIn(min = 24.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(label, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                    if (sub != null) Text(sub, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                }
                end()
                if (nav) Text("›", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 24.sp, modifier = Modifier.padding(start = 12.dp, end = 8.dp))
            }
            if (i < n - 1) Box(Modifier.padding(start = 16.dp).fillMaxWidth().height(1.dp).background(p.inkFaint.copy(alpha = 0.25f)))
        }
    }
    @Composable fun tick(on: Boolean, tag: String, onTick: () -> Unit) = Checkbox(on, { onTick() }, Modifier.testTag(tag),
        colors = CheckboxDefaults.colors(checkedColor = p.accent, uncheckedColor = p.inkSoft, checkmarkColor = p.accentInk))
    // the step's button: the accent once something is ticked, the cherry while it waits for the second tap
    @Composable fun go(text: String, tag: String, on: Boolean, key: String, act: () -> Unit) {
        val hot = armed == key
        Box(Modifier.fillMaxWidth().padding(top = 12.dp).testTag(tag).heightIn(min = 52.dp).clip(shape).background(if (hot) p["cherry"] else if (on) p.accent else p.sunken)
            .clickable(enabled = on && !busy, role = Role.Button) { confirm(key, act) }.padding(horizontal = 16.dp, vertical = 12.dp), contentAlignment = Alignment.CenterStart) {
            Text(text, color = if (on || hot) p.accentInk else p.inkFaint, fontFamily = look.world.ui, fontSize = 16.sp)
        }
    }

    LazyColumn(Modifier.fillMaxSize().testTag("clean-up").background(p.surface).pageInsets().padding(start = 16.dp, top = 16.dp, end = 16.dp), contentPadding = pageEnd()) {
        item { row(Words.of("‹  Back"), tag = "clean-back", onClick = close) }
        item { Spacer(Modifier.height(16.dp)); title("Clean up") }
        // the space, large, as the laptop's Grounds weighs the store
        item {
            val sp = space
            Column(Modifier.padding(start = 6.dp, end = 6.dp, bottom = 4.dp)) {
                Text(if (sp == null) Words.of("Weighing…") else Words.of("%1\$s free").format(size(sp.second)), color = if (sp == null) p.inkFaint else p.ink, fontFamily = look.world.display, fontSize = 40.sp.base, modifier = Modifier.testTag("clean-free"))
                if (sp != null && sp.first > 0) {
                    val used = 1f - sp.second.toFloat() / sp.first
                    Text(Words.of("of %1\$s · %2\$s used").format(size(sp.first), "${Math.round(used * 100)}%"), color = if (used > 0.9f) p["cherry"] else p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    Box(Modifier.padding(top = 10.dp).fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)).background(p.sunken)) {
                        Box(Modifier.fillMaxWidth(used.coerceIn(0.01f, 1f)).fillMaxHeight().background(if (used > 0.9f) p["cherry"] else p.accent))
                    }
                }
            }
        }
        if (!allowed) {
            item { header("Your files") }
            item { note("To sort your files and find what you no longer use, crema needs All files access; it reads them on the phone only and moves nothing until you confirm.") }
            item { row(Words.of("Allow All files access"), Words.of("Settings → Special app access → All files access"), tag = "clean-allow", nav = true, onClick = { CleanUp.ask(ctx) }) }
        }
        val s = scan
        if (allowed && s == null) item { Text(Words.of("Looking through your files…"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, top = 20.dp)) }
        if (s != null) {
            val root = CleanUp.root()
            // ---- sort ----
            val moves = s.plan.moves
            val byDir = moves.groupBy { it.from.substringBeforeLast('/', "") }
            val phone = Words.of(ctx, "Phone storage")
            fun where(dir: String) = dir.ifEmpty { phone }
            item { header("Sort files") }
            item { note("Every file goes by its type into Pictures, Documents, Music, Movies or Download, unless it is there already. Folders that belong together stay whole.") }
            if (moves.isEmpty()) item { row(Words.of("Nothing to sort"), tag = "sort-none") }
            val dirs = byDir.keys.sorted()
            itemsIndexed(dirs) { k, dir ->
                val list = byDir.getValue(dir)
                val all = list.all { it.from in sortTicks }
                val open = dir in opened
                val counts = list.groupBy { it.to.substringBeforeLast('/') }.entries.joinToString(" · ") { "${it.value.size} → ${it.key}" }
                Column {
                    row(where(dir), counts, tag = "sort-folder-$dir", i = k, n = dirs.size, onClick = { if (open) opened.remove(dir) else opened.add(dir) }) {
                        tick(all, "sort-tick-$dir") { Haptics.toggle(feel, !all); if (all) sortTicks.removeAll(list.map { it.from }.toSet()) else sortTicks.addAll(list.map { it.from }.filter { it !in sortTicks }) }
                    }
                    // opened: each file, to tick on its own
                    if (open) for (m in list) Row(Modifier.fillMaxWidth().background(p.raised).testTag("sort-file-${m.from}").clickable { toggle(sortTicks, m.from) }.padding(start = 32.dp, end = 8.dp),
                        verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(m.from.substringAfterLast('/'), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("→ ${m.to}", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        tick(m.from in sortTicks, "sort-file-tick-${m.from}") { toggle(sortTicks, m.from) }
                    }
                }
            }
            if (moves.isNotEmpty()) item {
                val chosen = moves.filter { it.from in sortTicks }
                val bytes = chosen.sumOf { s.sizes[it.from] ?: 0L }
                val n = chosen.size
                go(when { armed == "sort" -> Words.of(if (n == 1) "Tap again to move %1\$d file (%2\$s)" else "Tap again to move %1\$d files (%2\$s)").format(n, size(bytes))
                    n == 0 -> Words.of("Tick folders or files to sort"); else -> Words.of(if (n == 1) "Sort %1\$d file · %2\$s" else "Sort %1\$d files · %2\$s").format(n, size(bytes)) },
                    "sort-go", n > 0, "sort") {
                    sortTicks.clear()
                    work { withContext(Dispatchers.IO) { Clean.sort(root, chosen, CleanUp.journal(ctx), System.currentTimeMillis()) { a, b -> CleanUp.scan(ctx, a, b) } } }
                }
            }
            // past sorts, newest first; each one goes back on its own, to the exact old paths
            if (s.runs.isNotEmpty()) {
                item { header("Undo a sort") }
                val runs = s.runs.withIndex().reversed()
                itemsIndexed(runs) { k, (idx, run) ->
                    val at = java.time.format.DateTimeFormatter.ofPattern("d MMM, HH:mm").format(java.time.Instant.ofEpochMilli(run.t).atZone(java.time.ZoneId.systemDefault()))
                    row(at, Words.of(if (run.moves.size == 1) "%1\$d file sorted" else "%1\$d files sorted").format(run.moves.size), tag = "sort-undo-$idx", i = k, n = runs.size,
                        onClick = { if (!busy) work { withContext(Dispatchers.IO) { Clean.undo(CleanUp.journal(ctx), idx) { a, b -> CleanUp.scan(ctx, a, b) } } } }) {
                        Text(Words.of("Put back"), color = p.accent, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.padding(end = 8.dp))
                    }
                }
            }
            // what sorting doesn't touch, and why, so the user can see it and object
            val hidden = s.plan.alone.count { it.path.substringAfterLast('/').startsWith(".") }
            val alone = s.plan.alone.filter { !it.path.substringAfterLast('/').startsWith(".") }
            if (alone.isNotEmpty() || hidden > 0) {
                item { header("Left alone") }
                val n = alone.size + if (hidden > 0) 1 else 0
                itemsIndexed(alone) { k, a -> row(a.path, a.why, tag = "alone-${a.path}", i = k, n = n) }
                if (hidden > 0) item { row(Words.of(if (hidden == 1) "%1\$d hidden folder" else "%1\$d hidden folders").format(hidden), Words.of("Names starting with a dot stay as they are"), tag = "alone-hidden", i = n - 1, n = n) }
            }
            if (s.plan.units.isNotEmpty()) {
                item { header("Kept together") }
                itemsIndexed(s.plan.units) { k, u -> row(u.path, "${u.why} · ${size(u.size)}", tag = "unit-${u.path}", i = k, n = s.plan.units.size) }
            }

            // ---- what no longer seems used ----
            val groups = listOf(
                "Empty folders" to setOf(Clean.Why.EMPTY),
                "Left by removed apps" to setOf(Clean.Why.LEFTOVER, Clean.Why.GUESS),
                Words.of(ctx, "Nothing changed for %1\$d days").format(Clean.STALE_DAYS) to setOf(Clean.Why.STALE),
                "Old installers" to setOf(Clean.Why.INSTALLER),
                "Large old files" to setOf(Clean.Why.LARGE),
                "Duplicates" to setOf(Clean.Why.DUPLICATE),
            )
            item { header("Folders and files no longer used") }
            item { note(Words.of("Changed in the last %1\$d days, photos' folders, messengers' media and hidden things are never listed. Tick what can go: it stays %2\$d days in a trash, to put back.").format(Clean.RECENT_DAYS, Clean.TRASH_DAYS)) }
            if (s.items.isEmpty()) item { row(Words.of("Nothing found"), tag = "clean-none") }
            var shown = emptySet<String>()
            for ((name, whys) in groups) {
                val list = s.items.filter { it.node.path !in shown && it.why.keys.any { w -> w in whys } }
                shown = shown + list.map { it.node.path }
                if (list.isEmpty()) continue
                item { Text(Words.of(name), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 16.dp, top = 12.dp, bottom = 6.dp)) }
                itemsIndexed(list) { k, c ->
                    val path = c.node.path
                    // a folder untouched for long says for how many months, and shows its first names (the laptop's Downloads page)
                    val why = c.why.map { (w, t) -> if (w == Clean.Why.STALE) Words.of("Untouched for %1\$d months").format(Clean.months(c.node.newest, System.currentTimeMillis())) else CleanUp.said(w, t) { Words.of(ctx, it) } }
                    val names = if (c.node.isDir && Clean.Why.STALE in c.why) Clean.preview(c.node).takeIf { it.isNotEmpty() }?.let { listOf(it.joinToString(", ") + "…") } else null
                    val sub = listOf(where(path.substringBeforeLast('/', ""))) + why + listOf(size(c.node.total), Words.of("changed %1\$s").format(day(c.node.newest))) + names.orEmpty()
                    row(path.substringAfterLast('/'), sub.joinToString(" · "), tag = "clean-item-$path", i = k, n = list.size, onClick = { toggle(binTicks, path) }) {
                        tick(path in binTicks, "clean-tick-$path") { toggle(binTicks, path) }
                    }
                }
            }
            if (s.items.isNotEmpty()) item {
                val chosen = s.items.filter { it.node.path in binTicks }
                val bytes = chosen.sumOf { it.node.total }
                val n = chosen.size
                go(when { armed == "bin" -> Words.of("Tap again to move %1\$d (%2\$s) to the trash").format(n, size(bytes)); n == 0 -> Words.of("Tick what can go")
                    else -> Words.of("Move %1\$d to the trash · %2\$s").format(n, size(bytes)) }, "clean-go", n > 0, "bin") {
                    binTicks.clear()
                    work {
                        // photos, videos and music to Android's own trash (it asks once for them all), the rest to crema's
                        val media = withContext(Dispatchers.IO) {
                            val rest = mutableListOf<File>(); val uris = mutableListOf<Uri>()
                            for (c in chosen) { val f = File(root, c.node.path); val u = if (c.node.isDir) null else CleanUp.mediaUri(ctx, f); if (u != null) uris += u else rest += f }
                            Clean.bin(CleanUp.trash(), rest, System.currentTimeMillis()) { a, b -> CleanUp.scan(ctx, a, b) }
                            uris
                        }
                        if (media.isNotEmpty()) system.launch(IntentSenderRequest.Builder(MediaStore.createTrashRequest(ctx.contentResolver, media, true).intentSender).build())
                    }
                }
            }

            // ---- crema's trash: put back any time; emptying is its own confirmed step ----
            if (s.binned.isNotEmpty()) {
                val total = s.binned.sumOf { s.binSize[it.at] ?: 0L }
                item { header(Words.of("crema's trash · %1\$d · %2\$s").format(s.binned.size, size(total))) }
                val old = Clean.expired(s.binned, System.currentTimeMillis())
                if (old.isNotEmpty()) item {
                    row(Words.of("%1\$d kept over %2\$d days").format(old.size, Clean.TRASH_DAYS), Words.of("Tick them to empty them; crema never empties its trash by itself"), tag = "trash-old", nav = true,
                        onClick = { trashTicks.addAll(old.map { it.at }.filter { it !in trashTicks }) })
                    Spacer(Modifier.height(8.dp))
                }
                itemsIndexed(s.binned) { k, b ->
                    row(b.from.substringAfterLast('/'), Words.of("from %1\$s · %2\$s · in the trash since %3\$s").format(where(b.from.removePrefix(root.path).trim('/').substringBeforeLast('/', "")), size(s.binSize[b.at] ?: 0L), day(b.t)),
                        tag = "trash-${b.at}", i = k, n = s.binned.size, onClick = { toggle(trashTicks, b.at) }) {
                        tick(b.at in trashTicks, "trash-tick-${b.at}") { toggle(trashTicks, b.at) }
                    }
                }
                item {
                    val chosen = s.binned.filter { it.at in trashTicks }
                    val bytes = chosen.sumOf { s.binSize[it.at] ?: 0L }
                    val n = chosen.size
                    go(Words.of(if (armed == "restore") "Tap again to put %1\$d back" else "Put back %1\$d").format(n), "trash-restore", n > 0, "restore") {
                        trashTicks.clear(); work { withContext(Dispatchers.IO) { Clean.restore(CleanUp.trash(), chosen) { a, b -> CleanUp.scan(ctx, a, b) } } }
                    }
                    go(Words.of(if (armed == "empty") "Tap again to delete %1\$d for good (%2\$s)" else "Empty %1\$d · %2\$s").format(n, size(bytes)), "trash-empty", n > 0, "empty") {
                        trashTicks.clear(); work { withContext(Dispatchers.IO) { Clean.empty(CleanUp.trash(), chosen) } }
                    }
                }
            }
            // ---- Android's trash: its own 30 days; put back from here ----
            if (s.sys.isNotEmpty()) {
                item { header(Words.of("Android's trash · %1\$d · %2\$s").format(s.sys.size, size(s.sys.sumOf { it.size }))) }
                itemsIndexed(s.sys) { k, t ->
                    val key = t.uri.toString()
                    row(t.name, Words.of("%1\$s · Android deletes it on %2\$s").format(size(t.size), day(t.expires)), tag = "system-trash-$k", i = k, n = s.sys.size, onClick = { toggle(sysTicks, key) }) {
                        tick(key in sysTicks, "system-trash-tick-$k") { toggle(sysTicks, key) }
                    }
                }
                item {
                    val chosen = s.sys.filter { it.uri.toString() in sysTicks }
                    go(Words.of("Put back %1\$d").format(chosen.size), "system-trash-restore", chosen.isNotEmpty(), "sys") {
                        sysTicks.clear()
                        runCatching { system.launch(IntentSenderRequest.Builder(MediaStore.createTrashRequest(ctx.contentResolver, chosen.map { it.uri }, false).intentSender).build()) }
                    }
                }
            }
        }
        // what Android keeps from every app, crema included: said, never guessed at
        item { header("Out of crema's reach") }
        item { note("Other apps' caches and their Android/data folders belong to each app: Android lets no other app see or weigh them. Its own storage settings can clear them.") }
        item { row(Words.of("Open storage settings"), tag = "clean-system", nav = true, onClick = { CleanUp.system(ctx) }) }
        item { Spacer(Modifier.height(24.dp)) }
    }
}
