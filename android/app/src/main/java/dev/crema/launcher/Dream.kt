package dev.crema.launcher

import android.graphics.BitmapFactory
import android.service.dreams.DreamService
import android.view.WindowInsets
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateOffsetAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import androidx.lifecycle.ViewModelStore
import androidx.lifecycle.ViewModelStoreOwner
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import androidx.lifecycle.setViewTreeLifecycleOwner
import androidx.lifecycle.setViewTreeViewModelStoreOwner
import androidx.savedstate.SavedStateRegistryController
import androidx.savedstate.SavedStateRegistryOwner
import androidx.savedstate.setViewTreeSavedStateRegistryOwner
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.sin

// The screensaver, as the laptop's (crema/modules/lock/SaverFace.qml): the house at night, the cat asleep over the time
// and the date, all of it wandering a little each minute so nothing burns in. Android shows it while charging or docked,
// and a touch ends it (a dream is not interactive unless it asks to be).
class Dream : DreamService(), LifecycleOwner, SavedStateRegistryOwner, ViewModelStoreOwner {
    // Compose wants the owners an activity would bring
    private val life = LifecycleRegistry(this)
    private val saved = SavedStateRegistryController.create(this)
    override val lifecycle: Lifecycle get() = life
    override val savedStateRegistry get() = saved.savedStateRegistry
    override val viewModelStore = ViewModelStore()

    override fun onCreate() {
        super.onCreate()
        saved.performRestore(null)
        life.currentState = Lifecycle.State.CREATED
    }
    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        isFullscreen = true
        window.insetsController?.hide(WindowInsets.Type.systemBars())
        window.decorView.let { it.setViewTreeLifecycleOwner(this); it.setViewTreeSavedStateRegistryOwner(this); it.setViewTreeViewModelStoreOwner(this) }
        val prefs = getSharedPreferences("crema", MODE_PRIVATE)
        val look = Looks.byId(this, prefs.getString("look", "") ?: "")
        val skin = prefs.getString("skin", "house") ?: "house"
        setContentView(ComposeView(this).apply { setContent { DreamFace(look, skin) } })
    }
    override fun onDreamingStarted() { super.onDreamingStarted(); life.currentState = Lifecycle.State.RESUMED }
    // the clock, the cat and Compose's own frames all stop here; the composition goes with its window
    override fun onDreamingStopped() { life.currentState = Lifecycle.State.CREATED; super.onDreamingStopped() }
    override fun onDestroy() {
        super.onDestroy() // first: it may still call onDreamingStopped, and a destroyed lifecycle cannot go back
        life.currentState = Lifecycle.State.DESTROYED
        viewModelStore.clear()
    }
}

// where the scene stands in a given minute, in dp off the centre: two slow waves whose lengths share no factor, so the
// path takes four days to repeat, and a step is never more than about 2.5 dp
internal const val DRIFT_X = 14f
internal const val DRIFT_Y = 22f
internal fun drift(minute: Long) = Offset(
    DRIFT_X * sin(2 * PI * (minute % 97) / 97).toFloat(),
    DRIFT_Y * sin(2 * PI * (minute % 61) / 61).toFloat())

private class Night(val still: ImageBitmap?, val alpha: Float)

@Composable
private fun DreamFace(look: Look, skin: String) {
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val p = look.espresso
    var now by remember { mutableStateOf(Date()) }
    LaunchedEffect(Unit) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) { now = Date(); delay(60_000 - System.currentTimeMillis() % 60_000) }
        }
    }
    BoxWithConstraints(Modifier.fillMaxSize().background(p.sunken), contentAlignment = Alignment.Center) {
        val density = LocalDensity.current
        val w = constraints.maxWidth.toFloat()
        val h = constraints.maxHeight.toFloat()
        // the look's own still, dimmed by how light it is, so a pale scene is no brighter at night than a dark one
        val night by produceState<Night?>(null, look, w, h) {
            value = withContext(Dispatchers.IO) {
                val f = java.io.File(ctx.getExternalFilesDir("walls"), "${look.id.ifEmpty { "house" }}-espresso.webp")
                val light = WallTone.load(ctx, look.id, true, w, h)?.under(Rect(0f, 0f, w, h)) ?: 0.7f // unknown: as if pale
                Night(BitmapFactory.decodeFile(f.path)?.asImageBitmap(), (0.1f / light.coerceAtLeast(0.01f)).coerceIn(0.14f, 0.4f))
            }
        }
        val shown = animateFloatAsState(if (night == null) 0f else 1f, tween(900), label = "dream")
        val at = animateOffsetAsState(drift(now.time / 60_000) * density.density, tween(1200), label = "drift")

        night?.still?.let {
            // a little larger than the screen, so its edges stay outside as it wanders
            Image(it, null, Modifier.fillMaxSize().graphicsLayer {
                scaleX = 1.15f; scaleY = 1.15f; translationX = at.value.x; translationY = at.value.y; alpha = shown.value
            }, contentScale = ContentScale.Crop, alpha = night?.alpha ?: 0f)
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0f to p.sunken, 0.35f to p.sunken.copy(alpha = 0f), 0.65f to p.sunken.copy(alpha = 0f), 1f to p.sunken)))
        }

        // both lines are sized from their own measure, so the widest face still fits: the clock by its widest digit, so
        // it keeps one size all day
        val measurer = rememberTextMeasurer()
        val hundred = with(density) { 100f.toSp() }
        val room = w - with(density) { 64.dp.toPx() }
        val clock = TextStyle(fontFamily = look.world.display, fontSize = hundred, letterSpacing = (look.world.track / 64).em)
        val clockPx = remember(look, w, h, density) {
            val digits = (0..9).map { measurer.measure("$it$it:$it$it", clock, softWrap = false, maxLines = 1).size }
            100 * min(room / digits.maxOf { it.width }, min(h * 0.36f, w * 0.45f) / digits.maxOf { it.height })
        }
        val day = SimpleDateFormat("EEEE, d MMMM", Locale.getDefault()).format(now).let { if (look.world.caps) it.uppercase() else it }
        val date = TextStyle(fontFamily = look.world.ui, fontSize = hundred)
        val datePx = remember(look, day, w, density) {
            min(with(density) { 20.dp.toPx() }, 100 * room / measurer.measure(day, date, softWrap = false, maxLines = 1).size.width)
        }
        val cat = with(density) { (min(w, h) / 2).toDp() }

        Column(
            Modifier.graphicsLayer { translationX = at.value.x; translationY = at.value.y; alpha = shown.value },
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Cat(cat, skin, p["shadow"], still = false, room = 0, inPlace = true)
            // the edge it lies on, as the dock's at home
            Box(Modifier.size(cat * 1.6f, 1.5.dp).background(Brush.horizontalGradient(listOf(Color.Transparent, p.inkFaint, Color.Transparent))))
            Spacer(Modifier.height(20.dp))
            Text(SimpleDateFormat("HH:mm", Locale.getDefault()).format(now), color = p.ink.copy(alpha = 0.85f),
                style = clock.copy(fontSize = with(density) { clockPx.toSp() }), softWrap = false, maxLines = 1)
            Spacer(Modifier.height(4.dp))
            Text(day, color = p.inkSoft, style = date.copy(fontSize = with(density) { datePx.toSp() }), softWrap = false, maxLines = 1)
        }
    }
}
