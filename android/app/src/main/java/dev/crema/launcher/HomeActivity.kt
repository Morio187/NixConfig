package dev.crema.launcher

import android.content.Context
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import android.os.Bundle
import android.os.Process
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.material3.Text
import androidx.core.graphics.drawable.toBitmap
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// The home screen: a glance (clock and date in the look's own face), pinned apps, the dock, and the drawer
// on a swipe up. Long-press the empty home for the looks. Everything is coloured by the chosen look.
class HomeActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val apps = getSystemService(LauncherApps::class.java)
        setContent { Home(apps) }
    }
}

private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Home(apps: LauncherApps) {
    val ctx = LocalContext.current
    var lookId by remember { mutableStateOf(prefs(ctx).getString("look", "") ?: "") }
    val look = remember(lookId) { Looks.byId(ctx, lookId) }
    val dark = isSystemInDarkTheme()
    val p = look.palette(dark)
    val all = remember { apps.getActivityList(null, Process.myUserHandle()).sortedBy { it.label.toString().lowercase() } }
    var pins by remember { mutableStateOf(prefs(ctx).getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }) }
    fun savePins(v: List<String>) { pins = v; prefs(ctx).edit().putString("pins", v.joinToString("\n")).apply() }
    val key = { a: LauncherActivityInfo -> a.componentName.flattenToString() }
    val dockApps = remember(all) { dockOf(all) }
    var drawer by remember { mutableStateOf(false) }
    var picker by remember { mutableStateOf(false) }
    val radius = (14 * look.world.round).dp
    BackHandler(drawer || picker) { drawer = false; picker = false }

    Box(
        Modifier.fillMaxSize()
            .pointerInput(Unit) { detectVerticalDragGestures { _, dy -> if (dy < -20) drawer = true } }
            .combinedClickable(onClick = {}, onLongClick = { picker = true }, indication = null, interactionSource = null),
    ) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal = 20.dp)) {
            Glance(look, p)
            Spacer(Modifier.weight(1f))
            val pinned = pins.mapNotNull { k -> all.firstOrNull { key(it) == k } }
            if (pinned.isEmpty())
                Text("Long-press an app in the drawer to pin it here", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp,
                    modifier = Modifier.background(p.glass, RoundedCornerShape(radius)).padding(12.dp))
            else
                LazyVerticalGrid(GridCells.Fixed(5), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    items(pinned, key = key) { a -> Tile(a, apps, look, p, label = true) { savePins(pins - key(a)) } }
                }
            Spacer(Modifier.height(8.dp))
            // the café cat lies on the dock's rim, as on the laptop's bar island
            // at the right end, as on the bar: its walks go left along the dock, as far as the screen has room
            val wide = androidx.compose.ui.platform.LocalConfiguration.current.screenWidthDp
            Cat(width = 132.dp, skinId = prefs(ctx).getString("skin", "house")!!, shadow = p["shadow"], still = false,
                room = ((wide - 40 - 132 - 12) / (132f / 30f)).toInt(),
                modifier = Modifier.align(Alignment.End).padding(end = 12.dp).offset(y = 10.dp))
            // the dock: the phone's everyday five, on the look's glass
            Row(
                Modifier.fillMaxWidth().background(p.glass, RoundedCornerShape(radius)).border((look.world.border).dp, p.inkFaint.copy(alpha = 0.3f), RoundedCornerShape(radius)).padding(10.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                dockApps.forEach { a -> Tile(a, apps, look, p, label = false) {} }
            }
            Spacer(Modifier.height(8.dp))
        }
        AnimatedVisibility(drawer, enter = fadeIn(tween(200)) + slideInVertically(tween(280)) { it / 6 }, exit = fadeOut(tween(160)) + slideOutVertically(tween(200)) { it / 6 }) {
            Drawer(all, apps, look, p, radius, pinned = pins, onPin = { a -> savePins(if (key(a) in pins) pins - key(a) else pins + key(a)) }) { drawer = false }
        }
        AnimatedVisibility(picker, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) {
            LookPicker(look, dark, radius) { id ->
                lookId = id
                prefs(ctx).edit().putString("look", id).apply()
                picker = false
            }
        }
    }
}

// the five a phone's dock usually holds, by what is installed
private fun dockOf(all: List<LauncherActivityInfo>): List<LauncherActivityInfo> {
    val want = listOf("dialer", "messag", "chrome", "camera", "photos", "gmail", "settings")
    return want.mapNotNull { w -> all.firstOrNull { it.componentName.packageName.contains(w) } }.distinct().take(5)
}

@Composable
fun Glance(look: Look, p: Palette) {
    var now by remember { mutableStateOf(Date()) }
    val owner = LocalLifecycleOwner.current
    // ticks once a minute, and only while home is on screen
    LaunchedEffect(owner) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                now = Date()
                delay(60_000 - System.currentTimeMillis() % 60_000)
            }
        }
    }
    val caps = { s: String -> if (look.world.caps) s.uppercase() else s }
    Column(Modifier.padding(top = 32.dp)) {
        Text(SimpleDateFormat("HH:mm", Locale.getDefault()).format(now), color = p.ink, fontFamily = look.world.display, fontSize = 64.sp, letterSpacing = (look.world.track).sp)
        Text(caps(SimpleDateFormat("EEEE, d MMMM", Locale.getDefault()).format(now)), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp)
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Tile(app: LauncherActivityInfo, apps: LauncherApps, look: Look, p: Palette, label: Boolean, onLong: () -> Unit) {
    val icon = remember(app) { app.getBadgedIcon(0).toBitmap(144, 144).asImageBitmap() }
    Column(
        Modifier.combinedClickable(onClick = { apps.startMainActivity(app.componentName, app.user, null, null) }, onLongClick = onLong),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Image(icon, contentDescription = app.label.toString(), modifier = Modifier.size(52.dp))
        if (label)
            Text(app.label.toString(), color = p.ink, fontFamily = look.world.ui, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                modifier = Modifier.width(72.dp).padding(top = 4.dp), textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    }
}

@Composable
fun Drawer(all: List<LauncherActivityInfo>, apps: LauncherApps, look: Look, p: Palette, radius: androidx.compose.ui.unit.Dp,
           pinned: List<String>, onPin: (LauncherActivityInfo) -> Unit, close: () -> Unit) {
    var q by remember { mutableStateOf("") }
    // the laptop launcher's ranking idea: a name that starts with it, then a word that does, then anywhere
    val shown = remember(q, all) {
        if (q.isBlank()) all else {
            val s = q.trim().lowercase()
            all.mapNotNull { a ->
                val n = a.label.toString().lowercase()
                val rank = when { n.startsWith(s) -> 0; n.split(' ', '-', '.').any { it.startsWith(s) } -> 1; s in n -> 2; else -> -1 }
                if (rank < 0) null else rank to a
            }.sortedBy { it.first }.map { it.second }
        }
    }
    Column(Modifier.fillMaxSize().background(p.surface).safeDrawingPadding().padding(16.dp)) {
        BasicTextField(
            q, { q = it },
            singleLine = true,
            textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 18.sp),
            cursorBrush = SolidColor(p.accent),
            modifier = Modifier.fillMaxWidth().background(p.sunken, RoundedCornerShape(radius)).padding(14.dp),
            decorationBox = { inner -> if (q.isEmpty()) Text(look.world.word("search", "Search apps"), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 18.sp); inner() },
        )
        Spacer(Modifier.height(16.dp))
        LazyVerticalGrid(GridCells.Fixed(5), verticalArrangement = Arrangement.spacedBy(16.dp), modifier = Modifier.weight(1f)) {
            items(shown, key = { it.componentName.flattenToString() }) { a -> Tile(a, apps, look, p, label = true) { onPin(a) } }
        }
    }
}

// Every look as a row: its two swatches, its name in its own face, the café line under it
@Composable
fun LookPicker(current: Look, dark: Boolean, radius: androidx.compose.ui.unit.Dp, pick: (String) -> Unit) {
    val ctx = LocalContext.current
    val looks = remember { Looks.all(ctx) }
    val p = current.palette(dark)
    LazyColumn(Modifier.fillMaxSize().background(p.surface).safeDrawingPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items(looks, key = { it.id }) { l ->
            val lp = l.palette(dark)
            Row(
                Modifier.fillMaxWidth().background(lp.surface, RoundedCornerShape((12 * l.world.round).dp))
                    .border(if (l.id == current.id) 2.dp else (l.world.border).dp, if (l.id == current.id) lp.accent else lp.inkFaint.copy(alpha = 0.4f), RoundedCornerShape((12 * l.world.round).dp))
                    .combinedClickable(onClick = { pick(l.id) }).padding(14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(28.dp).background(lp.accent, RoundedCornerShape((14 * l.world.round).dp)))
                Spacer(Modifier.width(6.dp))
                Box(Modifier.size(28.dp).background(lp.raised, RoundedCornerShape((14 * l.world.round).dp)))
                Spacer(Modifier.width(14.dp))
                Column {
                    Text(if (l.world.caps) l.name.uppercase() else l.name, color = lp.ink, fontFamily = l.world.display, fontSize = 18.sp)
                    if (l.about.isNotEmpty())
                        Text(l.about, color = lp.inkSoft, fontFamily = l.world.ui, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

