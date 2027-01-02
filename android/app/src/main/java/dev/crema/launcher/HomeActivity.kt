package dev.crema.launcher

import androidx.compose.ui.platform.testTag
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
import androidx.compose.animation.core.VectorConverter
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.geometry.Offset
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
import androidx.compose.foundation.gestures.draggable
import androidx.compose.ui.focus.focusProperties
import androidx.compose.foundation.focusGroup
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.draw.blur
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.layout.layout
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.layout.onSizeChanged
import kotlin.math.roundToInt
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asAndroidBitmap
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
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// The home screen: a glance (clock and date in the look's own face), pinned apps, the dock, and the drawer
// on a swipe up. Long-press the empty home for the looks. Everything is coloured by the chosen look.
class HomeActivity : ComponentActivity() {
    // every touch, before Compose: whether Android is taking it away (DragDrop.kt TouchCancel)
    override fun dispatchTouchEvent(ev: android.view.MotionEvent): Boolean {
        TouchCancel.now = ev.actionMasked == android.view.MotionEvent.ACTION_CANCEL
        return super.dispatchTouchEvent(ev)
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // the app's, not this Activity's: its change callback lives as long as the system holds it, and with this
        // context it held every home the system recreated (a look's colours and wallpaper each do)
        val apps = applicationContext.getSystemService(LauncherApps::class.java)
        Widgets.init(this) // before anything can return early: onStart starts its host in every mode
        // home must never crash-loop: two crashes within a minute and the next start opens a safe home instead
        val guard = getSharedPreferences("crema-guard", Context.MODE_PRIVATE)
        val before = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            val now = System.currentTimeMillis()
            val recent = guard.getLong("crashAt", 0)
            guard.edit().putLong("crashAt", now).putBoolean("safe", now - recent < 60_000).putString("why", e.toString().take(300)).commit()
            before?.uncaughtException(t, e)
        }
        if (guard.getBoolean("safe", false)) {
            setContent { SafeHome(apps, guard.getString("why", "") ?: "") { guard.edit().clear().commit(); recreate() } }
            return
        }
        PhotoText.keep(this) // Search text in photos, if on: its job is not kept over a reboot
        if (savedInstanceState == null) picked(intent) // a re-created activity would replay the look it was first started with
        setContent(Calm.recomposer(this)) {
            // German's long compound words break at a syllable with a hyphen, not at whatever letter the line ends on
            val german = androidx.compose.ui.platform.LocalConfiguration.current.locales[0].language == "de"
            if (german) androidx.compose.material3.ProvideTextStyle(androidx.compose.material3.LocalTextStyle.current.copy(hyphens = androidx.compose.ui.text.style.Hyphens.Auto)) { Home(apps) }
            else Home(apps)
        }
    }
    // the cat's sandbox is a process of its own: hidden 10 minutes, or the system short of memory, home lets it go
    private val idle = android.os.Handler(android.os.Looper.getMainLooper())
    private val letCatGo = Runnable { CatJs.release() }
    override fun onStart() { super.onStart(); LiveCat.home.value++; Widgets.host.startListening(); idle.removeCallbacks(letCatGo) }
    // home counts as a foreground process even under another app, so it gets the running levels, not the background ones
    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= TRIM_MEMORY_BACKGROUND || level >= TRIM_MEMORY_RUNNING_LOW && !lifecycle.currentState.isAtLeast(androidx.lifecycle.Lifecycle.State.STARTED)) CatJs.release()
    }
    // a new wallpaper's system colours arrive as an assets change (the manifest takes it): home stays, the accent is read again
    override fun onConfigurationChanged(c: android.content.res.Configuration) { super.onConfigurationChanged(c); You.systemColoursChanged() }
    override fun onStop() { super.onStop(); LiveCat.home.value--; Widgets.host.stopListening(); idle.postDelayed(letCatGo, 10 * 60_000L) }
    // home started with a look ("am start … --es look greathall": scripts, the proof shots) wears it, as a pick would
    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        if (intent.hasCategory(android.content.Intent.CATEGORY_HOME)) {
            // the keyboard goes at the press, by the input method manager: the drawer's own insets hide, later, raced the system's focus hide and stranded
            getSystemService(android.view.inputmethod.InputMethodManager::class.java).hideSoftInputFromWindow(window.decorView.windowToken, 0)
            homeAgain = hasWindowFocus() && (intent.flags and android.content.Intent.FLAG_ACTIVITY_BROUGHT_TO_FRONT) == 0; homePressed.intValue++ }
        picked(intent)
    }
    private fun picked(intent: android.content.Intent?) {
        intent?.getStringExtra("look")?.let { getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", it).apply(); lookAsked.value = it }
        if (intent?.getBooleanExtra("looks", false) == true) looksAsked.value = true // the quick-settings tile
        if (intent?.getBooleanExtra("sync", false) == true) syncPageAsked.value = true // a text from the laptop
        intent?.removeExtra("look"); intent?.removeExtra("looks"); intent?.removeExtra("sync") // taken once
        // debug builds only (the sync test): a pairing code by adb, as pasting it would do
        if (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0)
            intent?.getStringExtra("pair64")?.let { // base64, so the JSON survives adb's shell quoting
                Sync.pair(this, String(java.util.Base64.getDecoder().decode(it))); intent.removeExtra("pair64"); syncAsked.intValue++
            }
        // debug builds only: the Pixel Launcher's layout, made by tools/roster.py and put in crema's own files, becomes
        // crema's dock and pages 2 and on; page 1 stays crema's own
        if (intent?.getBooleanExtra("import", false) == true && applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0) {
            intent.removeExtra("import")
            val f = java.io.File(filesDir, "import.json")
            if (f.exists()) {
                val o = org.json.JSONObject(f.readText())
                val launcher = getSystemService(LauncherApps::class.java)
                val known = launcher.profiles.flatMap { launcher.getActivityList(null, it) }.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }.toSet()
                getSharedPreferences("crema", Context.MODE_PRIVATE).edit()
                    .putString("dock", (0 until o.getJSONArray("dock").length()).joinToString("\n") { o.getJSONArray("dock").getString(it) })
                    .putString("pages", o.getJSONArray("pages").toString())
                    .putInt("columns", o.optInt("columns", 4))
                    .putStringSet("known", known).apply()
                f.delete() // it names the user's apps: gone once used
                appPagesState.value = null
                recreate()
                return
            }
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
private val looksAsked = mutableStateOf(false)
private val syncPageAsked = mutableStateOf(false)
private val syncAsked = androidx.compose.runtime.mutableIntStateOf(0) // a new pairing: pull now
private val homePressed = androidx.compose.runtime.mutableIntStateOf(0) // the home button or gesture, while home is up
private var homeAgain = false // Home came while home already showed (not a return from an app): only then to page 1
internal val appPagesState = mutableStateOf<List<List<String>>?>(null) // pages 2 and on (Home); internal: a test sets pages, then clears it

// which glass the dock wears (WallTone): true dark, false light, null the look's own for the phone's mode; read by the tests
val GlassDark = androidx.compose.ui.semantics.SemanticsPropertyKey<Boolean?>("GlassDark")
// whether the status bar's icons are dark (on light ground); read by the tests
val BarIconsDark = androidx.compose.ui.semantics.SemanticsPropertyKey<Boolean>("BarIconsDark")
// home draws the look's new still itself while the system puts it up (Walls.decode); read by the tests
val WallBridge = androidx.compose.ui.semantics.SemanticsPropertyKey<Boolean>("WallBridge")
// a text the user or an app gave (an app's name, a file's, an event's): it may end in "…" where crema's own words may not (PageBoundsTest)
val Supplied = androidx.compose.ui.semantics.SemanticsPropertyKey<Boolean>("Supplied")
fun Modifier.supplied() = semantics { this[Supplied] = true }

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Home(apps: LauncherApps) {
    val ctx = LocalContext.current
    var lookId by remember { mutableStateOf(prefs(ctx).getString("look", "") ?: "") }
    val look = Contrast.of(You.of(remember(lookId) { Looks.byId(ctx, lookId) })) // High contrast (Contrast.kt) over Material You
    androidx.compose.runtime.SideEffect { Sounds.family = look.world.sound }
    val dark = isSystemInDarkTheme()
    val p = look.palette(dark)
    // each glass panel (the glance, page 1's row, the dock) takes the look's dark or light palette from the wallpaper
    // under it (WallTone): judged where it rests, never mid-swipe, so only a settled panel can change
    val screen = androidx.compose.ui.platform.LocalWindowInfo.current.containerSize
    val tone by androidx.compose.runtime.produceState<WallTone?>(null, lookId, dark, screen) {
        value = WallTone.load(ctx, lookId, dark, screen.width.toFloat(), screen.height.toFloat()) }
    // 0 the glance, 1 page 1's row, 2 the dock, 3 the app pages (their plates, menus and widgets), 4 an open folder, 5 the page marks (no glass: straight on the wallpaper)
    val panelAt = remember { arrayOfNulls<androidx.compose.ui.geometry.Rect>(6) }
    val panelDark = remember { androidx.compose.runtime.mutableStateListOf<Boolean?>(null, null, null, null, null, null) }
    // the day's wash over the wallpaper (DayWash), when on: its phase looked at on each return to home and each minute
    // while home shows, never while another app is in front
    DayWash.load(ctx)
    var washPhase by remember { mutableStateOf(DayWash.phase(DayWash.now())) }
    val washOwner = LocalLifecycleOwner.current
    LaunchedEffect(DayWash.on, washOwner) {
        if (DayWash.on) washOwner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) { washPhase = DayWash.phase(DayWash.now()); kotlinx.coroutines.delay(60_000L - System.currentTimeMillis() % 60_000L) }
        }
    }
    val wash = if (DayWash.on) DayWash.wash(washPhase) else Color.Transparent
    // judged on the ground as home shows it: the still, darkened by "Darken behind home" (WallDim), the wash over that
    fun judge(i: Int) { val d = panelAt[i]?.let { tone?.dark(it, wash, WallDim.amount) }; if (panelDark[i] != d) panelDark[i] = d }
    LaunchedEffect(tone, screen, wash) {
        // the folder opens in the middle of the screen
        panelAt[4] = androidx.compose.ui.geometry.Rect(screen.width * 0.07f, screen.height * 0.3f, screen.width * 0.93f, screen.height * 0.7f)
        // and again as the dim's slider moves: followed here, so a drag recomposes nothing
        androidx.compose.runtime.snapshotFlow { WallDim.amount }.collect { for (i in 0..5) judge(i) }
    }
    // a page off screen reports an empty rect: only one in view counts
    fun Modifier.panel(i: Int, still: () -> Boolean) = onGloballyPositioned { val r = it.boundsInWindow(); if (still() && r.width > 10f) { panelAt[i] = r; judge(i) } }
    fun pal(i: Int) = panelDark[i]?.let { look.palette(it) } ?: p
    var skinId by remember { mutableStateOf(prefs(ctx).getString("skin", "house")!!) }
    var pairing by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var clubOpen by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var clubTab by remember { mutableStateOf(0) } // the tab the club opens on: Themes from a locked look
    var clubCounter by remember { mutableStateOf(false) } // the club opens on the counter: from the search
    var clubLook by remember { mutableStateOf<String?>(null) } // the locked look the club's Themes page scrolls to
    LaunchedEffect(clubOpen) { if (!clubOpen) { clubTab = 0; clubCounter = false; clubLook = null } }
    var placeOpen by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) } // the cat's place (CatPlace.kt)
    var napkin by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var spike by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var pad by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var guide by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var centre by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) } // the control centre (Centre.kt)
    var club by remember { mutableStateOf<ClubView?>(null) } // the laptop's club, from the synced doc; null until it has synced
    // read again until it comes: a sandbox slow or gone after a reboot kept the club away, with no word, until home came back.
    // Only while home shows (its callers stop with RESUMED), and one at a time: a second ask has the one running read once more
    var clubReading by remember { mutableStateOf(false) }; var clubAgain by remember { mutableStateOf(false) }
    suspend fun readClub() {
        if (clubReading) { clubAgain = true; return }
        clubReading = true
        try {
            do {
                clubAgain = false
                var wait = 2_000L
                while (true) {
                    if (Sync.doc(ctx) == null) { club = null; break }
                    try { if (CatJs.open(ctx) != null) { club = ClubView.of(ctx) ?: club; break } }
                    catch (e: kotlinx.coroutines.CancellationException) { if (kotlinx.coroutines.currentCoroutineContext()[kotlinx.coroutines.Job]?.isActive == false) throw e } // the sandbox went, not home
                    delay(wait); wait = minOf(2 * wait, 60_000L)
                }
            } while (clubAgain)
        } finally { clubReading = false }
    }
    val clubOwner = LocalLifecycleOwner.current
    LaunchedEffect(clubOwner) { clubOwner.repeatOnLifecycle(Lifecycle.State.RESUMED) { if (club == null) readClub() } }
    // the sync: on every return to home, and while it shows whenever the server says the laptop wrote, the phone pulls
    // and wears the laptop's look and cat skin
    val owner = LocalLifecycleOwner.current
    LaunchedEffect(owner, syncAsked.intValue) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            if (!Sync.paired(ctx)) return@repeatOnLifecycle
            val js = CatJs.open(ctx) ?: return@repeatOnLifecycle
            suspend fun wear() {
                val v = try { Sync.pull(ctx, js) } catch (e: Exception) { android.util.Log.w("crema-sync", "pull", e); null } ?: return
                v.optString("prefs.json:cafeTheme", null)?.let { if (it != lookId && DayLook.news(ctx, it)) { lookId = it; prefs(ctx).edit().putString("look", it).apply() }; DayLook.seen(ctx, it) }
                v.optString("wardrobe.json:equipped", null)?.let { if (it != skinId) { skinId = it; prefs(ctx).edit().putString("skin", it).apply() } }
                try { SendText.take(ctx) } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) { android.util.Log.w("crema-sync", "text", e) }
                readClub()
            }
            val changes = kotlinx.coroutines.channels.Channel<Unit>(kotlinx.coroutines.channels.Channel.CONFLATED)
            val open = kotlinx.coroutines.CompletableDeferred<Unit>()
            val ws = Sync.listen(ctx, { open.complete(Unit) }) { changes.trySend(Unit) }
            // listening first: what the laptop writes between a pull and the listening would otherwise wait for the next visit
            try { kotlinx.coroutines.withTimeoutOrNull(3_000) { open.await() }; wear(); for (c in changes) wear() } finally { ws?.close(1000, null) }
        }
    }
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    // the phone's own change goes to the laptop: the look picked here
    fun pushLook(id: String) { DayLook.seen(ctx, id); Sync.push(ctx, "prefs.json:cafeTheme", org.json.JSONObject.quote(id)) }
    LaunchedEffect(dark, lookId) { DayLook.turn(ctx, dark, lookId)?.let { lookId = it } }
    // a look asked for by intent is a pick too; taken once, or a re-created home would pick it again
    LaunchedEffect(lookAsked.value) { lookAsked.value?.let { lookId = it; pushLook(it); lookAsked.value = null } }
    // the look's wallpaper (tools/walls.js) behind home and lock, again when day turns to night
    // the look's still drawn by home itself from the moment the look changes until the system has put it up as the
    // wallpaper (Walls.decode): the change shows at once, the system's black frame between never
    var bridge by remember { mutableStateOf<androidx.compose.ui.graphics.ImageBitmap?>(null) }
    LaunchedEffect(lookId, dark, Walls.imported.intValue) {
        bridge = Walls.next(ctx, look.id, dark)?.let { Walls.decode(it) }
        if (Walls.due(ctx, look.id, dark)) { if (!SystemColors.own(ctx)) untilQuiet(ctx, owner.lifecycle); Walls.follow(ctx, look.id, dark) }
        if (bridge != null) { Walls.settled(ctx); bridge = null }
    }
    LaunchedEffect(lookId) { kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { if (SystemColors.due(ctx, look)) { untilQuiet(ctx, owner.lifecycle); SystemColors.follow(ctx, look) } } }
    LaunchedEffect(Unit) { kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Pens.load(ctx) } } // the looks' icon pens, off the main thread
    // every launchable app in every profile (a work profile's carry its badge), kept current as apps come and go
    fun load() = apps.profiles.flatMap { apps.getActivityList(null, it) }.sortedBy { it.title.lowercase() }
    var all by remember { titles.clear(); mutableStateOf(load()) } // a new locale re-creates home: its labels read afresh
    // apps uninstalled while home runs, as "package/" and "#user" (an app's key is "package/activity#user"): they leave
    // home below. Only a real removal: an app disabled or in a paused profile is away, and keeps its places
    val gone = remember { androidx.compose.runtime.mutableStateListOf<Pair<String, String>>() }
    // a look's new system colours mark every app changed (an overlay each), 20-40 calls in a row: one reload for the
    // burst, off the main thread, which reads those apps' labels again (a read loads the app's resources); home shows
    // the kept ones meanwhile
    val changed = remember { kotlinx.coroutines.channels.Channel<String>(kotlinx.coroutines.channels.Channel.UNLIMITED) }
    LaunchedEffect(Unit) {
        while (true) {
            val pkgs = mutableSetOf(changed.receive()); kotlinx.coroutines.delay(300)
            while (true) pkgs += changed.tryReceive().getOrNull() ?: break
            val fresh = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) {
                apps.profiles.flatMap { apps.getActivityList(null, it) }.forEach { if (it.componentName.packageName in pkgs) titles[titleKey(it)] = it.label.toString() }
                load()
            }
            // the same apps under the same names: home keeps its list (a new one recomposes every page, on a return too)
            if (fresh.map { titleKey(it) to it.title } != all.map { titleKey(it) to it.title }) all = fresh
        }
    }
    androidx.compose.runtime.DisposableEffect(apps) {
        val cb = object : LauncherApps.Callback() {
            override fun onPackageRemoved(pkg: String, user: android.os.UserHandle) {
                // an archived app (Android 15 removes a rarely used one but keeps its icon) is still listed: it keeps its places
                if (apps.getActivityList(pkg, user).isEmpty()) gone += "$pkg/" to "#${user.hashCode()}"
                forgetTitles(pkg); all = load()
            }
            override fun onPackageAdded(pkg: String, user: android.os.UserHandle) { forgetTitles(pkg); all = load() } // a reinstall may bring a new name
            override fun onPackageChanged(pkg: String, user: android.os.UserHandle) {
                // an app enabled or disabled, or with new activities, joins or leaves home at once; the same activities (a
                // recolour's overlay, a new name) are a background reload
                val now = apps.getActivityList(pkg, user).map { it.componentName }.toSet()
                if (now != all.filter { it.componentName.packageName == pkg && it.user == user }.map { it.componentName }.toSet()) { forgetTitles(pkg); all = load() }
                else changed.trySend(pkg)
            }
            override fun onPackagesAvailable(pkgs: Array<out String>, user: android.os.UserHandle, replacing: Boolean) { pkgs.forEach(::forgetTitles); all = load() }
            override fun onPackagesUnavailable(pkgs: Array<out String>, user: android.os.UserHandle, replacing: Boolean) { all = load() }
        }
        apps.registerCallback(cb, android.os.Handler(android.os.Looper.getMainLooper()))
        onDispose { apps.unregisterCallback(cb) }
    }
    // every app's glyph made ahead, one at a time off the main thread: a fast-scroller jump or a fling lands on
    // finished plates, not empty ones (a phone's ~100 apps took seconds to fill in when made only on sight)
    remember { Icons.init(ctx) } // before the first tile asks
    LaunchedEffect(all) { for (a in all) Icons.of(a); kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Icons.prune(all) } }
    var pins by remember { mutableStateOf(prefs(ctx).getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }) }
    fun savePins(v: List<String>) { pins = v; prefs(ctx).edit().putString("pins", v.joinToString("\n")).apply() }
    val key = { a: LauncherActivityInfo -> a.componentName.flattenToString() + "#" + a.user.hashCode() }
    val togglePin = { a: LauncherActivityInfo -> if (key(a) in pins) Undo.removing(ctx) { savePins(pins - key(a)) } else savePins(pins + key(a)) }
    // pinned shortcuts (Shortcuts.kt): the system's, refreshed on each return and each new pin
    var shortcuts by remember { mutableStateOf<Map<String, android.content.pm.ShortcutInfo>>(emptyMap()) }
    // the dock: the user's own five, kept; first filled with the phone's everyday ones
    var dock by remember { mutableStateOf(prefs(ctx).getString("dock", null)?.split("\n")?.filter { it.isNotEmpty() } ?: dockOf(all).map(key)) }
    fun saveDock(v: List<String>) { dock = v; prefs(ctx).edit().putString("dock", v.joinToString("\n")).apply() }
    val dockApps = dock.mapNotNull { k -> all.firstOrNull { key(it) == k } }.take(5)
    val drag = remember { DragState() }
    var columns by remember { mutableStateOf(prefs(ctx).getInt("columns", 4)) } // the app pages' grid: 4 across like the user's Pixel Launcher (Home settings: 4 or 5)
    var hidden by remember { mutableStateOf(HomePrefs.hidden(ctx)) } // apps kept out of the drawer (Home settings)
    var settings by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var cleanUp by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) } // Clean up (CleanUp.kt)
    var syncFirst by remember { mutableStateOf(false) } // settings opened from search's "sync": on their sync page
    LaunchedEffect(settings) { if (!settings) syncFirst = false }
    val activity = ctx as android.app.Activity
    LaunchedEffect(Unit) { activity.requestedOrientation = HomePrefs.orientation(ctx) }
    // pages 2 and on: app grids, 30 a page, kept. The first time, every app not already on page 1 or the dock; after
    // that, an app installed later joins the last page (as the Pixel Launcher adds new apps), one the user moved off stays off
    var widgets by remember { mutableStateOf(Widgets.specs(ctx)) }
    LaunchedEffect(Widgets.added.intValue) { widgets = Widgets.specs(ctx) } // a pinned widget an app asked for
    // the stacks, read again with the widgets or after a change only to a stack's order or members (stackTick)
    var stackTick by remember { androidx.compose.runtime.mutableIntStateOf(0) }
    val stacks = remember(widgets, stackTick) { Widgets.stacks(ctx) }
    fun savePages(v: List<List<String>>) {
        // a page with only gaps left goes (unless it holds a widget, or an app is being carried onto a new one); trailing
        // gaps are trimmed, and a widget's page follows its page to where it lands
        val trimmed = v.map(Grid::trim) // an added page keeps its mark while empty
        val held = widgets.map { it.page }.toSet()
        val keep = trimmed.indices.filter { i -> trimmed[i].isNotEmpty() || i in held || i == v.lastIndex && drag.dragging }
        val kept = keep.map { trimmed[it] }.ifEmpty { listOf(emptyList()) }
        if (widgets.any { keep.indexOf(it.page).let { n -> n >= 0 && n != it.page } }) {
            widgets.forEach { w -> keep.indexOf(w.page).takeIf { it >= 0 && it != w.page }?.let { Widgets.update(ctx, w.copy(page = it)) } }
            widgets = Widgets.specs(ctx)
        }
        prefs(ctx).edit().putString("pages", org.json.JSONArray(kept.map { org.json.JSONArray(it) }).toString()).apply()
        appPagesState.value = kept
    }
    // a page's cell in dp, from the first app page: a widget without a size takes its provider's at it
    var cellDp by remember { mutableStateOf<Pair<Float, Float>?>(null) }
    // apps added at the end (a new install, a pinned shortcut, a drop on nothing): the last page while it has room, then
    // a new one, as the Pixel Launcher
    fun atEnd(v: List<List<String>>, add: List<String>): List<List<String>> {
        val out = v.map { it.toMutableList() }.toMutableList().ifEmpty { mutableListOf(mutableListOf()) }
        for (k in add) { if (out.last().size >= columns * 6) out.add(mutableListOf()); out.last().add(k) }
        return out
    }
    val appPages = appPagesState.value ?: run {
        val saved = Grid.saved(prefs(ctx).getString("pages", null))
        (saved ?: all.map(key).filter { it !in pins && it !in dock }.chunked(columns * 6)).also { appPagesState.value = it }
    }
    LaunchedEffect(all) {
        val known = prefs(ctx).getStringSet("known", null)
        val keys = all.map(key).toSet()
        if (known != null) {
            val fresh = keys - known
            // placed anywhere, a folder's apps too (an app that comes back, say re-enabled, is not added twice)
            val placed = (pins + appPages.flatten() + dock).flatMap { Folder.of(it)?.keys ?: listOf(it) }.toSet()
            if (fresh.isNotEmpty() && HomePrefs.addsNew(ctx)) savePages(atEnd(appPages, fresh.filter { it !in placed }))
        }
        prefs(ctx).edit().putStringSet("known", keys).apply()
    }
    // an uninstalled app leaves page 1, the app pages (a gap where it was), the dock and every folder, as on the Pixel
    LaunchedEffect(gone.size) {
        if (gone.isEmpty()) return@LaunchedEffect
        val out = gone.toList(); gone.clear()
        val isGone = { e: String -> out.any { (pkg, user) -> e.startsWith(pkg) && e.endsWith(user) } }
        Folder.purge(pins, isGone).takeIf { it != pins }?.let { savePins(it) }
        val pages = appPagesState.value ?: appPages
        pages.map { Folder.purge(it, isGone, "~") }.takeIf { it != pages }?.let { savePages(it) }
        Folder.purge(dock, isGone).takeIf { it != dock }?.let { saveDock(it) }
    }
    val scope0 = androidx.compose.runtime.rememberCoroutineScope()
    val drawer = remember { DrawerMotion(scope0) }
    val haptics = androidx.compose.ui.platform.LocalHapticFeedback.current
    drawer.onOpenPoint = { Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.GestureThresholdActivate, "drawer") }
    var picker by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var homeMenu by remember { mutableStateOf(false) }
    var menuAt by remember { mutableStateOf(androidx.compose.ui.unit.IntOffset.Zero) } // where home was long-pressed
    var wallSheet by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) } // the wallpaper sheet (WallPick.kt)
    var widgetPicker by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) }
    var today by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(false) } // the left-most page (Today.kt)
    // saved: a new look's wallpaper recolours the system, which recreates home; what was open stays open
    var openFolder by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf<String?>(null) } // its entry
    var folderAway by remember { mutableStateOf(false) } // an app was carried out: the folder hides, and closes on the drop
    // the wallpaper blurs behind the drawer, the looks, the widgets and an open folder, where the system can blur
    androidx.compose.runtime.DisposableEffect(Unit) { // the veil is see-through only while the blur really shows
        val wm = activity.windowManager
        val on = java.util.function.Consumer<Boolean> { Veil.blur = it }
        Veil.blur = wm.isCrossWindowBlurEnabled
        wm.addCrossWindowBlurEnabledListener(activity.mainExecutor, on)
        onDispose { wm.removeCrossWindowBlurEnabledListener(on) }
    }
    val blurred by remember { androidx.compose.runtime.derivedStateOf { drawer.progress > 0f || picker || wallSheet || today || (widgetPicker && !drag.dragging) || (openFolder != null && !folderAway) } }
    // blur behind, not the window background's blur: that one only shows on a translucent window (DecorView), and home
    // stays opaque (a translucent home changes the transitions and keeps what is under it alive)
    LaunchedEffect(blurred) {
        val wf = android.view.WindowManager.LayoutParams.FLAG_BLUR_BEHIND
        activity.window.attributes = activity.window.attributes.apply {
            flags = if (blurred) flags or wf else flags and wf.inv()
            blurBehindRadius = if (blurred) (32 * ctx.resources.displayMetrics.density).toInt() else 0
        }
    }
    LaunchedEffect(drag.dragging) { if (!drag.dragging && folderAway) { openFolder = null; folderAway = false } }
    // an app carried out of an open folder past its edge: the folder hides (and closes on the drop); inside it, it stays
    LaunchedEffect(drag) { androidx.compose.runtime.snapshotFlow { drag.dragging && drag.from.startsWith("folder:") && drag.targets["fold"]?.contains(drag.finger) != true }.collect { if (it) folderAway = true } }
    var editingWidget by remember { mutableStateOf<Int?>(null) } // the widget framed for resizing
    // a panel opening or closing clicks, as on the laptop
    LaunchedEffect(Unit) { androidx.compose.runtime.snapshotFlow { drawer.open || picker || widgetPicker || openFolder != null || settings || clubOpen || placeOpen }
        .drop(1).collect { Sounds.play(ctx, "click") } }
    var shownPage by remember { mutableStateOf(0) } // the page on screen: a new widget goes there
    val radius = (14 * look.world.round).dp
    BackHandler(true) {} // back on bare home does nothing, as on the Pixel Launcher: never finish home (a new one would start)
    // predictive back (the Pixel's): what is open shrinks toward the swipe's edge as the finger goes, and closes on let go;
    // a cancelled swipe springs it back
    val back = remember { androidx.compose.animation.core.Animatable(0f) }
    var backEdge by remember { mutableStateOf(0) }
    androidx.activity.compose.PredictiveBackHandler(drawer.open || today || picker || widgetPicker || openFolder != null || editingWidget != null || settings || pairing || clubOpen || placeOpen) { events ->
        try {
            events.collect { e -> backEdge = e.swipeEdge; back.snapTo(e.progress) }
            drawer.to(0f); today = false; picker = false; widgetPicker = false; openFolder = null; editingWidget = null; settings = false; pairing = false; if (clubOpen) clubOpen = false else placeOpen = false // the club over the place goes first, as Esc there
            // held through the sheets' fade out, so they leave shrunk. On home's scope: closing what was open turns this
            // handler off, which cancels this coroutine, and a reset left in it never ran: the next sheet opened shrunk and off-centre
            scope.launch { delay(220); back.snapTo(0f) }
        } catch (c: kotlin.coroutines.cancellation.CancellationException) {
            scope.launch { back.animateTo(0f, tween(160)) }; throw c // a cancelled swipe: this coroutine is cancelled too
        }
    }
    val preview = Modifier.backPreview({ back.value }, { backEdge })
    val app = { k: String -> all.firstOrNull { key(it) == k } }
    // widgets without a valid place (from before cells, a pin, a restore) get one, once, and the pages' apps make room:
    // one prefs edit, the three as they were kept first under "cellsBefore" (the first time only)
    LaunchedEffect(widgets, columns, cellDp, all.isNotEmpty()) {
        val cd = cellDp ?: return@LaunchedEffect
        if (all.isEmpty()) return@LaunchedEffect
        val shown = { e: String -> Folder.of(e) != null || app(e) != null || e in shortcuts }
        val am = android.appwidget.AppWidgetManager.getInstance(ctx)
        val dens = ctx.resources.displayMetrics.density
        val (pg, specs) = Grid.settle(appPagesState.value ?: appPages, widgets, columns, shown) { sp ->
            am.getAppWidgetInfo(sp.id)?.let { Widgets.cells(it, dens, cd.first, cd.second, columns).let { c -> c[0] to c[1] } } } ?: return@LaunchedEffect
        val pr = prefs(ctx)
        val e = pr.edit()
        if (!pr.contains("cellsBefore")) e.putString("cellsBefore", org.json.JSONObject().put("widgets", pr.getString("widgets", "")).put("widgetCells", pr.getString("widgetCells", ""))
            .put("pages", pr.getString("pages", null)).toString())
        Widgets.put(e, specs).putString("pages", org.json.JSONArray(pg.map { org.json.JSONArray(it) }).toString()).apply()
        appPagesState.value = pg
        widgets = specs
    }
    // a widget put somewhere (a drop, the picker, a resize, TalkBack): Grid.placeWidget, saved in one edit; one that had
    // to go on to a later page is said. A new one without a size takes its provider's at this page's cells
    fun putWidget(spec: Widgets.Spec, page: Int, at: Int?) {
        Undo.settle() // a move or resize ends the Undo window, as a carry does: Undo then can't take this back with the removal
        val sized = if (spec.w > 0 && spec.h > 0) spec else {
            val cd = cellDp; val info = android.appwidget.AppWidgetManager.getInstance(ctx).getAppWidgetInfo(spec.id)
            if (cd == null || info == null) spec.copy(w = 2, h = 2) else Widgets.cells(info, ctx.resources.displayMetrics.density, cd.first, cd.second, columns).let { spec.copy(w = it[0], h = it[1]) }
        }
        val shown = { e: String -> Folder.of(e) != null || app(e) != null || e in shortcuts }
        val (pg, specs, away) = Grid.placeWidget(appPagesState.value ?: appPages, Widgets.specs(ctx), columns, shown, sized, page, at)
        Widgets.put(prefs(ctx).edit(), specs).putString("pages", org.json.JSONArray(pg.map { org.json.JSONArray(it) }).toString()).apply()
        appPagesState.value = pg
        widgets = specs
        if (away) android.widget.Toast.makeText(ctx, Words.of(ctx, "A widget moved on to the next page"), android.widget.Toast.LENGTH_SHORT).show()
    }
    // the cell a carried widget's top-left lands on: the cell under the finger, less the cells between the widget's
    // top-left and where it was taken (drag.grab, in cells); null off the page
    fun widgetCell(page: Int): Int? {
        val r = drag.targets["page:$page"]?.takeIf { it.width > 0f } ?: return null
        val cw = r.width / columns; val ch = r.height / Grid.ROWS
        val col = ((drag.finger.x - r.left) / cw).toInt().coerceIn(0, columns - 1); val row = ((drag.finger.y - r.top) / ch).toInt().coerceIn(0, Grid.ROWS - 1)
        val cd = cellDp; val dens = ctx.resources.displayMetrics.density
        val (gx, gy) = if (cd == null) 0 to 0 else (drag.grab.x / dens / cd.first).toInt() to (drag.grab.y / dens / cd.second).toInt()
        return (row - gy).coerceAtLeast(0) * columns + (col - gx).coerceAtLeast(0)
    }
    // an app (not a widget) carried over a widget's cells on the app page in view: that widget moves aside (Grid.makeRoom),
    // shown live, and the app goes to the place it leaves free: (page, the widgets so moved, that place); null for anything
    // else, or when the widget has no room (the app is refused there). Read from the finger and the layout as saved, never
    // from what is drawn, so the moved widget doesn't take its claim back
    fun room(k: String?): Triple<Int, List<Widgets.Spec>, Int>? {
        if (k == null || k.startsWith("widget:") || drag.page < 1) return null
        val p = drag.page - 1
        val r = drag.targets["page:$p"]?.takeIf { it.width > 0f && it.contains(drag.finger) } ?: return null
        val c = ((drag.finger.y - r.top) / (r.height / Grid.ROWS)).toInt().coerceIn(0, Grid.ROWS - 1) * columns + ((drag.finger.x - r.left) / (r.width / columns)).toInt().coerceIn(0, columns - 1)
        val moved = Grid.makeRoom(widgets, columns, p, c) ?: return null
        val i = Grid.free(columns, moved.filter { it.page == p && it.x >= 0 }).indexOf(c).takeIf { it >= 0 } ?: return null
        return Triple(p, moved, i)
    }
    drag.claim = { room(drag.key)?.let { (p, _, i) -> "cell:$p:$i" } }
    val owner0 = LocalLifecycleOwner.current
    LaunchedEffect(owner0, Shortcuts.queued.intValue) {
        owner0.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            shortcuts = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Shortcuts.pinned(ctx) }
            val now = appPagesState.value ?: appPages // the pages as they are now, not as when this began
            val new = Shortcuts.drain(ctx).filter { e -> pins.none { it == e } && now.none { e in it } }
            if (new.isNotEmpty()) savePages(atEnd(now, new)) // at the end, as a new app
        }
    }
    // the system keeps a pin only while home holds it
    LaunchedEffect(pins, appPages) { kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Shortcuts.sync(ctx, pins + appPages.flatten()) } }
    val appOf = { s: android.content.pm.ShortcutInfo -> all.firstOrNull { it.componentName.packageName == s.`package` && it.user == s.userHandle } }
    val folders = (pins + appPages.flatten()).mapNotNull { Folder.of(it) }
    // an entry changed where it is, page 1 or an app page (never moved to page 1): gone (a gap on a page), or what takes
    // its place; the pages read fresh, so two edits in one action both land
    fun replace(e: String, by: List<String>, where: String? = null) { // where: the cell's place, "grid:…" (page 1) or "cell:…"; else wherever it is
        if (where?.startsWith("grid:") == true || where == null && e in pins) savePins(pins.flatMap { if (it == e) by else listOf(it) })
        else savePages((appPagesState.value ?: appPages).map { l -> l.flatMap { if (it == e) by.ifEmpty { listOf("~") } else listOf(it) } })
        if (openFolder == e) openFolder = by.firstOrNull { Folder.of(it) != null }
    }
    // an app on home goes into a folder (or a new one with the app next to it), or comes back out onto home
    fun intoFolder(e: String, where: String, a: LauncherActivityInfo, f: Folder?) {
        val k = key(a)
        if (f == null) return replace(e, listOf(Folder("", listOf(k)).entry()), where) // unnamed: Folder.title names it after its apps
        replace(e, emptyList(), where); replace(f.entry(), listOf(Folder(f.name, f.keys + k).entry()))
    }
    // what a drop means (DragDrop.kt): onto an app a folder, onto a folder into it, onto a dock slot a swap, onto a grid
    // place a move there, onto Remove off home; from the drawer anywhere else onto the end of home
    // where the carried entry would land now (DragDrop.target): the highlight and the folder ring show it, the drop goes there
    val hot by remember(drag) { androidx.compose.runtime.derivedStateOf { drag.target() } }
    drag.onEnterRemove = { Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.GestureThresholdActivate, "remove") }
    // the app page a widget let go on `t` lands on: a cell's, the page's, another widget's
    fun widgetPage(t: String?): Int? = when {
        t == null -> null
        t.startsWith("cell:") || t.startsWith("page:") -> t.split(":")[1].toIntOrNull()
        t.startsWith("widget:") -> widgets.firstOrNull { it.id == t.removePrefix("widget:").toIntOrNull() }?.page
        else -> null
    }
    drag.slop = androidx.compose.ui.platform.LocalViewConfiguration.current.touchSlop
    // a carried widget over another's middle (its inner 40 %), no bigger than that one (as shown, or at its smallest): it
    // would join it. Read from the layout as saved, never from what is drawn: crossing a widget's edge moves it aside
    // in the preview, and its middle must still be where the user aims. A stack carried joins none; the edges stay a move
    drag.stackAt = stack@{
        val cw = Widgets.carried?.takeIf { !it.stack } ?: return@stack null
        val pg = drag.page - 1
        val r = drag.targets["page:$pg"]?.takeIf { it.width > 0f } ?: return@stack null
        val fx = (drag.finger.x - r.left) / (r.width / columns); val fy = (drag.finger.y - r.top) / (r.height / Grid.ROWS)
        val onto = widgets.firstOrNull { it.page == pg && it.x >= 0 && "widget:${it.id}" != drag.key && fx >= it.x && fx < it.x + it.w && fy >= it.y && fy < it.y + it.h } ?: return@stack null
        val mid = kotlin.math.abs(fx - (onto.x + onto.w / 2f)) < onto.w * 0.2f && kotlin.math.abs(fy - (onto.y + onto.h / 2f)) < onto.h * 0.2f
        "stack:${onto.id}".takeIf { mid && minOf(cw.w, cw.minW) <= onto.w && minOf(cw.h, cw.minH) <= onto.h }
    }
    drag.onDrop = drop@{ from, k, t0 ->
        android.util.Log.d("crema-drop", "${from.substringBefore(':')} -> ${t0?.substringBefore(':')}") // where drops land, for the suite; never the app
        // a drop that lands somewhere feels sure; one on nothing (and not from the drawer, whose apps then join the last page) is refused
        Haptics.play(haptics, if (t0 != null || from == "drawer") androidx.compose.ui.hapticfeedback.HapticFeedbackType.Confirm else androidx.compose.ui.hapticfeedback.HapticFeedbackType.Reject, if (t0 != null || from == "drawer") "drop" else "drop-nowhere")
        // a widget: onto Remove off home, onto an app page (anywhere on it) to that page
        if (k.startsWith("widget:")) {
            val id = k.removePrefix("widget:").toInt()
            val spec = widgets.firstOrNull { it.id == id }
            if (t0 == "remove") { Undo.removing(ctx, Widgets.members(ctx, id)) { Widgets.save(ctx, Widgets.specs(ctx).filter { it.id != id }) }; widgets = Widgets.specs(ctx) }
            else if (t0 != null && t0.startsWith("stack:")) { Undo.settle(); Widgets.join(ctx, t0.removePrefix("stack:").toInt(), id); widgets = Widgets.specs(ctx); stackTick++ }
            else if (spec != null) widgetPage(t0)?.let { pg -> putWidget(spec, pg, widgetCell(pg)) } // where its top-left is let go
            return@drop
        }
        if (t0 == "uninstall") { app(k)?.let { uninstall(ctx, it) }; return@drop } // the system's dialog; home stays as it was
        // let go over a widget's cells: that widget stays where it moved aside to, and the app takes the place it left
        val claimed = drag.claimed; drag.claimed = null
        if (t0 != null && t0 == claimed) room(k)?.takeIf { (p, _, i) -> t0 == "cell:$p:$i" }?.let { (_, moved, _) -> Widgets.save(ctx, moved); widgets = moved }
        val isApp = Folder.of(k) == null && Shortcuts.of(k) == null // a shortcut, as a folder, takes a place: no folder, no dock
        // a folder or shortcut let go on an entry's middle, or anything on a shortcut's, takes that entry's place (folders
        // don't nest, and a shortcut is no folder)
        val t = if (t0 != null && t0.startsWith("home:") && (!isApp || Shortcuts.of(t0.substringAfter("|")) != null)) t0.removePrefix("home:").substringBefore("|") else t0
        // an app out of an open folder: back onto that folder is no move; else the folder keeps the rest, one app left
        // stands alone in its place (as on the Pixel)
        val src = from.removePrefix("folder:").takeIf { from.startsWith("folder:") }
        if (src != null && t?.startsWith("home:") == true && t.substringAfter("|") == src) return@drop
        // let go over the open folder: the app takes the place of the one under it there, the rest shifting along
        if (src != null && t?.startsWith("fold:") == true) {
            val f = Folder.of(src) ?: return@drop
            val l = (f.keys - k).toMutableList().apply { add(f.keys.indexOf(t.removePrefix("fold:")).coerceIn(0, size), k) }
            if (l != f.keys) replace(src, listOf(Folder(f.name, l).entry()))
            return@drop
        }
        val rest = src?.let { Folder.of(it) }?.let { f -> (f.keys - k).let { l -> if (l.size > 1) Folder(f.name, l).entry() else l.firstOrNull() } }
        val leave = { e: String -> if (e == src) rest else e } // null: the folder held only this app
        // the carried entry leaves only the place it came from: page 1, an app page, the dock or its folder; its other copies
        // stay, and from the drawer it was nowhere
        // from page 1 or an app page, `from` is the place it was taken from ("grid:i", "cell:p:i", counted as shown): that copy goes
        val shown = { e: String -> Folder.of(e) != null || app(e) != null || e in shortcuts }
        fun rawAt(l: List<String>, n: Int, gaps: Boolean) = l.indices.filter { gaps && l[it] == "~" || shown(l[it]) }.getOrNull(n)?.takeIf { l[it] == k } ?: l.indexOf(k).takeIf { it >= 0 }
        val p1 = (if (src != null) pins.mapNotNull(leave) else pins.toMutableList().apply { if (from.startsWith("grid:")) rawAt(this, from.removePrefix("grid:").toInt(), false)?.let { removeAt(it) } }).toMutableList()
        val pg = (appPagesState.value ?: appPages).map { l -> l.map { if (src != null) leave(it) ?: "~" else it }.toMutableList() }.toMutableList() // fresh: a stack's drops come one after another
        if (src == null && from.startsWith("cell:")) from.removePrefix("cell:").split(":").map { it.toInt() }.let { (p, n) -> pg.getOrNull(p)?.let { l -> rawAt(l, n, true)?.let { l[it] = "~" } } } // leaves a gap, as on the Pixel
        val d = dockApps.map(key).filter { from != "dock" || it != k }.toMutableList() // the dock as shown: slot i is dockApps[i]
        val end = mutableListOf<String>() // what goes at the end of the app pages
        var moved = true
        when {
            t == "remove" -> {}
            t != null && t.startsWith("home:") && isApp && t.substringAfter("|") != k -> { // onto an entry: into its folder, or a new folder of the two (never with itself)
                val target = t.substringAfter("|")
                val merged = Folder.of(target)?.let { Folder(it.name, (it.keys - k) + k).entry() } ?: Folder("", listOf(target, k)).entry()
                p1.replaceAll { if (it == target) merged else it }
                pg.forEach { l -> l.replaceAll { if (it == target) merged else it } }
            }
            t != null && t.startsWith("dock:") && isApp -> { // into the dock; what was there goes where this came from
                // a dock with room takes it in, the rest shifting along; a full one gives the slot's app back to where
                // this came from (page 1, else the last app page), so nothing leaves home by being pushed
                val i = t.removePrefix("dock:").toInt().coerceIn(0, d.size)
                val out = if (from == "dock" || d.size < 5) null else d.getOrNull(i)
                if (out != null) { d.remove(out); if (from.startsWith("grid:") || src != null) p1.add(out) else end.add(out) }
                d.add(i.coerceAtMost(d.size), k)
            }
            t != null && t.startsWith("grid:") -> p1.add(t.removePrefix("grid:").toInt().coerceIn(0, p1.size), k) // a place on page 1
            t != null && t.startsWith("cell:") -> { // a place on an app page: exactly there, as shown (Grid.drop)
                val (page, i) = t.removePrefix("cell:").split(":").map { it.toInt() }
                val next = Grid.drop(pg, page, i, k, { n -> columns * Grid.ROWS - Grid.covered(columns, widgets.filter { it.page == n }).size }, shown) // a page's room: its cells less its widgets'
                pg.clear(); next.forEach { pg.add(it.toMutableList()) }
            }
            t == null && from == "drawer" -> end.add(k) // dropped from the drawer on nothing in particular: at the end
            else -> moved = false
        }
        // the dock as stored keeps an app that is away now (disabled, or its profile paused) where nothing took its place
        val (docked, off) = Work.keepAway(d, dock) { e -> app(e) == null } // an away app keeps its own dock slot, or goes to the pages
        if (moved) { val save = { savePins(p1); savePages(atEnd(pg, end + off)); saveDock(docked) }; if (t == "remove") Undo.removing(ctx, remove = save) else save() }
    }
    // out of a folder: onto home next to it (takeOut) or off home (keep = false); one app left stands alone, as on the Pixel
    fun outOfFolder(a: LauncherActivityInfo, f: Folder, keep: Boolean = true) {
        val k = key(a)
        val left = (f.keys - k).let { l -> if (l.size > 1) listOf(Folder(f.name, l).entry()) else l }
        replace(f.entry(), left + listOfNotNull(k.takeIf { keep }))
    }

    // the home button or gesture on home closes what is open, as the Pixel Launcher does, else goes to the first page
    var firstPage by remember { mutableStateOf(0) }
    val pressedBefore = remember { homePressed.intValue } // a recreate is no new press
    suspend fun closeAll() {
        drawer.to(0f); picker = false; widgetPicker = false; openFolder = null; homeMenu = false
        settings = false; cleanUp = false; pairing = false; clubOpen = false; placeOpen = false; napkin = false; spike = false; pad = false; guide = false; centre = false; editingWidget = null; wallSheet = false
    }
    LaunchedEffect(syncPageAsked.value) { if (syncPageAsked.value) { closeAll(); syncFirst = true; settings = true; syncPageAsked.value = false } }
    LaunchedEffect(looksAsked.value) { if (looksAsked.value) { closeAll(); picker = true; looksAsked.value = false } }
    // followed here, not read in composition: a press (every return from an app) would recompose all of home in its first frame
    LaunchedEffect(Unit) { androidx.compose.runtime.snapshotFlow { homePressed.intValue }.collectLatest { n ->
        if (n == pressedBefore) return@collectLatest
        today = false // and on to page 1, as from the Pixel's feed
        if (drawer.open || picker || widgetPicker || openFolder != null || homeMenu || settings || cleanUp || pairing || clubOpen || placeOpen || napkin || spike || pad || guide || centre || editingWidget != null || wallSheet) {
            closeAll()
        }
        else if (homeAgain) firstPage++
    } }
    // a sheet over home (looks, widgets, a folder, pairing) owns the finger: its list scrolls, home's swipes wait
    val covered = { today || picker || wallSheet || widgetPicker || openFolder != null || pairing || clubOpen || placeOpen || editingWidget != null || settings || cleanUp || guide } // a framed widget's handles drag up and down
    // the status bar's icons, dark on light ground: on bare home from the wallpaper under the bar as home shows it (the look's
    // still, or the system's hint for someone else's wallpaper, with the dim and the wash); under the drawer or a sheet, from
    // the phone's mode as before (enableEdgeToEdge). The bar's strip is taken as the top 4 % of the screen: insets read here
    // would recompose home on every keyboard frame
    val hintLight by androidx.compose.runtime.produceState<Boolean?>(null, lookId, dark) {
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { runCatching {
            android.app.WallpaperManager.getInstance(ctx).getWallpaperColors(android.app.WallpaperManager.FLAG_SYSTEM)?.let { it.colorHints and android.app.WallpaperColors.HINT_SUPPORTS_DARK_TEXT != 0 }
        }.getOrNull() } }
    // the page marks lie straight on the wallpaper: by what the still says under them, else by the same hint
    val marksDark by remember(dark, wash) { androidx.compose.runtime.derivedStateOf { panelDark[5] ?: hintLight?.let { WallTone.washed(if (it) 0.75f else 0.2f, wash, WallDim.amount) < 0.5f } ?: dark } }
    var barIconsDark by remember { mutableStateOf(!dark) }
    val barView = androidx.compose.ui.platform.LocalView.current
    LaunchedEffect(tone, wash, dark, hintLight, screen) {
        androidx.compose.runtime.snapshotFlow { Triple(drawer.progress > 0.5f, covered(), WallDim.amount) to (if (placeOpen && !clubOpen) Sky.day else null) }.collect { (now, room) ->
            val (up, cov, dim) = now
            val top = androidx.compose.ui.geometry.Rect(0f, 0f, screen.width.toFloat(), screen.height * 0.04f)
            barIconsDark = when {
                room != null -> room // the cat's place is light by day and dark by night, whatever the look
                up || cov -> !dark
                tone != null -> !tone!!.dark(top, wash, dim)
                hintLight != null -> WallTone.washed(if (hintLight == true) 0.75f else 0.2f, wash, dim) >= 0.5f
                else -> !dark
            }
            kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Main.immediate) { // the window needs the main thread, which a test's own dispatcher leaves
                (barView.context as? android.app.Activity)?.window?.let { androidx.core.view.WindowCompat.getInsetsController(it, barView).isAppearanceLightStatusBars = barIconsDark }
            }
        }
    }
    // a look whose body face runs small (World.text: Hollow roast's Linden Hill) sets home's text larger, as the laptop's sizes
    LookText(look) {
    Box(
        Modifier.fillMaxSize().testTag("home").semantics { this[BarIconsDark] = barIconsDark; if (bridge != null) this[WallBridge] = true }
            .drawBehind { bridge?.let { b -> val k = maxOf(size.width / b.width, size.height / b.height) // as the system: cover, centred
                drawImage(b, dstOffset = androidx.compose.ui.unit.IntOffset(((size.width - b.width * k) / 2).toInt(), ((size.height - b.height * k) / 2).toInt()),
                    dstSize = androidx.compose.ui.unit.IntSize((b.width * k).toInt(), (b.height * k).toInt())) } }
            .wallDim(ctx).drawBehind { if (wash.alpha > 0f) drawRect(wash) }
            .onSizeChanged { drawer.height = it.height.toFloat() }
            // up: the drawer follows the finger; down: the notification shade. Watched before the children (the pager,
            // the icons) and claimed once clearly vertical, so a swipe works from anywhere on home, over icons too
            // any touch on home itself (a tap, a page swipe) sets the dock garland swaying a while (Garland.kt); seen, never
            // taken. Not under a page over home: it would sway unseen
            .pointerInput(Unit) { awaitEachGesture { awaitFirstDown(requireUnconsumed = false, pass = androidx.compose.ui.input.pointer.PointerEventPass.Initial); if (!covered() && !drawer.open) garlandStir.intValue++ } }
            .pointerInput(Unit) { homeSwipes(drawer, carrying = { drag.dragging }, covered = { covered() }, onShade = { pullDown(ctx, drawer, it) }) }
            // double tap to sleep (Home settings, Sleep.kt): only while on, as a double-tap detector holds back every single tap
            .pointerInput(HomePrefs.sleeps(ctx)) { detectTapGestures(onTap = { editingWidget = null }, onDoubleTap = if (HomePrefs.sleeps(ctx)) { at ->
                if (!covered() && !drawer.open && drag.targets.none { (n, r) -> n.startsWith("widget:") && r.contains(at) }) SleepService.lock() } else null, onLongPress = {
                // under a widget the hold is the widget's own (its frame), not home's menu
                if (covered() || drag.targets.any { (n, r) -> n.startsWith("widget:") && r.contains(it) }) return@detectTapGestures; Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress, "hold")
                menuAt = androidx.compose.ui.unit.IntOffset(it.x.toInt(), it.y.toInt()); homeMenu = true }) },
    ) {
        // home recedes as the drawer comes up: it fades and shrinks a little, as the Pixel Launcher's workspace does
        // under an open folder home blurs (the Pixel's); under the looks or widgets it steps away, so their veil is
        // over the wallpaper alone
        val folderBlur by androidx.compose.animation.core.animateDpAsState(if (openFolder != null && !folderAway) 24.dp else 0.dp, tween(200))
        // while something is carried home steps down toward the dock, as the Pixel's does, by just the strip Remove and
        // Uninstall take at the top (CarryTargets: the safe inset, 16 + 56 + 16 dp), so they never cover a row; the
        // drop cells' bounds follow the layer, so a drop lands where it shows. Let go, it springs back
        var homeH by remember { mutableStateOf(0) }
        val lane = androidx.compose.foundation.layout.WindowInsets.statusBars.union(androidx.compose.foundation.layout.WindowInsets.displayCutout).getTop(androidx.compose.ui.platform.LocalDensity.current) + with(androidx.compose.ui.platform.LocalDensity.current) { 88.dp.toPx() }
        val carry by androidx.compose.animation.core.animateFloatAsState(if (drag.dragging && homeH > 0) 1f - lane / homeH else 1f,
            androidx.compose.animation.core.spring(dampingRatio = 1f, stiffness = 800f), label = "carry")
        Column(Modifier.fillMaxSize().onSizeChanged { homeH = it.height }.graphicsLayer { alpha = if (picker || wallSheet || (widgetPicker && !drag.dragging)) 0f else 1f - drawer.progress
                val s = (1f - 0.06f * drawer.progress) * carry; scaleX = s; scaleY = s
                if (carry < 1f) transformOrigin = androidx.compose.ui.graphics.TransformOrigin(0.5f, 1f) }
            .then(if (folderBlur > 0.dp) Modifier.blur(folderBlur) else Modifier)
            .windowInsetsPadding(homeInsets).padding(horizontal = homeMargin)) {
            // the glance and the home grid sit on the look's glass, as the dock does: the ink is then always on its own
            // surface, never on whatever the wallpaper is behind it (the laptop's bar is a glass island for the same reason)
            // page 1 as it always was (the glance, its row of apps), then the app pages; widgets sit atop page 2
            val pageCount by androidx.compose.runtime.rememberUpdatedState(1 + appPages.size) // the state keeps its first lambda
            // Tab's parts of home (Keys.kt): the pages, the dock, and the search bar when Home settings show it
            val keyBar = HomePrefs.searchBar(ctx)
            val keyParts = remember(keyBar) { List(if (keyBar) 3 else 2) { androidx.compose.ui.focus.FocusRequester() } }
            val pager = androidx.compose.foundation.pager.rememberPagerState { pageCount }
            LaunchedEffect(firstPage) { if (firstPage > 0) pager.animateScrollToPage(0) }
            WallMotion.Follow(pager) // the wallpaper slides with the pages (Walls.kt)
            // pulled on past page 1, toward the start: the left-most page (Today.kt), as the Pixel's feed comes
            val rtl = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Rtl
            val reach = with(androidx.compose.ui.platform.LocalDensity.current) { 72.dp.toPx() }
            val todayPull = remember(rtl, reach) { Today.Pull(reach, { if (rtl) -1f else 1f }) { if (!drag.dragging) today = true } }
            LaunchedEffect(pager) { androidx.compose.runtime.snapshotFlow { pager.currentPage }.drop(1).collect { Sounds.play(ctx, "whoosh") } }
            LaunchedEffect(pager) { androidx.compose.runtime.snapshotFlow { pager.currentPage }.collect { shownPage = it; drag.page = it; editingWidget = null } }
            // an app page that comes to rest while the pager still counts as scrolling reports its last place before it is
            // still, and nothing moves after: judged here once it rests, from that place, else it kept the phone mode's glass
            LaunchedEffect(pager) { androidx.compose.runtime.snapshotFlow { Triple(pager.isScrollInProgress, drawer.progress == 0f, pager.currentPage) }.collect { (scrolling, shut, cur) ->
                if (!scrolling && shut && cur > 0) drag.targets["page:${cur - 1}"]?.takeIf { it.width > 10f }?.let { panelAt[3] = it; judge(3) } } }
            // carrying an app to the screen's edge and holding it there turns the page; past the last, a new page opens
            val edge = with(androidx.compose.ui.platform.LocalDensity.current) { 36.dp.toPx() }
            val screenW = with(androidx.compose.ui.platform.LocalDensity.current) { androidx.compose.ui.platform.LocalConfiguration.current.screenWidthDp.dp.toPx() }
            LaunchedEffect(drag.dragging) {
                var held = 0
                while (drag.dragging) {
                    val dir = (if (drag.finger.x < edge) -1 else if (drag.finger.x > screenW - edge) 1 else 0) * (if (rtl) -1 else 1) // right to left, the next page is to the left
                    held = if (dir == 0) 0 else held + 1
                    if (held >= 6) {
                        held = 0
                        val to = pager.currentPage + dir
                        if (to == pager.pageCount && (appPages.last().isNotEmpty() || widgets.any { it.page == appPages.lastIndex })) { savePages(appPages + listOf(emptyList())); delay(50) } // a widget on it: not empty either
                        if (to in 0 until pageCount) { Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.SegmentTick, "page"); pager.animateScrollToPage(to) }
                    }
                    delay(100)
                }
                savePages(appPagesState.value ?: appPages) // an empty page left behind goes; fresh: this scope can hold the pages from before the drop, and wrote them back over it
            }
            val cell = @Composable { e: String, target: String, source: String, cp: Palette, inner: Modifier ->
                val f = Folder.of(e)
                // each cell is a drop target: onto it (a folder) and its place (a move)
                androidx.compose.runtime.DisposableEffect(e, target) { onDispose { drag.targets.remove("home:$target|$e"); drag.targets.remove(target) } }
                // the middle of an entry makes or fills a folder, its edges move the carried app to this place (as the Pixel's)
                // a carried app over this entry's middle: the ring says it would join (or make) a folder here
                val joins by remember(e, target) { androidx.compose.runtime.derivedStateOf {
                    drag.dragging && drag.key != e && Folder.of(drag.key!!) == null && Shortcuts.of(drag.key!!) == null && Shortcuts.of(e) == null && hot == "home:$target|$e" } }
                // let go here: the plate glides from under the finger into its place (Less motion: there at once, home's motion scale)
                val glide = remember(e, target) { androidx.compose.animation.core.Animatable(Offset.Zero, Offset.VectorConverter) }
                val glideScope = rememberCoroutineScope()
                val plateSide = with(androidx.compose.ui.platform.LocalDensity.current) { (52.dp * IconPrefs.scale).toPx() }
                // TalkBack's moves: each a drop onto a place a carry could reach (Moves.kt)
                val moves = remember(e, source, appPages, pins.size, dockApps.size) {
                    val dockRoom = dockApps.size.takeIf { it < 5 && f == null && Shortcuts.of(e) == null }
                    Moves.of(source, appPages.size, { n -> appPages[n].count { it == "~" || Folder.of(it) != null || app(it) != null || it in shortcuts } }, dockRoom, pins.size, ctx)
                        .map { (l, t) -> l to { drag.onDrop(source, e, t) } }
                }
                Box(Modifier.graphicsLayer { translationX = glide.value.x; translationY = glide.value.y }.testTag(target).onGloballyPositioned {
                    val r = it.boundsInWindow(); drag.targets["home:$target|$e"] = r.deflate(r.width * 0.2f); drag.targets[target] = r
                    drag.landing?.let { (k, at, t) -> if (k == e && !drag.dragging && android.os.SystemClock.uptimeMillis() - t < 600) {
                        drag.landing = null
                        glideScope.launch { glide.snapTo(at - Offset(r.left + (r.width - plateSide) / 2, r.top)); glide.animateTo(Offset.Zero, tween(150)) }
                    } }
                }, contentAlignment = Alignment.TopCenter) { Box(inner) {
                    if (f != null) FolderTile(f, f.keys.mapNotNull(app), look, cp, drag, dragKey = e, source = source, target = joins, onWall = source.startsWith("cell:"), moves = moves,
                        onRemove = { Undo.removing(ctx) { replace(e, emptyList(), source) } }) { Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.ContextClick, "folder"); openFolder = e }
                    else app(e)?.let { a ->
                        Tile(a, apps, look, cp, label = true, pinned = true, drag = drag, dragKey = e, source = source, target = joins, onWall = source.startsWith("cell:"), moves = moves,
                            extra = folders.map { "Add to folder “${it.name}”" to { intoFolder(e, source, a, it) } } + ("New folder" to { intoFolder(e, source, a, null) })) { Undo.removing(ctx) { replace(e, emptyList(), source) } }
                    } ?: shortcuts[e]?.let { s -> appOf(s)?.let { a ->
                        Tile(a, apps, look, cp, label = true, pinned = true, drag = drag, dragKey = e, source = source, target = joins, onWall = source.startsWith("cell:"), shortcut = s, moves = moves) {
                            Undo.removing(ctx) { replace(e, emptyList(), source) } }
                    } }
                } }
            }
            // every page stays composed: a page made mid-swipe cost a 12-18 ms frame on the Pixel (framestats, animation phase)
            androidx.compose.runtime.CompositionLocalProvider(LocalMoving provides { pager.isScrollInProgress }) {
            androidx.compose.foundation.pager.HorizontalPager(pager, modifier = Modifier.weight(1f).fullBleed().testTag("pager").nestedScroll(todayPull).keyPart(keyParts, 0), beyondViewportPageCount = pageCount) { page ->
                if (page == 0) Column(Modifier.fillMaxSize().padding(horizontal = homeMargin)) {
                    val still = { !pager.isScrollInProgress && drawer.progress == 0f }
                    Box(Modifier.panel(0, still)) { Glance(look, pal(0), radius); WeatherGlass(look, pal(0), Modifier.matchParentSize()) }
                    LiveCup(look, pal(0)) { centre = true }
                    val entries = pins.filter { Folder.of(it) != null || app(it) != null || it in shortcuts }
                    // everything below the glance takes a drop at the end of the row, empty or not
                    Spacer(Modifier.weight(1f).fillMaxWidth().onGloballyPositioned { drag.targets["grid:${entries.size}"] = it.boundsInWindow() })
                    if (entries.isEmpty())
                        // page 1's row while it is empty: judged on the wallpaper under it as the row is
                        Text("Long-press an app in the drawer to add it here", color = pal(1).inkSoft, fontFamily = look.world.ui, fontSize = 13.sp,
                            modifier = Modifier.testTag("pin-hint").semantics { this[GlassDark] = panelDark[1] }.panel(1, still).background(pal(1).glass, RoundedCornerShape(radius)).padding(12.dp))
                    else if (entries.size < 5)
                        // a short row: the glass fits its apps and sits centred, each at the grid's cell width (in line with the dock)
                        androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                            val w = maxWidth / 5
                            Row(Modifier.panel(1, still).background(pal(1).glass, homeShape(look, radius, apps = true)).lookInk(look, pal(1), homeShape(look, radius, apps = true)).border((look.world.border).dp, pal(1).inkFaint.copy(alpha = 0.3f), homeShape(look, radius, apps = true))
                                .lookPad(look).padding(vertical = 12.dp, horizontal = 6.dp).testTag("curated")) {
                                // keyed by place and entry: an entry that shifts gets a fresh node that reports its place again
                                entries.forEachIndexed { i, e -> androidx.compose.runtime.key(i, e) { Box(Modifier.width(w).landing("grid:$i", { hot }, look, pal(1), dot = false), contentAlignment = Alignment.TopCenter) { cell(e, "grid:$i", "grid:$i", pal(1), Modifier) } } }
                            }
                        }
                    else
                        // the glass's 12 dp inside the grid, not around it: a last name's descenders and shadow draw in it, unclipped
                        LazyVerticalGrid(GridCells.Fixed(5), verticalArrangement = Arrangement.spacedBy(14.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 12.dp),
                            modifier = Modifier.panel(1, still).background(pal(1).glass, homeShape(look, radius, apps = true)).lookInk(look, pal(1), homeShape(look, radius, apps = true)).border((look.world.border).dp, pal(1).inkFaint.copy(alpha = 0.3f), homeShape(look, radius, apps = true)).lookPad(look).padding(horizontal = if (look.world.outline == "ledges") 6.dp else 0.dp)) { // its inner line, clear of the names
                            // by index: the same app may sit on home twice (the Pixel Launcher allows it), and duplicate keys crash a grid
                            itemsIndexed(entries, key = { i, e -> "$i\t$e" }) { i, e -> Box { Box(Modifier.landing("grid:$i", { hot }, look, pal(1), dot = false)) { cell(e, "grid:$i", "grid:$i", pal(1), Modifier) } } } // place + entry: unique, and fresh when shifted
                        }
                } else Column(Modifier.fillMaxSize().padding(start = homeMargin, top = 16.dp, end = homeMargin)) {
                    // a page is columns × 6 cells whatever the font or display size: each widget covers a block of them (Spec
                    // x, y, w, h), the page's entries fill the others in reading order (Grid.free)
                    // a carried widget over this page: the whole block it would take, lit, from the drop's own cell (widgetCell, clampCell)
                    val cw = Widgets.carried
                    val block = if (cw != null && drag.dragging && drag.key?.startsWith("widget:") == true && widgetPage(hot) == page - 1)
                        widgetCell(page - 1)?.let { Grid.clampCell(columns, it, cw.w, cw.h) } else null
                    // while something is carried over this page, the page as the drop would leave it, nothing saved till then: a
                    // widget takes its block and what it covers moves aside (Grid.placeWidget, as putWidget), an app over a
                    // widget's cells moves that widget aside (room)
                    // the page in view only, and only when what it moves changes, not at every move of the finger
                    val roomHere by remember(page) { androidx.compose.runtime.derivedStateOf(androidx.compose.runtime.structuralEqualityPolicy()) { if (pager.currentPage == page) room(drag.key) else null } }
                    val carriedId = drag.key?.removePrefix("widget:")?.toIntOrNull()
                    val shift: Pair<List<List<String>>, List<Widgets.Spec>>? = if (block != null && cw != null)
                        Grid.placeWidget(appPages, widgets, columns, { e -> Folder.of(e) != null || app(e) != null || e in shortcuts },
                            widgets.firstOrNull { it.id == carriedId } ?: Widgets.Spec(-1, w = cw.w, h = cw.h), page - 1, block).let { it.first to it.second }
                        else roomHere?.let { appPages to it.second }
                    val mine = (shift?.second ?: widgets).filter { it.page == page - 1 && it.x >= 0 }
                    val free = remember(mine, columns) { Grid.free(columns, mine) }
                    // the carried widget stays drawn where it was (its view holds the carry), unseen while the page shows it moved
                    val drawn = if (shift == null) mine else mine.filter { it.id != carriedId } + widgets.filter { it.id == carriedId && it.page == page - 1 && it.x >= 0 }
                    val list = (shift?.first ?: appPages).getOrElse(page - 1) { emptyList() }.filter { it == "~" || Folder.of(it) != null || app(it) != null || it in shortcuts }
                    // while something is carried every free cell is a place too (a gap, each a dot)
                    val places = if (drag.dragging) list + List(maxOf(0, free.size - list.size)) { "~" } else list
                    androidx.compose.foundation.layout.BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().testTag("app-page-${page - 1}").semantics { this[GlassDark] = panelDark[3] }.panel(3) { !pager.isScrollInProgress && drawer.progress == 0f }.onGloballyPositioned { drag.targets["page:${page - 1}"] = it.boundsInWindow() }) {
                        val cellW = maxWidth / columns; val cellH = maxHeight / Grid.ROWS
                        val dens = androidx.compose.ui.platform.LocalDensity.current
                        if (page == 1) LaunchedEffect(cellW, cellH) { cellDp = cellW.value to cellH.value; Widgets.cellDp = cellDp }
                        // a tile taller than its row (a large font or display size) draws smaller, one scale for the page, down
                        // to 75 %; it keeps its full size for taps and carries, so the whole row's height takes them
                        val tallest = remember(IconPrefs.scale, IconPrefs.lines, IconPrefs.labels, columns, cellH) { androidx.compose.runtime.mutableIntStateOf(0) }
                        // a tile shorter than its row sits in its middle, as much room above as below (all at the tallest's)
                        val lift = { maxOf(0, (with(dens) { cellH.roundToPx() } - tallest.intValue) / 2) }
                        val tall = Modifier.fillMaxSize().layout { m, c ->
                            val pl = m.measure(c.copy(minWidth = 0, minHeight = 0, maxHeight = androidx.compose.ui.unit.Constraints.Infinity))
                            if (pl.height > tallest.intValue) tallest.intValue = pl.height
                            layout(c.maxWidth, c.maxHeight) { pl.place((c.maxWidth - pl.width) / 2, lift()) }
                        }
                        val scaleNow = { if (tallest.intValue == 0) 1f else (with(dens) { cellH.toPx() } / tallest.intValue).coerceIn(0.75f, 1f) }
                        val shrink = Modifier.drawWithContent {
                            val f = scaleNow()
                            if (f == 1f) drawContent() else scale(f, Offset(size.width / 2, 0f)) { this@drawWithContent.drawContent() }
                        }
                        drawn.forEach { spec ->
                            androidx.compose.runtime.key(spec.id) {
                                val t = "widget:${spec.id}"
                                androidx.compose.runtime.DisposableEffect(t) { onDispose { drag.targets.remove(t) } }
                                val unseen = shift != null && spec.id == carriedId
                                Box(Modifier.offset(cellW * spec.x, cellH * spec.y).graphicsLayer { alpha = if (unseen) 0f else 1f }.onGloballyPositioned { drag.targets[t] = it.boundsInWindow() }) {
                                    WidgetView(spec, columns, cellW, cellH, look, pal(3), radius, editingWidget == spec.id, drag,
                                        moves = Moves.ofWidget(spec.page, appPages.size, ctx, columns) { p -> Grid.spot(columns, Grid.covered(columns, widgets.filter { it.page == p && it.id != spec.id }), spec.w, spec.h) }
                                            .map { (l, t) -> l to { t.split(":").let { putWidget(spec, it[1].toInt(), it.getOrNull(2)?.toInt()) } } },
                                        members = stacks[spec.id] ?: listOf(spec.id), stackHot = hot == "stack:${spec.id}",
                                        onStack = { what, m -> when (what) {
                                            "remove" -> { Undo.removing(ctx, listOf(m)) { Widgets.leave(ctx, spec.id, m) }; widgets = Widgets.specs(ctx) }
                                            "earlier", "later" -> { Undo.settle(); Widgets.shift(ctx, spec.id, m, if (what == "earlier") -1 else 1) }
                                            // out onto the page at the stack's size, in the first free block (on a later page when this one is full)
                                            else -> { Widgets.leave(ctx, spec.id, m); putWidget(Widgets.Spec(m, spec.page, spec.w, spec.h), spec.page, null) }
                                        }; stackTick++ },
                                        onEdit = { on -> editingWidget = if (on) spec.id else null },
                                        onResize = { putWidget(it, it.page, it.y * columns + it.x) },
                                        onRemove = { Undo.removing(ctx, Widgets.members(ctx, spec.id)) { Widgets.save(ctx, Widgets.specs(ctx).filter { it.id != spec.id }) }; widgets = Widgets.specs(ctx); editingWidget = null })
                                }
                            }
                        }
                        if (block != null && cw != null) Box(Modifier.offset(cellW * (block % columns), cellH * (block / columns))
                            .size(cellW * cw.w.coerceIn(1, columns), cellH * cw.h.coerceIn(1, Grid.ROWS)).padding(4.dp).testTag("widget-block").semantics { this[Landing] = true }
                            // as the app ring: a light core on a dark rim, so the line reads on a light or a dark wallpaper
                            .background(androidx.compose.ui.graphics.lerp(pal(3).accent, Color.White, 0.6f).copy(alpha = 0.45f), RoundedCornerShape(radius))
                            .border(4.dp, Color.Black.copy(alpha = 0.55f), RoundedCornerShape(radius)).padding(1.dp).border(2.dp, Color.White, RoundedCornerShape(radius)))
                        places.forEachIndexed { i, e ->
                            val c = free.getOrNull(i) ?: return@forEachIndexed
                            // keyed by place and entry: an entry that shifts gets a fresh node that reports its place again
                            androidx.compose.runtime.key(i, e) {
                                val t = "cell:${page - 1}:$i"
                                val at = Modifier.offset(cellW * (c % columns), cellH * (c / columns)).size(cellW, cellH)
                                if (e == "~") { // a gap: empty, but it takes a drop
                                    androidx.compose.runtime.DisposableEffect(t) { onDispose { drag.targets.remove(t) } }
                                    Spacer(at.landing(t, { hot }, look, pal(3), dot = drag.dragging, top = { lift().toFloat() }).testTag(t).onGloballyPositioned { drag.targets[t] = it.boundsInWindow() })
                                } else {
                                    val ts = remember { TileScale() }.also { it.f = scaleNow }
                                    Box(at.then(shrink).landing(t, { hot }, look, pal(3), dot = false, top = { lift().toFloat() })
                                        .onGloballyPositioned { ts.pivot = it.positionInWindow() + Offset(it.size.width / 2f, 0f) }) {
                                        androidx.compose.runtime.CompositionLocalProvider(LocalTileScale provides ts) { cell(e, t, t, pal(3), tall) } }
                                }
                            }
                        }
                    }
                }
            }
            }
            // the bar's workspace selector as the page indicator (Pages.kt)
            PageSelector(look, look.palette(marksDark), marksDark, pager, occupied = { i -> appPages.getOrElse(i - 1) { emptyList() }.any { it != Grid.ADDED } },
                modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 14.dp).semantics { this[GlassDark] = panelDark[5] }.panel(5) { drawer.progress == 0f }) // clear of the curated glass, whatever pops
            Spacer(Modifier.height(8.dp))
            // the café cat lies on the dock's rim, as on the laptop's bar island
            // at the right end, as on the bar: its walks go left along the dock, as far as the screen has room
            val wide = androidx.compose.ui.platform.LocalConfiguration.current.screenWidthDp
            val garland = rememberDockGarland() // a holiday's string behind it (Garland.kt)
            // the garland on a layer of its own behind the cat: its sway redraws its strip, not the cat
            // a visitor comes along the dock to its left now and then (Visitor.kt); the cat walks along page 1's row above
            // (rowTop), and anything that changes the page sends it home
            val visit = remember { Visit() }
            val catAt = remember { arrayOfNulls<androidx.compose.ui.geometry.Rect>(1) }
            val inset = with(androidx.compose.ui.platform.LocalDensity.current) { radius.toPx() }
            Box(Modifier.fillMaxWidth().offset(y = 10.dp)) {
                Box(Modifier.align(Alignment.TopEnd).padding(end = catEdge(look).dp).testTag("dock-cat").onGloballyPositioned { catAt[0] = it.boundsInWindow() }) {
                    if (garland != null) Spacer(Modifier.matchParentSize().graphicsLayer { }.drawBehind { garland(this) })
                    Cat(width = 132.dp, skinId = skinId, shadow = p["shadow"], still = placeOpen || clubOpen || settings || cleanUp || today, // in its place meanwhile; behind an opaque page (the club and its counter, Home settings, Clean up, Today) it kept breathing, 37 draws a second unseen
                        room = ((wide - 40 - 132 - catEdge(look)) / (132f / 30f)).toInt(), visit = visit,
                        row = { val r = panelAt[1]; val c = catAt[0]; if (shownPage == 0 && r != null && c != null) rowTop(r, c, inset) else null },
                        away = { pager.isScrollInProgress || drawer.progress > 0f || drag.dragging || shownPage != 0 || covered() })
                }
                Visitor(visit, 132.dp, p["brass"], Modifier.align(Alignment.TopEnd).padding(end = catEdge(look).dp), enabled = !placeOpen)
            }
            // the dock: the phone's everyday five, on the look's glass
            Row(
                Modifier.fillMaxWidth().testTag("dock").keyPart(keyParts, 1).semantics { this[GlassDark] = panelDark[2] }.panel(2) { drawer.progress == 0f }.background(pal(2).glass, lookShape(look, radius, apps = true)).lookSurface(look, pal(2), lookShape(look, radius, apps = true)).border((look.world.border).dp, pal(2).inkFaint.copy(alpha = 0.3f), lookShape(look, radius, apps = true)).lookInset(look).dockPad(look).padding(10.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                // five places, always: an empty one is still somewhere to drop, and shows itself while an app is carried
                // free places hold suggested apps, as the Pixel's dock does (with Home settings' "Suggested apps in the dock" on, off by default, and the drawer's "Suggested apps", with usage access):
                // ringed, opened by a tap, carried in from a hold like a drawer app; never while carrying
                // shortcut: read anew at each drawer opening (suggestedApps keys on DrawerSort.openings), not each return home; key it on resume if they go stale
                val ideas = if (dockApps.size < 5 && HomePrefs.dockIdeas(ctx)) suggestedApps(all.filter { key(it) !in dock && key(it) !in hidden }, 5 - dockApps.size) else emptyList()
                for (i in 0 until 5) {
                    val a = dockApps.getOrNull(i)
                    val idea = if (a == null && !drag.dragging) ideas.getOrNull(i - dockApps.size) else null
                    // the dock keeps its apps together from the left: an empty slot lights the one the app will take
                    Box(Modifier.testTag("dock-$i").landing("dock:$i", { hot?.let { h -> if (h.startsWith("dock:")) "dock:" + minOf(h.removePrefix("dock:").toInt(), dockApps.count { key(it) != drag.key }) else h } }, look, pal(2), dot = false).onGloballyPositioned { drag.targets["dock:$i"] = it.boundsInWindow() }) {
                        if (a != null) Tile(a, apps, look, pal(2), label = false, pinned = key(a) in pins, drag = drag, dragKey = key(a), source = "dock") { togglePin(a) }
                        else if (idea != null) IconPrefs.of(ctx).let { ip -> Box(Modifier.testTag("dock-idea-$i").dropRing(true, pal(2).inkFaint.copy(alpha = 0.6f), ip.corner(look, 52.dp * ip.scale))) {
                            Tile(idea, apps, look, pal(2), label = false, pinned = key(idea) in pins, drag = drag, dragKey = key(idea), source = "drawer",
                                extra = listOf("Don't suggest this app" to { HomePrefs.unsuggest(ctx, idea.componentName.packageName) })) { togglePin(idea) } } }
                        else IconPrefs.of(ctx).let { ip -> Box(Modifier.size(52.dp * ip.scale).border(1.5.dp, if (drag.dragging) pal(2).inkFaint.copy(alpha = 0.6f) else Color.Transparent, RoundedCornerShape(ip.corner(look, 52.dp * ip.scale)))) }
                    }
                }
            }
            if (keyParts.size == 3) Box(Modifier.keyPart(keyParts, 2)) { HomeSearchBar(look, pal(2), radius) { drawer.forSearch = true; drawer.to(1f) } } // Home settings' option: home stays as it was without it
            Spacer(Modifier.height(8.dp))
        }
        Morning(look, p, radius, Modifier.align(Alignment.Center).graphicsLayer { alpha = 1f - drawer.progress }.windowInsetsPadding(homeInsets).padding(horizontal = 20.dp)) // the free middle of page 1: over the dock it cut the cat in half
        // always composed, only moved: building the app list on every open cost 90 ms frames on the Pixel. Shut, its layer
        // sits a screen below, where it gets no touches; opening it changes only what is drawn
        // shut, the arrows never wander into it
        Box(Modifier.fillMaxSize().testTag("drawer").focusProperties { onEnter = { if (drawer.progress == 0f) cancelFocusChange() } }.focusGroup().then(preview).graphicsLayer { translationY = (1f - drawer.progress) * size.height; alpha = (drawer.progress * 2.5f).coerceAtMost(1f) }) {
                Drawer(all.filter { key(it) !in hidden }, apps, look, p, radius, drawer, drag, pinned = { key(it) in pins }, onPin = togglePin, club = if (club != null) ({ drawer.to(0f); clubOpen = true }) else null, place = { drawer.to(0f); placeOpen = true }, wall = { drawer.to(0f); wallSheet = true }, clean = { drawer.to(0f); cleanUp = true }, sync = { drawer.to(0f); syncFirst = true; settings = true }, counter = if (club != null) ({ drawer.to(0f); clubCounter = true; clubOpen = true }) else null) { drawer.to(0f) }
            }
        // while an app is carried: the Remove zone across the top, and the app itself under the finger
        if (drag.dragging) {
            // on the glass judged for the page in view (page 1: its row's), as the plates it is carried over, never the phone mode's
            @Suppress("NAME_SHADOWING") val p = pal(if (shownPage == 0) 1 else 3)
            CarryTargets(look, p, radius, drag, remove = drag.from != "drawer",
                uninstall = drag.key?.let(app)?.let { it.applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_SYSTEM == 0 } == true)
            val carriedFolder = drag.key?.let { Folder.of(it) }
            val carried = drag.key?.let { k -> (app(k) ?: shortcuts[k]?.let(appOf))?.let { listOf(it) } ?: carriedFolder?.keys?.mapNotNull(app)?.take(4) }
            if (drag.key?.startsWith("widget:") == true) {
                // a carried widget looks like itself at its size: a snapshot of its view (a new one: the picker's preview), on
                // the look's glass; held where it was taken (a new one: by its middle)
                val cw = Widgets.carried; val cd = cellDp
                // at home's size while carrying (it makes room for Remove): as large as the block it would take
                val size = if (cw != null && cd != null) androidx.compose.ui.unit.DpSize((cd.first * cw.w * carry).dp, (cd.second * cw.h * carry).dp) else androidx.compose.ui.unit.DpSize(120.dp, 90.dp)
                val half = with(androidx.compose.ui.platform.LocalDensity.current) { Offset(size.width.toPx() / 2, size.height.toPx() / 2) }
                val held = if (drag.grab == Offset.Zero) half else drag.grab * carry
                val shape = RoundedCornerShape(radius)
                Box(Modifier.offset { androidx.compose.ui.unit.IntOffset((drag.finger.x - held.x).toInt(), (drag.finger.y - held.y).toInt()) }
                    .size(size).testTag("carried-widget").padding(4.dp).graphicsLayer { shadowElevation = 12f; alpha = 0.65f; this.shape = shape; clip = true }
                    .background(p.glass, shape).border(2.dp, p.accent, shape)) {
                    cw?.image?.let { Image(it, null, Modifier.fillMaxSize().padding(6.dp), contentScale = androidx.compose.ui.layout.ContentScale.Fit) }
                }
            }
            if (carried != null) {
                // the apps taken along: plates fanned out behind it, as the Pixel's stack
                for (j in minOf(drag.extra.size, 2) downTo 1) Box(Modifier.offset { val s = (6 * j).dp.roundToPx(); androidx.compose.ui.unit.IntOffset((drag.finger.x - drag.grab.x).toInt() + s, (drag.finger.y - drag.grab.y).toInt() + s) }
                    .graphicsLayer { scaleX = 1.1f; scaleY = 1.1f; alpha = 0.7f; shadowElevation = 6f; shape = RoundedCornerShape((14 * look.world.round).dp) }
                    .size(52.dp).background(p.raised, RoundedCornerShape((14 * look.world.round).dp)))
                // lifted where it was taken: a touch larger, a soft shadow, a little see-through, no name; the place under it
                // keeps its own icon and name
                Box(Modifier.offset { androidx.compose.ui.unit.IntOffset((drag.finger.x - drag.grab.x).toInt(), (drag.finger.y - drag.grab.y).toInt()) }
                    .graphicsLayer { scaleX = 1.1f; scaleY = 1.1f; alpha = 0.9f; shadowElevation = 10f; shape = RoundedCornerShape((14 * look.world.round).dp) }
                    .size(52.dp * drag.scale).background(if (carriedFolder != null) androidx.compose.ui.graphics.lerp(p.raised, p.ink, 0.08f) else p.raised, RoundedCornerShape((14 * look.world.round).dp))
                    .padding(if (carriedFolder != null) 4.dp else 0.dp).testTag("carried").semantics { this[GlassDark] = panelDark[if (shownPage == 0) 1 else 3] ?: dark }, contentAlignment = Alignment.Center) {
                    // an app's glyph, or a folder's 2×2 as on its tile
                    carried.forEachIndexed { i, a -> androidx.compose.runtime.key(key(a)) {
                        val g = glyph(a)
                        if (g != null) Image(g, null, if (carriedFolder == null) Modifier.size(30.dp * drag.scale)
                            else Modifier.size(20.dp).align(listOf(Alignment.TopStart, Alignment.TopEnd, Alignment.BottomStart, Alignment.BottomEnd)[i]),
                            colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(p.ink))
                    } }
                    if (drag.extra.isNotEmpty()) Box(Modifier.align(Alignment.TopEnd).offset(10.dp, (-10).dp).size(20.dp).background(p.accent, RoundedCornerShape(10.dp)).testTag("stack-count"), contentAlignment = Alignment.Center) {
                        Text("${drag.extra.size + 1}", color = p.accentInk, fontFamily = look.world.ui, fontSize = 11.sp) }
                }
            }
        }
        UndoBar(look, p, radius, drag, Modifier.align(Alignment.BottomCenter).safeDrawingPadding().padding(start = 20.dp, end = 20.dp, bottom = 100.dp)) {
            pins = prefs(ctx).getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
            dock = prefs(ctx).getString("dock", null)?.split("\n")?.filter { it.isNotEmpty() } ?: dockOf(all).map(key)
            appPagesState.value = null; widgets = Widgets.specs(ctx); stackTick++
        }
        // home's long-press: the looks, widgets, and notification dots' access
        // anchored where the finger was, in the look's own colours and corners, as the app menu is
        Box(Modifier.offset { menuAt }.size(1.dp)) {
        androidx.compose.material3.DropdownMenu(homeMenu, { homeMenu = false }, containerColor = p.raised,
            shape = RoundedCornerShape((10 * look.world.round).dp), border = androidx.compose.foundation.BorderStroke(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f))) { LookText(look) {
            var more by remember { mutableStateOf(false) } // gone with the menu, so it always opens on the short list
            val penned = Pens.kit?.sets?.containsKey(look.world.pen) == true
            // At most seven rows a list: anything new goes under More.
            for ((label, act) in if (!more) listOfNotNull<Pair<String, () -> Unit>>(
                "Looks" to { picker = true },
                "Wallpaper" to { wallSheet = true },
                "Widgets" to { widgetPicker = true },
                if (club != null) "Café club" to { clubOpen = true } else null, // once the laptop's club has synced
                "The cat's place" to { placeOpen = true },
                "More" to { more = true },
                "Home settings" to { settings = true }, // pairing, dots, rotation and the rest live there, as on the Pixel
            ) else listOf<Pair<String, () -> Unit>>(
                "All apps" to { drawer.to(1f) }, // the drawer, as the swipe up opens it
                "Today" to { today = true }, // the left-most page, as a pull past page 1 opens it
                "Napkin" to { napkin = true },
                "Order pad" to { pad = true },
                "To-dos" to { spike = true },
                "House guide" to { guide = true },
                "Control centre" to { centre = true },
            )) androidx.compose.material3.DropdownMenuItem(text = { Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp) }, onClick = { if (label != "More") homeMenu = false; act() },
                // the look's pen marks a row where it has a drawing for it (Pens.kt); a look without a pen keeps plain rows
                leadingIcon = if (penned) { { PenIcon(look, menuIcon.getValue(label), p.ink, 20.dp, dark = p.raised.luminance() < 0.4f) } } else null) // the ground under it: p may be a washed copy
        } }
        }
        openFolder?.let { e -> Folder.of(e)?.let { f ->
            FolderSheet(f, f.keys.mapNotNull(app), apps, look, pal(4), drag, folderAway, panel = preview,
                rename = { n -> replace(e, listOf(Folder(n, f.keys).entry())) },
                takeOut = { a -> outOfFolder(a, f) }, remove = { a -> Undo.removing(ctx) { outOfFolder(a, f, keep = false) } }) { openFolder = null }
        } }
        if (napkin) Napkin(look, p) { napkin = false }
        if (guide) Guide(look, p) { guide = false }
        if (spike) Spike(look, p) { spike = false }
        if (pad) Pad(look, p) { pad = false }
        if (centre) ControlCentre(look, p, clean = { centre = false; cleanUp = true }) { centre = false }
        ChargerSplash(look, p)
        // the cat's place zooms out of the cat's corner, as the laptop's does out of the bar cat's
        AnimatedVisibility(placeOpen, enter = androidx.compose.animation.scaleIn(tween(280), 0.08f, androidx.compose.ui.graphics.TransformOrigin(0.85f, 0.86f)) + fadeIn(tween(280)),
            exit = androidx.compose.animation.scaleOut(tween(200), 0.08f, androidx.compose.ui.graphics.TransformOrigin(0.85f, 0.86f)) + fadeOut(tween(200))) {
            CatPlace(look, p, skinId, club = if (club != null) ({ clubOpen = true }) else null) { placeOpen = false }
        }
        AnimatedVisibility(clubOpen && club != null, preview, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) {
            // a café theme worn in the club: as a pick in the look picker; the club read again opens it there
            club?.let { c -> ClubSheet(look, p, c, startTab = clubTab, startCounter = clubCounter, focusLook = clubLook, wearLook = { id ->
                lookId = id; prefs(ctx).edit().putString("look", id).apply(); pushLook(id)
                scope.launch { club = ClubView.of(ctx) ?: club }
            }) { id ->
                // worn here and on the laptop: the wardrobe's own fields, through sync (a plain copy: the shiny is picked there)
                skinId = id; prefs(ctx).edit().putString("skin", id).apply()
                Sync.push(ctx, "wardrobe.json:equipped", org.json.JSONObject.quote(id)); Sync.push(ctx, "wardrobe.json:equippedShiny", "false")
                scope.launch {
                    club = ClubView.of(ctx)?.let { v -> if (v.equipped == id) v else ClubView(v.o.put("equipped", id).put("wornShiny", false)) } // offline: shown worn all the same
                }
            } }
        }
        if (pairing) Pairing(look, p, radius) { ok -> pairing = false; if (ok) syncAsked.intValue++ }
        AnimatedVisibility(widgetPicker, preview, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) {
            WidgetPicker(look, p, drag) { id, at ->
                if (id != null && at?.startsWith("stack:") == true) { Undo.settle(); Widgets.join(ctx, at.removePrefix("stack:").toInt(), id); widgets = Widgets.specs(ctx); stackTick++ }
                else if (id != null) widgetPage(at).let { pg -> if (pg != null) putWidget(Widgets.Spec(id), pg, widgetCell(pg)) else putWidget(Widgets.Spec(id), (shownPage - 1).coerceAtLeast(0), null) }
                widgetPicker = false
            }
        }
        AnimatedVisibility(settings, preview, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) {
            HomeSettings(look, dark, all, key, columns, onColumns = { columns = it; prefs(ctx).edit().putInt("columns", it).apply(); savePages(Grid.reflow(appPages, it)) },
                hidden = hidden, onHidden = { hidden = it; prefs(ctx).edit().putStringSet("hidden", it).apply() },
                onRotate = { activity.requestedOrientation = HomePrefs.orientation(ctx) }, onPair = { settings = false; pairing = true }, pages = appPages, onPages = { widgets = Widgets.specs(ctx); savePages(it) }, onClean = { cleanUp = true }, syncFirst = syncFirst)
        }
        AnimatedVisibility(cleanUp, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) { CleanUpPage(look, dark) { cleanUp = false } }
        AnimatedVisibility(picker, preview, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) {
            LookPicker(look, dark, radius, remember(club) { Sync.looks(ctx) }, toClub = { id -> if (club != null) { picker = false; clubTab = 9; clubLook = id; clubOpen = true } }) { id ->
                lookId = id
                prefs(ctx).edit().putString("look", id).apply()
                pushLook(id)
                picker = false
            }
        }
        AnimatedVisibility(today, preview, enter = androidx.compose.animation.slideInHorizontally(tween(240)) { -it } + fadeIn(tween(240)),
            exit = androidx.compose.animation.slideOutHorizontally(tween(200)) { -it } + fadeOut(tween(200))) {
            TodaySheet(look, p, radius, all.filter { key(it) !in hidden }, apps, pinned = { key(it) in pins }, onPin = togglePin,
                todos = { today = false; spike = true }, napkin = { today = false; napkin = true }) { today = false }
        }
        AnimatedVisibility(wallSheet, preview, enter = fadeIn(tween(200)), exit = fadeOut(tween(160))) { WallSheet(look, dark) { wallSheet = false } }
    }
    } // LookText
}

// each app's glyph, made once off the main thread (a 144-px bitmap of a drawable cost a frame each in composition)
object Icons {
    private val cache = object : LinkedHashMap<String, androidx.compose.ui.graphics.ImageBitmap>(128, 0.75f, true) {
        override fun removeEldestEntry(e: MutableMap.MutableEntry<String, androidx.compose.ui.graphics.ImageBitmap>?) = size > 300
    }
    private fun key(a: LauncherActivityInfo) = a.componentName.flattenToString() + "#" + a.user.hashCode()
    fun peek(a: LauncherActivityInfo) = synchronized(cache) { cache[key(a)] }
    // made glyphs kept on disk, so a reboot, an update of crema or a killed process opens the drawer full: one file
    // per app and install (a package update writes a new one and drops the old). The glyph is an alpha mask the look
    // tints at draw time, so looks share it. The folder's number goes up whenever glyphOf draws differently
    private var dir: java.io.File? = null
    private var pm: android.content.pm.PackageManager? = null
    fun init(ctx: android.content.Context) { if (dir == null) { pm = ctx.applicationContext.packageManager; java.io.File(ctx.filesDir, "glyphs1").deleteRecursively(); dir = java.io.File(ctx.filesDir, "glyphs2").apply { mkdirs() } } } // the app's: an Activity's PackageManager keeps that Activity
    private fun stem(a: LauncherActivityInfo) = "${a.componentName.packageName}_${a.componentName.className.hashCode().toUInt()}_${a.user.hashCode()}_"
    private fun file(a: LauncherActivityInfo): java.io.File? {
        val d = dir ?: return null
        val t = runCatching { pm!!.getPackageInfo(a.componentName.packageName, 0).lastUpdateTime }.getOrDefault(0L)
        return java.io.File(d, stem(a) + t + ".png")
    }
    // an app gone (uninstalled, or out of a profile) takes its glyph file with it
    fun prune(all: List<LauncherActivityInfo>) {
        val keep = all.map { stem(it) }.toHashSet()
        dir?.listFiles()?.forEach { f -> if (f.name.substring(0, f.name.lastIndexOf('_') + 1) !in keep) f.delete() }
        // and from memory: one that comes back (re-enabled, its profile unpaused) is made and kept on disk again, not
        // served from memory with no file, for every cold start after to make over
        val here = all.map { key(it) }.toHashSet()
        synchronized(cache) { cache.keys.retainAll(here) }
    }
    private fun load(a: LauncherActivityInfo) = file(a)?.takeIf { it.exists() }?.let { android.graphics.BitmapFactory.decodeFile(it.path)?.asImageBitmap() }
    private fun store(a: LauncherActivityInfo, g: androidx.compose.ui.graphics.ImageBitmap) = runCatching {
        val f = file(a) ?: return@runCatching
        f.parentFile?.listFiles { x -> x.name.startsWith(stem(a)) }?.forEach { it.delete() } // the old install's
        val tmp = java.io.File(f.path + ".tmp")
        tmp.outputStream().use { g.asAndroidBitmap().compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        tmp.renameTo(f)
    }
    // one making per app: a tile on sight and the warm-up ahead of it wait on the same work, never do it twice
    private val making = HashMap<String, kotlinx.coroutines.Deferred<androidx.compose.ui.graphics.ImageBitmap>>()
    private val scope = kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.SupervisorJob() + kotlinx.coroutines.Dispatchers.Default)
    suspend fun of(a: LauncherActivityInfo): androidx.compose.ui.graphics.ImageBitmap = peek(a) ?: synchronized(cache) {
        val k = key(a)
        cache[k]?.let { kotlinx.coroutines.CompletableDeferred(it) } ?: making.getOrPut(k) {
            scope.async { (load(a) ?: glyphOf(a).also { store(a, it) }).also { synchronized(cache) { cache[k] = it; making.remove(k) } } }
        }
    }.await()
}
@Composable
fun glyph(a: LauncherActivityInfo): androidx.compose.ui.graphics.ImageBitmap? =
    // back on main before the state is set: under test, the frame clock runs a frame on whichever thread resumes it
    androidx.compose.runtime.produceState(Icons.peek(a), a) { value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Main.immediate) { Icons.of(a) } }.value

// one look, one icon style: the app's mark in the look's ink (Glyph.kt), on the look's plate. The monochrome layer when
// the app ships one; else the whole icon read by colour, so the mark keeps its inner lines; its initial only when the
// icon is one flat colour. Cropped to the mark, so every glyph sits the same size on its plate
fun glyphOf(app: LauncherActivityInfo): androidx.compose.ui.graphics.ImageBitmap = glyphOfIcon(app.getIcon(0), app.title)

// an app's label, kept: LauncherActivityInfo.label loads the app's resources at every read, and home read it in each
// tile's composition and per comparison in its sort (a look change: 20-40 apps' on the main thread)
internal val titles = java.util.concurrent.ConcurrentHashMap<String, String>()
internal fun titleKey(a: LauncherActivityInfo) = a.componentName.flattenToString() + "#" + a.user.hashCode()
val LauncherActivityInfo.title: String get() = titles.getOrPut(titleKey(this)) { label.toString() }
internal fun forgetTitles(pkg: String) { titles.keys.removeIf { it.startsWith("$pkg/") } } // every profile's
fun glyphOfIcon(icon: android.graphics.drawable.Drawable, label: String): androidx.compose.ui.graphics.ImageBitmap {
    fun px(d: android.graphics.drawable.Drawable) = IntArray(192 * 192).also { d.toBitmap(192, 192).getPixels(it, 0, 192, 0, 0, 192, 192) }
    val ink = Glyph.pick((icon as? android.graphics.drawable.AdaptiveIconDrawable)?.monochrome?.let { px(it) }, px(icon), 192, 192)
    android.util.Log.d("crema-icon", ink?.kind ?: "initial") // which way, for the icon count; never the app
    if (ink == null) return initial(label)
    val out = android.graphics.Bitmap.createBitmap(ink.side, ink.side, android.graphics.Bitmap.Config.ARGB_8888)
    out.setPixels(IntArray(ink.alpha.size) { (ink.alpha[it] shl 24) or 0xFFFFFF }, 0, ink.side, 0, 0, ink.side, ink.side)
    return android.graphics.Bitmap.createScaledBitmap(out, 144, 144, true).asImageBitmap()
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
         extra: List<Pair<String, () -> Unit>> = emptyList(), drag: DragState? = null, dragKey: String = "", source: String = "",
         onLifted: () -> Unit = {}, target: Boolean = false, onWall: Boolean = false, shortcut: android.content.pm.ShortcutInfo? = null,
         moves: List<Pair<String, () -> Unit>> = emptyList(), onPin: () -> Unit) {
    val tileScale = LocalTileScale.current // drawn smaller on a full page: where its plate really is
    // every look dresses its apps, the house too (the laptop's house has café-styled icons): the app's glyph (glyphOf)
    // in the look's ink, on a plate in the look's shape
    // a pinned shortcut wears its own icon, with its app's mark as a badge
    val ctx = LocalContext.current
    val ip = IconPrefs.of(ctx); val side = 52.dp * ip.scale; val corner = ip.corner(look, side) // Home settings' size and shape
    val g = if (shortcut == null) glyph(app) // null for the first frame or two, while it is made: the plate shows empty
        else androidx.compose.runtime.produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, shortcut.id) {
            value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Shortcuts.glyph(ctx, shortcut) } }.value
    var menu by remember { mutableStateOf(false) }
    AppMenu(menu, app, apps, look, p, pinned, onPin, extra) { menu = false }
    val haptics = androidx.compose.ui.platform.LocalHapticFeedback.current
    val now = androidx.compose.runtime.rememberUpdatedState(app); val cut = androidx.compose.runtime.rememberUpdatedState(shortcut)
    val lifted = androidx.compose.runtime.rememberUpdatedState(onLifted)
    val moving = androidx.compose.runtime.rememberUpdatedState(LocalMoving.current)
    val toWindow = remember { ToWindow() }
    val origin = remember { arrayOf(androidx.compose.ui.geometry.Offset.Zero, androidx.compose.ui.geometry.Offset.Zero) } // where the tile and its plate sit: written every layout, read only by its gesture
    val plate = remember { arrayOf(androidx.compose.ui.geometry.Rect.Zero) } // the plate in the view's pixels: the app opens out of it (openFrom)
    val view = androidx.compose.ui.platform.LocalView.current
    val open = { val a = now.value; val s = cut.value
        tryOpen(ctx, if (s != null) "Shortcut isn't available" else "App isn't available") { val (b, o) = openFrom(view, plate[0]); if (s != null) apps.startShortcut(s, b, o) else apps.startMainActivity(a.componentName, a.user, b, o) } }
    Column(
        Modifier.onGloballyPositioned { toWindow.at = it }
            // TalkBack: a double tap opens, a hold shows the menu, and its actions move the app where a carry could (Moves.kt)
            .semantics { onClick { open(); true }; onLongClick { menu = true; true }
                if (moves.isNotEmpty()) customActions = moves.map { (l, act) -> androidx.compose.ui.semantics.CustomAccessibilityAction(l) { act(); true } } }
            .keyStop(p, corner, { open() }) { menu = true } // a keyboard's Enter and Menu (Keys.kt)
            // tap opens; hold shows the menu with a haptic; hold and move carries it (DragDrop.kt), as the Pixel Launcher does
            // keyed on what it carries, not the app object: a reload of the app list (any install or change) makes new
            // objects, and a gesture started over mid-carry left the carry stuck; one that ends without its drop lets go
            .pointerInput(dragKey.ifEmpty { app.componentName.flattenToString() }, drag) {
                try {
                    tileGesture(
                        // while another app is carried, a tap takes this one along (the Pixel's stack), never opens it
                        onTap = { if (drag != null && drag.dragging) { if (drag.add(dragKey, source)) Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.SegmentTick, "stack") } else open() },
                        onHold = { Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress, "hold"); menu = true },
                        onLift = { at -> if (drag != null && !HomePrefs.locked(ctx)) { menu = false; lifted.value(); val ts = tileScale; val o = ts?.drawn(origin[1]) ?: origin[1]; drag.start(dragKey, source, at, at - o, ts?.f?.invoke() ?: 1f) } },
                        onCarry = { at -> drag?.move(at) },
                        onDrop = { drag?.finish() },
                        origin = toWindow,
                        moving = { moving.value() },
                    )
                } finally { if (drag?.key == dragKey && dragKey.isNotEmpty()) drag.cancel() }
            }
            .graphicsLayer { alpha = if (dragKey.isNotEmpty() && drag?.carries(dragKey) == true) 0.25f else 1f },
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(Modifier.size(side).onGloballyPositioned { origin[1] = it.positionInWindow(); plate[0] = it.boundsInRoot() }.dropRing(target, p.accent, corner)
            // a shaped look's tile: its silhouette only (plain), the detail is the cards' and the dock's
            .background(p.raised, tileShape(look, corner)).lookInk(look, p, tileShape(look, corner), plain = true)
            .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), tileShape(look, corner)), contentAlignment = Alignment.Center) {
            if (g != null && (shortcut != null || LiveIcons.kind(ctx, app) == null)) Image(g, contentDescription = app.title, modifier = Modifier.size(30.dp * ip.scale),
                colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(p.ink))
            if (shortcut == null) LiveOverlay(app, look, p) // clock hands, calendar date, install ring, archived cloud (LiveIcons.kt)
            // the notification dot, in the look's accent
            if (Dots.has(app))
                Box(Modifier.align(Alignment.TopEnd).padding(3.dp).size(10.dp).background(p.accent, RoundedCornerShape(5.dp)).testTag("dot"))
            if (shortcut != null) glyph(app)?.let { b ->
                Box(Modifier.align(Alignment.BottomEnd).offset(4.dp, 4.dp).size(20.dp).background(p.raised, RoundedCornerShape(10.dp))
                    .border(1.dp, p.inkFaint.copy(alpha = 0.5f), RoundedCornerShape(10.dp)).testTag("shortcut-badge"), contentAlignment = Alignment.Center) {
                    Image(b, null, Modifier.size(12.dp), colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(p.ink)) } }
            else ProfileBadge(app.user, p) // the briefcase, or a clone's or private space's own badge (Badges.kt)
        }
        if (label && ip.labels) ContrastLabel(shortcut?.shortLabel?.toString() ?: app.title, look, p, onWall)
    }
}

@Composable
fun Drawer(all: List<LauncherActivityInfo>, apps: LauncherApps, look: Look, p: Palette, radius: androidx.compose.ui.unit.Dp, motion: DrawerMotion, drag: DragState,
           pinned: (LauncherActivityInfo) -> Boolean, onPin: (LauncherActivityInfo) -> Unit, club: (() -> Unit)? = null, place: (() -> Unit)? = null, wall: (() -> Unit)? = null, clean: (() -> Unit)? = null, sync: (() -> Unit)? = null, counter: (() -> Unit)? = null, close: () -> Unit) {
    var q by remember { mutableStateOf("") }
    // the drawer's own folders (DrawerFolders, Folder.kt): an app's menu puts it in one, a tap opens one as home's folder sheet
    val dk = { a: LauncherActivityInfo -> a.componentName.flattenToString() + "#" + a.user.hashCode() }
    val appCtx0 = LocalContext.current
    val dFolders = HomePrefs.drawerFoldersTurn.intValue.let { HomePrefs.drawerFolders(appCtx0) }
    var openDF by remember { mutableStateOf<Int?>(null) }
    var putting by remember { mutableStateOf<LauncherActivityInfo?>(null) }
    val inert = remember { DragState() } // a drawer folder's apps are moved with their menus, never carried onto home from in there
    fun saveFolders(l: List<Folder>) = HomePrefs.setDrawerFolders(appCtx0, l)
    BackHandler(openDF != null || putting != null) { openDF = null; putting = null }
    // with a work profile, Personal and Work tabs as on the Pixel; a search looks through both
    val me = remember { android.os.Process.myUserHandle() }
    val appCtx = LocalContext.current
    val work = remember(all) { Work.user(appCtx) } // from the profiles: a paused profile lists no apps, but keeps its tab
    // a currency asked: the kept rates, and the day's table once a day (Rates.kt); nothing typed is sent
    LaunchedEffect(Unit) { kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Rates.load(appCtx) } }
    val currency = Rates.asks(q)
    LaunchedEffect(currency) { if (currency) Rates.want(appCtx) }
    // the tabs swipe as the Pixel's do: a fling before the hold is the pager's; a hold starts a carry instead
    val tabs = androidx.compose.foundation.pager.rememberPagerState { if (work != null) 2 else 1 }
    val tabScope = androidx.compose.runtime.rememberCoroutineScope()
    val paused by workPaused(work)
    val tabFeel = androidx.compose.ui.platform.LocalHapticFeedback.current
    LaunchedEffect(tabs) { androidx.compose.runtime.snapshotFlow { tabs.currentPage }.drop(1).collect { Haptics.play(tabFeel, androidx.compose.ui.hapticfeedback.HapticFeedbackType.SegmentTick, "tab") } }
    val ordered = orderedApps(all) // Home settings' sort (DrawerSort.kt)
    fun tabList(t: Int) = if (work == null) ordered else ordered.filter { (it.user == me) == (t == 0) }
    // the laptop launcher's ranking idea (Search.rank): a name that starts with it, then a word that does, then anywhere, then one typo off
    val shown = remember(q, all, ordered, tabs.currentPage, work) {
        if (q.isBlank()) tabList(tabs.currentPage) else {
            val s = q.trim().lowercase()
            val kind = Search.category(s)
            all.mapNotNull { a ->
                val rank = Search.rank(a.title.lowercase(), s).takeIf { it >= 0 }
                    ?: if (kind != null && a.applicationInfo.category == kind) 4 else -1 // a category's word: its apps after every name hit
                if (rank < 0) null else rank to a
            }.sortedBy { it.first }.map { it.second }
        }
    }
    val ctx = LocalContext.current
    val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    val focus = androidx.compose.ui.platform.LocalFocusManager.current
    // the keyboard leaves with the drawer, by every way out, as the close starts
    LaunchedEffect(motion.closing) { if (motion.closing) { keyboard?.hide(); focus.clearFocus() } }
    // the keyboard comes up once the drawer rests fully open, once an opening: put away (or the list scrolled first),
    // it stays away until the next opening (the user, 2026-12-22)
    val searchFocus = remember { androidx.compose.ui.focus.FocusRequester() }
    var offered by remember { mutableStateOf(false) }
    // shut by any way (a swipe, back, home): its search starts empty next time, as on the Pixel; ON_STOP below covers an app opened
    LaunchedEffect(motion.open) { if (!motion.open) { offered = false; q = ""; motion.forSearch = false; openDF = null; putting = null } }
    LaunchedEffect(motion.restedOpen) {
        if (motion.restedOpen && !offered) { offered = true; if (HomePrefs.drawerKeyboard(ctx) || motion.forSearch) { runCatching { searchFocus.requestFocus() }; keyboard?.show() } }
    }
    // one Back closes the drawer with its keyboard, as before the keyboard came by itself: the system's keyboard would
    // take that Back for itself, so while the search has focus (from the moment it asks for the keyboard, which a Back
    // can beat) or the keyboard shows, home's callback goes ahead of it
    @OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
    val imeUp = androidx.compose.foundation.layout.WindowInsets.isImeVisible
    var searching by remember { mutableStateOf(false) }
    val window = LocalContext.current as? android.app.Activity
    androidx.compose.runtime.DisposableEffect(motion.open, imeUp || searching, window) {
        val d = window?.onBackInvokedDispatcher
        if (!motion.open || !(imeUp || searching) || d == null) return@DisposableEffect onDispose { }
        val back = android.window.OnBackInvokedCallback { motion.to(0f) }
        d.registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_OVERLAY, back)
        onDispose { d.unregisterOnBackInvokedCallback(back) }
    }
    // an app opened from it (a result, a tile) or home left any way: back on home the drawer is shut, its search empty
    var recents by remember { mutableStateOf(Search.recents(ctx)) }
    LaunchedEffect(motion.open) { if (motion.open) { DrawerSort.opened(ctx); recents = Search.recents(ctx); Search.opened = false } } // new-app dots: since the last opening
    // home left with a search typed after it opened something (an app, a contact, a page, the web): it joins the recent searches
    androidx.lifecycle.compose.LifecycleEventEffect(androidx.lifecycle.Lifecycle.Event.ON_STOP) { Search.keep(ctx, q); Search.opened = false; keyboard?.hide(); focus.clearFocus(); q = ""; motion.shut() }
    val voice = remember { Search.canVoice(ctx) }
    val lens = remember { Search.canLens(ctx) }
    val store = remember { Search.store(ctx) } // the app store's package, looked up once a drawer, not each key
    val read by androidx.compose.runtime.produceState(emptyList<android.content.pm.ShortcutInfo>(), motion.open) {
        if (motion.open) value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Search.shortcuts(ctx) } // anew each opening, off the main thread
    }
    // only the drawer's own apps' (a hidden app's stay out; package and user both, so a hidden work copy keeps the personal one's)
    val shortcuts = remember(read, all) { read.filter { sc -> all.any { it.componentName.packageName == sc.`package` && it.user == sc.userHandle } } }
    // contacts are read only once the user allows it (the system's own dialog, from the row that asks)
    var canContacts by remember { mutableStateOf(Search.canReadContacts(ctx)) }
    var tasting by remember { mutableStateOf<Search.Found?>(null) } // the taste spoon's file (Taste.kt), over the search as it is
    val ask = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { canContacts = it }
    val people by androidx.compose.runtime.produceState(emptyList<Triple<String, android.net.Uri, String?>>(), q, canContacts) {
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { Search.contacts(ctx, q) }
    }
    val files by androidx.compose.runtime.produceState(emptyList<Search.Found>(), q) {
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { (runCatching { Search.files(ctx, q) }.getOrDefault(emptyList()) + runCatching { PhotoText.find(ctx, q) }.getOrDefault(emptyList())).distinctBy { it.uri.lastPathSegment } } // a photo by its name and its words shows once
    }
    val events by androidx.compose.runtime.produceState(emptyList<Triple<String, String, android.content.Intent>>(), q) {
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { runCatching { Search.events(ctx, q) }.getOrDefault(emptyList()) }
    }
    // web suggestions (WebSuggest.kt), off until turned on
    val openSearch = remember(motion.open) { WebSuggest.Open() }
    val web by androidx.compose.runtime.produceState(emptyList<String>(), q, WebSuggest.on(ctx)) {
        value = emptyList()
        value = WebSuggest.of(ctx, q, openSearch)
    }
    // a pull down outside the list (search field, tabs, paused panel) closes it too, as on the Pixel; the list's own
    // drags are consumed by the list and never reach here
    val pull = androidx.compose.foundation.gestures.rememberDraggableState { motion.dragBy(it) }
    Box {
    Column(Modifier.fillMaxSize().background(Veil.of(p)).safeDrawingPadding()
        .draggable(pull, androidx.compose.foundation.gestures.Orientation.Vertical, onDragStopped = { motion.settle(it) })
        .padding(16.dp)) {
        BasicTextField(
            q, { q = it },
            singleLine = true,
            // the keyboard's search key opens the top app, else searches the web, as the Pixel's drawer does
            keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(imeAction = androidx.compose.ui.text.input.ImeAction.Search),
            keyboardActions = androidx.compose.foundation.text.KeyboardActions(onSearch = {
                // a name hit only: with category hits alone ("music") the key still searches the web, as before
                val top = shown.firstOrNull()?.takeIf { Search.rank(it.title.lowercase(), q.trim().lowercase()) >= 0 }
                val sum = (Rates.answer(q, Rates.table.value) ?: Sums.answer(q, say = { Words.of(ctx, it) }))?.takeIf { a -> a.text.any { it.isDigit() } }
                if (sum != null) Search.copy(ctx, sum.text) else if (q.isNotBlank() && top != null) tryOpen(ctx) { apps.startMainActivity(top.componentName, top.user, null, null) } else if (q.isNotBlank()) Search.web(ctx, q.trim())
            }),
            textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 18.sp),
            cursorBrush = SolidColor(p.accent),
            modifier = Modifier.fillMaxWidth().testTag("drawer-search")
                // closing, it takes no focus: out of touch mode (a key pressed) clearFocus() hands focus to the first field, this one, and its keyboard stayed over home
                .focusProperties { canFocus = !motion.closing }.focusRequester(searchFocus).onFocusChanged { searching = it.isFocused }.background(p.sunken, RoundedCornerShape(radius)).padding(horizontal = 14.dp, vertical = 4.dp),
            decorationBox = { inner ->
                // 44 dp tall, buttons or not: with 4 dp above and below the field keeps its old height (14 dp each side of an 18 sp line)
                Row(Modifier.heightIn(min = 44.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.weight(1f)) { if (q.isEmpty()) Text(look.world.word("search", Words.of("Search apps")), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 18.sp); inner() }
                    // Voice and Lens, as on the Pixel, while nothing is typed; each only where an installed app does it
                    if (q.isEmpty()) for ((tag, say, can) in listOf(Triple("search-voice", "Voice search", voice), Triple("search-lens", "Search with Lens", lens))) if (can)
                        Box(Modifier.size(44.dp).testTag(tag).clip(androidx.compose.foundation.shape.CircleShape)
                            .clickable(role = androidx.compose.ui.semantics.Role.Button) { if (tag == "search-voice") Search.voice(ctx) else Search.lens(ctx) }
                            .semantics { contentDescription = Words.of(ctx, say) }, contentAlignment = Alignment.Center) { if (tag == "search-voice") MicMark(p.inkSoft) else LensMark(p.inkSoft) }
                }
            },
        )
        Spacer(Modifier.height(16.dp))
        // the recent searches, a tap types one again; Clear forgets them all. Before them Paste, while the field has the focus
        // and something is copied: the clip itself is read only on its tap
        val paste = canPaste(searching)
        if (q.isBlank() && (paste || recents.isNotEmpty())) {
            Row(Modifier.fillMaxWidth().horizontalScroll(androidx.compose.foundation.rememberScrollState()).padding(bottom = 16.dp).testTag("drawer-recents"),
                horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (paste) Text(Words.of("Paste"), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.testTag("search-paste").clip(RoundedCornerShape(radius))
                    .background(p.sunken).clickable { q = HandOff.clip(ctx); openSearch.pasted = q }.padding(horizontal = 14.dp, vertical = 8.dp))
                for (r in recents) Text(r, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1, modifier = Modifier.clip(RoundedCornerShape(radius))
                    .background(p.sunken).clickable { q = r; runCatching { searchFocus.requestFocus() } }.padding(horizontal = 14.dp, vertical = 8.dp))
                if (recents.isNotEmpty()) Text("Clear", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.testTag("recents-clear").clip(RoundedCornerShape(radius))
                    .clickable { Search.forget(ctx); recents = emptyList() }.padding(horizontal = 14.dp, vertical = 8.dp))
            }
        }
        if (work != null && q.isBlank()) {
            // the accent pill rides the pager's offset (read in layout only), the names over it
            androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxWidth().padding(bottom = 16.dp).clip(RoundedCornerShape(radius)).background(p.sunken)) {
                val half = maxWidth / 2
                Box(Modifier.width(half).height(42.dp).offset { androidx.compose.ui.unit.IntOffset(((tabs.currentPage + tabs.currentPageOffsetFraction).coerceIn(0f, 1f) * half.toPx()).toInt(), 0) }
                    .clip(RoundedCornerShape(radius)).background(p.accent))
                Row(Modifier.fillMaxWidth()) {
                    for ((i, name) in listOf("Personal", "Work").withIndex())
                        Box(Modifier.weight(1f).height(42.dp).testTag("tab-${name.lowercase()}").clip(RoundedCornerShape(radius))
                            .clickable { tabScope.launch { tabs.animateScrollToPage(i) } }, contentAlignment = Alignment.Center) {
                            Text(name, color = if (tabs.currentPage == i) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 15.sp)
                        }
                }
            }
        }
        // one tab's body: its own grid, scroller and tint; the work tab's paused panel or pause pill
        @Composable fun body(listIn: List<LauncherActivityInfo>, t: Int, modifier: Modifier) {
        val home = t == 0 && q.isBlank() // the drawer's folders: on Personal, not in a search, which finds every app in them
        val list = if (home) DrawerFolders.loose(listIn, dFolders, dk) else listIn
        if (work != null && q.isBlank() && t == 1 && paused) {
            // paused: the apps rest; one button wakes them, as on the Pixel
            Column(modifier.fillMaxSize().testTag("work-paused"), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                Briefcase(p.inkSoft, 40.dp)
                Text("Work apps are paused", color = p.ink, fontFamily = look.world.display, fontSize = 22.sp.base, modifier = Modifier.padding(top = 16.dp))
                Text("You won't get notifications from them", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(top = 4.dp, bottom = 20.dp))
                Text("Unpause", color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.testTag("work-resume").clip(RoundedCornerShape(radius))
                    .background(p.accent).clickable { Work.pause(ctx, work, false) }.padding(horizontal = 24.dp, vertical = 12.dp))
            }
            return
        }
        val grid = androidx.compose.foundation.lazy.grid.rememberLazyGridState()
        // a new order or a new search starts at its top: the grid would otherwise keep following the old first item down the list,
        // and the apps (always first) slid out of view above (the user, 2026-12-25)
        LaunchedEffect(DrawerSort.effective, q) { grid.requestScrollToItem(0) } // at the next measure: scrollToItem here can land during one and throw
        LaunchedEffect(grid.isScrollInProgress) { if (grid.isScrollInProgress) offered = true } // scrolled first: no keyboard
        // the held letter's apps, tinted while the finger is on the scroller (read in draw only: no recomposition)
        var held by remember { mutableStateOf<IntRange?>(null) }
        Column(modifier) {
        // the laptop's house blends: a shelf of up to five kept apps, put there and taken off from an app's menu
        val shelfKey = { a: LauncherActivityInfo -> a.componentName.flattenToString() + "#" + a.user.hashCode() }
        val kept = HomePrefs.blendsTurn.intValue.let { HomePrefs.blends(ctx) }.mapNotNull { k -> all.find { shelfKey(it) == k } }
        fun folderItem(a: LauncherActivityInfo) = if (a.user == me) listOf("Put in a folder" to { putting = a }) else emptyList()
        fun shelfItem(a: LauncherActivityInfo) = when {
            a.user != me -> emptyList()
            a in kept -> listOf("Take off the shelf" to { HomePrefs.setBlends(ctx, (kept - a).map(shelfKey)) })
            else -> listOf("Keep on the shelf" to {
                if (kept.size < HomePrefs.SHELF) HomePrefs.setBlends(ctx, (kept + a).map(shelfKey))
                else android.widget.Toast.makeText(ctx, "The shelf is full: five fit", android.widget.Toast.LENGTH_SHORT).show()
            })
        }
        if (t == 0 && q.isBlank() && kept.isNotEmpty()) {
            Row(Modifier.fillMaxWidth().testTag("drawer-blends")) {
                for (a in kept) Box(Modifier.weight(1f), contentAlignment = Alignment.TopCenter) {
                    Tile(a, apps, look, p, label = true, pinned = pinned(a), drag = drag, dragKey = shelfKey(a),
                        source = "drawer", onLifted = { keyboard?.hide(); focus.clearFocus(); motion.to(0f) }, extra = shelfItem(a)) { onPin(a) }
                }
                repeat(HomePrefs.SHELF - kept.size) { Spacer(Modifier.weight(1f)) }
            }
            Box(Modifier.fillMaxWidth().padding(top = 4.dp, bottom = 12.dp).height(4.dp).clip(RoundedCornerShape(2.dp)).background(p.sunken)) // the shelf's board
        }
        // the Pixel's suggested row: the latest apps, above the list (Personal only, not while searching)
        val suggests = remember(DrawerSort.openings) { HomePrefs.suggests(ctx) } // read anew at each opening
        val suggested = if (t == 0 && q.isBlank() && suggests) suggestedApps(list, 5) else emptyList()
        if (suggested.isNotEmpty()) {
            Row(Modifier.fillMaxWidth().testTag("drawer-suggested")) {
                for (a in suggested) Box(Modifier.weight(1f), contentAlignment = Alignment.TopCenter) {
                    Tile(a, apps, look, p, label = true, pinned = pinned(a), drag = drag, dragKey = a.componentName.flattenToString() + "#" + a.user.hashCode(),
                        source = "drawer", onLifted = { keyboard?.hide(); focus.clearFocus(); motion.to(0f) },
                        extra = listOf("Don't suggest this app" to { HomePrefs.unsuggest(ctx, a.componentName.packageName) }) + shelfItem(a)) { onPin(a) }
                }
                repeat(5 - suggested.size) { Spacer(Modifier.weight(1f)) }
            }
            Box(Modifier.fillMaxWidth().padding(vertical = 12.dp).height(1.dp).background(p.inkFaint.copy(alpha = 0.3f)))
        }
        Box(Modifier.weight(1f)) {
        androidx.compose.runtime.CompositionLocalProvider(LocalMoving provides { grid.isScrollInProgress || tabs.isScrollInProgress }) {
        LazyVerticalGrid(GridCells.Fixed(5), state = grid, verticalArrangement = Arrangement.spacedBy(16.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(bottom = 6.dp), // room for the last names' tails
            modifier = Modifier.fillMaxSize().testTag("drawer-grid").nestedScroll(motion.nested)) {
            // by kind, the laptop's pastry case: a named shelf per category
            if (home) {
                val inside = dFolders.mapIndexed { i, f -> Triple(i, f, f.keys.mapNotNull { k -> all.find { dk(it) == k } }) }.filter { it.third.isNotEmpty() }
                itemsIndexed(inside, key = { _, it -> "dfolder-${it.first}\t${it.second.entry()}" }) { _, (i, f, in_) ->
                    FolderTile(f, in_, look, p, inert, "dfolder-$i", "drawer", target = false, onWall = false, removeLabel = "Remove folder, keep its apps",
                        onRemove = { saveFolders(DrawerFolders.delete(dFolders, i)) }) { openDF = i } // the apps go back into the list
                }
            }
            val shelves = if (q.isBlank() && DrawerSort.effective == "kind") list.groupBy(Folder::kind) else mapOf("" to list)
            for ((kind, shelf) in shelves) {
            if (kind.isNotEmpty()) item(key = "shelf-$kind", span = { androidx.compose.foundation.lazy.grid.GridItemSpan(maxLineSpan) }) {
                Text(kind, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(top = 4.dp).testTag("shelf-$kind").semantics { heading() })
            }
            itemsIndexed(shelf, key = { _, it -> it.componentName.flattenToString() + "#" + it.user.hashCode() }) { i, a ->
                Box(Modifier.drawBehind { if (held?.contains(i) == true) drawRoundRect(p.accent.copy(alpha = 0.18f), cornerRadius = androidx.compose.ui.geometry.CornerRadius(16.dp.toPx())) }) {
                // carried out of the drawer, the drawer gets out of the way and the app goes onto home
                Tile(a, apps, look, p, label = true, pinned = pinned(a), drag = drag, dragKey = a.componentName.flattenToString() + "#" + a.user.hashCode(),
                    source = "drawer", onLifted = { keyboard?.hide(); focus.clearFocus(); motion.to(0f) }, extra = shelfItem(a) + folderItem(a)) { onPin(a) } // the search's keyboard goes too
                NewDot(a, p)
                }
            }
            }
            // a page from the results: the query clears once the drawer is shut (motion.open above), not while the page opens over it
            searchResults(ctx, q, people, look, p, radius, club?.let { open -> { keyboard?.hide(); focus.clearFocus(); open() } }, place?.let { open -> { keyboard?.hide(); focus.clearFocus(); open() } }, wall?.let { open -> { keyboard?.hide(); focus.clearFocus(); open() } }, clean?.let { open -> { keyboard?.hide(); focus.clearFocus(); open() } }, store, shortcuts, { sc -> all.firstOrNull { it.componentName.packageName == sc.`package` && it.user == sc.userHandle }?.label?.toString() }, events, sync?.let { open -> { keyboard?.hide(); focus.clearFocus(); open() } }, files = files, counter = counter?.let { open -> { keyboard?.hide(); focus.clearFocus(); open() } }, taste = { keyboard?.hide(); tasting = it }, web = web) { ask.launch(android.Manifest.permission.READ_CONTACTS) }
        }
        }
        // the A-Z scroller on the right edge (Scroller.kt), for the whole list only: a search's hits are ranked, not A-Z
        if (q.isBlank() && DrawerSort.effective == "name") FastScroller(grid, remember(list) { list.map { it.title } }, look, p, Modifier.align(Alignment.CenterEnd).offset(x = 16.dp)) { held = it }
        // the work tab's pause, floating at the foot of the list as the Pixel's does
        if (work != null && q.isBlank() && t == 1)
            Row(Modifier.align(Alignment.BottomEnd).padding(bottom = 8.dp, end = 8.dp).testTag("work-pause").clip(RoundedCornerShape(radius)).background(p.accent)
                .clickable { Work.pause(ctx, work, true) }.padding(horizontal = 18.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Briefcase(p.accentInk, 14.dp)
                Text("Pause work apps", color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.padding(start = 10.dp))
            }
        }
        }
        }
        if (work != null && q.isBlank())
            androidx.compose.foundation.pager.HorizontalPager(tabs, Modifier.weight(1f).testTag("drawer-tabs"), userScrollEnabled = !drag.dragging, key = { it }) { t ->
                body(tabList(t), t, Modifier.fillMaxSize())
            }
        else body(shown, 0, Modifier.weight(1f))
    }
    openDF?.let { i -> dFolders.getOrNull(i)?.let { f ->
        FolderSheet(f, f.keys.mapNotNull { k -> all.find { dk(it) == k } }, apps, look, p, inert, away = false, panel = Modifier.testTag("drawer-folder"), pinned = pinned,
            rename = { n -> saveFolders(DrawerFolders.rename(HomePrefs.drawerFolders(ctx), i, n)) },
            takeOut = { a -> val l = DrawerFolders.takeOut(HomePrefs.drawerFolders(ctx), dk(a)); if (l.size < dFolders.size) openDF = null; saveFolders(l) },
            remove = onPin) { openDF = null }
    } }
    tasting?.let { f -> TasteSpoon(look, p, f) { tasting = null } }
    putting?.let { a -> FolderPick(dFolders.map { f -> f.title(f.keys.mapNotNull { k -> all.find { dk(it) == k } }) }, look, p, radius,
        pick = { i -> saveFolders(DrawerFolders.put(HomePrefs.drawerFolders(ctx), dk(a), i)); putting = null }) { putting = null } }
    }
}

// Every look as a row: its two swatches, its name in its own face, the café line under it
@Composable
fun LookPicker(current: Look, dark: Boolean, radius: androidx.compose.ui.unit.Dp, owned: Set<String>?, toClub: (String) -> Unit = {}, pick: (String) -> Unit) {
    val ctx = LocalContext.current
    var stars by remember { mutableStateOf(prefs(ctx).getStringSet("starLooks", emptySet())!!.toSet()) }
    // the look being worn stays open, whatever the laptop says
    fun locked(l: Look) = l.id != current.id && Looks.locked(owned, l.id)
    // the open ones first, then the starred, as of opening: a tap on a star moves no row
    val looks = remember(owned) { Looks.all(ctx).sortedWith(compareBy({ locked(it) }, { it.id !in stars })) }
    var query by remember { mutableStateOf("") }
    val found = looks.filter { l -> query.isBlank() || listOf(l.name, l.about, l.aboutDe).any { it.contains(query.trim(), ignoreCase = true) } }
    val p = current.palette(dark)
    LazyColumn(Modifier.fillMaxSize().testTag("looks").background(Veil.of(p)).pageInsets().padding(start = 16.dp, top = 16.dp, end = 16.dp), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item(key = "find") {
            Row(verticalAlignment = Alignment.CenterVertically) {
                BasicTextField(query, { query = it }, Modifier.weight(1f).testTag("look-search").semantics { contentDescription = Words.of(ctx, "Search looks") }, singleLine = true,
                    textStyle = androidx.compose.ui.text.TextStyle(color = p.ink, fontFamily = current.world.ui, fontSize = 15.sp), cursorBrush = androidx.compose.ui.graphics.SolidColor(p.accent),
                    decorationBox = { field ->
                        Box(Modifier.heightIn(min = 48.dp).background(p.surface, RoundedCornerShape((24 * current.world.round).dp)).padding(horizontal = 16.dp), contentAlignment = Alignment.CenterStart) {
                            if (query.isEmpty()) Text(Words.of("Search looks"), color = p.inkSoft, fontFamily = current.world.ui, fontSize = 15.sp)
                            field()
                        }
                    })
                Spacer(Modifier.width(8.dp))
                val others = found.filter { it.id != current.id && !locked(it) }
                Press(Words.of("Surprise me"), current, p, Modifier.testTag("look-random"), on = others.isNotEmpty()) { pick(others.random().id) }
            }
        }
        if (found.isEmpty()) item(key = "none") { Text(Words.of("No looks match"), Modifier.padding(12.dp), color = p.inkSoft, fontFamily = current.world.ui, fontSize = 14.sp) }
        item(key = "wall") { WallFollowsRow(current, p) } // follows the look, or keeps the user's own photo (WallPick.kt)
        item(key = "you") { YouRow(current, p) } // the house's colours from the wallpaper (You.kt)
        items(found, key = { it.id }) { l ->
            val lp = l.palette(dark)
            val shut = locked(l)
            Row(
                Modifier.fillMaxWidth().background(lp.surface, RoundedCornerShape((12 * l.world.round).dp))
                    .border(if (l.id == current.id) 2.dp else (l.world.border).dp, if (l.id == current.id) lp.accent else lp.inkFaint.copy(alpha = 0.4f), RoundedCornerShape((12 * l.world.round).dp))
                    .combinedClickable(enabled = !shut || l.price > 0, onClick = { if (shut) toClub(l.id) else pick(l.id) }).testTag("look-${l.id}").padding(14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(28.dp).alpha(if (shut) 0.4f else 1f).background(lp.accent, RoundedCornerShape((14 * l.world.round).dp)))
                Spacer(Modifier.width(6.dp))
                Box(Modifier.size(28.dp).alpha(if (shut) 0.4f else 1f).background(lp.raised, RoundedCornerShape((14 * l.world.round).dp)))
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(if (l.world.caps) l.name.uppercase() else l.name, color = if (shut) lp.inkSoft else lp.ink, fontFamily = l.world.head, fontSize = 18.sp.base)
                    val line = if (shut && l.price > 0) Words.of("In the club: %1\$s beans").format(grouped(l.price)) else if (shut) Words.of("Unlock it on the laptop") else l.about(ctx)
                    if (line.isNotEmpty())
                        Text(line, color = lp.inkSoft, fontFamily = l.world.ui, fontSize = 12.sp)
                }
                val starred = l.id in stars
                Box(Modifier.size(48.dp).testTag("star-${l.id}").semantics { contentDescription = Words.of(ctx, "Favourite %1\$s").format(l.name) }
                    .toggleable(starred, role = androidx.compose.ui.semantics.Role.Checkbox) {
                        stars = if (starred) stars - l.id else stars + l.id
                        prefs(ctx).edit().putStringSet("starLooks", stars).apply()
                    }, contentAlignment = Alignment.Center) {
                    Text(if (starred) "★" else "☆", Modifier.clearAndSetSemantics {}, color = if (starred) lp.accent else lp.inkSoft, fontSize = 20.sp)
                }
            }
        }
    }
}


// a tile's name: on an app page it sits straight on the wallpaper, so white over a dark shadow whatever the look (the
// Pixel's); on glass, the look's ink. One size for every name in a look (labelSize), cut short past that
@Composable
fun TileLabel(text: String, look: Look, p: Palette, onWall: Boolean) {
    val px = androidx.compose.ui.platform.LocalDensity.current.density // a shadow is in pixels
    val style = androidx.compose.ui.text.TextStyle(color = if (onWall) Color.White else p.ink, fontFamily = look.world.ui, fontSize = labelSize(look),
        textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        shadow = if (onWall) androidx.compose.ui.graphics.Shadow(Color.Black.copy(alpha = 0.8f), androidx.compose.ui.geometry.Offset(0f, 0.5f * px), blurRadius = 3f * px)
            else androidx.compose.ui.graphics.Shadow(if (p.ink.luminance() > 0.5f) Color.Black.copy(alpha = 0.7f) else Color.White.copy(alpha = 0.7f), blurRadius = 8f))
    Box(Modifier.width(72.dp).padding(top = 4.dp), contentAlignment = Alignment.TopCenter) {
        // a shadow alone still lost white names on a white picture: a thin dark edge lies under them
        if (onWall) androidx.compose.foundation.text.BasicText(text, Modifier.fillMaxWidth().clearAndSetSemantics {},
            style = style.copy(color = Color.Black.copy(alpha = 0.6f), drawStyle = androidx.compose.ui.graphics.drawscope.Stroke(1.5f * px, join = androidx.compose.ui.graphics.StrokeJoin.Round)),
            maxLines = IconPrefs.lines, overflow = TextOverflow.Ellipsis)
        androidx.compose.foundation.text.BasicText(text, Modifier.fillMaxWidth(), style = style, maxLines = IconPrefs.lines, overflow = TextOverflow.Ellipsis)
    }
}

// the size a look's names take, the same in every cell (the Pixel keeps one per grid): the largest from 12sp down to
// 10sp at which a long everyday name fits the 72dp a name has, measured once per look
private val labelSizes = HashMap<String, androidx.compose.ui.unit.TextUnit>()
@Composable
fun labelSize(look: Look): androidx.compose.ui.unit.TextUnit {
    labelSizes[look.id]?.let { return it }
    val measure = androidx.compose.ui.text.rememberTextMeasurer()
    val room = with(androidx.compose.ui.platform.LocalDensity.current) { 72.dp.toPx() }
    val least = if (look.id == "invaders") 9f else 10f // its pixel letters are all as wide as the widest
    val size = generateSequence(12f) { it - 0.5f }.takeWhile { it >= least }.firstOrNull { sp ->
        measure.measure("Productivity", androidx.compose.ui.text.TextStyle(fontFamily = look.world.ui, fontSize = sp.sp), maxLines = 1).size.width <= room
    }?.sp ?: 10.sp
    labelSizes[look.id] = size
    return size
}

// predictive back's preview: up to 10% smaller, nudged toward the edge the swipe came from, its corners rounding
fun Modifier.backPreview(progress: () -> Float, edge: () -> Int) = graphicsLayer {
    val v = progress()
    if (v == 0f) return@graphicsLayer
    val s = 1f - 0.1f * v
    scaleX = s; scaleY = s
    translationX = (if (edge() == androidx.activity.BackEventCompat.EDGE_LEFT) 1f else -1f) * 12.dp.toPx() * v
    shape = RoundedCornerShape((28 * v).dp); clip = true
}

// the place lit as where the carried entry would land (DotGridTest)
val Landing = androidx.compose.ui.semantics.SemanticsPropertyKey<Boolean>("Landing")
// where its ring is drawn below its top (a tile centred in a taller row), in its own pixels: for tests
val LandingTop = androidx.compose.ui.semantics.SemanticsPropertyKey<Float>("LandingTop")
// a tile drawn smaller than laid out (an app page fits a tall tile to its row): its scale and the point it scales about,
// in the window, so a lift starts the carried plate exactly where the plate is drawn
class TileScale { var f: () -> Float = { 1f }; var pivot = Offset.Zero
    fun drawn(p: Offset) = pivot + (p - pivot) * f() }
val LocalTileScale = androidx.compose.runtime.staticCompositionLocalOf<TileScale?> { null }

// a place a carried entry may land in (DragDrop.target): a free place on an app page shows a faint dot at its plate's
// middle while something is carried, and the place it would land in wears a soft outline of the plate in the accent,
// eased in and out. Drawn only: home doesn't recompose as the finger moves
@Composable
fun Modifier.landing(name: String, hot: () -> String?, look: Look, p: Palette, dot: Boolean, top: () -> Float = { 0f }): Modifier {
    // a carried widget has its own lit block: no app ring under it
    val mine by remember(name) { androidx.compose.runtime.derivedStateOf { hot() == name && Widgets.carried == null } }
    val on = androidx.compose.animation.core.animateFloatAsState(if (mine) 1f else 0f, tween(150), label = "landing")
    val side = 52.dp * IconPrefs.scale; val corner = IconPrefs.corner(look, side)
    return semantics { if (mine) { this[Landing] = true; this[LandingTop] = top() } }.drawBehind {
        // on the wallpaper, as the names are: a light core on a dark rim reads on any picture, light or dark
        val s = side.toPx(); val at = Offset((size.width - s) / 2, top())
        if (dot) { val c = Offset(size.width / 2, at.y + s / 2)
            drawCircle(Color.Black.copy(alpha = 0.22f), 3.5.dp.toPx(), c); drawCircle(Color.White.copy(alpha = 0.5f), 2.dp.toPx(), c) }
        val a = on.value
        if (a > 0f) {
            val r = androidx.compose.ui.geometry.CornerRadius(corner.toPx()); val box = androidx.compose.ui.geometry.Size(s, s)
            drawRoundRect(p.accent.copy(alpha = 0.2f * a), at, box, r)
            drawRoundRect(Color.White.copy(alpha = 0.45f * a), at, box, r, style = androidx.compose.ui.graphics.drawscope.Stroke(4.dp.toPx()))
            drawRoundRect(p.accent.copy(alpha = 0.9f * a), at, box, r, style = androidx.compose.ui.graphics.drawscope.Stroke(2.dp.toPx()))
        }
    }
}

// the hold menu's rows by Material name, as the laptop names the same things; the look's pen draws those it has
internal val menuIcon = mapOf("Looks" to "palette", "Wallpaper" to "wallpaper", "Widgets" to "widgets", "Café club" to "redeem",
    "The cat's place" to "pets", "More" to "expand_more", "Home settings" to "settings", "All apps" to "apps", "Today" to "calendar_month",
    "Napkin" to "draw", "Order pad" to "receipt_long", "To-dos" to "check", "House guide" to "info", "Control centre" to "tune")

// home's room: clear of the bars and the cutout, never of the keyboard. The drawer's keyboard comes up over home; were home
// padded by it (safeDrawing), every frame of its slide would lay out and recompose every app page under the drawer: 30-50 ms frames
val homeInsets: androidx.compose.foundation.layout.WindowInsets
    @Composable get() = androidx.compose.foundation.layout.WindowInsets.systemBars.union(androidx.compose.foundation.layout.WindowInsets.displayCutout)
