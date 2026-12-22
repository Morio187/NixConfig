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
import androidx.compose.foundation.gestures.detectTapGestures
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
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.graphics.graphicsLayer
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
import kotlinx.coroutines.launch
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
        Widgets.init(this)
        if (savedInstanceState == null) picked(intent) // a re-created activity would replay the look it was first started with
        setContent { Home(apps) }
    }
    override fun onStart() { super.onStart(); Widgets.host.startListening() }
    override fun onStop() { super.onStop(); Widgets.host.stopListening() }
    // home started with a look ("am start … --es look greathall": scripts, the proof shots) wears it, as a pick would
    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        if (intent.hasCategory(android.content.Intent.CATEGORY_HOME)) homePressed.intValue++
        picked(intent)
    }
    private fun picked(intent: android.content.Intent?) {
        intent?.getStringExtra("look")?.let { getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", it).apply(); lookAsked.value = it }
        intent?.removeExtra("look") // taken once
        // debug builds only (the sync test): a pairing code by adb, as pasting it would do
        if (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0)
            intent?.getStringExtra("pair64")?.let { // base64, so the JSON survives adb's shell quoting
                Sync.pair(this, String(java.util.Base64.getDecoder().decode(it))); intent.removeExtra("pair64"); syncAsked.intValue++
            }
        // debug builds only (the proof shots): crema posts a notification to itself, so its own tile shows a dot
        if (intent?.getBooleanExtra("notify", false) == true && applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0) {
            val nm = getSystemService(android.app.NotificationManager::class.java)
            nm.createNotificationChannel(android.app.NotificationChannel("test", "Test", android.app.NotificationManager.IMPORTANCE_LOW))
            nm.notify(1, android.app.Notification.Builder(this, "test").setSmallIcon(android.R.drawable.star_on).setContentTitle("A test for the dot").build())
            intent.removeExtra("notify")
        }
    }
}

private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
private val lookAsked = mutableStateOf<String?>(null)
private val syncAsked = androidx.compose.runtime.mutableIntStateOf(0) // a new pairing: pull now
private val homePressed = androidx.compose.runtime.mutableIntStateOf(0) // the home button or gesture, while home is up

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Home(apps: LauncherApps) {
    val ctx = LocalContext.current
    var lookId by remember { mutableStateOf(prefs(ctx).getString("look", "") ?: "") }
    val look = remember(lookId) { Looks.byId(ctx, lookId) }
    val dark = isSystemInDarkTheme()
    val p = look.palette(dark)
    var skinId by remember { mutableStateOf(prefs(ctx).getString("skin", "house")!!) }
    var pairing by remember { mutableStateOf(false) }
    // the sync: on every return to home, and while it shows whenever the server says the laptop wrote, the phone pulls
    // and wears the laptop's look and cat skin
    val owner = LocalLifecycleOwner.current
    LaunchedEffect(owner, syncAsked.intValue) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            if (!Sync.paired(ctx)) return@repeatOnLifecycle
            val js = CatJs.open(ctx) ?: return@repeatOnLifecycle
            suspend fun wear() {
                val v = try { Sync.pull(ctx, js) } catch (e: Exception) { android.util.Log.w("crema-sync", "pull", e); null } ?: return
                v.optString("prefs.json:cafeTheme", null)?.let { if (it != lookId) { lookId = it; prefs(ctx).edit().putString("look", it).apply() } }
                v.optString("wardrobe.json:equipped", null)?.let { if (it != skinId) { skinId = it; prefs(ctx).edit().putString("skin", it).apply() } }
            }
            wear()
            val changes = kotlinx.coroutines.channels.Channel<Unit>(kotlinx.coroutines.channels.Channel.CONFLATED)
            val ws = Sync.listen(ctx) { changes.trySend(Unit) }
            try { for (c in changes) wear() } finally { ws?.close(1000, null) }
        }
    }
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    // the phone's own change goes to the laptop: the look picked here
    fun pushLook(id: String) { if (Sync.paired(ctx)) scope.launch { CatJs.open(ctx)?.let { js -> try { Sync.push(ctx, js, "prefs.json:cafeTheme", org.json.JSONObject.quote(id)) } catch (e: Exception) { android.util.Log.w("crema-sync", "push", e) } } } }
    // a look asked for by intent is a pick too; taken once, or a re-created home would pick it again
    LaunchedEffect(lookAsked.value) { lookAsked.value?.let { lookId = it; pushLook(it); lookAsked.value = null } }
    // the look's wallpaper (tools/walls.js) behind home and lock, again when day turns to night
    LaunchedEffect(lookId, dark) { Walls.follow(ctx, look.id, dark) }
    // every launchable app in every profile (a work profile's carry its badge), kept current as apps come and go
    fun load() = apps.profiles.flatMap { apps.getActivityList(null, it) }.sortedBy { it.label.toString().lowercase() }
    var all by remember { mutableStateOf(load()) }
    androidx.compose.runtime.DisposableEffect(apps) {
        val cb = object : LauncherApps.Callback() {
            override fun onPackageRemoved(pkg: String, user: android.os.UserHandle) { all = load() }
            override fun onPackageAdded(pkg: String, user: android.os.UserHandle) { all = load() }
            override fun onPackageChanged(pkg: String, user: android.os.UserHandle) { all = load() }
            override fun onPackagesAvailable(pkgs: Array<out String>, user: android.os.UserHandle, replacing: Boolean) { all = load() }
            override fun onPackagesUnavailable(pkgs: Array<out String>, user: android.os.UserHandle, replacing: Boolean) { all = load() }
        }
        apps.registerCallback(cb, android.os.Handler(android.os.Looper.getMainLooper()))
        onDispose { apps.unregisterCallback(cb) }
    }
    var pins by remember { mutableStateOf(prefs(ctx).getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }) }
    fun savePins(v: List<String>) { pins = v; prefs(ctx).edit().putString("pins", v.joinToString("\n")).apply() }
    val key = { a: LauncherActivityInfo -> a.componentName.flattenToString() + "#" + a.user.hashCode() }
    val togglePin = { a: LauncherActivityInfo -> savePins(if (key(a) in pins) pins - key(a) else pins + key(a)) }
    val dockApps = remember(all) { dockOf(all) }
    val scope0 = androidx.compose.runtime.rememberCoroutineScope()
    val drawer = remember { DrawerMotion(scope0) }
    val haptics = androidx.compose.ui.platform.LocalHapticFeedback.current
    var picker by remember { mutableStateOf(false) }
    var homeMenu by remember { mutableStateOf(false) }
    var menuAt by remember { mutableStateOf(androidx.compose.ui.unit.IntOffset.Zero) } // where home was long-pressed
    var widgetPicker by remember { mutableStateOf(false) }
    var openFolder by remember { mutableStateOf<String?>(null) } // its entry
    var widgets by remember { mutableStateOf(Widgets.ids(ctx)) }
    val radius = (14 * look.world.round).dp
    BackHandler(drawer.open || picker || widgetPicker || openFolder != null) { drawer.to(0f); picker = false; widgetPicker = false; openFolder = null }
    val app = { k: String -> all.firstOrNull { key(it) == k } }
    val folders = pins.mapNotNull { Folder.of(it) }
    // an app on home goes into a folder (or a new one with the app next to it), or comes back out onto home
    fun intoFolder(a: LauncherActivityInfo, f: Folder?) {
        val k = key(a)
        val rest = pins.filter { it != k }
        savePins(if (f != null) rest.map { if (it == f.entry()) Folder(f.name, f.keys + k).entry() else it }
            else rest.toMutableList().apply { val at = pins.indexOf(k).coerceIn(0, size); add(at, Folder("", listOf(k)).entry()) }) // unnamed: Folder.title names it after its apps
    }
    fun outOfFolder(a: LauncherActivityInfo, f: Folder) {
        val k = key(a)
        val left = f.keys - k
        savePins(pins.flatMap { if (it == f.entry()) (if (left.isEmpty()) emptyList() else listOf(Folder(f.name, left).entry())) + k else listOf(it) })
        openFolder = if (left.isEmpty()) null else Folder(f.name, left).entry()
    }

    // the home button or gesture on home closes what is open, as the Pixel Launcher does, else goes to the first page
    var firstPage by remember { mutableStateOf(0) }
    LaunchedEffect(homePressed.intValue) {
        if (homePressed.intValue == 0) return@LaunchedEffect
        if (drawer.open || picker || widgetPicker || openFolder != null || homeMenu) { drawer.to(0f); picker = false; widgetPicker = false; openFolder = null; homeMenu = false }
        else firstPage++
    }
    Box(
        Modifier.fillMaxSize()
            .onSizeChanged { drawer.height = it.height.toFloat() }
            // up: the drawer follows the finger; down: the notification shade. Watched before the children (the pager,
            // the icons) and claimed once clearly vertical, so a swipe works from anywhere on home, over icons too
            .pointerInput(Unit) { homeSwipes(drawer, onShade = { expandShade(ctx) }) }
            .pointerInput(Unit) { detectTapGestures(onLongPress = { haptics.performHapticFeedback(androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress)
                menuAt = androidx.compose.ui.unit.IntOffset(it.x.toInt(), it.y.toInt()); homeMenu = true }) },
    ) {
        // home recedes as the drawer comes up: it fades and shrinks a little, as the Pixel Launcher's workspace does
        Column(Modifier.fillMaxSize().graphicsLayer { alpha = 1f - drawer.progress; val s = 1f - 0.06f * drawer.progress; scaleX = s; scaleY = s }
            .safeDrawingPadding().padding(horizontal = 20.dp)) {
            // the glance and the home grid sit on the look's glass, as the dock does: the ink is then always on its own
            // surface, never on whatever the wallpaper is behind it (the laptop's bar is a glass island for the same reason)
            Glance(look, p, radius)
            // home's entries (apps and folders) 20 to a page; with widgets placed, they get the first page of their own
            val entries = pins.filter { Folder.of(it) != null || app(it) != null }
            val pages: List<List<String>?> = (if (widgets.isNotEmpty()) listOf(null) else emptyList<List<String>?>()) + entries.chunked(20).ifEmpty { listOf(emptyList()) }
            val pageCount by androidx.compose.runtime.rememberUpdatedState(pages.size) // the state keeps its first lambda: read the count through state
            val pager = androidx.compose.foundation.pager.rememberPagerState { pageCount }
            LaunchedEffect(firstPage) { if (firstPage > 0) pager.animateScrollToPage(0) }
            // the pager takes all the room between the glance and the dock, so a swipe anywhere there turns the page
            androidx.compose.foundation.pager.HorizontalPager(pager, modifier = Modifier.weight(1f)) { page ->
              Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
                val list = pages[page]
                if (list == null)
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        widgets.forEach { id -> WidgetView(id, p, radius) { Widgets.remove(ctx, id); widgets = Widgets.ids(ctx) } }
                    }
                else if (list.isEmpty())
                    Text("Long-press an app in the drawer to add it here", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp,
                        modifier = Modifier.background(p.glass, RoundedCornerShape(radius)).padding(12.dp))
                else
                    LazyVerticalGrid(GridCells.Fixed(5), verticalArrangement = Arrangement.spacedBy(14.dp),
                        modifier = Modifier.background(p.glass, RoundedCornerShape(radius)).border((look.world.border).dp, p.inkFaint.copy(alpha = 0.3f), RoundedCornerShape(radius)).padding(vertical = 12.dp)) {
                        items(list, key = { it }) { e ->
                            val f = Folder.of(e)
                            if (f != null) FolderTile(f, f.keys.mapNotNull(app), look, p) { openFolder = e }
                            else app(e)?.let { a ->
                                Tile(a, apps, look, p, label = true, pinned = true,
                                    extra = folders.map { "Add to folder “${it.name}”" to { intoFolder(a, it) } } + ("New folder" to { intoFolder(a, null) })) { togglePin(a) }
                            }
                        }
                    }
              }
            }
            // the page dots, when there is more than one page
            if (pages.size > 1)
                Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.Center) {
                    repeat(pages.size) { i ->
                        Box(Modifier.padding(horizontal = 4.dp).size(if (i == pager.currentPage) 8.dp else 6.dp)
                            .background(if (i == pager.currentPage) p.accent else p.inkFaint, RoundedCornerShape(4.dp)))
                    }
                }
            Spacer(Modifier.height(8.dp))
            // the café cat lies on the dock's rim, as on the laptop's bar island
            // at the right end, as on the bar: its walks go left along the dock, as far as the screen has room
            val wide = androidx.compose.ui.platform.LocalConfiguration.current.screenWidthDp
            Cat(width = 132.dp, skinId = skinId, shadow = p["shadow"], still = false,
                room = ((wide - 40 - 132 - 12) / (132f / 30f)).toInt(),
                modifier = Modifier.align(Alignment.End).padding(end = 12.dp).offset(y = 10.dp))
            // the dock: the phone's everyday five, on the look's glass
            Row(
                Modifier.fillMaxWidth().background(p.glass, RoundedCornerShape(radius)).border((look.world.border).dp, p.inkFaint.copy(alpha = 0.3f), RoundedCornerShape(radius)).padding(10.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                dockApps.forEach { a -> Tile(a, apps, look, p, label = false, pinned = key(a) in pins) { togglePin(a) } }
            }
            Spacer(Modifier.height(8.dp))
        }
        if (drawer.open)
            Box(Modifier.fillMaxSize().graphicsLayer { translationY = (1f - drawer.progress) * size.height; alpha = (drawer.progress * 2.5f).coerceAtMost(1f) }) {
                Drawer(all, apps, look, p, radius, drawer, pinned = { key(it) in pins }, onPin = togglePin) { drawer.to(0f) }
            }
        // home's long-press: the looks, widgets, and notification dots' access
        // anchored where the finger was, in the look's own colours and corners, as the app menu is
        Box(Modifier.offset { menuAt }.size(1.dp)) {
        androidx.compose.material3.DropdownMenu(homeMenu, { homeMenu = false }, containerColor = p.raised,
            shape = RoundedCornerShape((10 * look.world.round).dp), border = androidx.compose.foundation.BorderStroke(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f))) {
            for ((label, act) in listOf<Pair<String, () -> Unit>>(
                "Looks" to { picker = true },
                "Widgets" to { widgetPicker = true },
                (if (Sync.paired(ctx)) "Paired with the laptop" else "Pair with the laptop") to { pairing = true },
                "Notification dots" to { ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, android.content.ComponentName(ctx, Dots::class.java).flattenToString())) },
            )) androidx.compose.material3.DropdownMenuItem(text = { Text(label, color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp) }, onClick = { homeMenu = false; act() })
        }
        }
        openFolder?.let { e -> Folder.of(e)?.let { f ->
            FolderSheet(f, f.keys.mapNotNull(app), apps, look, p,
                rename = { n -> val nf = Folder(n, f.keys); savePins(pins.map { if (it == e) nf.entry() else it }); openFolder = nf.entry() },
                takeOut = { a -> outOfFolder(a, f) }) { openFolder = null }
        } }
        if (pairing) Pairing(look, p, radius) { ok -> pairing = false; if (ok) syncAsked.intValue++ }
        AnimatedVisibility(widgetPicker, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) {
            WidgetPicker(look, p) { id ->
                if (id != null) { Widgets.save(ctx, Widgets.ids(ctx) + id); widgets = Widgets.ids(ctx) }
                widgetPicker = false
            }
        }
        AnimatedVisibility(picker, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) {
            LookPicker(look, dark, radius) { id ->
                lookId = id
                prefs(ctx).edit().putString("look", id).apply()
                pushLook(id)
                picker = false
            }
        }
    }
}

// each app's glyph, made once off the main thread (a 144-px bitmap of a drawable cost a frame each in composition)
object Icons {
    private val cache = object : LinkedHashMap<String, Pair<androidx.compose.ui.graphics.ImageBitmap, Boolean>>(128, 0.75f, true) {
        override fun removeEldestEntry(e: MutableMap.MutableEntry<String, Pair<androidx.compose.ui.graphics.ImageBitmap, Boolean>>?) = size > 300
    }
    private fun key(a: LauncherActivityInfo) = a.componentName.flattenToString() + "#" + a.user.hashCode()
    fun peek(a: LauncherActivityInfo) = synchronized(cache) { cache[key(a)] }
    suspend fun of(a: LauncherActivityInfo) = peek(a) ?: kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) {
        glyphOf(a).also { synchronized(cache) { cache[key(a)] = it } }
    }
}
@Composable
fun glyph(a: LauncherActivityInfo): Pair<androidx.compose.ui.graphics.ImageBitmap, Boolean>? =
    androidx.compose.runtime.produceState(Icons.peek(a), a) { value = Icons.of(a) }.value

// one look, one icon style: the monochrome layer, else the adaptive icon's foreground, else the legacy icon's own alpha,
// each drawn as a silhouette in the look's ink (Tile, FolderTile). legacy: it fills its own canvas, where an adaptive
// layer has a 108-unit bleed round it, so it is drawn smaller
fun glyphOf(app: LauncherActivityInfo): Pair<androidx.compose.ui.graphics.ImageBitmap, Boolean> {
    val adaptive = app.getIcon(0) as? android.graphics.drawable.AdaptiveIconDrawable
    val b = (adaptive?.monochrome ?: adaptive?.foreground ?: app.getIcon(0)).toBitmap(144, 144)
    // a silhouette that fills most of its square is a blob, not a sign: the app's initial stands in, in the same ink
    if (adaptive?.monochrome == null && coverage(b) > 0.38f) return initial(app.label.toString()) to false
    return b.asImageBitmap() to (adaptive == null)
}
private fun coverage(b: android.graphics.Bitmap): Float {
    var solid = 0
    for (y in 0 until b.height step 4) for (x in 0 until b.width step 4) if (b.getPixel(x, y) ushr 24 > 128) solid++
    return solid / ((b.width / 4f) * (b.height / 4f))
}
private fun initial(label: String): androidx.compose.ui.graphics.ImageBitmap {
    val b = android.graphics.Bitmap.createBitmap(144, 144, android.graphics.Bitmap.Config.ARGB_8888)
    val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.WHITE; textSize = 64f; textAlign = android.graphics.Paint.Align.CENTER
        typeface = android.graphics.Typeface.create(android.graphics.Typeface.DEFAULT, android.graphics.Typeface.BOLD)
    }
    android.graphics.Canvas(b).drawText(label.take(1).uppercase(), 72f, 72f - (paint.ascent() + paint.descent()) / 2, paint)
    return b.asImageBitmap()
}

// the five a phone's dock usually holds, by what is installed
private fun dockOf(all: List<LauncherActivityInfo>): List<LauncherActivityInfo> {
    val want = listOf("dialer", "messag", "chrome", "camera", "photos", "gmail", "settings")
    return want.mapNotNull { w -> all.firstOrNull { it.componentName.packageName.contains(w) } }.distinct().take(5)
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Tile(app: LauncherActivityInfo, apps: LauncherApps, look: Look, p: Palette, label: Boolean, pinned: Boolean,
         extra: List<Pair<String, () -> Unit>> = emptyList(), onPin: () -> Unit) {
    // every look dresses its apps, the house too (the laptop's house has café-styled icons): the app's glyph (glyphOf)
    // in the look's ink, on a plate in the look's shape
    val g = glyph(app) // null for the first frame or two, while it is made: the plate shows empty
    var menu by remember { mutableStateOf(false) }
    AppMenu(menu, app, apps, look, p, pinned, onPin, extra) { menu = false }
    Column(
        Modifier.combinedClickable(onClick = { apps.startMainActivity(app.componentName, app.user, null, null) }, onLongClick = { menu = true }),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(Modifier.size(52.dp).background(p.raised, RoundedCornerShape((14 * look.world.round).dp))
            .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape((14 * look.world.round).dp)), contentAlignment = Alignment.Center) {
            if (g != null) Image(g.first, contentDescription = app.label.toString(), modifier = Modifier.size(if (g.second) 34.dp else 46.dp),
                colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(p.ink))
            // the notification dot, in the look's accent
            if (app.componentName.packageName in Dots.apps.value)
                Box(Modifier.align(Alignment.TopEnd).padding(3.dp).size(10.dp).background(p.accent, RoundedCornerShape(5.dp)))
        }
        if (label)
            Text(app.label.toString(), color = p.ink, fontFamily = look.world.ui, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                modifier = Modifier.width(72.dp).padding(top = 4.dp), textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    }
}

@Composable
fun Drawer(all: List<LauncherActivityInfo>, apps: LauncherApps, look: Look, p: Palette, radius: androidx.compose.ui.unit.Dp, motion: DrawerMotion,
           pinned: (LauncherActivityInfo) -> Boolean, onPin: (LauncherActivityInfo) -> Unit, close: () -> Unit) {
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
        LazyVerticalGrid(GridCells.Fixed(5), verticalArrangement = Arrangement.spacedBy(16.dp),
            modifier = Modifier.weight(1f).nestedScroll(motion.nested)) {
            items(shown, key = { it.componentName.flattenToString() + "#" + it.user.hashCode() }) { a -> Tile(a, apps, look, p, label = true, pinned = pinned(a)) { onPin(a) } }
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
        item(key = "wall") {
            // on by default: picking a look also sets its wallpaper behind home and the lock screen
            var follows by remember { mutableStateOf(Walls.on(ctx)) }
            Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Wallpaper follows the look", color = p.ink, fontFamily = current.world.ui, fontSize = 16.sp, modifier = Modifier.weight(1f))
                androidx.compose.material3.Switch(follows, { follows = it; ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("wallFollows", it).putString("wallSet", "").apply() })
            }
            // the moving one is the system's to switch on: Android asks the user to confirm a live wallpaper
            Text("Moving wallpaper…", color = p.accent, fontFamily = current.world.ui, fontSize = 16.sp,
                modifier = Modifier.fillMaxWidth().combinedClickable(onClick = {
                    ctx.startActivity(android.content.Intent(android.app.WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
                        .putExtra(android.app.WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, android.content.ComponentName(ctx, LiveWall::class.java)))
                }).padding(horizontal = 6.dp, vertical = 8.dp))
        }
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

