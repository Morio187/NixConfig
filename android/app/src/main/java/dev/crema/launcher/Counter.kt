package dev.crema.launcher

import android.content.Context
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.layout.Layout
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDateTime
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

// The counter on the phone: the laptop's coffee game (crema/modules/counter, CounterPlace.qml), served by hand. The café
// is the laptop's, synced; the rules are its own Counter.js in the cat's sandbox (cat-bridge.js counterView, counterPull,
// counterSteam, counterServe). The hands are the laptop's too: hold the grinder, hold to tamp and let go when the bubble
// is level, hold the machine and let go in the green, hold the wand near the top to foam or deep to heat. One tap on
// the pitcher or the jug fills the cup to its line: no pouring here. The line of customers and its clock are this
// phone's own (here, in prefs); the staff serve and earn on the laptop alone.
// One station at a time, as a step row: the cup, grind and tamp, the pull, the milk, the extras; the order's steps
// marked, the done ones ticked, and one line saying what comes next.
private fun herePrefs(ctx: Context) = ctx.getSharedPreferences("crema-counter", Context.MODE_PRIVATE)

// the cup in hand, as CounterPlace.qml's cup
private data class Cup(val ware: String = "", val size: String = "", val shots: List<Double> = emptyList(), val decaf: Boolean = false, val liquid: String = "",
                       val fill: Double = 0.0, val syrup: String = "", val topping: String = "", val ice: Boolean = false, val tea: String = "",
                       val temp: Double = 0.0, val foam: Double = 0.0, val pastry: String = "", val milkIn: Double = 0.0) {
    fun json() = JSONObject().put("ware", ware).put("size", size).put("shots", JSONArray(shots)).put("decaf", decaf).put("liquid", liquid).put("fill", fill)
        .put("syrup", syrup).put("topping", topping).put("dust", if (topping.isEmpty()) 0 else 1).put("ice", ice).put("tea", tea).put("temp", temp).put("foam", foam).put("pastry", pastry)
    val empty get() = shots.isEmpty() && fill <= 0 && tea.isEmpty() && syrup.isEmpty() && pastry.isEmpty()
}
private data class Milk(val milk: String = "", val amount: Double = 0.0, val temp: Double = 5.0, val foam: Double = 0.0)

private fun list(a: JSONArray?) = List(a?.length() ?: 0) { a!!.getString(it) }
private val STEPS = listOf("Cup", "Grind", "Pull", "Milk", "Extras")

// the counter's page, top to bottom: the cup takes the height the rest leaves, never under `min` (the cup is the game;
// 176: the cup itself 160 inside its room's 8 dp above and below);
// with a long ticket, a tall station or a large font the page is taller than the screen and scrolls
@Composable
private fun CupColumn(min: Dp, modifier: Modifier, content: @Composable () -> Unit) = BoxWithConstraints(modifier) {
    val room = constraints.maxHeight
    Layout(content, Modifier.verticalScroll(rememberScrollState())) { parts, c ->
        val free = c.copy(minHeight = 0, maxHeight = Constraints.Infinity)
        val rest = parts.map { if (it.layoutId == "cup") null else it.measure(free) }
        val cup = max(min.roundToPx(), room - rest.sumOf { it?.height ?: 0 })
        val all = parts.mapIndexed { i, m -> rest[i] ?: m.measure(free.copy(minHeight = cup, maxHeight = cup)) }
        layout(c.maxWidth, all.sumOf { it.height }) { var y = 0; for (p in all) { p.placeRelative(0, y); y += p.height } }
    }
}

@Composable
fun CounterPage(look: Look, p: Palette, close: () -> Unit) {
    val ctx = LocalContext.current; val scope = rememberCoroutineScope(); val feel = LocalHapticFeedback.current
    BackHandler(onBack = close)
    var v by remember { mutableStateOf<JSONObject?>(null) }
    var gone by remember { mutableStateOf(false) } // the café hasn't synced
    var pick by remember { mutableStateOf(-1) }
    var part by remember { mutableStateOf(0) }
    var station by remember { mutableStateOf(0) }
    var cup by remember { mutableStateOf(Cup()) }
    var milk by remember { mutableStateOf(Milk()) }
    var grams by remember { mutableStateOf(0.0) }
    var grounds by remember { mutableStateOf("") }
    var decafOn by remember { mutableStateOf(false) }
    var tamp by remember { mutableStateOf(-1.0) }
    var locked by remember { mutableStateOf(false) }
    var spent by remember { mutableStateOf(false) }
    var said by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val gauge = remember { mutableFloatStateOf(-1f) } // the needle while the machine is held, -1 not
    val bubble = remember { mutableFloatStateOf(2f) } // the level's bubble while tamping, 2 not
    val art = remember { mutableStateOf<Map<String, JSONArray>>(emptyMap()) } // the regulars' drawings (CatMoves propLayers)

    suspend fun read() {
        val doc = Sync.doc(ctx) ?: run { gone = true; return }
        val js = CatJs.open(ctx) ?: return
        val t = LocalDateTime.now()
        val s = js.call("counterView", doc, herePrefs(ctx).getString("here", "") ?: "", System.currentTimeMillis(), t.toLocalDate().toString(), t.hour)
        if (s == "null") { gone = true; return }
        val o = JSONObject(s); gone = false
        herePrefs(ctx).edit().putString("here", o.getJSONObject("here").toString()).apply()
        val kinds = o.getJSONArray("line").let { a -> List(a.length()) { a.getJSONObject(it).getString("kind") } }.filter { it !in art.value }
        if (kinds.isNotEmpty()) art.value = art.value + kinds.associateWith { JSONArray(js.call("catProp", it)) }
        v = o
    }
    LaunchedEffect(Unit) { while (true) { read(); delay(1000) } }

    val view = v
    Box(Modifier.fillMaxSize().background(p.surface).testTag("counter")) {
        CupColumn(176.dp, Modifier.fillMaxSize().pageInsets().navigationBarsPadding().padding(horizontal = 16.dp)) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp).padding(top = 12.dp), verticalAlignment = Alignment.Bottom) {
                Text(Words.of("The counter"), color = p.ink, fontFamily = look.world.display, fontSize = 26.sp.base, modifier = Modifier.weight(1f))
                if (view != null) Text(Words.of("Level %1\$d · %2\$s served").format(view.getInt("level"), grouped(view.getLong("served"))), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
            }
            if (view == null) {
                Text(if (gone) Words.of("The counter opens here once the laptop's café has synced.") else "", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.fillMaxWidth().padding(horizontal = 4.dp, vertical = 6.dp))
                return@CupColumn
            }
            Text(Words.of("The café earns by itself on the laptop; here you serve by hand."), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp,
                modifier = Modifier.padding(horizontal = 4.dp).padding(bottom = 8.dp))
            val line = view.getJSONArray("line").let { a -> List(a.length()) { a.getJSONObject(it) } }
            val up = line.firstOrNull { it.getInt("id") == pick } ?: line.firstOrNull()
            val wants = up?.getJSONArray("orders")?.let { a -> List(a.length()) { a.getJSONObject(it) } } ?: emptyList()
            val order = wants.getOrNull(min(part, max(0, wants.size - 1)))
            val names = view.getJSONObject("names")
            // the line, when more than one waits: tap one to make theirs
            if (line.size > 1) Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(bottom = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (c in line) {
                    val n = c.getJSONArray("orders").length(); val vip = c.getString("vip")
                    Chip("${c.getString("who").replaceFirstChar { it.uppercase() }}${if (n > 1) " · $n" else ""}${if (vip.isNotEmpty()) " · ${Words.of(vipName(vip))}" else ""}", c === up, look, p, "customer-${c.getInt("id")}") { pick = c.getInt("id"); part = 0 }
                }
            }
            // the ticket: who orders, and what
            // a long order at a large font scrolls in its ticket: the cup and the stations keep their room below
            Row(Modifier.fillMaxWidth().heightIn(max = (LocalConfiguration.current.screenHeightDp * 0.32f).dp).clip(RoundedCornerShape((14 * look.world.round).dp)).background(p.raised).padding(10.dp).testTag("ticket"), verticalAlignment = Alignment.CenterVertically) {
                if (up == null) Text(Words.of("Nobody yet · the next customer in %1\$d s").format((view.getLong("arriveIn") + 999) / 1000), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
                else {
                    val drawing = art.value[up.getString("kind")]
                    if (drawing != null && drawing.length() > 0) Canvas(Modifier.size(64.dp).semantics { contentDescription = up.getString("who") }) {
                        drawProp(drawing, size.width / 2, size.height * 0.74f, 0f, size.height / 7.5f, 1f, 1f) // feet at 1.2, ears at -3.4 units
                    }
                    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(start = 10.dp)) {
                        Text(Words.of("%1\$s would like").format(up.getString("who").replaceFirstChar { it.uppercase() } + (if (up.getString("vip").isNotEmpty()) " · ${Words.of(vipName(up.getString("vip")))}" else "")),
                            color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                        if (wants.size > 1) Row(Modifier.horizontalScroll(rememberScrollState()).padding(vertical = 4.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            wants.forEachIndexed { i, o -> Chip("${i + 1}. ${o.getString("name")}", i == part, look, p, "part-$i") { part = i } }
                        }
                        if (order != null) {
                            Text("${Words.of(order.getString("cup")).replaceFirstChar { it.uppercase() }} · ${order.getString("name")}", color = p.ink, fontFamily = look.world.display, fontSize = 18.sp.base)
                            Text(orderText(ctx, order), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp) // the whole order: a ticket never ends in "…"
                        }
                    }
                }
            }
            // which of the steps this order needs, and which are done (CounterPlace's cup against the order)
            val need = order?.let { o -> listOf(true, o.getInt("shots") > 0, o.getInt("shots") > 0, o.getString("liquid").isNotEmpty() || o.getBoolean("iced"),
                o.getString("syrupId").isNotEmpty() || o.getString("toppingId").isNotEmpty() || o.optString("tea").isNotEmpty() || o.getString("pastryId").isNotEmpty()) } ?: List(5) { it == 0 }
            val done = order?.let { o -> listOf(cup.ware == o.getString("ware") && cup.size == o.getString("size"), cup.shots.size >= o.getInt("shots") || (locked && !spent), // a spent puck with a shot to go: grind again
                cup.shots.size >= o.getInt("shots"), cup.fill >= o.getDouble("fill") - 0.02 && (o.getString("liquid").isEmpty() || cup.liquid == o.getString("liquid")) && cup.ice == o.getBoolean("iced"),
                cup.syrup == o.getString("syrupId") && cup.topping == o.getString("toppingId") && cup.tea == o.optString("tea") && cup.pastry == o.getString("pastryId")) } ?: List(5) { false }
            // the cup as it stands, as big as the room left allows
            Box(Modifier.layoutId("cup").fillMaxWidth().padding(vertical = 8.dp).testTag("cup-room"), contentAlignment = Alignment.Center) {
                // no cup yet: the one the order wants, faded, where it will stand
                val ghost = cup.ware.isEmpty() && order != null
                CupDrawing(if (ghost) Cup(ware = order!!.getString("ware"), size = order.getString("size")) else cup, order?.takeIf { it.getString("liquid").isNotEmpty() }?.getDouble("fill"), p,
                    Modifier.fillMaxHeight().aspectRatio(0.8f).alpha(if (ghost) 0.3f else 1f), ghost)
            }
            // the step row: a station each, the order's marked, the done ticked; any can be opened
            val stepSaid = listOf(Words.of("done"), Words.of("this order needs it"), Words.of("not needed")) // TalkBack's state of a step
            // five to a row, one size for all five: at a large font each name shrinks to what the longest needs to fit its fifth
            val measure = androidx.compose.ui.text.rememberTextMeasurer()
            BoxWithConstraints(Modifier.fillMaxWidth()) {
            val tab = (maxWidth - 8.dp - 16.dp) / 5 - 4.dp // the row's padding and gaps; a little room inside each
            val base = TextStyle(fontFamily = look.world.ui, fontSize = 13.sp)
            val fit = with(LocalDensity.current) { STEPS.minOf { s -> tab.toPx() / measure.measure("✓ " + Words.of(s), base).size.width } }.coerceAtMost(1f)
            val size = (13f * fit * 2).toInt() / 2f // down to a half sp: never wider than its fifth
            Row(Modifier.fillMaxWidth().clip(CircleShape).background(p.sunken).padding(4.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                STEPS.forEachIndexed { i, s ->
                    val mark = if (done[i] && need[i]) "✓ " else if (need[i]) "• " else ""
                    Box(Modifier.weight(1f).heightIn(min = 44.dp).clip(CircleShape).background(if (station == i) p.accent else Color.Transparent)
                        .alpha(if (need[i] || station == i) 1f else 0.55f).clickable(role = Role.Tab) { station = i }.testTag("step-$i")
                        .semantics { selected = station == i; stateDescription = if (done[i] && need[i]) stepSaid[0] else if (need[i]) stepSaid[1] else stepSaid[2] }, contentAlignment = Alignment.Center) {
                        Text(mark + Words.of(s), color = if (station == i) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = size.sp, maxLines = 1, softWrap = false)
                    }
                }
            }
            }
            Spacer(Modifier.height(10.dp))
            val ok = cup.ware.isNotEmpty()
            val wordOf = { k: String, id: String -> Words.of(ctx, names.getJSONObject(k).optString(id, id)) }
            // the station open: its controls only, its state in plain words beside its aim
            Column(Modifier.fillMaxWidth().testTag("station-$station"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                when (station) {
                    0 -> {
                        val held = !cup.empty // a cup made already is never lost to a new one (a group's goes to the tray on Serve)
                        Flow {
                            for ((w, sizes) in view.getJSONObject("wares").let { o -> o.keys().asSequence().map { it to list(o.getJSONArray(it)) }.toList() })
                                for (s in sizes) Chip(if (sizes.size > 1) "${wordOf("ware", w)} $s" else wordOf("ware", w), cup.ware == w && cup.size == s, look, p, "take-$w-$s") {
                                    if (held) said = Words.of(ctx, "Serve this cup or tap Bin first.")
                                    else { cup = Cup(ware = w, size = s); said = null }
                                }
                        }
                    }
                    1 -> {
                        val dose = view.getDouble("dose"); val aim = (order?.getInt("shots") ?: 1).coerceAtLeast(1) * dose
                        Says(Words.of("%1\$s g of %2\$s g").format("%.1f".format(grams), "%.0f".format(aim)) + " · " + (if (tamp < 0) Words.of("not tamped") else Words.of("tamped %1\$d%% level").format((tamp * 100).toInt())) + (if (locked) " · " + Words.of("locked in") else ""), look, p, "grind-says")
                        if (bubble.floatValue <= 1.5f) Meter((bubble.floatValue + 1) / 2, 0.45f..0.55f, p, "bubble")
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Hold(Words.of("Grind"), look, p, "grind", Modifier.weight(1f), on = !locked && grams < view.getDouble("basket") - 1e-6) {
                                val cap = if (view.getBoolean("doser")) min(view.getDouble("basket"), (floor(grams / dose + 1e-6) + 1) * dose) else view.getDouble("basket")
                                var last = withFrameNanos { it }
                                while (true) {
                                    val now = withFrameNanos { it }
                                    val g = min(cap, grams + view.getDouble("grind") * (now - last) / 1e9); last = now
                                    if (g > grams) { val k = if (decafOn) "decaf" else "beans"; grounds = if (grams <= 0 || grounds.isEmpty() || grounds == k) k else "mixed"; grams = g; tamp = -1.0 }
                                }
                            }
                            Hold(Words.of("Tamp"), look, p, "tamp", Modifier.weight(1f), on = !locked && grams > 0 && tamp < 0, let = { tamp = max(0.0, 1.0 - abs(bubble.floatValue.toDouble())); bubble.floatValue = 2f }) {
                                val t0 = withFrameNanos { it }
                                while (true) { val t = (withFrameNanos { it } - t0) / 1e9 + 0.25; bubble.floatValue = (sin(t * 3.1) * 0.7 + sin(t * 7.3) * 0.3).toFloat() }
                            }
                        }
                        Flow {
                            Chip(Words.of(if (decafOn) "Decaf beans" else "Regular beans"), decafOn, look, p, "decaf") { decafOn = !decafOn }
                            Chip(Words.of("Lock in"), locked, look, p, "lock", on = !locked && tamp >= 0 && grams >= dose / 2) { locked = true; station = 2 }
                            Chip(Words.of("Knock out"), false, look, p, "knock", on = grams > 0) { grams = 0.0; grounds = ""; tamp = -1.0; locked = false; spent = false }
                        }
                    }
                    2 -> {
                        Says(Words.of("%1\$d of %2\$d shots").format(cup.shots.size, order?.getInt("shots") ?: 0) + (if (spent) " · " + Words.of("the puck is spent: knock it out to pull again") else if (!locked) " · " + Words.of("lock in a tamped handle first") else ""), look, p, "pull-says")
                        Meter(max(0f, gauge.floatValue), view.getJSONArray("sweet").let { it.getDouble(0).toFloat()..it.getDouble(1).toFloat() }, p, "gauge")
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Hold(Words.of("Pull"), look, p, "pull", Modifier.weight(2f), on = ok && locked && !spent && cup.shots.size < 3, let = {
                                val g = gauge.floatValue.toDouble(); gauge.floatValue = -1f
                                scope.launch {
                                    val doc = Sync.doc(ctx) ?: return@launch; val js = CatJs.open(ctx) ?: return@launch; val t = LocalDateTime.now()
                                    val r = JSONObject(js.call("counterPull", doc, g, grams, tamp, t.toLocalDate().toString(), t.hour))
                                    val n = min(r.getInt("shots"), 3 - cup.shots.size); val q = r.getDouble("q")
                                    val per = view.getJSONObject("shotFill").getDouble(if (cup.ware == "demitasse") "demitasse" else "other")
                                    cup = cup.copy(decaf = (cup.shots.isEmpty() || cup.decaf) && grounds == "decaf", shots = cup.shots + List(n) { q }, fill = min(1.0, cup.fill + per * n))
                                    spent = true
                                    if (view.getBoolean("knock")) { delay(700); grams = 0.0; grounds = ""; tamp = -1.0; locked = false; spent = false }
                                }
                            }) {
                                val t0 = withFrameNanos { it }
                                while (true) { val t = ((withFrameNanos { it } - t0) / 8e8) % 2; gauge.floatValue = (if (t < 1) t else 2 - t).toFloat() }
                            }
                            Chip(Words.of("Knock out"), false, look, p, "knock", on = grams > 0) { grams = 0.0; grounds = ""; tamp = -1.0; locked = false; spent = false; station = 1 }
                        }
                    }
                    3 -> {
                        val temp = order?.getDouble("temp"); val foam = order?.getDouble("foam")
                        // poured milk is the cup's now: its heat and foam stay as they went in
                        Says(if (cup.milkIn > 0) Words.of("In the cup: %1\$s at %2\$d°").format(milkName(ctx, view, cup.liquid), cup.temp.toInt()) + (temp?.let { ", " + Words.of("ordered %1\$d°").format(it.toInt()) } ?: "") + " · " + Words.of("foam %1\$d%%").format((cup.foam * 100).toInt()) + (foam?.let { ", " + Words.of("ordered %1\$d%%").format((it * 100).toInt()) } ?: "")
                            else if (milk.amount <= 0.005) Words.of("The pitcher is empty") else "${milkName(ctx, view, milk.milk)} · ${milk.temp.toInt()}°" + (temp?.let { " " + Words.of("of %1\$d°").format(it.toInt()) } ?: "") + " · " + Words.of("foam %1\$d%%").format((milk.foam * 100).toInt()) + (foam?.let { " " + Words.of("of %1\$d%%").format((it * 100).toInt()) } ?: ""), look, p, "milk-says")
                        Flow {
                            for (m in list(view.getJSONArray("milks"))) Chip(milkName(ctx, view, m), milk.milk == m && milk.amount > 0, look, p, "milk-$m", on = milk.amount < 1.2) {
                                val add = 1.2 - milk.amount // a carton into the pitcher, to its top (no pouring: one tap)
                                milk = Milk(if (milk.amount <= 0.005 || milk.milk == m) m else "mixed", 1.2, (milk.temp * milk.amount + 5 * add) / 1.2, milk.foam * milk.amount / 1.2)
                            }
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            for ((deep, label) in listOf(false to "Foam", true to "Heat")) Hold(if (deep) androidx.compose.ui.res.stringResource(R.string.w_counter_heat) else Words.of(label), look, p, if (deep) "heat" else "foam", Modifier.weight(1f), on = milk.amount > 0.005) {
                                while (true) {
                                    val js = CatJs.open(ctx) ?: return@Hold
                                    val stop = if (view.getBoolean("frother") && order != null) order.getDouble("temp") else 0.0
                                    val m = JSONObject(js.call("counterSteam", JSONObject().put("amount", milk.amount).put("temp", milk.temp).put("foam", milk.foam).toString(), deep, 0.1, stop))
                                    milk = milk.copy(temp = m.getDouble("temp"), foam = m.getDouble("foam"))
                                    delay(100)
                                }
                            }
                        }
                        Flow {
                            Chip(Words.of("Pitcher to the line"), false, look, p, "pour-pitcher", on = ok && milk.amount > 0.005 && order != null && cup.fill < order.getDouble("fill")) {
                                val add = min(order!!.getDouble("fill") - cup.fill, milk.amount)
                                cup = cup.copy(liquid = if (cup.liquid.isEmpty() || cup.liquid == milk.milk) milk.milk else "mixed", fill = min(1.0, cup.fill + add),
                                    temp = min(if (cup.ice) 6.0 else 100.0, (cup.temp * cup.milkIn + milk.temp * add) / (cup.milkIn + add)), foam = (cup.foam * cup.milkIn + milk.foam * add) / (cup.milkIn + add), milkIn = cup.milkIn + add)
                                milk = if (milk.amount - add <= 0.005) Milk() else milk.copy(amount = milk.amount - add)
                            }
                            Chip(Words.of("Hot water to the line"), false, look, p, "pour-water", on = ok && order != null && cup.fill < order.getDouble("fill")) {
                                cup = cup.copy(liquid = if (cup.liquid.isEmpty() || cup.liquid == "water") "water" else "mixed", fill = order!!.getDouble("fill"))
                            }
                            Chip(Words.of("Ice"), cup.ice, look, p, "ice", on = ok && !cup.ice) { cup = cup.copy(ice = true, fill = min(1.0, cup.fill + 0.2), temp = if (cup.milkIn > 0) min(cup.temp, 6.0) else cup.temp) }
                        }
                    }
                    else -> Flow {
                        for (t in list(view.getJSONArray("teas"))) Chip(Words.of("%1\$s tea").format(Words.of(t)), cup.tea == t, look, p, "tea-$t", on = ok) { cup = cup.copy(tea = if (cup.tea == t) "" else t) }
                        for (s in list(view.getJSONArray("syrups"))) Chip(wordOf("syrup", s), cup.syrup == s, look, p, "syrup-$s", on = ok) { cup = cup.copy(syrup = if (cup.syrup == s) "" else s) }
                        for (t in list(view.getJSONArray("toppings"))) Chip(wordOf("topping", t), cup.topping == t, look, p, "topping-$t", on = ok) { cup = cup.copy(topping = if (cup.topping == t) "" else t) }
                        for (k in list(view.getJSONArray("pastries"))) Chip(wordOf("pastry", k), cup.pastry == k, look, p, "pastry-$k", on = ok) { cup = cup.copy(pastry = if (cup.pastry == k) "" else k) }
                    }
                }
            }
            // what comes next, in one line
            val next = said ?: nextStep(ctx, order, need, done, cup, milk, grams, tamp, locked, spent, view)
            Text(next, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, fontWeight = FontWeight.Medium, maxLines = 2, overflow = TextOverflow.Ellipsis,
                modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp).testTag("next"))
            Row(Modifier.fillMaxWidth().padding(bottom = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Press(Words.of("Bin"), look, p, Modifier.weight(1f).testTag("bin"), fill = false, on = ok) { cup = Cup(); said = null; station = 0 }
                Press(Words.of("Serve"), look, p, Modifier.weight(2f).testTag("serve"), on = ok && up != null && !busy) {
                    val who = up!!.getInt("id"); busy = true
                    scope.launch {
                        try {
                            var res: JSONObject? = null
                            val js = CatJs.open(ctx) ?: return@launch
                            Sync.change(ctx) { doc, device ->
                                val t = LocalDateTime.now()
                                val s = js.call("counterServe", doc, herePrefs(ctx).getString("here", "") ?: "", who, cup.json().toString(), device, System.currentTimeMillis(), t.toLocalDate().toString(), t.hour)
                                if (s == "null") null else JSONObject(s).let { o ->
                                    res = o.getJSONObject("result")
                                    if (!o.has("doc")) null else { herePrefs(ctx).edit().putString("here", o.getJSONObject("here").toString()).commit(); o } // the line first: never paid twice
                                }
                            }
                            val r = res
                            said = when {
                                r == null -> Words.of(ctx, "That customer has gone.")
                                r.getDouble("beans") <= 0 && !r.optBoolean("tray") -> Words.of(ctx, "Handed back: %1\$d of 100. Make it again.", r.getInt("score"))
                                r.optBoolean("tray") -> Words.of(ctx, "On the tray · %1\$d still to make", r.getInt("left"))
                                else -> "${"★".repeat(r.getInt("stars"))} ${Words.of(ctx, "%1\$d of 100", r.getInt("score"))} · ${some(r.getDouble("beans").toLong(), "bean", "beans", ctx)}${if (r.optBoolean("rave")) " · " + Words.of(ctx, "a rave") else ""}"
                            }
                            if (r != null && (r.getDouble("beans") > 0 || r.optBoolean("tray"))) {
                                Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); cup = Cup(); milk = Milk(); part = 0; station = 0
                                if (!r.optBoolean("tray")) pick = -1
                            }
                            read()
                        } finally { busy = false }
                    }
                }
            }
        }
    }
}

// the order's first step not done, in words
private fun nextStep(ctx: Context, o: JSONObject?, need: List<Boolean>, done: List<Boolean>, c: Cup, m: Milk, grams: Double, tamp: Double, locked: Boolean, spent: Boolean, view: JSONObject): String {
    if (o == null) return Words.of(ctx, "Wait for the next customer.")
    val i = (0 until 5).firstOrNull { need[it] && !done[it] } ?: return Words.of(ctx, "Ready: tap Serve.")
    val dose = view.getDouble("dose") * o.getInt("shots").coerceAtLeast(1)
    return when (i) {
        0 -> Words.of(ctx, "Take a %1\$s.").format(Words.of(ctx, o.getString("cup")))
        1 -> when {
            spent -> Words.of(ctx, "Knock out the puck and grind again.")
            grams < dose - 1 -> Words.of(ctx, "Hold Grind to %1\$d g.", dose.toInt())
            grams > dose + 1.5 -> Words.of(ctx, "Too much: knock it out and grind %1\$d g.", dose.toInt())
            tamp < 0 -> Words.of(ctx, "Hold Tamp; let go when the bubble is in the middle.")
            else -> Words.of(ctx, "Lock the handle in.")
        }
        2 -> Words.of(ctx, if (spent) "Knock out the puck and grind again." else if (!locked) "Grind, tamp and lock in first." else "Hold Pull; let go in the green.")
        3 -> when {
            o.getString("liquid") == "water" -> Words.of(ctx, "Tap Hot water to the line.")
            o.getBoolean("iced") && !c.ice -> Words.of(ctx, "Add ice.")
            m.amount <= 0.005 && c.fill < o.getDouble("fill") - 0.02 -> Words.of(ctx, "Put %1\$s in the pitcher.").format(milkName(ctx, view, o.getString("liquid")))
            !o.getBoolean("iced") && m.temp < o.getDouble("temp") - 4 -> if (m.foam < o.getDouble("foam") - 0.05) Words.of(ctx, "Hold Foam to %1\$d%% foam.", (o.getDouble("foam") * 100).toInt()) else Words.of(ctx, "Hold Heat to %1\$d°.", o.getDouble("temp").toInt())
            else -> Words.of(ctx, "Tap Pitcher to the line.")
        }
        else -> Words.of(ctx, "Add %1\$s.").format(listOfNotNull(o.getString("syrup").ifEmpty { null }?.let { Words.of(ctx, it) }, o.getString("topping").ifEmpty { null }?.let { Words.of(ctx, it) }, o.optString("tea").ifEmpty { null }?.let { Words.of(ctx, "%1\$s tea").format(Words.of(ctx, it)) }, o.getString("pastry").ifEmpty { null }?.let { Words.of(ctx, it) }).joinToString(", "))
    }
}

private fun vipName(v: String) = when (v) { "star" -> "famous guest"; else -> v }
// the counter's fixed names come in English from Counter.js (stored and synced so): Words shows them in the app's language
private fun milkName(ctx: Context, view: JSONObject, m: String) = Words.of(ctx, view.getJSONObject("names").getJSONObject("milk").optString(m, m))
// the order's milk in words, Counter.js's milkText: "steamed to 62°, some foam" or "cold, over ice"
private fun heatText(ctx: Context, en: String) = Regex("steamed to (\\d+)°, (.+)").matchEntire(en)
    ?.let { Words.of(ctx, "steamed to %1\$d°, %2\$s").format(it.groupValues[1].toInt(), Words.of(ctx, it.groupValues[2])) } ?: Words.of(ctx, en)
private fun orderText(ctx: Context, o: JSONObject) = listOfNotNull(
    Words.of(ctx, if (o.getInt("shots") == 1) "%1\$d shot" else "%1\$d shots", o.getInt("shots")).takeIf { o.getInt("shots") > 0 }?.let { if (o.getBoolean("decaf")) Words.of(ctx, "%1\$s decaf").format(it) else it },
    o.getString("milk").ifEmpty { null }?.let { Words.of(ctx, it) }, o.getString("heat").ifEmpty { null }?.let { heatText(ctx, it) }, o.optString("tea").ifEmpty { null }?.let { Words.of(ctx, "%1\$s tea").format(Words.of(ctx, it)) },
    o.getString("syrup").ifEmpty { null }?.let { Words.of(ctx, it) }, o.getString("topping").ifEmpty { null }?.let { Words.of(ctx, "%1\$s on top").format(Words.of(ctx, it)) }, o.optString("note").ifEmpty { null }?.let { Words.of(ctx, it) },
    o.getString("pastry").ifEmpty { null }?.let { Words.of(ctx, "with $it") }).joinToString(" · ")

@Composable
private fun Says(t: String, look: Look, p: Palette, tag: String) =
    Text(t, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.testTag(tag)) // a station's word is read whole, never ending in "…"

// a gauge: where the needle (or the bubble) is, the band to let go in
@Composable
private fun Meter(at: Float, band: ClosedFloatingPointRange<Float>, p: Palette, tag: String) =
    Canvas(Modifier.fillMaxWidth().height(18.dp).testTag(tag)) {
        val r = CornerRadius(size.height / 2)
        drawRoundRect(p.sunken, cornerRadius = r)
        drawRect(lerp(p.accent, p.surface, 0.45f), Offset(size.width * band.start, 0f), Size(size.width * (band.endInclusive - band.start), size.height))
        drawCircle(p.ink, size.height / 2.6f, Offset(size.width * at.coerceIn(0f, 1f), size.height / 2))
    }

// the vessel from the side, by its ware and size: a glass shows its layers; porcelain, a paper cup and a mug are drawn
// cut away so the layers show too. Espresso at the bottom, then the milk or water, the foam on top, ice in it, the
// syrup a tint, the topping a dusting; the line the order wants dashed across.
@Composable
private fun CupDrawing(c: Cup, line: Double?, p: Palette, modifier: Modifier, ghost: Boolean = false, ctx: android.content.Context = LocalContext.current) =
    Canvas(modifier.testTag("cup").semantics { contentDescription = if (c.ware.isEmpty() || ghost) Words.of(ctx, "No cup yet") else Words.of(ctx, "Cup %1\$d%% full", (c.fill * 100).toInt()) }) {
        if (c.ware.isEmpty()) { // the empty spot on the counter where a cup goes
            drawOval(p.sunken, Offset(size.width * 0.2f, size.height * 0.86f), Size(size.width * 0.6f, size.height * 0.1f))
            return@Canvas
        }
        val k = when (c.ware) { "demitasse" -> 0.42f; "cup" -> 0.58f; "mug" -> 0.7f; else -> when (c.size) { "S" -> 0.62f; "M" -> 0.8f; else -> 0.96f } }
        val h = size.height * 0.86f * k; val base = (size.height + h) / 2 + h * 0.04f // the vessel centred in the room it has
        val wTop = size.width * when (c.ware) { "demitasse" -> 0.42f; "cup" -> 0.62f; "mug" -> 0.56f; "paper" -> 0.6f; else -> 0.58f }
        val wBot = wTop * when (c.ware) { "glass" -> 0.78f; "paper" -> 0.7f; "mug" -> 1f; else -> 0.62f }
        val cx = size.width * 0.45f; val top = base - h
        val body = Path().apply {
            moveTo(cx - wTop / 2, top); lineTo(cx + wTop / 2, top)
            if (c.ware == "cup" || c.ware == "demitasse") { cubicTo(cx + wTop / 2, top + h * 0.75f, cx + wBot / 2, base, cx, base); cubicTo(cx - wBot / 2, base, cx - wTop / 2, top + h * 0.75f, cx - wTop / 2, top) }
            else { lineTo(cx + wBot / 2, base); lineTo(cx - wBot / 2, base); close() }
        }
        val ink = p.ink; val glass = c.ware == "glass"
        if (c.ware == "cup" || c.ware == "demitasse") drawOval(lerp(p.raised, ink, 0.08f), Offset(cx - wTop * 0.85f, base - h * 0.06f), Size(wTop * 1.7f, h * 0.16f)) // the saucer
        drawPath(body, if (glass) Color.White.copy(alpha = 0.35f) else lerp(p.raised, Color.White, 0.5f))
        clipPath(body) {
            val inside = h * 0.94f
            fun band(from: Float, to: Float, color: Color) { if (to > from) drawRect(color, Offset(0f, base - inside * to), Size(size.width, inside * (to - from))) }
            val shots = min(c.fill.toFloat(), c.shots.size * 0.1f * if (c.ware == "demitasse") 3f else 1f)
            val liquid = when { c.liquid == "water" -> Color(0xFF8A5A36); c.liquid.isEmpty() -> Color.Transparent; c.temp < 20 -> Color(0xFFE6DCC8); else -> Color(0xFFE9D3B0) }
            val f = c.fill.toFloat().coerceIn(0f, 1f)
            band(0f, shots, if (c.decaf) Color(0xFF7A4A2E) else Color(0xFF4A2412))
            band(shots, f, if (c.syrup.isNotEmpty() && c.liquid.isNotEmpty()) lerp(liquid, Color(0xFFB8762E), 0.18f) else liquid)
            if (c.liquid.isNotEmpty() && c.liquid != "water" && shots > 0) band(shots, min(f, shots + 0.06f), lerp(Color(0xFF4A2412), liquid, 0.5f)) // where the shot meets the milk
            band(max(0f, f - c.foam.toFloat() * 0.25f), f, Color(0xFFFBF5EA))
            if (c.ice) for (i in 0..2) drawRoundRect(Color.White.copy(alpha = 0.7f), Offset(cx - wTop * 0.32f + i * wTop * 0.22f, base - inside * f + inside * 0.05f + (i % 2) * inside * 0.08f), Size(wTop * 0.18f, wTop * 0.18f), CornerRadius(4f))
            if (c.topping.isNotEmpty() && f > 0) for (i in 0..12) drawCircle(Color(0xFF6B3E22), 1.6.dp.toPx(), Offset(cx - wTop * 0.4f + i * wTop * 0.066f, base - inside * f + 3.dp.toPx() + (i % 3) * 1.5f))
            if (c.tea.isNotEmpty()) drawLine(ink, Offset(cx + wTop * 0.25f, top - h * 0.1f), Offset(cx + wTop * 0.25f, base - inside * 0.4f), 1.5f)
        }
        if (line != null) { val y = base - h * 0.94f * line.toFloat(); drawLine(p.accent, Offset(cx - wTop / 2 - 8f, y), Offset(cx + wTop / 2 + 8f, y), 2.5f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 6f))) }
        drawPath(body, ink, style = Stroke(2.5f))
        when (c.ware) {
            "cup", "demitasse", "mug" -> { // the handle
                val hy = top + h * 0.22f; val hh = h * 0.45f; val hx = cx + (if (c.ware == "mug") wBot else wTop * 0.8f) / 2
                drawArc(ink, -90f, 180f, false, Offset(hx - hh * 0.3f, hy), Size(hh * 0.75f, hh), style = Stroke(4f))
            }
            "paper" -> { // the sleeve and the lid
                drawRect(lerp(p.accent, p.raised, 0.35f), Offset(cx - wTop * 0.45f, top + h * 0.35f), Size(wTop * 0.88f, h * 0.28f))
                drawRoundRect(lerp(ink, p.raised, 0.25f), Offset(cx - wTop * 0.55f, top - h * 0.08f), Size(wTop * 1.1f, h * 0.1f), CornerRadius(6f))
            }
        }
        if (c.pastry.isNotEmpty()) { // on a plate beside it
            drawOval(lerp(p.raised, ink, 0.1f), Offset(size.width * 0.72f, base - 6f), Size(size.width * 0.26f, 12f))
            drawOval(Color(0xFFC98A3C), Offset(size.width * 0.75f, base - size.height * 0.07f), Size(size.width * 0.2f, size.height * 0.07f))
        }
    }

@Composable
private fun Chip(t: String, picked: Boolean, look: Look, p: Palette, tag: String, on: Boolean = true, tap: () -> Unit) =
    Box(Modifier.alpha(if (on || picked) 1f else 0.4f).heightIn(min = 44.dp).clip(CircleShape).background(if (picked) p.accent else p.raised)
        .clickable(enabled = on, role = Role.Button, onClick = tap).padding(horizontal = 14.dp).testTag(tag), contentAlignment = Alignment.Center) {
        Text(t, color = if (picked) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1)
    }

// a station held: `run` while the finger is down (cancelled on lift), `let` on lift. Big: a thumb stays on it
@Composable
private fun Hold(t: String, look: Look, p: Palette, tag: String, modifier: Modifier, on: Boolean, let: () -> Unit = {}, run: suspend () -> Unit) {
    val scope = rememberCoroutineScope()
    var held by remember { mutableStateOf(false) }
    val heldWord = Words.of("held"); val holdWord = Words.of("hold")
    Box(modifier.alpha(if (on) 1f else 0.4f).heightIn(min = 72.dp).clip(RoundedCornerShape((18 * look.world.round).dp)).background(if (held) p.accent else p.raised)
        .border(1.5.dp, p.accent, RoundedCornerShape((18 * look.world.round).dp))
        .semantics { role = Role.Button; stateDescription = if (held) heldWord else holdWord }
        .pointerInput(on) {
            if (!on) return@pointerInput
            detectTapGestures(onPress = {
                held = true
                val job = scope.launch { run() }
                tryAwaitRelease()
                job.cancel(); held = false; let()
            })
        }.padding(horizontal = 12.dp).testTag(tag), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(t, color = if (held) p.accentInk else p.ink, fontFamily = look.world.display, fontSize = 18.sp.base, maxLines = 1)
            Text(Words.of(if (held) "let go to stop" else "hold"), color = if (held) p.accentInk else p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, maxLines = 1, textAlign = TextAlign.Center)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Flow(content: @Composable () -> Unit) =
    FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { content() }
