package dev.crema.launcher

import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.nio.file.Files
import java.nio.file.LinkOption
import java.security.MessageDigest

// The Clean up page's rules (CleanUp.kt), on a plain file tree so the tests need no phone, and its moves, undo and trash on
// java.io alone. Sorting is the laptop's (crema/services/sortdl.py): the same types, a taken name gets " (2)", " (3)", …,
// nothing is overwritten. On the phone it files every folder the user made, not only Downloads, into one place per type.
// Nothing here runs by itself and nothing is deleted except a confirmed emptying of crema's trash.
object Clean {
    // a file or folder; path is relative to the root, "/"-joined, "" for the root. A link is never opened or followed
    class Node(val name: String, val path: String, val size: Long, val mtime: Long, val isDir: Boolean,
               val children: List<Node> = emptyList(), val link: Boolean = false, val hash: () -> String? = { null }) {
        val total: Long by lazy { if (isDir) children.sumOf { it.total } else size }
        val newest: Long by lazy { (children.map { it.newest } + mtime).max() }
        // holds something: a file, a link or anything hidden (a folder with only .nomedia in it is not empty)
        val holds: Boolean by lazy { !isDir || name.startsWith(".") || children.any { it.holds } }
    }

    const val DAY = 86_400_000L
    const val RECENT_DAYS = 30 // anything changed since is never offered (installers and empty folders aside)
    const val STALE_DAYS = 180 // a folder with nothing changed for this long
    const val LARGE_DAYS = 90
    const val LARGE = 100L * 1024 * 1024
    const val TRASH_DAYS = 30 // crema's trash offers emptying from here on, never empties itself
    const val KEEP = 10 // sorts remembered for undo, as sortdl.py

    // sortdl.py's KINDS, word for word
    val KINDS = linkedMapOf(
        "Images" to "jpg jpeg png gif webp heic heif bmp tif tiff svg xcf avif psd ico",
        "Documents" to "pdf doc docx odt rtf txt md tex epub xls xlsx ods csv ppt pptx odp",
        "Archives" to "zip tar gz tgz bz2 xz zst 7z rar",
        "Audio" to "mp3 wav flac ogg opus m4a aac",
        "Video" to "mp4 mkv webm mov avi m4v",
        "Programs" to "iso img deb rpm appimage exe msi dmg apk jar",
    )
    private val EXT = KINDS.flatMap { (k, v) -> v.split(' ').map { it to k } }.toMap()
    // the phone's own folder for each type: one place for the whole phone
    val PLACE = mapOf("Images" to "Pictures", "Documents" to "Documents", "Archives" to "Download/Archives",
        "Audio" to "Music", "Video" to "Movies", "Programs" to "Download/Installers")

    fun kind(name: String): String? = if (name.startsWith(".")) null else EXT[ext(name).lowercase()]
    private fun ext(name: String) = name.substringAfterLast('.', "").takeIf { name.lastIndexOf('.') > 0 } ?: ""
    private fun stem(name: String) = if (name.lastIndexOf('.') > 0) name.substringBeforeLast('.').removeSuffix(".tar") else name

    // Android's own top-level folders: never "unused", even empty
    val STANDARD = setOf("Alarms", "Audiobooks", "DCIM", "Documents", "Download", "Movies", "Music", "Notifications", "Pictures", "Podcasts", "Recordings", "Ringtones")
    private val PHOTOS = setOf("dcim", "pictures", "movies", "screenshots", "camera")
    val MESSENGERS = setOf("whatsapp", "whatsapp business", "telegram", "telegram x", "signal", "threema", "viber", "discord", "wire", "element", "wechat", "kakaotalk", "line", "messenger", "snapchat")
    private val RECORDERS = setOf("screenshots", "screen recordings", "screenrecorder", "recordings", "recorder", "call recordings", "sound recorder", "soundrecorder")
    private val SOUNDS = setOf("Alarms", "Notifications", "Ringtones", "Podcasts", "Audiobooks")
    // folders a known app keeps under its own name, not its package's
    val KNOWN = mapOf("Snapseed" to "com.niksoftware.snapseed", "Kiwix" to "org.kiwix.kiwixmobile", "Tachiyomi" to "eu.kanade.tachiyomi",
        "SHAREit" to "com.lenovo.anyshare.gps", "Xender" to "cn.xender")
    const val TRASH = ".crema-trash"

    // why sorting leaves a folder where it is; null: it may be sorted. say: the page's language (Words), English without
    fun alone(n: Node, depth: Int, installed: Set<String>, say: (String) -> String = { it }): String? {
        val low = n.name.lowercase()
        return when {
            n.name.startsWith(".") -> say("Hidden")
            depth == 1 && n.name == "Android" -> say("Apps' own files: Android keeps them to each app")
            depth == 1 && n.name == "DCIM" -> say("The camera's photos: the gallery reads them here")
            depth == 1 && n.name in SOUNDS -> say("The phone plays its sounds from here")
            low in MESSENGERS -> say("%1\$s files its own media here").format(n.name)
            low in RECORDERS -> say("Android or an app files these itself")
            low == "crema" -> say("crema's own files")
            n.name in installed || KNOWN[n.name]?.let { it in installed } == true -> say("An installed app files these itself")
            else -> null
        }
    }

    private val PROJECT = setOf("package.json", "build.gradle", "build.gradle.kts", "settings.gradle", "settings.gradle.kts", "pom.xml", "Cargo.toml",
        "go.mod", "Makefile", "CMakeLists.txt", "pyproject.toml", "setup.py", "index.html", "index.htm")
    private val MEDIA = setOf("Images", "Audio", "Video")
    // why a folder is one thing that sorting must not pull apart; null: its files may go their ways
    fun unit(n: Node, siblings: List<Node>, depth: Int, say: (String) -> String = { it }): String? {
        if (depth == 0 || (depth == 1 && n.name in STANDARD)) return null
        val names = n.children.map { it.name }.toSet()
        val files = n.children.filter { !it.isDir && !it.name.startsWith(".") }
        return when {
            ".nomedia" in names -> say("Marked to stay together (.nomedia)")
            ".git" in names -> say("A git project")
            names.any { it in PROJECT } -> say("A project or a web page")
            n.name.endsWith("_files") && siblings.any { !it.isDir && stem(it.name) == n.name.removeSuffix("_files") && ext(it.name).lowercase().startsWith("htm") } -> say("A saved web page's files")
            siblings.any { !it.isDir && kind(it.name) == "Archives" && stem(it.name) == n.name } -> say("Unpacked from an archive beside it")
            files.size >= 2 && n.children.none { it.isDir } && files.all { kind(it.name) in MEDIA } -> say("An album")
            else -> null
        }
    }

    class Move(val from: String, val to: String) { override fun toString() = "$from -> $to" }
    class Kept(val path: String, val why: String, val size: Long)
    class Plan(val moves: List<Move>, val alone: List<Kept>, val units: List<Kept>)

    // what sorting would do: each loose file of a known type into its type's place, unless it is already somewhere in it
    fun plan(root: Node, installed: Set<String> = emptySet(), say: (String) -> String = { it }): Plan {
        val moves = mutableListOf<Move>(); val left = mutableListOf<Kept>(); val units = mutableListOf<Kept>()
        val taken = HashSet<String>()
        fun all(n: Node) { taken += n.path; n.children.forEach(::all) }
        all(root)
        fun walk(d: Node, depth: Int) {
            for (c in d.children.sortedBy { it.name }) {
                if (c.link) continue
                if (c.isDir) {
                    val why = alone(c, depth + 1, installed, say)
                    val whole = if (why == null) unit(c, d.children, depth + 1, say) else null
                    if (why != null) left += Kept(c.path, why, c.total)
                    else if (whole != null) units += Kept(c.path, whole, c.total)
                    else walk(c, depth + 1)
                    continue
                }
                val place = PLACE[kind(c.name) ?: continue]!!
                if (c.path.startsWith("$place/")) continue
                val to = free("$place/${c.name}") { it in taken }
                taken += to
                moves += Move(c.path, to)
            }
        }
        walk(root, 0)
        return Plan(moves, left, units)
    }

    // sortdl.py's free(): the name, or the first "stem (n).ext" from 2 on that nothing holds
    fun free(path: String, taken: (String) -> Boolean): String {
        val slash = path.lastIndexOf('/') + 1
        val dot = path.lastIndexOf('.').takeIf { it > slash } ?: path.length
        var p = path; var i = 2
        while (taken(p)) { p = path.substring(0, dot) + " ($i)" + path.substring(dot); i++ }
        return p
    }

    enum class Why { EMPTY, LEFTOVER, GUESS, STALE, INSTALLER, LARGE, DUPLICATE }
    // a thing offered for the trash, with each reason and its detail (the app's package, the twin's path)
    class Item(val node: Node, val why: Map<Why, String>)

    private val TLD = setOf("com", "org", "net", "io", "de", "at", "ch", "cn", "app", "dev", "me", "eu", "co", "tv", "uk", "fr", "jp")
    private val PKG = Regex("[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+")
    private val PKG_IN = Regex("[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*){2,}")
    // the app a folder was left by, if it isn't installed: LEFTOVER only on a clear match (a package's exact name, or a
    // known app's folder), GUESS on a looser one
    fun leftover(name: String, installed: Set<String>): Pair<Why, String>? {
        fun gone(pkg: String) = pkg !in installed
        KNOWN[name]?.let { return if (gone(it)) Why.LEFTOVER to it else null }
        KNOWN.entries.firstOrNull { it.key.equals(name, true) }?.let { return if (gone(it.value)) Why.GUESS to it.value else null }
        if (PKG.matches(name)) {
            if (!gone(name)) return null
            return (if (name.count { it == '.' } >= 2 || name.substringBefore('.') in TLD) Why.LEFTOVER else Why.GUESS) to name
        }
        PKG_IN.find(name.lowercase())?.value?.let { return if (gone(it)) Why.GUESS to it else null }
        return null
    }

    // everything offered for the trash, none of it ticked: the page ticks nothing itself
    // an unused folder's why and preview, as the laptop's (sortdl.py stale): whole months since anything in it changed,
    // and its first names (hidden ones never shown)
    fun months(newest: Long, now: Long) = ((now - newest) / (30.44 * DAY)).toInt()
    fun preview(n: Node, k: Int = 3) = n.children.map { it.name }.filter { !it.startsWith(".") }.sorted().take(k)

    fun find(root: Node, now: Long, installed: Set<String> = emptySet()): List<Item> {
        val out = LinkedHashMap<String, Pair<Node, MutableMap<Why, String>>>()
        fun add(n: Node, w: Why, note: String = "") { out.getOrPut(n.path) { n to LinkedHashMap() }.second[w] = note }
        val files = mutableListOf<Node>()
        fun old(n: Node, days: Int) = now - n.newest >= days * DAY
        fun walk(d: Node, depth: Int, photo: Boolean) {
            for (c in d.children) {
                val low = c.name.lowercase()
                // never listed, nor anything in them: links, hidden things, Android/, messengers, crema's own
                if (c.link || c.name.startsWith(".") || (depth == 0 && c.name == "Android") || low in MESSENGERS || low == "crema") continue
                if (!c.isDir) {
                    if (!c.path.startsWith("DCIM/")) files += c // the camera's own: never large or a twin, not even the one kept
                    if (low.endsWith(".apk") && c.path.startsWith("Download/")) add(c, Why.INSTALLER)
                    continue
                }
                val inPhoto = photo || low in PHOTOS
                if (!inPhoto && !(depth == 0 && c.name in STANDARD)) {
                    val left = leftover(c.name, installed)
                    if (!c.holds) { add(c, Why.EMPTY); left?.let { add(c, it.first, it.second) }; continue }
                    if (old(c, RECENT_DAYS)) {
                        left?.let { add(c, it.first, it.second) }
                        if (old(c, STALE_DAYS)) add(c, Why.STALE)
                    }
                    if (c.path in out) continue // offered whole: nothing in it is offered again
                }
                walk(c, depth + 1, inPhoto)
            }
        }
        walk(root, 0, false)
        for (f in files) if (f.size >= LARGE && old(f, LARGE_DAYS)) add(f, Why.LARGE)
        // exact twins: the same size first, then the same hash; the oldest stays, the others are offered
        for (same in files.filter { it.size > 0 }.groupBy { it.size }.values) {
            if (same.size < 2) continue
            for (twins in same.groupBy { it.hash() }.filterKeys { it != null }.values) {
                if (twins.size < 2) continue
                val keep = twins.minWith(compareBy({ it.mtime }, { it.path }))
                for (t in twins) if (t !== keep && old(t, RECENT_DAYS)) add(t, Why.DUPLICATE, keep.path)
            }
        }
        return out.values.map { (n, w) -> Item(n, w) }
    }

    // ---- on disk: plain java.io, so the JVM tests run it on a temp folder ----

    fun there(f: File) = Files.exists(f.toPath(), LinkOption.NOFOLLOW_LINKS)
    private fun isLink(f: File) = Files.isSymbolicLink(f.toPath())

    // a folder read as a tree; links, hidden folders and the top's Android/ are named but never opened
    fun read(f: File, path: String = "", depth: Int = 0): Node {
        val link = isLink(f)
        val dir = !link && f.isDirectory
        val open = dir && (depth == 0 || (!f.name.startsWith(".") && !(depth == 1 && f.name == "Android")))
        val kids = if (open) f.listFiles().orEmpty().sortedBy { it.name }.map { read(it, if (path.isEmpty()) it.name else "$path/${it.name}", depth + 1) } else emptyList()
        return Node(f.name, path, if (dir || link) 0 else f.length(), f.lastModified(), dir, kids, link, hash = { if (dir || link) null else sha(f) })
    }
    private fun sha(f: File): String? = runCatching {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { s -> val b = ByteArray(1 shl 16); while (true) { val n = s.read(b); if (n < 0) break; md.update(b, 0, n) } }
        md.digest().joinToString("") { "%02x".format(it) }
    }.getOrNull()

    // one line, flushed to the disk before the move it names is made
    private fun append(journal: File, line: String) {
        journal.parentFile?.mkdirs()
        FileOutputStream(journal, true).use { it.write((line + "\n").toByteArray()); it.fd.sync() }
    }
    private fun lines(journal: File) = runCatching { journal.readLines() }.getOrDefault(emptyList()).filter { it.isNotBlank() }
    private fun rewrite(journal: File, lines: List<String>) {
        journal.parentFile?.mkdirs()
        val tmp = File(journal.path + ".tmp")
        tmp.writeText(lines.joinToString("") { it + "\n" })
        if (!tmp.renameTo(journal)) tmp.delete()
    }
    // a move that never replaces anything; a file keeps its modified date
    private fun move(from: File, to: File): Boolean {
        to.parentFile?.mkdirs()
        val t = from.lastModified()
        return runCatching { Files.move(from.toPath(), to.toPath(), LinkOption.NOFOLLOW_LINKS) }.isSuccess.also { if (it && !isLink(to)) to.setLastModified(t) }
    }

    // a sort: {"run":t} then [from, to] per move, each written before the move. A run stopped halfway is still undone
    class Run(val t: Long, val moves: List<Pair<String, String>>)
    fun runs(journal: File): List<Run> {
        val out = mutableListOf<Pair<Long, MutableList<Pair<String, String>>>>()
        for (l in lines(journal)) runCatching {
            if (l.startsWith("{")) out += JSONObject(l).getLong("run") to mutableListOf()
            else JSONArray(l).let { a -> out.lastOrNull()?.second?.add(a.getString(0) to a.getString(1)) }
        } // a torn last line is skipped
        return out.map { Run(it.first, it.second) }
    }
    private fun lines(run: Run) = listOf(JSONObject().put("run", run.t).toString()) + run.moves.map { JSONArray().put(it.first).put(it.second).toString() }

    fun sort(root: File, moves: List<Move>, journal: File, now: Long, moved: (File, File) -> Unit = { _, _ -> }): Int {
        rewrite(journal, runs(journal).takeLast(KEEP - 1).flatMap(::lines))
        append(journal, JSONObject().put("run", now).toString())
        var n = 0
        for (m in moves) {
            val src = File(root, m.from)
            if (!src.isFile || isLink(src)) continue
            val dst = File(free(File(root, m.to).path) { there(File(it)) }) // taken since the plan: the next free name
            append(journal, JSONArray().put(src.path).put(dst.path).toString())
            if (move(src, dst)) { moved(src, dst); n++ }
        }
        return n
    }

    class Back(val back: Int, val missing: Int)
    fun undo(journal: File, i: Int, moved: (File, File) -> Unit = { _, _ -> }): Back {
        val runs = runs(journal)
        if (i !in runs.indices) return Back(0, 0)
        var back = 0; var missing = 0
        for ((from, to) in runs[i].moves.reversed()) {
            val src = File(from); val dst = File(to)
            when {
                there(dst) && !there(src) -> if (move(dst, src)) { moved(dst, src); back++ } else missing++
                !there(dst) && there(src) -> back++ // the run stopped before this move: it never left
                else -> missing++ // moved on since, or something new took its old name
            }
        }
        rewrite(journal, runs.filterIndexed { k, _ -> k != i }.flatMap(::lines))
        return Back(back, missing)
    }

    // crema's trash, a hidden folder in shared storage: each thing under <trash>/<time>/, and a journal line
    // [from, at, time] written before it moves. Kept until the user empties it; offered for emptying after TRASH_DAYS
    class Binned(val from: String, val at: String, val t: Long)
    private fun journalOf(trash: File) = File(trash, "trash.json")
    fun binned(trash: File): List<Binned> = lines(journalOf(trash)).mapNotNull { l ->
        runCatching { JSONArray(l).let { Binned(it.getString(0), it.getString(1), it.getLong(2)) } }.getOrNull()
    }.filter { there(File(it.at)) }
    private fun keep(trash: File, gone: Set<String>) = rewrite(journalOf(trash), binned(trash).filter { it.at !in gone }.map { JSONArray().put(it.from).put(it.at).put(it.t).toString() })

    fun bin(trash: File, items: List<File>, now: Long, moved: (File, File) -> Unit = { _, _ -> }): Int {
        var n = 0
        for (f in items) {
            if (!there(f)) continue
            val at = File(free(File(trash, "$now/${f.name}").path) { there(File(it)) })
            append(journalOf(trash), JSONArray().put(f.path).put(at.path).put(now).toString())
            if (move(f, at)) { moved(f, at); n++ }
        }
        return n
    }
    fun restore(trash: File, items: List<Binned>, moved: (File, File) -> Unit = { _, _ -> }): Int {
        var n = 0; val gone = HashSet<String>()
        for (b in items) {
            val at = File(b.at)
            val to = File(free(b.from) { there(File(it)) }) // its old name taken meanwhile: a number, never an overwrite
            if (move(at, to)) { moved(at, to); gone += b.at; n++ }
        }
        keep(trash, gone)
        tidy(trash)
        return n
    }
    fun expired(items: List<Binned>, now: Long) = items.filter { now - it.t >= TRASH_DAYS * DAY }
    // the only deletion crema does: what the user confirmed, emptied from its trash. Links are removed, never followed
    fun empty(trash: File, items: List<Binned>): Int {
        val inside = trash.canonicalPath + File.separator
        var n = 0; val gone = HashSet<String>()
        for (b in items) {
            val at = File(b.at)
            // only what really sits in the trash (its folder resolved, so a link can't lead out of it)
            if (!(at.parentFile?.canonicalPath + File.separator).startsWith(inside)) continue
            if (wipe(at)) { gone += b.at; n++ }
        }
        keep(trash, gone)
        tidy(trash)
        return n
    }
    private fun wipe(f: File): Boolean {
        if (!isLink(f) && f.isDirectory) f.listFiles().orEmpty().forEach { wipe(it) }
        return f.delete()
    }
    // the trash's emptied time folders go
    private fun tidy(trash: File) = trash.listFiles().orEmpty().filter { it.isDirectory && !isLink(it) && it.list().isNullOrEmpty() }.forEach { it.delete() }
}
