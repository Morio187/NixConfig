package dev.crema.launcher

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.provider.MediaStore
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog

// The laptop's taste spoon, as a phone can: a file or photo from the drawer's search on a paper (the napkin's), looked at
// before it is opened. Its own window, so back puts it away and the search behind it stays as it was. Nothing is read
// that the search hadn't: a photo's words show only if photo text search has read them
object Taste {
    class Facts(val folder: String, val size: Long, val modified: Long)
    // what the paper shows: a picture (a photo, a PDF's first page), the first lines of a text, or nothing (null)
    class Tasted(val picture: Bitmap?, val lines: String?, val facts: Facts?, val text: String?)

    fun of(ctx: Context, f: Search.Found): Tasted {
        val cr = ctx.contentResolver
        val facts = runCatching {
            cr.query(f.uri, arrayOf(MediaStore.MediaColumns.RELATIVE_PATH, MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_MODIFIED), null, null, null)?.use { c ->
                if (c.moveToFirst()) Facts((c.getString(0) ?: "").trimEnd('/'), c.getLong(1), c.getLong(2) * 1000) else null }
        }.getOrNull()
        val picture = runCatching {
            when {
                f.mime.startsWith("image/") -> android.graphics.ImageDecoder.decodeBitmap(android.graphics.ImageDecoder.createSource(cr, f.uri)) { d, info, _ ->
                    val s = 1600f / maxOf(info.size.width, info.size.height) // a 100-megapixel panorama is drawn small, never whole
                    if (s < 1) d.setTargetSize((info.size.width * s).toInt().coerceAtLeast(1), (info.size.height * s).toInt().coerceAtLeast(1))
                }
                f.mime == "application/pdf" -> cr.openFileDescriptor(f.uri, "r")!!.use { fd -> android.graphics.pdf.PdfRenderer(fd).use { r -> r.openPage(0).use { pg ->
                    val s = 1200f / maxOf(pg.width, pg.height)
                    Bitmap.createBitmap((pg.width * s).toInt().coerceAtLeast(1), (pg.height * s).toInt().coerceAtLeast(1), Bitmap.Config.ARGB_8888).apply {
                        eraseColor(android.graphics.Color.WHITE) // a page is paper: its unpainted ground is white, not see-through
                        pg.render(this, null, null, android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                    }
                } } }
                else -> null
            }
        }.getOrNull()
        val lines = if (!f.mime.startsWith("text/")) null else runCatching {
            cr.openInputStream(f.uri)!!.bufferedReader().use { r -> CharArray(3000).let { b -> String(b, 0, r.read(b).coerceAtLeast(0)) } }.lines().take(20).joinToString("\n").trimEnd()
        }.getOrNull()
        val text = if (f.mime.startsWith("image/")) f.uri.lastPathSegment?.toLongOrNull()?.let { PhotoText.text(ctx, it) } else null
        return Tasted(picture, lines, facts, text)
    }

    fun share(ctx: Context, f: Search.Found) = tryOpen(ctx, "No app can share this") {
        ctx.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType(f.mime).putExtra(Intent.EXTRA_STREAM, f.uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}

@Composable
fun TasteSpoon(look: Look, p: Palette, f: Search.Found, close: () -> Unit) {
    val ctx = LocalContext.current
    val t by produceState<Taste.Tasted?>(null, f.uri) { value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Taste.of(ctx, f) } }
    val shape = RoundedCornerShape((10 * look.world.round).dp)
    @Composable fun button(label: String, tag: String, m: Modifier, act: () -> Unit) =
        Box(m.heightIn(min = 48.dp).testTag(tag).clip(shape).background(p.sunken).clickable(role = androidx.compose.ui.semantics.Role.Button, onClick = act)
            .padding(horizontal = 14.dp, vertical = 10.dp), contentAlignment = Alignment.Center) { Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp) }
    Dialog(close) { LookText(look) {
        val fold = 22.dp
        Column(
            Modifier.fillMaxWidth().testTag("taste").drawWithContent {
                val k = fold.toPx(); val w = size.width; val h = size.height
                val paper = Path().apply { moveTo(0f, 0f); lineTo(w, 0f); lineTo(w, h - k); lineTo(w - k, h); lineTo(0f, h); this.close() }
                drawPath(paper, p.surface)
                drawContent()
                drawPath(Path().apply { moveTo(w, h - k); lineTo(w - k, h - k); lineTo(w - k, h); this.close() }, p.sunken)
                // the look's outline, so on a dark look the paper keeps its edge over the dimmed search
                drawPath(paper, p.inkFaint, style = Stroke(look.world.border.coerceAtLeast(1f).dp.toPx()))
            }.verticalScroll(rememberScrollState()).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            val s = t
            when {
                s == null -> Text(Words.of("Reading…"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                s.picture != null -> Image(s.picture.asImageBitmap(), f.name, Modifier.fillMaxWidth().heightIn(max = 360.dp).testTag("taste-picture"), contentScale = ContentScale.Fit)
                s.lines != null -> Text(s.lines, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
                    modifier = Modifier.fillMaxWidth().testTag("taste-lines").background(p.sunken, shape).padding(12.dp))
                else -> Text(Words.of("Nothing to show for this kind of file"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.testTag("taste-none"))
            }
            // a photo's words, as photo text search read them: selectable, copied only by the button
            if (s != null && f.mime.startsWith("image/")) {
                if (!PhotoText.on(ctx)) Text(Words.of("Photo text search is off"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.testTag("taste-text-off"))
                else if (!s.text.isNullOrBlank()) {
                    SelectionContainer { Text(s.text, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.testTag("taste-text")) }
                    button("Copy text", "taste-copy", Modifier) { Search.copy(ctx, s.text) }
                }
            }
            Column(Modifier.testTag("taste-details")) {
                Text(f.name, color = p.ink, fontFamily = look.world.display, fontSize = 18.sp)
                s?.facts?.let { d ->
                    if (d.folder.isNotEmpty()) Text(d.folder, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    Text(android.text.format.Formatter.formatShortFileSize(ctx, d.size) + " · " +
                        java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM, java.text.DateFormat.SHORT).format(java.util.Date(d.modified)),
                        color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                }
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                button("Open", "taste-open", Modifier.weight(1f)) { close(); Search.open(ctx, f) }
                button("Share", "taste-share", Modifier.weight(1f)) { Taste.share(ctx, f) }
            }
        }
    } }
}

// a tasting spoon from the side, in the look's ink, for the file hits' quick look: a deep oval bowl and a stem
// bending up, so at 20 dp it reads as a spoon (an outlined ring on a straight line read as a key or a magnifier)
@Composable
fun SpoonMark(ink: Color) = Canvas(Modifier.size(20.dp)) {
    val w = size.width
    drawArc(ink, 0f, 180f, true, Offset(w * 0.04f, w * 0.35f), Size(w * 0.52f, w * 0.34f))
    drawPath(Path().apply { moveTo(w * 0.56f, w * 0.52f); quadraticTo(w * 0.73f, w * 0.51f, w * 0.96f, w * 0.32f) }, ink,
        style = Stroke(1.6.dp.toPx(), cap = androidx.compose.ui.graphics.StrokeCap.Round))
}
