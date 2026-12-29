package dev.crema.launcher

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.provider.MediaStore
import android.widget.Toast
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.drag
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

// The laptop's order pad (OrderPad.qml): a napkin to draw on with a finger or a pen. Keep saves it as a picture in
// Pictures/Napkins, Throw away wipes it. A tap beside it does nothing, and back only puts it away with the drawing on it.
// shortcut: the drawing lives as long as the launcher's process, save the strokes if one ever gets lost
object PadInk {
    val strokes = mutableListOf<Path>()
    var turn by mutableIntStateOf(0) // a Path is no state: this says that the ink changed
    fun wipe() { strokes.clear(); turn++ }
}

@Composable
fun Pad(look: Look, p: Palette, close: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val picture = rememberGraphicsLayer()
    var keeping by remember { mutableStateOf(false) }
    val drawn = PadInk.turn >= 0 && PadInk.strokes.isNotEmpty()
    Dialog(close, DialogProperties(dismissOnClickOutside = false)) { LookText(look) {
        Column(Modifier.fillMaxWidth().background(p.surface).padding(20.dp), Arrangement.spacedBy(12.dp)) {
            Text(look.world.word("orderpad", "Order pad"), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp.base)
            Canvas(
                Modifier.fillMaxWidth().height(360.dp).testTag("pad").semantics { contentDescription = "Napkin to draw on" }
                    .drawWithContent { picture.record { this@drawWithContent.drawContent() }; drawLayer(picture) }
                    .clipToBounds().background(p.raised)
                    .pointerInput(Unit) {
                        awaitEachGesture {
                            val down = awaitFirstDown()
                            if (keeping) return@awaitEachGesture
                            val at = down.position
                            val path = Path().apply { moveTo(at.x, at.y); lineTo(at.x, at.y) } // a tap leaves a dot
                            PadInk.strokes += path; PadInk.turn++
                            drag(down.id) { c ->
                                c.historical.forEach { path.lineTo(it.position.x, it.position.y) }
                                path.lineTo(c.position.x, c.position.y)
                                c.consume(); PadInk.turn++
                            }
                        }
                    },
            ) {
                PadInk.turn
                val pen = Stroke(2.6.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
                PadInk.strokes.forEach { drawPath(it, p.ink, style = pen) }
            }
            Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp, androidx.compose.ui.Alignment.End)) {
                Press(if (drawn) "Throw away" else "Put away", look, p, fill = false, on = !keeping) { if (drawn) PadInk.wipe() else close() }
                Press("Keep", look, p, on = drawn && !keeping) {
                    keeping = true
                    scope.launch(Dispatchers.Main.immediate) { // the message needs the main thread, which a test's own dispatcher leaves
                        val kept = runCatching { val b = picture.toImageBitmap().asAndroidBitmap(); withContext(Dispatchers.IO) { keepNapkin(ctx, b) } }.isSuccess
                        Toast.makeText(ctx, if (kept) "Napkin kept in Pictures/Napkins" else "Couldn't save the napkin. It's still on the pad", Toast.LENGTH_SHORT).show()
                        keeping = false
                        if (kept) { PadInk.wipe(); close() }
                    }
                }
            }
        }
    } }
}

// an app may add its own pictures without a permission. Pending until it is whole, and gone again if writing fails
private fun keepNapkin(ctx: Context, b: Bitmap) {
    val r = ctx.contentResolver
    val uri = r.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, ContentValues().apply {
        put(MediaStore.Images.Media.DISPLAY_NAME, "napkin-${System.currentTimeMillis()}.png")
        put(MediaStore.Images.Media.MIME_TYPE, "image/png")
        put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Napkins")
        put(MediaStore.Images.Media.IS_PENDING, 1)
    })!!
    try {
        r.openOutputStream(uri)!!.use { check(b.compress(Bitmap.CompressFormat.PNG, 100, it)) }
        r.update(uri, ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }, null, null)
    } catch (e: Exception) { r.delete(uri, null, null); throw e }
}
