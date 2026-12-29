package dev.crema.launcher

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.google.zxing.BarcodeFormat
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.MultiFormatReader
import com.google.zxing.PlanarYUVLuminanceSource
import com.google.zxing.common.HybridBinarizer

// Pairing with the laptop: `node crema/sync/laptop.mjs pair` shows a QR code, the sheet's camera reads it (CameraX and
// ZXing, on the phone only: no Play services, nothing sent anywhere). Pasting the code's text still works without a camera.
@Composable
fun Pairing(look: Look, p: Palette, radius: Dp, done: (Boolean) -> Unit) {
    val ctx = LocalContext.current
    val haptics = LocalHapticFeedback.current
    var code by remember { mutableStateOf("") }
    var wrong by remember { mutableStateOf(false) }
    var camera by remember { mutableStateOf(ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) }
    var refused by remember { mutableStateOf(false) }
    var broken by remember { mutableStateOf(!backCamera(ctx)) } // no camera to open (CameraX would retry for seconds first)
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { camera = it; refused = !it }
    val ui = { s: Float -> TextStyle(color = p.inkSoft, fontFamily = look.world.ui, fontSize = s.sp) }
    val accept = { text: String ->
        if (Sync.pair(ctx, text)) { Haptics.play(haptics, HapticFeedbackType.Confirm, "paired"); done(true) } else wrong = true
    }
    Box(Modifier.fillMaxSize().background(p.surface.copy(alpha = 0.6f)).clickable { done(false) }, contentAlignment = Alignment.Center) {
        Column(Modifier.fillMaxWidth(0.88f).background(p.raised, RoundedCornerShape(radius)).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape(radius))
            .clickable(enabled = false) {}.padding(18.dp)) {
            Text("Pair with the laptop", color = p.ink, fontFamily = look.world.display, fontSize = 22.sp.base)
            Text("On the laptop, run crema's pairing (node crema/sync/laptop.mjs pair) and point the camera at its code.",
                style = ui(13f), modifier = Modifier.padding(vertical = 10.dp))
            val frame = Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(radius)).background(p.sunken, RoundedCornerShape(radius))
            if (camera && !broken) Scanner(frame.border(2.dp, p.accent.copy(alpha = 0.7f), RoundedCornerShape(radius)).testTag("pair-camera"), { broken = true }) { if (!wrong) accept(it) }
            else Box(frame.clickable(enabled = !camera) { ask.launch(Manifest.permission.CAMERA) }.testTag(if (camera) "pair-no-camera" else "pair-ask"), contentAlignment = Alignment.Center) {
                Text(when { camera -> "The camera can't be opened. Paste the code below."
                    refused -> "The camera wasn't allowed. Paste the code below, or allow the camera in crema's app info."
                    else -> "Scan the laptop's code" }, style = ui(15f).copy(color = if (camera || refused) p.inkSoft else p.ink), modifier = Modifier.padding(20.dp))
            }
            Text("Or paste its text", style = ui(12f).copy(color = p.inkFaint), modifier = Modifier.padding(top = 14.dp, bottom = 6.dp))
            BasicTextField(code, { code = it; wrong = false }, textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp),
                cursorBrush = SolidColor(p.accent), singleLine = true,
                modifier = Modifier.fillMaxWidth().background(p.sunken, RoundedCornerShape(radius)).padding(12.dp).testTag("pair-paste"))
            if (wrong) Text("That isn't a crema pairing code.", color = p["cherry"], fontFamily = look.world.ui, fontSize = 13.sp,
                modifier = Modifier.padding(top = 8.dp).clickable { wrong = false }) // a tap scans again
            Text("Pair", color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp,
                modifier = Modifier.padding(top = 14.dp).align(Alignment.End).background(p.accent, RoundedCornerShape(radius))
                    .clickable { accept(code) }.padding(horizontal = 18.dp, vertical = 10.dp))
        }
    }
}

// the back camera's preview, each frame's brightness plane read for a QR code; bound to the sheet's lifetime
@Composable
private fun Scanner(modifier: Modifier, broken: () -> Unit, found: (String) -> Unit) {
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val onFound by rememberUpdatedState(found)
    val view = remember { PreviewView(ctx).apply { scaleType = PreviewView.ScaleType.FILL_CENTER } }
    DisposableEffect(owner) {
        val future = ProcessCameraProvider.getInstance(ctx)
        val main = ContextCompat.getMainExecutor(ctx)
        val worker = java.util.concurrent.Executors.newSingleThreadExecutor()
        var provider: ProcessCameraProvider? = null
        var gone = false
        future.addListener({
            if (gone) return@addListener
            val pv = runCatching { future.get() }.getOrElse { broken(); return@addListener }.also { provider = it }
            val preview = Preview.Builder().build().also { it.surfaceProvider = view.surfaceProvider }
            val analysis = ImageAnalysis.Builder().setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build()
            analysis.setAnalyzer(worker) { img ->
                val y = img.planes[0]
                val bytes = ByteArray(y.buffer.remaining()).also { y.buffer.get(it) }
                val text = Qr.decode(bytes, img.width, img.height, y.rowStride)
                img.close()
                if (text != null) main.execute { if (!gone) onFound(text) }
            }
            runCatching { pv.unbindAll(); pv.bindToLifecycle(owner, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis) }.onFailure { broken() }
        }, main)
        onDispose { gone = true; provider?.unbindAll(); worker.shutdown() }
    }
    AndroidView({ view }, modifier)
}

private fun backCamera(ctx: android.content.Context) = runCatching {
    val cm = ctx.getSystemService(android.hardware.camera2.CameraManager::class.java)
    cm.cameraIdList.any { cm.getCameraCharacteristics(it)[android.hardware.camera2.CameraCharacteristics.LENS_FACING] == android.hardware.camera2.CameraCharacteristics.LENS_FACING_BACK }
}.getOrDefault(false)

object Qr {
    private val reader = MultiFormatReader().apply {
        setHints(mapOf(DecodeHintType.POSSIBLE_FORMATS to listOf(BarcodeFormat.QR_CODE), DecodeHintType.TRY_HARDER to true))
    }
    // a frame's luminance (rows `stride` bytes apart) to the QR code's text, or null
    fun decode(y: ByteArray, width: Int, height: Int, stride: Int): String? = try {
        val src = PlanarYUVLuminanceSource(y, stride, height, 0, 0, width, height, false)
        reader.decodeWithState(BinaryBitmap(HybridBinarizer(src))).text
    } catch (_: com.google.zxing.NotFoundException) { null } catch (_: com.google.zxing.ReaderException) { null } finally { reader.reset() }
}
