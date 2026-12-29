package dev.crema.launcher

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.ContentUris
import android.content.Context
import android.content.pm.PackageManager
import android.provider.MediaStore
import java.io.File

// Search text in photos: off until turned on in Home settings. The words in the photos crema may see (all, or only the
// ones the user picked) are read on the phone by Tesseract, only while it charges and rests, and kept in one private
// file in crema's own storage: never synced, never sent, gone when the switch goes off or the index is deleted
object PhotoText {
    private const val JOB = 0x70686f74 // "phot"
    private const val PREF = "photoText"
    private const val MAX = 2000 // the long side a photo is read at: screenshots' small text still reads, memory stays ~16 MB
    private val lock = Any()

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun on(ctx: Context) = prefs(ctx).getBoolean(PREF, false)
    // all photos, or "selected photos only": either is enough
    fun allowed(ctx: Context) = listOf(android.Manifest.permission.READ_MEDIA_IMAGES, android.Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED)
        .any { ctx.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }
    private fun file(ctx: Context) = File(ctx.filesDir, "photo-text.tsv")
    private fun trying(ctx: Context) = File(ctx.filesDir, "photo-text.trying")

    fun switch(ctx: Context, on: Boolean) {
        prefs(ctx).edit().putBoolean(PREF, on).commit()
        if (on) keep(ctx) else { ctx.getSystemService(JobScheduler::class.java).cancel(JOB); forget(ctx) }
    }
    // the job is not persisted (that would need the boot permission): home's start puts it back after a reboot
    fun keep(ctx: Context) {
        val js = ctx.getSystemService(JobScheduler::class.java)
        if (!on(ctx) || js.getPendingJob(JOB) != null) return
        js.schedule(JobInfo.Builder(JOB, ComponentName(ctx, PhotoTextJob::class.java))
            .setRequiresCharging(true).setRequiresDeviceIdle(true).setPeriodic(12 * 3_600_000L).build())
    }
    fun forget(ctx: Context) = synchronized(lock) { trying(ctx).delete(); file(ctx).delete() }
    fun count(ctx: Context) = synchronized(lock) { Store.read(file(ctx)).size }

    // every photo crema may see not read yet (or changed since) is read and added, one line each, so a stop loses at most
    // the photo being read; deleted photos are forgotten. Stops between photos once [stopped] says so
    fun index(ctx: Context, stopped: () -> Boolean) {
        val seen = LinkedHashMap<Long, Store.Entry>()
        ctx.contentResolver.query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, arrayOf(MediaStore.Images.Media._ID, MediaStore.Images.Media.DATE_MODIFIED, MediaStore.Images.Media.DISPLAY_NAME),
            null, null, "${MediaStore.Images.Media.DATE_MODIFIED} DESC")?.use { c ->
            while (c.moveToNext()) seen[c.getLong(0)] = Store.Entry(c.getLong(0), c.getLong(1), c.getString(2) ?: "", "")
        }
        val done = synchronized(lock) {
            if (!on(ctx)) return
            Store.recover(file(ctx), trying(ctx))
            val all = Store.read(file(ctx)); val kept = all.filterValues { seen[it.id]?.modified == it.modified }
            if (kept.size != all.size) Store.write(file(ctx), kept.values)
            kept
        }
        val todo = seen.values.filter { it.id !in done }
        if (todo.isEmpty()) return
        val api = com.googlecode.tesseract.android.TessBaseAPI()
        try {
            if (!api.init(tessdata(ctx).path, "eng+deu", com.googlecode.tesseract.android.TessBaseAPI.OEM_LSTM_ONLY)) return
            for (p in todo) {
                if (stopped() || !on(ctx)) return
                Store.mark(trying(ctx), p)
                val uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, p.id)
                val text = runCatching {
                    val bmp = android.graphics.ImageDecoder.decodeBitmap(android.graphics.ImageDecoder.createSource(ctx.contentResolver, uri)) { d, info, _ ->
                        d.allocator = android.graphics.ImageDecoder.ALLOCATOR_SOFTWARE
                        val f = MAX.toFloat() / maxOf(info.size.width, info.size.height)
                        if (f < 1) d.setTargetSize((info.size.width * f).toInt().coerceAtLeast(1), (info.size.height * f).toInt().coerceAtLeast(1))
                    }.let { if (it.config == android.graphics.Bitmap.Config.ARGB_8888) it else it.copy(android.graphics.Bitmap.Config.ARGB_8888, false) }
                    api.setImage(bmp); val t = api.getUTF8Text() ?: ""; api.clear(); bmp.recycle(); t
                }.getOrDefault("") // a photo that won't open is kept as read, with no words, so it isn't tried each night
                synchronized(lock) { if (on(ctx)) { Store.append(file(ctx), p.copy(text = text)); trying(ctx).delete() } else return }
            }
        } finally { api.recycle() }
    }
    // the language files, copied from the app once: Tesseract reads them from a folder
    private fun tessdata(ctx: Context): File {
        val dir = File(ctx.filesDir, "ocr")
        for (l in listOf("eng", "deu")) {
            val f = File(dir, "tessdata/$l.traineddata")
            if (f.isFile) continue
            f.parentFile!!.mkdirs(); val tmp = File(f.path + ".part")
            ctx.assets.open("tessdata/$l.traineddata").use { i -> tmp.outputStream().use { i.copyTo(it) } }
            tmp.renameTo(f)
        }
        return dir
    }

    // up to five photos whose words hold every word searched for, newest first, with the words around the match; only
    // photos crema may still see now (a deleted or deselected one leaves the index at the job's next run, never shows before)
    fun find(ctx: Context, q: String): List<Search.Found> {
        if (q.trim().length < 2 || !on(ctx)) return emptyList()
        val all = synchronized(lock) { Store.read(file(ctx)) } // shortcut: read anew each key; fine to some 10k photos, cache it if search lags
        val hits = all.values.filter { matches(it.text, q) }
        if (hits.isEmpty()) return emptyList()
        val seen = HashSet<Long>()
        ctx.contentResolver.query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, arrayOf(MediaStore.Images.Media._ID),
            "${MediaStore.Images.Media._ID} IN (${hits.joinToString(",") { it.id.toString() }})", null, null)?.use { c -> while (c.moveToNext()) seen += c.getLong(0) }
        return hits.filter { it.id in seen }.sortedByDescending { it.modified }.take(5).map {
            Search.Found(it.name, snippet(it.text, q), ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, it.id), "image/*")
        }
    }
    // the words read from one photo, for the taste spoon; null while off or not read yet
    fun text(ctx: Context, id: Long): String? = if (!on(ctx)) null else synchronized(lock) { Store.read(file(ctx))[id]?.text }
    internal fun words(q: String) = q.trim().lowercase().split(Regex("\\s+")).filter { it.isNotEmpty() }
    internal fun matches(text: String, q: String) = words(q).let { w -> w.isNotEmpty() && w.all { text.contains(it, ignoreCase = true) } }
    // the read text round the first searched word, on one line, cut at about [n] letters with "…" where it goes on
    internal fun snippet(text: String, q: String, n: Int = 60): String {
        val t = text.replace(Regex("\\s+"), " ").trim()
        val at = t.indexOf(words(q).firstOrNull() ?: return t.take(n), ignoreCase = true).coerceAtLeast(0)
        val from = (at - n / 3).coerceAtLeast(0); val to = (from + n).coerceAtMost(t.length)
        return (if (from > 0) "…" else "") + t.substring(from, to).trim() + (if (to < t.length) "…" else "")
    }

    // one line a photo: id, when it was last changed, its name, the words read (tabs and line breaks made spaces); a later
    // line for the same id wins
    object Store {
        data class Entry(val id: Long, val modified: Long, val name: String, val text: String)
        private fun clean(s: String) = s.replace(Regex("[\\t\\r\\n]+"), " ").trim()
        // the break goes first: a line cut by a stop mid-write stays apart from the next one, and is skipped on reading
        private fun line(e: Entry) = "\n${e.id}\t${e.modified}\t${clean(e.name)}\t${clean(e.text)}"
        private fun parse(l: String): Entry? { val p = l.split('\t', limit = 4); val id = p[0].toLongOrNull()
            return if (p.size == 4 && id != null) Entry(id, p[1].toLongOrNull() ?: 0, p[2], p[3]) else null }
        fun read(f: File): Map<Long, Entry> = if (!f.isFile) emptyMap() else LinkedHashMap<Long, Entry>().also { m ->
            f.forEachLine { l -> parse(l)?.let { m[it.id] = it } }
        }
        fun append(f: File, e: Entry) = f.appendText(line(e))
        // the photo being read, marked first: one that takes the process down (a native crash in the decoder or Tesseract)
        // is still marked at the next run, and kept as read with no words then, so it is never tried again
        fun mark(trying: File, e: Entry) = trying.writeText(line(e.copy(text = "")))
        fun recover(f: File, trying: File) {
            if (!trying.isFile) return
            trying.readLines().firstNotNullOfOrNull { parse(it) }?.let { if (read(f)[it.id]?.modified != it.modified) append(f, it) } // read and kept just before a stop: its words stay
            trying.delete()
        }
        fun write(f: File, all: Collection<Entry>) { val tmp = File(f.path + ".part"); tmp.writeText(all.joinToString("") { line(it) }); tmp.renameTo(f) }
    }
}

// runs only while the phone charges and rests (JobScheduler's own conditions); stopped, it ends after the photo it is reading
class PhotoTextJob : JobService() {
    @Volatile private var stop = false
    override fun onStartJob(params: JobParameters): Boolean {
        if (!PhotoText.on(this)) return false
        stop = false
        Thread({
            runCatching { PhotoText.index(applicationContext) { stop } }.onFailure { android.util.Log.w("crema-photo-text", "reading photos stopped", it) }
            jobFinished(params, false)
        }, "crema-photo-text").start()
        return true
    }
    override fun onStopJob(params: JobParameters): Boolean { stop = true; return true }
}
