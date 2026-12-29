package dev.crema.launcher

import android.content.Context
import android.net.Uri
import java.io.File
import java.io.InputStream
import java.util.zip.ZipInputStream
import kotlinx.coroutines.launch

// The looks' wallpapers from one zip made on the laptop (tools/walls.js stills, packed there), into <files>/walls, where
// Walls and LiveWall read them. No cable, no permission: the user picks the zip. Only plain names of known looks are
// taken (<id>.jpg, <id>-latte.webp, <id>-espresso.webp, "house" for the house roast); paths, other names and types are
// skipped. Each picture is written to a temp file, checked to decode, then renamed over the old one, so a broken or cut
// file never replaces a good one. The user's own photo and "Wallpaper follows the look" are not touched here.
object WallImport {
    const val PER_FILE = 20L shl 20
    const val TOTAL = 300L shl 20
    val said = androidx.compose.runtime.mutableStateOf<String?>(null)

    // looks: how many looks got at least one picture; skipped: entries not taken; full: stopped at the total
    data class Done(val looks: Int, val skipped: Int, val full: Boolean)

    private val ends = listOf("-latte.webp", "-espresso.webp", ".jpg")
    // the name kept, or null: a plain file name ending in one of the three, for a known look
    fun name(entry: String, ids: Set<String>): String? {
        if (entry.isEmpty() || '/' in entry || '\\' in entry || entry.startsWith(".")) return null
        val end = ends.firstOrNull { entry.endsWith(it) } ?: return null
        return entry.takeIf { entry.removeSuffix(end) in ids }
    }

    fun unpack(input: InputStream, dir: File, ids: Set<String>, perFile: Long = PER_FILE, total: Long = TOTAL,
               decodes: (File) -> Boolean = ::decodes): Done {
        dir.mkdirs()
        val got = HashSet<String>(); var skipped = 0; var used = 0L
        ZipInputStream(input.buffered()).use { z ->
            while (true) {
                val e = z.nextEntry ?: break
                val n = if (e.isDirectory) null else name(e.name, ids)
                if (n == null) { if (!e.isDirectory) skipped++; continue }
                val tmp = File(dir, ".import-$n")
                var size = 0L; var cut = false; var over = false
                tmp.outputStream().use { out ->
                    val buf = ByteArray(64 shl 10)
                    while (true) {
                        val r = z.read(buf); if (r < 0) break
                        size += r
                        if (size > perFile) { cut = true; break }
                        if (used + size > total) { over = true; break }
                        out.write(buf, 0, r)
                    }
                }
                if (over) { tmp.delete(); return Done(got.size, skipped + 1, true) }
                if (cut || !decodes(tmp) || !tmp.renameTo(File(dir, n))) { tmp.delete(); skipped++; continue }
                used += size
                got += ends.fold(n) { s, end -> s.removeSuffix(end) }
            }
        }
        return Done(got.size, skipped, false)
    }

    // a picture that decodes (a small sample of it: the header alone says nothing about a cut file)
    fun decodes(f: File): Boolean = try {
        android.graphics.BitmapFactory.decodeFile(f.path, android.graphics.BitmapFactory.Options().apply { inSampleSize = 8 })
            ?.also { it.recycle() } != null
    } catch (e: Exception) { false } catch (e: OutOfMemoryError) { false }

    fun ids(ctx: Context) = Looks.all(ctx).map { it.id.ifEmpty { "house" } }.toSet() + "house"

    // the line the row shows afterwards
    fun said(ctx: Context, d: Done): String {
        val head = if (d.looks == 0) Words.of(ctx, "No look wallpapers in that file") else Words.of(ctx, "Wallpapers for %1\$d looks are in", d.looks)
        val tail = listOfNotNull(
            if (d.skipped > 0) Words.of(ctx, "%1\$d files skipped", d.skipped) else null,
            if (d.full) Words.of(ctx, "Stopped at 300 MB") else null)
        return (listOf(head) + tail).joinToString(" · ")
    }

    fun from(ctx: Context, uri: Uri): Done =
        ctx.contentResolver.openInputStream(uri)!!.use { unpack(it, ctx.getExternalFilesDir("walls")!!, ids(ctx)) }
}

// Home settings' row under Look: the user picks the zip; the line under it says what came in
@androidx.compose.runtime.Composable
fun WallImportRow(row: @androidx.compose.runtime.Composable (label: String, sub: String, tag: String, onClick: () -> Unit) -> Unit) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    val open = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) scope.launch {
            WallImport.said.value = try {
                val d = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { WallImport.from(ctx, uri) }
                if (d.looks > 0) Walls.imported.intValue++ // the worn look's new wallpaper goes up at once, if following is on
                WallImport.said(ctx, d)
            } catch (e: Exception) { android.util.Log.w("crema", "wallpaper import", e); Words.of(ctx, "Couldn't read that file") }
        }
    }
    row("Import looks' wallpapers", WallImport.said.value ?: Words.of("From the zip made on the laptop"), "wall-import") { open.launch(arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream")) }
}
