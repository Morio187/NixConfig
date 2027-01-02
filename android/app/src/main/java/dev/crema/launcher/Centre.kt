package dev.crema.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutLinearInEasing
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.foundation.selection.toggleable
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Calendar

// The laptop's control centre on a sheet over home (home's long-press → Control centre): the split-flap clock with the
// next hours chalked on a slate, the mug battery (a tap: the coffee level and the battery's report), the counter's
// gauges, the bar cup's brew timer, the specials board, the notifications as order tickets (Tickets.kt), volume and the toggles Android lets an app touch; the rest
// open Android's own panel or page. In its own window, so back and a tap beside it put it away.

private val mugPath by lazy { PathParser().parsePathString("M5 6.5h11v9a3.5 3.5 0 0 1-3.5 3.5h-4A3.5 3.5 0 0 1 5 15.5ZM16 8.5h1.4a2.6 2.6 0 0 1 0 5.2H16M3.5 21.5h15").toPath() }

// the mug (crema/components/Mug.qml): a crema line at the level inside its outline, cherry when it runs low
@Composable
fun Mug(level: Float, p: Palette, size: Dp, alert: Boolean = false, modifier: Modifier = Modifier) = Canvas(modifier.size(size)) {
    val k = this.size.width / 24f
    scale(k, k, pivot = Offset.Zero) {
        val inside = Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(6f, 7.5f, 15f, 18f, CornerRadius.Zero, CornerRadius.Zero, CornerRadius(2.5f), CornerRadius(2.5f))) }
        val top = 18f - 10.5f * level.coerceIn(0f, 1f)
        clipPath(inside) {
            drawRect(if (alert) p["cherry"] else p["liquid"], Offset(6f, top), Size(9f, 18f - top))
            if (level > 0.02f) drawRect(if (alert) p["cherry"] else p["foam"], Offset(6f, top), Size(9f, 1f))
        }
        drawPath(mugPath, p.ink, style = Stroke(2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

// one card of the split-flap board (FlapDigit.qml): on a change the old card's top folds down over the hinge and the
// new bottom slaps into place. The slate's colours: a real board does not change with the look
private val slate = Color(0xFF2E2C2B)

@Composable
private fun FlapDigit(c: Char, look: Look, h: Dp) {
    var cur by remember { mutableStateOf(c) }
    var prev by remember { mutableStateOf(c) }
    val flip = remember { Animatable(1f) }
    LaunchedEffect(c) { if (c != cur) { prev = cur; cur = c; flip.snapTo(0f); flip.animateTo(1f, tween(420)) } }
    val chalk = look.espresso.ink
    val w = h * 0.68f
    @Composable fun half(ch: Char, top: Boolean, m: Modifier = Modifier) =
        Box(m.width(w).height(h / 2).clipToBounds().background(slate, if (top) RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp) else RoundedCornerShape(bottomStart = 4.dp, bottomEnd = 4.dp))) {
            Box(Modifier.fillMaxWidth().wrapContentHeight(Alignment.Top, unbounded = true).height(h).offset(y = if (top) 0.dp else -h / 2), contentAlignment = Alignment.Center) {
                Text(ch.toString(), color = chalk, fontFamily = look.world.figures, fontSize = (h.value * 0.62f).sp.base, fontWeight = FontWeight.Medium)
            }
        }
    val t = flip.value
    Box(Modifier.semantics { contentDescription = cur.toString() }) {
        Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
            half(cur, true)
            half(if (t < 0.5f) prev else cur, false)
        }
        // the flap: the old top folding to its edge, then the new bottom falling from it
        if (t < 1f) {
            if (t < 0.5f) half(prev, true, Modifier.graphicsLayer { transformOrigin = TransformOrigin(0.5f, 1f); rotationX = -180f * t; cameraDistance = 12 * density })
            else half(cur, false, Modifier.offset(y = h / 2 + 1.dp).graphicsLayer { transformOrigin = TransformOrigin(0.5f, 0f); rotationX = 180f * (1f - t); cameraDistance = 12 * density })
        }
    }
}

@Composable
fun FlapClock(look: Look, h: Dp = 52.dp) {
    val now by produceState(System.currentTimeMillis()) { while (true) { value = System.currentTimeMillis(); delay(1000 - value % 1000) } }
    val s = android.text.format.DateFormat.format(if (android.text.format.DateFormat.is24HourFormat(LocalContext.current)) "HH:mm" else "hh:mm", now).toString()
    Row(Modifier.testTag("flap-clock"), horizontalArrangement = Arrangement.spacedBy(3.dp), verticalAlignment = Alignment.CenterVertically) {
        s.forEachIndexed { i, c -> if (c == ':') Text(":", color = look.espresso.ink, fontSize = (h.value * 0.5f).sp, modifier = Modifier.background(slate, RoundedCornerShape(4.dp)).padding(horizontal = 2.dp))
            else androidx.compose.runtime.key(i) { FlapDigit(c, look, h) } }
    }
}

// the week and the day of the year, under the digits (the laptop's clock hover)
internal fun weekLine(c: Calendar, pattern: String = "Week %1\$d · day %2\$d") = pattern.format(c.get(Calendar.WEEK_OF_YEAR), c.get(Calendar.DAY_OF_YEAR))

// the forecast as a chalk slate: the next six hours (ForecastBoard.qml)
@Composable
private fun ForecastSlate(look: Look, hours: List<Hour>) {
    val chalk = look.espresso.ink
    Row(Modifier.fillMaxWidth().testTag("forecast").background(slate, RoundedCornerShape((8 * look.world.round).dp)).padding(vertical = 10.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
        for (h in hours) { val kind = Words.of(h.kind); Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.semantics(mergeDescendants = true) { contentDescription = "${h.hour}:00, ${h.temp}°, $kind" }) {
            Text(h.hour, color = chalk.copy(alpha = 0.7f), fontFamily = look.world.ui, fontSize = 12.sp)
            SkyGlyph(h.kind, h.day, chalk, Modifier.size(22.dp).padding(vertical = 1.dp))
            Text("${h.temp}°", color = chalk, fontFamily = look.world.digits, fontSize = 14.sp.base, fontWeight = FontWeight.Medium)
        } }
    }
}

// the widgets' sky glyph (CremaWidgets.sky), drawn once a kind and tinted
@Composable
private fun SkyGlyph(kind: String, day: Boolean, tint: Color, m: Modifier) {
    val ctx = LocalContext.current
    val b = remember(kind, day) { CremaWidgets.sky(ctx, if (kind == "partly") "partly cloudy" else kind, day).asImageBitmap() }
    Image(b, null, m, colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(tint))
}

// a gauge of the counter's kit: a level standing in a jar, its value and its name
@Composable
private fun Gauge(look: Look, p: Palette, name: String, level: Float, value: String, hot: Boolean, m: Modifier) =
    Column(m.semantics(mergeDescendants = true) { contentDescription = "$name $value" }, horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(36.dp, 44.dp).clip(RoundedCornerShape(bottomStart = 10.dp, bottomEnd = 10.dp, topStart = 3.dp, topEnd = 3.dp)).background(p.sunken), contentAlignment = Alignment.BottomCenter) {
            Box(Modifier.fillMaxWidth().fillMaxHeight(level.coerceIn(0.02f, 1f)).background(if (hot) p["cherry"] else p["liquid"]))
        }
        Text(value, color = if (hot) p["cherry"] else p.ink, fontFamily = look.world.digits, fontSize = 15.sp.base, modifier = Modifier.padding(top = 4.dp))
        Text(name, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(bottom = 4.dp)) // off the shelf (Gauge.qml)
    }

private fun clock(sec: Long) = "%d:%02d".format(sec / 60, sec % 60)

@Composable
fun ControlCentre(look: Look, p: Palette, clean: (() -> Unit)? = null, close: () -> Unit) {
    val ctx = LocalContext.current
    val r = (14 * look.world.round).dp
    var report by remember { mutableStateOf(false) }
    // read every two seconds while the sheet shows, as the laptop's gauges
    val tick by produceState(0) { while (true) { delay(2000); value++ } }
    val power = remember(tick) { Power.read(ctx) }
    val gauges = remember(tick) { Triple(Gauges.memory(ctx), Gauges.heat(ctx), Gauges.storage(ctx)) }
    val hours by produceState<List<Hour>?>(null) { value = withContext(Dispatchers.IO) { Forecast.next(ctx) } }
    val brew = Brew.of(ctx)
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(brew.end) { while (brew.running()) { now = System.currentTimeMillis(); delay(1000) } ; now = System.currentTimeMillis() }
    val asked = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) {}
    fun brewFor(min: Int, pomo: Boolean = false) {
        if (ctx.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED)
            runCatching { asked.launch(android.Manifest.permission.POST_NOTIFICATIONS) } // for the ticket at the end; the cup drains either way
        Brew.start(ctx, min, pomo)
    }
    fun open(i: Intent) = runCatching { ctx.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.onFailure { android.util.Log.w("crema-centre", "no page for ${i.action}", it) }
    val title = @Composable { s: String -> Text(Words.of(s), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(top = 18.dp, bottom = 8.dp)) }
    Dialog(close, DialogProperties(usePlatformDefaultWidth = false)) { LookText(look) {
        // a keyboard shrinks the centre's window rather than panning it (it kept only the focused field over the keys, a
        // ticket's Send under it went below them at a large font); its scroll then shows what is asked into view. On a slow
        // phone the window may keep its height and only hear of the keyboard: then imePadding makes the room, else it is 0
        val dv = androidx.compose.ui.platform.LocalView.current
        LaunchedEffect(dv) { (dv.parent as? androidx.compose.ui.window.DialogWindowProvider)?.window?.setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE) }
        val clip = centreClip(look) // what scrolls ends below the outline's lowest point; at rest nothing moves
        Column(Modifier.fillMaxWidth().imePadding().padding(12.dp).heightIn(max = 760.dp).background(p.surface, homeShape(look, r)).lookMarks(look, p, homeShape(look, r)).lookPad(look).padding(bottom = if (look.world.outline == "handheld") 13.dp else 0.dp).padding(top = clip.first, bottom = clip.second).verticalScroll(rememberScrollState()).padding(start = 18.dp, top = 18.dp - clip.first, end = 18.dp, bottom = 18.dp - clip.second).testTag("centre")) {
            if (report) { BatteryReport(look, p, power) { report = false }; return@Column }
            // the clock and the mug, as the bar's two ends
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    FlapClock(look)
                    Text(weekLine(Calendar.getInstance(), Words.of("Week %1\$d · day %2\$d")), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 4.dp))
                }
                if (power != null) Column(Modifier.testTag("mug").clip(RoundedCornerShape(r)).clickable { report = true }.padding(6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Mug(power.level, p, 44.dp, alert = power.level < 0.15f && !power.charging)
                    Text("${Math.round(power.level * 100)}%", color = if (power.level < 0.15f && !power.charging) p["cherry"] else p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
            }
            hours?.takeIf { it.isNotEmpty() }?.let { Spacer(Modifier.height(12.dp)); ForecastSlate(look, it) }
            // the counter's gauges on their brass shelf
            title("Gauges")
            Row(Modifier.fillMaxWidth().testTag("gauges"), horizontalArrangement = Arrangement.SpaceEvenly) {
                val (mem, heat, disk) = gauges
                Gauge(look, p, Words.of("Memory"), mem, "${Math.round(mem * 100)}%", mem > 0.9f, Modifier.weight(1f))
                if (heat != null) Gauge(look, p, Words.of("Heat"), heat, "${Math.round(heat * 100)}%", heat >= 0.85f, Modifier.weight(1f))
                // a tap on the storage jar opens Clean up
                Gauge(look, p, Words.of("Storage"), disk, "${Math.round(disk * 100)}%", disk > 0.9f, Modifier.weight(1f)
                    .then(if (clean == null) Modifier else Modifier.testTag("gauge-storage").clip(RoundedCornerShape(r)).clickable(onClick = clean)))
            }
            Box(Modifier.fillMaxWidth().height(3.dp).background(p["brass"], RoundedCornerShape(2.dp)))
            // the bar cup: a brew drains it; a tap on a time starts one
            title("Brew timer")
            Row(verticalAlignment = Alignment.CenterVertically) {
                Mug(if (brew.running(now)) brew.level(now) else 1f, p, 40.dp, modifier = Modifier.testTag("bar-cup"))
                Spacer(Modifier.width(12.dp))
                if (brew.running(now)) {
                    Column(Modifier.weight(1f)) {
                        Text(clock(brew.left(now)), color = p.ink, fontFamily = look.world.digits, fontSize = 24.sp.base, modifier = Modifier.testTag("brew-left"))
                        Text(if (!brew.pomodoro) Words.of("%1\$d-minute brew").format(brew.minutes) else Words.of(if (brew.resting) "Pomodoro · break" else "Pomodoro · work"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    }
                    Chip(look, p, Words.of("Stop"), "brew-stop") { Brew.stop(ctx) }
                } else FlowRow(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { // wraps with large text
                    for (m in listOf(5, 25, 50)) Chip(look, p, Words.of("%1\$d min").format(m), "brew-$m") { brewFor(m) }
                    Chip(look, p, "Pomodoro", "brew-pomodoro") { brewFor(25, pomo = true) }
                }
            }
            // without exact alarms the end stays inexact, as before: one line says so, a tap opens Android's page to allow them
            val exact = remember(tick) { Brew.exact(ctx) }
            if (!exact) Text(Words.of("Without exact alarms the end may come a little late; tap to allow them"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp,
                modifier = Modifier.padding(top = 8.dp).testTag("brew-inexact") // no rounded clip: it cut the first letters at large corners
                    .clickable { open(Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, android.net.Uri.parse("package:" + ctx.packageName))) })
            title("Commute")
            CommuteBoards(look, p)
            title("Specials board")
            MediaBoard(look, p)
            OrderSpike(look, p, close)
            title("Volume")
            Volume(look, p)
            title("Barista modes")
            BaristaModes(look, p, ::open)
            title("Toggles")
            Toggles(look, p, ::open)
        }
    } }
}

// the laptop's barista modes (Barista.kt): a tap turns one on, again turns it off; without the access, one line to Android's page
@Composable
private fun BaristaModes(look: Look, p: Palette, open: (Intent) -> Unit) {
    val ctx = LocalContext.current
    LaunchedEffect(Unit) { Barista.load(ctx) }
    val mode by Barista.mode
    var access by remember { mutableStateOf(Barista.access(ctx)) }
    val owner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    LaunchedEffect(Unit) { owner.repeatOnLifecycle(androidx.lifecycle.Lifecycle.State.RESUMED) { access = Barista.access(ctx) } } // back from Android's page
    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { // wraps with large text, no word broken
        for ((m, name) in listOf("work" to "Work mode", "game" to "Game mode"))
            Chip(look, p, Words.of(name), "mode-$m", on = mode == m) { Barista.set(ctx, if (mode == m) null else m) }
    }
    if (!access) Text(Words.of("Do not disturb needs crema's access, which Android's own page turns on") + "  ›", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp,
        modifier = Modifier.padding(top = 8.dp).testTag("mode-access") // no rounded clip here either
            .clickable(role = androidx.compose.ui.semantics.Role.Button) { open(Barista.accessPage()) }.padding(vertical = 6.dp))
}

// the commute (Commute.kt): off until turned on, its switch naming what goes where; stops are found by name, the name sent
// only on pressing search; the boards read only while the centre shows and home is in front (never with the screen off),
// every 2 minutes as the laptop's
@Composable
private fun CommuteBoards(look: Look, p: Palette) {
    val ctx = LocalContext.current
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    var on by remember { mutableStateOf(Commute.on(ctx)) }
    var picked by remember { mutableStateOf(Commute.picked(ctx)) }
    var query by remember { mutableStateOf("") }
    var found by remember { mutableStateOf<List<Commute.Stop>?>(emptyList()) }
    var searched by remember { mutableStateOf(false) }
    var boards by remember { mutableStateOf<List<Commute.Board>?>(emptyList()) }
    val owner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    LaunchedEffect(on, picked) {
        boards = emptyList()
        if (on && picked.isNotEmpty()) owner.repeatOnLifecycle(androidx.lifecycle.Lifecycle.State.RESUMED) { while (true) {
            boards = withContext(Dispatchers.IO) { Commute.read(ctx) }; delay(120_000) } }
    }
    fun search() { if (query.isNotBlank()) scope.launch { found = withContext(Dispatchers.IO) { Commute.search(query) }; searched = true } }
    val small = @Composable { s: String, tag: String -> Text(s, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.testTag(tag).padding(top = 6.dp)) }
    Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("commute-on").toggleable(on, role = androidx.compose.ui.semantics.Role.Switch) { on = it; Commute.switch(ctx, it) },
        verticalAlignment = Alignment.CenterVertically) {
        Text(Words.of("Departures from v6.bvg.transport.rest: only a stop name you search for (when you press search) and your stops are sent"), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.weight(1f).padding(end = 12.dp))
        androidx.compose.material3.Switch(on, null, colors = switchColors(p)) // the look's colours off as well as on (Settings.kt)
    }
    if (!on) return
    val b = boards
    for ((i, stop) in picked.withIndex()) Column(Modifier.testTag("commute-board-$i").padding(top = 8.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(stop.name.ifEmpty { b?.getOrNull(i)?.name ?: "…" }, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
            // the × as small as drawn, its touch the 48 dp a finger needs
            Text("×", color = p.ink, fontSize = 20.sp, modifier = Modifier.testTag("commute-remove-$i").semantics { contentDescription = Words.of(ctx, "Remove") }
                .clip(RoundedCornerShape(50)).clickable { picked = picked - stop; Commute.pick(ctx, picked) }.sizeIn(minWidth = 48.dp, minHeight = 48.dp).wrapContentSize().padding(horizontal = 10.dp))
        }
        for (l in b?.getOrNull(i)?.lines.orEmpty()) Text(l, color = if ("+" in l || l.endsWith(Words.of("cancelled"))) p["cherry"] else p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
    }
    if (picked.isNotEmpty() && b == null) small(Words.of("No departures just now: offline, or BVG isn't answering."), "commute-calm")
    if (picked.size >= 4) return
    Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        androidx.compose.foundation.text.BasicTextField(query, { query = it }, singleLine = true,
            keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(imeAction = androidx.compose.ui.text.input.ImeAction.Search),
            keyboardActions = androidx.compose.foundation.text.KeyboardActions(onSearch = { search() }),
            textStyle = androidx.compose.ui.text.TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp), cursorBrush = androidx.compose.ui.graphics.SolidColor(p.accent),
            modifier = Modifier.weight(1f).padding(end = 8.dp).testTag("commute-find"),
            decorationBox = { field -> Box(Modifier.heightIn(min = 44.dp).background(p.sunken, RoundedCornerShape((10 * look.world.round).dp)).padding(horizontal = 12.dp), contentAlignment = Alignment.CenterStart) {
                if (query.isEmpty()) Text(Words.of("Find a stop by name"), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 15.sp); field() } })
        Chip(look, p, Words.of("Search"), "commute-search") { search() }
    }
    val f = found
    if (searched && f.isNullOrEmpty()) small(Words.of("No stop found: try another name, or BVG isn't answering."), "commute-none")
    FlowRow(Modifier.padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        for ((i, stop) in f.orEmpty().filter { s -> picked.none { it.id == s.id } }.withIndex())
            Chip(look, p, stop.name, "commute-found-$i") { picked = picked + stop; Commute.pick(ctx, picked); found = emptyList(); searched = false; query = "" }
    }
}

@Composable
private fun Chip(look: Look, p: Palette, text: String, tag: String, on: Boolean = false, onClick: () -> Unit) =
    Text(text, color = if (on) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
        modifier = Modifier.testTag(tag).heightIn(min = 40.dp).clip(RoundedCornerShape((10 * look.world.round).dp)).background(if (on) p.accent else p.sunken)
            .clickable(role = androidx.compose.ui.semantics.Role.Button, onClick = onClick).wrapContentHeight(Alignment.CenterVertically).padding(horizontal = 12.dp))

// the specials board (MediaBoard.qml): the cover, the track, its progress (drag along it to scrub) and the buttons
@Composable
private fun MediaBoard(look: Look, p: Palette) {
    val ctx = LocalContext.current
    val m = Media.now
    if (!Media.allowed(ctx)) {
        Text(Words.of("Allow notification access to see what is playing"), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
            modifier = Modifier.testTag("media-allow").fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(p.raised).clickable {
                runCatching { ctx.startActivity(Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    .putExtra(android.provider.Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, android.content.ComponentName(ctx, Dots::class.java).flattenToString())) }
            }.padding(14.dp))
        return
    }
    if (m == null) { Text(Words.of("Nothing playing"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.testTag("media-none")); return }
    val t by produceState(android.os.SystemClock.elapsedRealtime(), m) { while (true) { value = android.os.SystemClock.elapsedRealtime(); delay(500) } }
    val controls = m.controller.transportControls
    Column(Modifier.fillMaxWidth().testTag("media").background(slate, RoundedCornerShape((8 * look.world.round).dp)).padding(12.dp)) {
        val chalk = look.espresso.ink
        Row(verticalAlignment = Alignment.CenterVertically) {
            m.art?.let { Image(remember(it) { it.asImageBitmap() }, null, Modifier.size(56.dp).clip(RoundedCornerShape(6.dp)), contentScale = ContentScale.Crop); Spacer(Modifier.width(12.dp)) }
            Column(Modifier.weight(1f)) {
                Text(m.title, color = chalk, fontFamily = look.world.head, fontSize = 16.sp.base, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (m.artist.isNotEmpty()) Text(m.artist, color = chalk.copy(alpha = 0.7f), fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        if (m.duration > 0) {
            var scrub by remember { mutableStateOf<Float?>(null) }
            Slider(scrub ?: (m.now(t).toFloat() / m.duration), { scrub = it }, onValueChangeFinished = { scrub?.let { controls.seekTo((it * m.duration).toLong()) }; scrub = null },
                modifier = Modifier.testTag("media-progress"), colors = SliderDefaults.colors(thumbColor = chalk, activeTrackColor = chalk, inactiveTrackColor = chalk.copy(alpha = 0.25f)))
        }
        // drawn shapes in the chalk, not ⏮ ⏸ ▶ ⏭ as text, which a phone may paint as coloured emoji whatever the look
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
            for ((glyph, tag, act) in listOf(Triple(R.drawable.crema_media_prev, "media-prev") { controls.skipToPrevious() },
                Triple(if (m.playing) R.drawable.crema_media_pause else R.drawable.crema_media_play, "media-play") { if (m.playing) controls.pause() else controls.play() },
                Triple(R.drawable.crema_media_next, "media-next") { controls.skipToNext() }))
                Image(painterResource(glyph), Words.of(when (tag) { "media-prev" -> "Previous"; "media-next" -> "Next"; else -> if (m.playing) "Pause" else "Play" }),
                    Modifier.testTag(tag).clip(RoundedCornerShape(20.dp)).clickable { runCatching { act() } }.padding(horizontal = 16.dp, vertical = 6.dp).size(28.dp),
                    colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(chalk))
        }
    }
}

// the volume sliders (AudioManager: no permission); a step the phone refuses (ring in Do not disturb) stays where it was
@Composable
@OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class) // the Slider's track slot, for the look's own stalk
private fun Volume(look: Look, p: Palette) {
    val ctx = LocalContext.current
    val audio = remember { ctx.getSystemService(AudioManager::class.java) }
    var turn by remember { mutableIntStateOf(0) }
    val streams = listOf("Media" to AudioManager.STREAM_MUSIC, "Ring" to AudioManager.STREAM_RING, "Alarm" to AudioManager.STREAM_ALARM)
    // the three sliders start at one line: the labels take the widest one's width (German, a large font widen it, unbroken)
    val measure = androidx.compose.ui.text.rememberTextMeasurer()
    val labelStyle = androidx.compose.ui.text.TextStyle(fontFamily = look.world.ui, fontSize = 14.sp)
    val names = streams.map { Words.of(it.first) }
    val label = with(androidx.compose.ui.platform.LocalDensity.current) { names.maxOf { measure.measure(it, labelStyle).size.width }.toDp() }.coerceAtLeast(64.dp) + 8.dp
    for ((name, stream) in streams) {
        val max = audio.getStreamMaxVolume(stream).coerceAtLeast(1)
        val v = remember(turn) { audio.getStreamVolume(stream) }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(Words.of(name), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.width(label).padding(end = 8.dp))
            val colors = SliderDefaults.colors(thumbColor = p.accent, activeTrackColor = p.accent, inactiveTrackColor = p.sunken)
            // a shaped look draws its slider's thumb on the track itself (Surface.kt lookTrack), so the Slider's own keeps only its place
            val shaped = look.world.slider in shapedSliders
            val source = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }
            Slider(v.toFloat(), { n -> runCatching { audio.setStreamVolume(stream, Math.round(n), 0) }; turn++ }, valueRange = 0f..max.toFloat(), steps = (max - 1).coerceAtLeast(0),
                modifier = Modifier.weight(1f).testTag("volume-${name.lowercase()}"), colors = colors, interactionSource = source,
                thumb = { if (shaped) Spacer(Modifier.size(4.dp, 20.dp)) else SliderDefaults.Thumb(interactionSource = source, colors = colors) },
                track = { st -> SliderDefaults.Track(sliderState = st, colors = colors, modifier = if (!shaped) Modifier.lookTrack(look, p) // the look's own stalk (Surface.kt)
                    else Modifier.lookTrack(look, p) { (st.value - st.valueRange.start) / (st.valueRange.endInclusive - st.valueRange.start).coerceAtLeast(1f) }) })
        }
    }
}

// the toggles an app may switch itself (the torch, vibrate), and Android's own panel or page for the rest
// each toggle's Material name, as the laptop's control centre names its marks (the pens draw some of them)
internal val toggleIcon = mapOf("Torch" to "flashlight_on", "Vibrate" to "vibration", "Internet" to "wifi", "Bluetooth" to "bluetooth",
    "NFC" to "nfc", "Location" to "location_on", "Battery saver" to "battery_saver", "Do not disturb" to "notifications_off")

@Composable
internal fun Toggles(look: Look, p: Palette, open: (Intent) -> Unit) {
    val ctx = LocalContext.current
    val cams = remember { ctx.getSystemService(android.hardware.camera2.CameraManager::class.java) }
    val torchId = remember { runCatching { cams.cameraIdList.firstOrNull { cams.getCameraCharacteristics(it).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE) == true } }.getOrNull() }
    var torch by remember { mutableStateOf(false) }
    DisposableEffect(torchId) {
        val cb = object : android.hardware.camera2.CameraManager.TorchCallback() { override fun onTorchModeChanged(id: String, on: Boolean) { if (id == torchId) torch = on } }
        runCatching { cams.registerTorchCallback(cb, android.os.Handler(android.os.Looper.getMainLooper())) }
        onDispose { runCatching { cams.unregisterTorchCallback(cb) } }
    }
    val audio = remember { ctx.getSystemService(AudioManager::class.java) }
    var vibrate by remember { mutableStateOf(audio.ringerMode == AudioManager.RINGER_MODE_VIBRATE) }
    val feel = androidx.compose.ui.platform.LocalHapticFeedback.current
    val items = listOfNotNull(
        torchId?.let { Triple("Torch", torch) { runCatching { cams.setTorchMode(it, !torch) }; Haptics.toggle(feel, !torch) } },
        Triple("Vibrate", vibrate) {
            // normal ↔ vibrate only: silent belongs to Do not disturb, which needs its own access
            runCatching { audio.ringerMode = if (vibrate) AudioManager.RINGER_MODE_NORMAL else AudioManager.RINGER_MODE_VIBRATE }
            vibrate = audio.ringerMode == AudioManager.RINGER_MODE_VIBRATE; Haptics.toggle(feel, vibrate)
        },
        Triple("Internet", null) { open(Intent(android.provider.Settings.Panel.ACTION_INTERNET_CONNECTIVITY)) },
        Triple("Bluetooth", null) { open(Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS)) },
        Triple("NFC", null) { open(Intent(android.provider.Settings.Panel.ACTION_NFC)) },
        Triple("Location", null) { open(Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)) },
        Triple("Battery saver", null) { open(Intent(android.provider.Settings.ACTION_BATTERY_SAVER_SETTINGS)) },
        Triple("Do not disturb", null) { open(Intent(android.provider.Settings.ACTION_ZEN_MODE_PRIORITY_SETTINGS)) },
    )
    val onWord = Words.of("On"); val offWord = Words.of("Off")
    val penned = Pens.kit?.sets?.containsKey(look.world.pen) == true
    val measure = androidx.compose.ui.text.rememberTextMeasurer()
    val style = androidx.compose.ui.text.TextStyle(fontFamily = look.world.ui, fontSize = 14.sp)
    val arrow = "\u00A0\u00A0›"
    BoxWithConstraints { val half = (maxWidth - 8.dp) / 2; Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        // two a row while the longest word fits half the width beside its mark (a name may take two lines, as a wide
        // face's "Do not disturb" at font 1.0); else one a row, no word broken. The arrow keeps to its word (no-break spaces)
        // a shaped look's switch (33 dp and its gap, Shaped.kt) sits beside the words of the toggles with a state
        val mark = if (look.world.switch.isNotEmpty()) 43.dp else 0.dp
        val beam = look.world.button in setOf("timbered", "tracery", "girder", "turf", "collar", "awning") // its face starts under a beam, brackets, a flange or grass: one line of words, centred on the face
        val longest = with(LocalDensity.current) { items.maxOf { (n, on) -> (Words.of(n) + if (on == null) arrow else "").let { if (beam) listOf(it) else it.split(' ') }.maxOf { measure.measure(it, style).size.width }.toDp() + if (on != null) mark else 0.dp } }
        val perRow = if (longest + 14.dp * 2 + 30.dp <= half) 2 else 1
        for (row in items.chunked(perRow)) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            for ((name, on, act) in row) Row(Modifier.weight(1f).testTag("toggle-${name.lowercase().replace(' ', '-')}").heightIn(min = 48.dp).lookButton(look, p, if (on == true) p.accent else p.raised, (12 * look.world.round).dp, turn = name.length)
                    // two lines keep clear of what the outline draws along its edge; a pricked button's text of its needle line (inside the edge by the border and 3 dp); words without a mark before them of a cut or slanted corner
                    .clickable(onClick = act).padding(start = if (penned) 14.dp else 20.dp, end = 14.dp).padding(vertical = if (look.world.button == "pricked") (look.world.border + 6).dp else 7.dp).then(if (look.world.button == "ironwork") Modifier.padding(top = 8.dp) else if (beam) Modifier.padding(top = 5.dp) else if (look.world.button == "outrigger") Modifier.padding(bottom = 7.dp) else if (look.world.button == "bunker") Modifier.padding(bottom = 3.dp) else Modifier) // centred in the plate under its railing, in the hull above its float
                    .semantics(mergeDescendants = true) { if (on != null) stateDescription = if (on) onWord else offWord },
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                val ink = if (on == true) p.accentInk else p.ink
                val ground = if (on == true) p.accent else p.raised // the nib's gilt follows what it sits on (p may be a copy)
                // the look's own pen draws the toggle's mark (Pens.kt), as the laptop's control centre; a look whose pen has
                // none for it keeps the place, so the words line up
                if (!PenIcon(look, toggleIcon.getValue(name), ink, 20.dp, dark = ground.luminance() < 0.4f) && penned) Spacer(Modifier.size(20.dp))
                Text(Words.of(name) + if (on == null) arrow else "", color = ink, fontFamily = look.world.ui, fontSize = 14.sp, modifier = if (look.world.switch.isNotEmpty()) Modifier.weight(1f, fill = false) else Modifier)
                if (on != null && look.world.switch.isNotEmpty()) SwitchMark(look.world.switch, on, ink, ground, Modifier.testTag("switch-mark"))
            }
            if (row.size < perRow) Spacer(Modifier.weight(1f))
        }
    } }
}

// the coffee level and the battery's report (BatteryReportPage.qml): the day's charge as coffee in a glass, time on the
// charger along its foot, then what the battery says of itself
@Composable
private fun BatteryReport(look: Look, p: Palette, power: PowerNow?, back: () -> Unit) {
    val ctx = LocalContext.current
    androidx.activity.compose.BackHandler { back() }
    Text(Words.of("‹  Control centre"), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.testTag("report-back").clickable(onClick = back).padding(vertical = 8.dp))
    Text(Words.of("Coffee level"), color = p.ink, fontFamily = look.world.display, fontSize = 26.sp.base, modifier = Modifier.padding(top = 8.dp))
    if (power == null) { Text(Words.of("The battery doesn't say"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp); return }
    val full = remember { Power.toFull(ctx) }
    Text("${Math.round(power.level * 100)}%", color = p.ink, fontFamily = look.world.digits, fontSize = 40.sp.base, modifier = Modifier.testTag("report-level"))
    Text(when { power.level >= 1f && power.plugged -> Words.of("Full"); power.charging -> full?.let { Words.of("%1\$s to full").format(mins(it / 1000)) } ?: Words.of("Charging"); else -> Words.of("On battery") },
        color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
    val now = System.currentTimeMillis() / 1000
    val pts = remember { Power.history(ctx).filter { it.first > now - 86400 } + Triple(now, Math.round(power.level * 100), power.charging) }
    val liquid = p["liquid"]; val accent = p.accent; val sunken = p.sunken
    Canvas(Modifier.fillMaxWidth().height(128.dp).padding(vertical = 12.dp).testTag("charge-glass")) {
        drawRoundRect(sunken, cornerRadius = CornerRadius(12.dp.toPx()))
        if (pts.size < 2) return@Canvas
        fun x(t: Long) = ((t - (now - 86400)).toFloat() / 86400 * size.width).coerceIn(0f, size.width)
        fun y(v: Int) = size.height - v / 100f * (size.height - 6.dp.toPx())
        val line = Path().apply { pts.forEachIndexed { i, q -> if (i == 0) moveTo(x(q.first), y(q.second)) else lineTo(x(q.first), y(q.second)) } }
        val fill = Path().apply { addPath(line); lineTo(x(pts.last().first), size.height); lineTo(x(pts.first().first), size.height); close() }
        drawPath(fill, liquid.copy(alpha = 0.55f)); drawPath(line, liquid, style = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        pts.zipWithNext().filter { it.first.third }.forEach { (a, b) -> drawRect(accent, Offset(x(a.first), size.height - 4.dp.toPx()), Size((x(b.first) - x(a.first)).coerceAtLeast(2f), 4.dp.toPx())) }
    }
    Text(Words.of("The last 24 hours, while crema ran; the charger along the foot"), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp)
    val rows = listOfNotNull(
        "Health" to Power.healthWord(power.health),
        if (power.cycles >= 0) "Charge cycles" to "${power.cycles}" else null,
        "Temperature" to "%.1f °C".format(power.tempC),
        "Voltage" to "%.2f V".format(power.volts),
        Power.current(ctx)?.let { "Current" to (if (it > 0) "+$it mA" else "$it mA") },
    )
    Spacer(Modifier.height(12.dp))
    for ((k, v) in rows) Row(Modifier.fillMaxWidth().padding(vertical = 8.dp).testTag("report-$k")) {
        Text(Words.of(k), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.weight(1f))
        Text(Words.of(v), color = p.ink, fontFamily = look.world.digits, fontSize = 15.sp.base) // the health's word; numbers pass as they are
    }
}

// the weather on the glass, off by default so page 1 stays as it was (Home settings → At a glance). Snapshot state, as
// HomePrefs.searchBar: home follows the switch at once
private var glassOn: androidx.compose.runtime.MutableState<Boolean>? = null
fun weatherGlass(ctx: Context) = (glassOn ?: mutableStateOf(ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getBoolean("weatherGlass", false)).also { glassOn = it }).value
fun weatherGlass(ctx: Context, on: Boolean) { weatherGlass(ctx); glassOn!!.value = on; ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("weatherGlass", on).apply() }

// Weather on the glass (WeatherGlass.qml), over the glance: beads of water while it rains, rime in the corners while it
// snows, a haze for fog, and a storm's beads with now and then a flash. It never takes a touch
@Composable
fun WeatherGlass(look: Look, p: Palette, modifier: Modifier) {
    val ctx = LocalContext.current
    if (!weatherGlass(ctx)) return
    val kind = Sky.kind ?: return
    if (kind !in listOf("drizzle", "rain", "storm", "snow", "fog")) return
    val flash = remember { Animatable(0f) }
    if (kind == "storm" && !Calm.still(ctx)) LaunchedEffect(Unit) {
        val rnd = java.util.Random()
        while (true) { delay(6000L + rnd.nextInt(8000)); flash.snapTo(0.35f); flash.animateTo(0f, tween(500)) }
    }
    val drops = remember(kind) { scatter(if (kind == "drizzle") 22 else 36) }
    val rime = remember { scatter(48) }
    val said = Words.of("weather: %1\$s").format(Words.of(kind))
    Canvas(modifier.testTag("weather-glass").semantics { contentDescription = said }) {
        val ink = p.ink
        when (kind) {
            "snow" -> for ((a, b, c) in rime) {
                val reach = Math.pow(a.toDouble(), 2.2).toFloat() * minOf(size.width / 2, 60.dp.toPx())
                val right = c > 0.5f; val low = b > 0.5f
                val rr = (if (c > 0.85f) 2f else 1.5f).dp.toPx() / 2
                val x = if (right) size.width - 3.dp.toPx() - reach else 3.dp.toPx() + reach
                val y = (if (low) size.height - 3.dp.toPx() else 3.dp.toPx()) + (if (low) -1 else 1) * Math.pow(((b * 2) % 1).toDouble(), 1.6).toFloat() * 10.dp.toPx() * (1 - reach / 60.dp.toPx())
                drawCircle(Color.White.copy(alpha = (0.95f - reach / 150.dp.toPx()).coerceIn(0f, 1f)), rr, Offset(x, y))
            }
            "fog" -> drawRect(Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.05f), Color.White.copy(alpha = 0.28f), Color.White.copy(alpha = 0.12f))))
            else -> for ((a, b, c) in drops) {
                val w = (3 + c * 3).dp.toPx(); val h = w * 1.25f
                val x = a * (size.width - w); val y = 4.dp.toPx() + b * (size.height - h - 8.dp.toPx())
                drawOval(ink.copy(alpha = 0.12f), Offset(x, y), Size(w, h))
                drawOval(ink.copy(alpha = 0.16f), Offset(x, y), Size(w, h), style = Stroke(1.dp.toPx()))
                drawCircle(Color.White.copy(alpha = 0.7f), (w / 6).coerceAtLeast(0.5f), Offset(x + w / 3, y + w / 3))
            }
        }
        if (flash.value > 0f) drawRect(Color.White.copy(alpha = flash.value))
    }
}

// [x, y, size] in 0…1, the same every time (WeatherGlass.qml's scatter), so the beads stay put
internal fun scatter(n: Int, seed: Int = 1): List<Triple<Float, Float, Float>> {
    var s = seed * 7919L
    fun rnd(): Float { s = s * 16807 % 2147483647; return s / 2147483647f }
    return List(n) { Triple(rnd(), rnd(), rnd()) }
}

// The live cup, under the glance: a running brew, draining; a tap opens the control centre. Only the brew: the glance
// already says what is playing, and without a brew page 1 stays as it was
@Composable
fun LiveCup(look: Look, p: Palette, open: () -> Unit) {
    val ctx = LocalContext.current
    val brew = Brew.of(ctx)
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    val owner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    // ticks only while home is on screen: back on it, it reads the time at once
    LaunchedEffect(brew.end) { owner.repeatOnLifecycle(androidx.lifecycle.Lifecycle.State.STARTED) { while (brew.running()) { now = System.currentTimeMillis(); delay(1000) }; now = System.currentTimeMillis() } }
    // a brew first, else a barista mode, which a tap ends (as the laptop's live cup)
    val mode by Barista.mode
    LaunchedEffect(Unit) { Barista.load(ctx) }
    val brewing = brew.running(now)
    if (!brewing && mode == null) return
    val text = if (brewing) Words.of("Brewing · %1\$s").format(clock(brew.left(now))) else Words.of(if (mode == "game") "Game mode" else "Work mode")
    Row(Modifier.padding(top = 8.dp).testTag("live-cup").clip(RoundedCornerShape(50)).background(p.glass).clickable(onClick = if (brewing) open else ({ Barista.set(ctx, null) })).padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Mug(if (brewing) brew.level(now) else 1f, p, 20.dp)
        Spacer(Modifier.width(8.dp))
        Text(text, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.widthIn(max = 240.dp))
    }
}

// The charger splash, over home: plugging in pours the mug full from empty with three drops jumping out, and a soft
// chime (the taps sound group). It also notes the charge for the coffee level and keeps the specials board's music
// followed, while home lives. It never takes a touch
@Composable
fun ChargerSplash(look: Look, p: Palette) {
    val ctx = LocalContext.current
    var splash by remember { mutableIntStateOf(0) }
    var level by remember { mutableStateOf(0f) }
    val owner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    LaunchedEffect(owner) { owner.repeatOnLifecycle(androidx.lifecycle.Lifecycle.State.RESUMED) { Media.start(ctx) } } // access may have come since
    DisposableEffect(Unit) {
        val r = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                runCatching {
                    if (i.action == Intent.ACTION_POWER_CONNECTED) { level = Power.read(c)?.level ?: 1f; splash++; Sounds.play(c, "plug") }
                    else Power.of(i)?.let { Power.note(c, it) }
                }.onFailure { android.util.Log.w("crema-power", "battery", it) }
            }
        }
        runCatching { ctx.registerReceiver(r, IntentFilter().apply { addAction(Intent.ACTION_POWER_CONNECTED); addAction(Intent.ACTION_BATTERY_CHANGED) }, Context.RECEIVER_NOT_EXPORTED) }
        onDispose { runCatching { ctx.unregisterReceiver(r) } }
    }
    if (splash == 0) return
    val fill = remember(splash) { Animatable(0f) }
    val shown = remember(splash) { Animatable(1f) }
    LaunchedEffect(splash) {
        launch { fill.animateTo(1f, tween(600, easing = LinearOutSlowInEasing)) }
        delay(1600); shown.animateTo(0f, tween(400, easing = FastOutLinearInEasing))
    }
    if (shown.value <= 0f) return
    Box(Modifier.fillMaxSize().alpha(shown.value), contentAlignment = Alignment.Center) {
        Column(Modifier.testTag("charger-splash").background(p.glass, RoundedCornerShape((20 * look.world.round).dp)).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Box {
                Mug(level * fill.value, p, 96.dp)
                // three drops jump out of the mouth as the pour lands
                val f = fill.value
                for (i in 0..2) if (f in 0.2f..0.99f) {
                    val q = (f - 0.2f) / 0.8f; val up = (if (i == 1) 9f else 6f) * (1 - (2 * q - 1) * (2 * q - 1))
                    Box(Modifier.offset(x = (42 + (i - 1) * 16 * q).dp, y = (26 - up * 4).dp).size(10.dp).alpha(1 - q).background(p["liquid"], RoundedCornerShape(50)))
                }
            }
            Text(Words.of("Charging · %1\$s").format("${Math.round(level * 100)}%"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.padding(top = 8.dp))
        }
    }
}
