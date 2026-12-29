package dev.crema.launcher

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// The "Wallpaper" sheet from home's long-press, as the Pixel's Wallpaper & style: the user's own photo for home, the
// lock screen or both, a lock-screen photo on its own, and how dark home lays over the wallpaper. The photo comes from
// the system's photo picker (no storage permission) and is placed on a crop screen the size of the phone's own.
@Composable
fun WallSheet(look: Look, dark: Boolean, close: () -> Unit) {
    val ctx = LocalContext.current
    val p = look.palette(dark)
    val scope = rememberCoroutineScope()
    val screen = LocalWindowInfo.current.containerSize
    var photo by remember { mutableStateOf<Bitmap?>(null) }
    var onlyLock by remember { mutableStateOf(false) }
    var note by remember { mutableStateOf<String?>(null) } // a photo that couldn't be opened says so, not nothing
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) scope.launch { photo = decode(ctx, uri, screen); note = if (photo == null) Words.of(ctx, "Couldn't open that photo") else null }
    }
    fun choose(lock: Boolean) { onlyLock = lock; pick.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
    // back steps out of the crop first, then the sheet
    BackHandler { if (photo != null) photo = null else close() }
    photo?.let { shot ->
        Crop(shot, look, p, onlyLock, cancel = { photo = null }) { close() }
        return
    }
    val r = (20 * look.world.round).dp
    @Composable fun row(label: String, sub: String, tag: String, onClick: (() -> Unit)? = null, below: @Composable () -> Unit = {}) =
        Column(Modifier.fillMaxWidth().testTag(tag).clip(RoundedCornerShape(r)).background(p.raised)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier).padding(horizontal = 16.dp, vertical = 14.dp)) {
            Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
            Text(Words.of(sub), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
            below()
        }
    LazyColumn(Modifier.fillMaxSize().testTag("wallpaper").background(Veil.of(p)).pageInsets().padding(start = 16.dp, top = 16.dp, end = 16.dp), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item { Text(Words.of("Wallpaper"), color = p.ink, fontFamily = look.world.display, fontSize = 26.sp.base, modifier = Modifier.padding(start = 6.dp, bottom = 8.dp)) }
        item { row("Choose a photo", note.takeIf { !onlyLock } ?: "For home, the lock screen or both", "wall-photo", onClick = { choose(false) }) }
        item { row("Lock screen photo", note.takeIf { onlyLock } ?: "Only the lock screen: home keeps its wallpaper", "wall-lock", onClick = { choose(true) }) }
        item {
            row("Darken behind home", Words.of("%1\$s: icons and words stand out on a bright photo").format("${(WallDim.amount * 100).roundToInt()} %"), "wall-dim") {
                Slider(WallDim.amount, { WallDim.set(ctx, it) }, valueRange = 0f..0.5f, modifier = Modifier.testTag("wall-dim-slider"),
                    colors = SliderDefaults.colors(thumbColor = p.accent, activeTrackColor = p.accent, inactiveTrackColor = p.sunken))
            }
        }
        item {
            Row(Modifier.fillMaxWidth().testTag("wall-tint").clip(RoundedCornerShape(r)).background(p.raised).clickable { DayWash.set(ctx, !DayWash.on) }
                .padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(Words.of("Wallpaper follows the day"), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                    Text(Words.of("A rose wash at dawn, amber at dusk, a deep roast at night, as on the laptop; the wallpaper itself stays"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                }
                androidx.compose.material3.Switch(DayWash.on, { DayWash.set(ctx, it) }, colors = switchColors(p), modifier = Modifier.padding(start = 12.dp))
            }
        }
        if (Walls.own(ctx)) item {
            Text(Words.of("Your photo stays when you pick a look. To let looks change the wallpaper again, turn on “Wallpaper follows the look” in Looks."),
                color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(horizontal = 6.dp, vertical = 8.dp))
        }
    }
}

// The Looks sheet's first row: following on or off, and while the user's own photo is up, that a look leaves it be
@Composable
fun WallFollowsRow(look: Look, p: Palette) {
    val ctx = LocalContext.current
    var follows by remember { mutableStateOf(Walls.on(ctx)) }
    val own = remember(follows) { Walls.own(ctx) }
    val feel = LocalHapticFeedback.current
    Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(Words.of("Wallpaper follows the look"), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
            if (own) Text(Words.of("Off: your photo stays. On: the look's wallpaper replaces it"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.testTag("wall-own"))
        }
        Switch(follows, { follows = it; Haptics.toggle(feel, it); Walls.follows(ctx, it) }, colors = switchColors(p))
    }
}

// at most twice the size that covers the screen: room to zoom in, never a 200 MB decode of a 50 MP photo. ImageDecoder
// turns it as the camera held it (EXIF)
internal suspend fun decode(ctx: Context, uri: Uri, screen: IntSize): Bitmap? = withContext(Dispatchers.IO) {
    try {
        ImageDecoder.decodeBitmap(ImageDecoder.createSource(ctx.contentResolver, uri)) { d, info, _ ->
            val w = info.size.width; val h = info.size.height
            val s = min(1f, 2f * max(screen.width / w.toFloat(), screen.height / h.toFloat()))
            d.setTargetSize(max(1, (w * s).roundToInt()), max(1, (h * s).roundToInt()))
            d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE // cropped and compressed after: a hardware bitmap can't be read back
        }
    } catch (e: Exception) { android.util.Log.w("crema", "photo", e); null } // unreadable, gone or refused: the sheet says so
    catch (e: OutOfMemoryError) { android.util.Log.w("crema", "photo", e); null } // the size is capped above; a broken header can still claim more
}

// where the photo sits: zoom over its cover size (1 fills the screen) and its shift from the middle, in px. Read only in
// graphicsLayer, so a drag or pinch redraws one layer and recomposes nothing
internal class Frame(val bw: Int, val bh: Int) {
    var z by mutableFloatStateOf(1f)
    var tx by mutableFloatStateOf(0f)
    var ty by mutableFloatStateOf(0f)
    private fun cover(box: IntSize) = max(box.width / bw.toFloat(), box.height / bh.toFloat())

    // c: the fingers' centre from the box's middle. The point that was under them stays under them, and the photo
    // always covers the screen: no edge ever shows
    fun move(c: Offset, pan: Offset, zoom: Float, box: IntSize) {
        val z1 = (z * zoom).coerceIn(1f, 4f)
        val k = z1 / z
        val s = cover(box) * z1
        val mx = max(0f, (bw * s - box.width) / 2); val my = max(0f, (bh * s - box.height) / 2)
        tx = (c.x - (c.x - pan.x - tx) * k).coerceIn(-mx, mx)
        ty = (c.y - (c.y - pan.y - ty) * k).coerceIn(-my, my)
        z = z1
    }

    // the part of the photo on screen now, in its own pixels
    fun cut(photo: Bitmap, box: IntSize): Bitmap {
        val s = cover(box) * z
        val w = (box.width / s).roundToInt().coerceIn(1, bw); val h = (box.height / s).roundToInt().coerceIn(1, bh)
        val l = (bw / 2f - tx / s - w / 2f).roundToInt().coerceIn(0, bw - w); val t = (bh / 2f - ty / s - h / 2f).roundToInt().coerceIn(0, bh - h)
        return Bitmap.createBitmap(photo, l, t, w, h)
    }
}

// The photo fills the screen exactly as it will behind home: drag to move, pinch to zoom, then where it goes
@Composable
private fun Crop(photo: Bitmap, look: Look, p: Palette, onlyLock: Boolean, cancel: () -> Unit, done: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val img = remember(photo) { photo.asImageBitmap() }
    val f = remember(photo) { Frame(photo.width, photo.height) }
    var box by remember { mutableStateOf(IntSize.Zero) }
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape((22 * look.world.round).dp)
    fun set(which: Int) {
        if (busy || box == IntSize.Zero) return
        busy = true; failed = false
        scope.launch {
            try { Walls.setOwn(ctx, withContext(Dispatchers.Default) { f.cut(photo, box) }, which); done() }
            catch (_: java.io.IOException) { busy = false; failed = true } // the old wallpaper stays; the user can try again
        }
    }
    Box(Modifier.fillMaxSize().testTag("wall-crop").background(Color.Black)
        .onSizeChanged { box = it }
        .pointerInput(photo) { detectTransformGestures { c, pan, zoom, _ -> f.move(c - Offset(size.width / 2f, size.height / 2f), pan, zoom, size) } }) {
        Image(img, null, Modifier.fillMaxSize().graphicsLayer { scaleX = f.z; scaleY = f.z; translationX = f.tx; translationY = f.ty }, contentScale = ContentScale.Crop)
        Text(Words.of("Cancel"), color = Color.White, fontFamily = look.world.ui, fontSize = 15.sp,
            modifier = Modifier.statusBarsPadding().padding(12.dp).clip(shape).background(Color.Black.copy(alpha = 0.35f)).clickable(onClick = cancel).padding(horizontal = 16.dp, vertical = 10.dp))
        // a shade under the choices, so they read on any photo
        Column(Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.6f))))
            .navigationBarsPadding().padding(start = 20.dp, end = 20.dp, top = 48.dp, bottom = 20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(Words.of(if (failed) "The wallpaper couldn't be set. Try again" else if (busy) "Setting…" else "Drag to move, pinch to zoom"),
                color = Color.White.copy(alpha = 0.85f), fontFamily = look.world.ui, fontSize = 13.sp)
            Spacer(Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                @Composable fun choice(label: String, which: Int, tag: String, main: Boolean) =
                    Text(Words.of(label), color = if (main) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 15.sp,
                        modifier = Modifier.testTag(tag).clip(shape).background(if (main) p.accent else p.raised)
                            .clickable(enabled = !busy) { set(which) }.padding(horizontal = 18.dp, vertical = 12.dp))
                if (onlyLock) choice("Set on lock screen", WallpaperManager.FLAG_LOCK, "wall-set-lock", true)
                else {
                    choice("Home", WallpaperManager.FLAG_SYSTEM, "wall-set-home", false)
                    choice("Lock screen", WallpaperManager.FLAG_LOCK, "wall-set-lock", false)
                    choice("Both", WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK, "wall-set-both", true)
                }
            }
        }
    }
}
