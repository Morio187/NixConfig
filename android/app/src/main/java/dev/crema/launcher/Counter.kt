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
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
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
private fun herePrefs(ctx: Context) = ctx.getSharedPreferences("crema-counter", Context.MODE_PRIVATE)

// the cup in hand, as CounterPlace.qml's cup
private data class Cup(val ware: String = "", val size: String = "", val shots: List<Double> = emptyList(), val decaf: Boolean = false, val liquid: String = "",
                       val fill: Double = 0.0, val syrup: String = "", val topping: String = "", val ice: Boolean = false, val tea: String = "",
                       val temp: Double = 0.0, val foam: Double = 0.0, val pastry: String = "", val milkIn: Double = 0.0) {
    fun json() = JSONObject().put("ware", ware).put("size", size).put("shots", JSONArray(shots)).put("decaf", decaf).put("liquid", liquid).put("fill", fill)
        .put("syrup", syrup).put("topping", topping).put("dust", if (topping.isEmpty()) 0 else 1).put("ice", ice).put("tea", tea).put("temp", temp).put("foam", foam).put("pastry", pastry)
}
private data class Milk(val milk: String = "", val amount: Double = 0.0, val temp: Double = 5.0, val foam: Double = 0.0)

private fun list(a: JSONArray?) = List(a?.length() ?: 0) { a!!.getString(it) }

@Composable
fun CounterPage(look: Look, p: Palette, close: () -> Unit) {
    val ctx = LocalContext.current; val scope = rememberCoroutineScope(); val feel = LocalHapticFeedback.current
    BackHandler(onBack = close)
    var v by remember { mutableStateOf<JSONObject?>(null) }
    var gone by remember { mutableStateOf(false) } // the café hasn't synced
    var pick by remember { mutableStateOf(-1) }
    var part by remember { mutableStateOf(0) }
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

    suspend fun read() {
        val doc = Sync.doc(ctx) ?: run { gone = true; return }
        val js = CatJs.open(ctx) ?: return
        val t = LocalDateTime.now()
        val s = js.call("counterView", doc, herePrefs(ctx).getString("here", "") ?: "", System.currentTimeMillis(), t.toLocalDate().toString(), t.hour)
        if (s == "null") { gone = true; return }
        val o = JSONObject(s); gone = false
        herePrefs(ctx).edit().putString("here", o.getJSONObject("here").toString()).apply()
        v = o
    }
    LaunchedEffect(Unit) { while (true) { read(); delay(1000) } }

    val view = v
    Box(Modifier.fillMaxSize().background(p.surface).testTag("counter")) {
        Column(Modifier.fillMaxSize().pageInsets().padding(horizontal = 16.dp)) {
            Text("The counter", color = p.ink, fontFamily = look.world.display, fontSize = 28.sp, modifier = Modifier.padding(start = 6.dp, top = 16.dp))
            if (view == null) {
                Text(if (gone) "The counter opens here once the laptop's café has synced." else "", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
                return@Column
            }
            Text("Level ${view.getInt("level")} · ${grouped(view.getLong("served"))} served · the café earns by itself on the laptop, here you serve by hand",
                color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(start = 6.dp, bottom = 8.dp))
            val line = view.getJSONArray("line").let { a -> List(a.length()) { a.getJSONObject(it) } }
            val up = line.firstOrNull { it.getInt("id") == pick } ?: line.firstOrNull()
            val wants = up?.getJSONArray("orders")?.let { a -> List(a.length()) { a.getJSONObject(it) } } ?: emptyList()
            val order = wants.getOrNull(min(part, max(0, wants.size - 1)))
            // the line: who waits, the one up filled
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(bottom = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (line.isEmpty()) Text("Nobody yet · the next customer in ${(view.getLong("arriveIn") + 999) / 1000} s", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(6.dp))
                for (c in line) {
                    val on = c === up; val n = c.getJSONArray("orders").length(); val vip = c.getString("vip")
                    Chip("${c.getString("who").replaceFirstChar { it.uppercase() }}${if (n > 1) " · $n" else ""}${if (vip.isNotEmpty()) " · ${vipName(vip)}" else ""}", on, look, p, "customer-${c.getInt("id")}") { pick = c.getInt("id"); part = 0 }
                }
            }
            // the ticket
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape((14 * look.world.round).dp)).background(p.raised).padding(12.dp).testTag("ticket")) {
                if (order == null) Text("Take a cup when someone comes in.", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp)
                else {
                    if (wants.size > 1) Row(Modifier.horizontalScroll(rememberScrollState()).padding(bottom = 6.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        wants.forEachIndexed { i, o -> Chip("${i + 1}. ${o.getString("name")}", i == part, look, p, "part-$i") { part = i } }
                    }
                    Text("${order.getString("cup").replaceFirstChar { it.uppercase() }} · ${order.getString("name")}", color = p.ink, fontFamily = look.world.display, fontSize = 18.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(orderText(order), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 3, overflow = TextOverflow.Ellipsis)
                }
            }
            Spacer(Modifier.size(10.dp))
            // the cup, the handle and the pitcher as they are now
            Row(Modifier.fillMaxWidth().weight(1f), verticalAlignment = Alignment.CenterVertically) {
                CupDrawing(cup, order?.takeIf { it.getString("liquid").isNotEmpty() }?.getDouble("fill"), p, Modifier.width(110.dp).fillMaxHeight().padding(vertical = 4.dp))
                Spacer(Modifier.size(12.dp))
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Status(if (cup.ware.isEmpty()) "No cup yet" else "${cupName(view, cup)} · ${cup.shots.size} shot${if (cup.shots.size == 1) "" else "s"}${if (cup.decaf) " decaf" else ""}" +
                        (if (cup.liquid.isNotEmpty()) " · ${cup.liquid}" else "") + (if (cup.ice) " · ice" else ""), look, p, "cup-state")
                    Status(if (grams <= 0) "Handle empty" else "Handle ${"%.1f".format(grams)} g" + (if (tamp >= 0) " · tamped ${(tamp * 100).toInt()}%" else "") +
                        (if (locked) " · locked in" else "") + (if (spent) " · spent" else ""), look, p, "handle-state")
                    Status(if (milk.amount <= 0.005) "Pitcher empty" else "Pitcher ${milkName(view, milk.milk)} · ${milk.temp.toInt()}° · foam ${(milk.foam * 100).toInt()}%", look, p, "pitcher-state")
                    if (gauge.floatValue >= 0) Meter(gauge.floatValue, view.getJSONArray("sweet").let { it.getDouble(0).toFloat()..it.getDouble(1).toFloat() }, p, "gauge")
                    if (bubble.floatValue <= 1.5f) Meter((bubble.floatValue + 1) / 2, 0.45f..0.55f, p, "bubble")
                    said?.let { Text(it, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, fontWeight = FontWeight.Medium, modifier = Modifier.testTag("said")) }
                }
            }
            // the stations
            val ok = cup.ware.isNotEmpty()
            Rows(look, p) {
                // shortcut: taking a new cup bins the one in hand; the laptop trays a group's finished cup first (CounterPlace take): add it if groups feel lost
                Line {
                    for ((w, sizes) in view.getJSONObject("wares").let { o -> o.keys().asSequence().map { it to list(o.getJSONArray(it)) }.toList() })
                        for (s in sizes) Chip(if (sizes.size > 1) "${view.getJSONObject("names").getJSONObject("ware").getString(w)} $s" else view.getJSONObject("names").getJSONObject("ware").getString(w),
                            cup.ware == w && cup.size == s, look, p, "take-$w-$s") { cup = Cup(ware = w, size = s); said = null }
                }
                Wrap {
                    Hold("Grind", look, p, "grind", on = !locked && grams < view.getDouble("basket") - 1e-6) {
                        val cap = if (view.getBoolean("doser")) min(view.getDouble("basket"), (floor(grams / view.getDouble("dose") + 1e-6) + 1) * view.getDouble("dose")) else view.getDouble("basket")
                        var last = withFrameNanos { it }
                        while (true) {
                            val now = withFrameNanos { it }
                            val g = min(cap, grams + view.getDouble("grind") * (now - last) / 1e9); last = now
                            if (g > grams) { val k = if (decafOn) "decaf" else "beans"; grounds = if (grams <= 0 || grounds.isEmpty() || grounds == k) k else "mixed"; grams = g; tamp = -1.0 }
                        }
                    }
                    Chip(if (decafOn) "Decaf on" else "Decaf off", decafOn, look, p, "decaf") { decafOn = !decafOn }
                    Hold("Tamp", look, p, "tamp", on = !locked && grams > 0 && tamp < 0, let = { tamp = max(0.0, 1.0 - abs(bubble.floatValue.toDouble())); bubble.floatValue = 2f }) {
                        val t0 = withFrameNanos { it }
                        while (true) { val t = (withFrameNanos { it } - t0) / 1e9 + 0.25; bubble.floatValue = (sin(t * 3.1) * 0.7 + sin(t * 7.3) * 0.3).toFloat() }
                    }
                    Chip("Lock in", locked, look, p, "lock", on = !locked && tamp >= 0 && grams >= view.getDouble("dose") / 2) { locked = true }
                    Hold("Pull", look, p, "pull", on = ok && locked && !spent && cup.shots.size < 3, let = {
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
                    Chip("Knock out", false, look, p, "knock", on = grams > 0) { grams = 0.0; grounds = ""; tamp = -1.0; locked = false; spent = false }
                }
                Wrap {
                    for (m in list(view.getJSONArray("milks"))) Chip(milkName(view, m), milk.milk == m && milk.amount > 0, look, p, "milk-$m", on = milk.amount < 1.2) {
                        val add = 1.2 - milk.amount // a carton into the pitcher, to its top (no pouring: one tap)
                        milk = Milk(if (milk.amount <= 0.005 || milk.milk == m) m else "mixed", 1.2, (milk.temp * milk.amount + 5 * add) / 1.2, milk.foam * milk.amount / 1.2)
                    }
                    for ((deep, label) in listOf(false to "Foam", true to "Heat")) Hold(label, look, p, if (deep) "heat" else "foam", on = milk.amount > 0.005) {
                        while (true) {
                            val js = CatJs.open(ctx) ?: return@Hold
                            val stop = if (view.getBoolean("frother") && order != null) order.getDouble("temp") else 0.0
                            val m = JSONObject(js.call("counterSteam", JSONObject().put("amount", milk.amount).put("temp", milk.temp).put("foam", milk.foam).toString(), deep, 0.1, stop))
                            milk = milk.copy(temp = m.getDouble("temp"), foam = m.getDouble("foam"))
                            delay(100)
                        }
                    }
                    Chip("Pitcher to the line", false, look, p, "pour-pitcher", on = ok && milk.amount > 0.005 && order != null && cup.fill < order.getDouble("fill")) {
                        val add = min(order!!.getDouble("fill") - cup.fill, milk.amount)
                        cup = cup.copy(liquid = if (cup.liquid.isEmpty() || cup.liquid == milk.milk) milk.milk else "mixed", fill = min(1.0, cup.fill + add),
                            temp = min(if (cup.ice) 6.0 else 100.0, (cup.temp * cup.milkIn + milk.temp * add) / (cup.milkIn + add)), foam = (cup.foam * cup.milkIn + milk.foam * add) / (cup.milkIn + add), milkIn = cup.milkIn + add)
                        milk = if (milk.amount - add <= 0.005) Milk() else milk.copy(amount = milk.amount - add)
                    }
                    Chip("Hot water to the line", false, look, p, "pour-water", on = ok && order != null && cup.fill < order.getDouble("fill")) {
                        cup = cup.copy(liquid = if (cup.liquid.isEmpty() || cup.liquid == "water") "water" else "mixed", fill = order!!.getDouble("fill"))
                    }
                    Chip("Ice", cup.ice, look, p, "ice", on = ok && !cup.ice) { cup = cup.copy(ice = true, fill = min(1.0, cup.fill + 0.2), temp = if (cup.milkIn > 0) min(cup.temp, 6.0) else cup.temp) }
                }
                Line {
                    for (t in list(view.getJSONArray("teas"))) Chip("$t tea", cup.tea == t, look, p, "tea-$t", on = ok) { cup = cup.copy(tea = t) }
                    for (s in list(view.getJSONArray("syrups"))) Chip(view.getJSONObject("names").getJSONObject("syrup").optString(s, s), cup.syrup == s, look, p, "syrup-$s", on = ok) { cup = cup.copy(syrup = s) }
                    for (t in list(view.getJSONArray("toppings"))) Chip(view.getJSONObject("names").getJSONObject("topping").optString(t, t), cup.topping == t, look, p, "topping-$t", on = ok) { cup = cup.copy(topping = t) }
                    for (k in list(view.getJSONArray("pastries"))) Chip(view.getJSONObject("names").getJSONObject("pastry").optString(k, k), cup.pastry == k, look, p, "pastry-$k", on = ok) { cup = cup.copy(pastry = if (cup.pastry == k) "" else k) }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Press("Bin", look, p, Modifier.weight(1f).testTag("bin"), fill = false, on = ok) { cup = Cup(); said = null }
                    Press("Serve", look, p, Modifier.weight(2f).testTag("serve"), on = ok && up != null && !busy) {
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
                                    r == null -> "That customer has gone."
                                    r.getDouble("beans") <= 0 && !r.optBoolean("tray") -> "Handed back: ${r.getInt("score")} of 100. Make it again."
                                    r.optBoolean("tray") -> "On the tray · ${r.getInt("left")} to go"
                                    else -> "${"★".repeat(r.getInt("stars"))} ${r.getInt("score")} of 100 · ${some(r.getDouble("beans").toLong(), "bean")}${if (r.optBoolean("rave")) " · a rave" else ""}"
                                }
                                if (r != null && (r.getDouble("beans") > 0 || r.optBoolean("tray"))) {
                                    Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); cup = Cup(); milk = Milk(); part = 0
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
}

private fun vipName(v: String) = when (v) { "critic" -> "critic"; "office" -> "office"; "star" -> "famous guest"; "catering" -> "catering"; else -> v }
private fun cupName(view: JSONObject, c: Cup): String {
    val w = view.getJSONObject("names").getJSONObject("ware").optString(c.ware, c.ware)
    return if (list(view.getJSONObject("wares").optJSONArray(c.ware)).size > 1) "${mapOf("S" to "small", "M" to "medium", "L" to "large")[c.size]} $w" else w
}
private fun milkName(view: JSONObject, m: String) = view.getJSONObject("names").getJSONObject("milk").optString(m, m)
private fun orderText(o: JSONObject) = listOfNotNull(
    "${o.getInt("shots")} shot${if (o.getInt("shots") == 1) "" else "s"}".takeIf { o.getInt("shots") > 0 } ?.let { if (o.getBoolean("decaf")) "$it decaf" else it },
    o.getString("milk").ifEmpty { null }, o.getString("heat").ifEmpty { null }, o.optString("tea").ifEmpty { null }?.let { "$it tea" },
    o.getString("syrup").ifEmpty { null }, o.getString("topping").ifEmpty { null }?.let { "$it on top" }, o.optString("note").ifEmpty { null },
    o.getString("pastry").ifEmpty { null }?.let { "with $it" }).joinToString(" · ")

@Composable
private fun Status(t: String, look: Look, p: Palette, tag: String) =
    Text(t, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.testTag(tag))

// a gauge: where the needle (or the bubble) is, the band to let go in
@Composable
private fun Meter(at: Float, band: ClosedFloatingPointRange<Float>, p: Palette, tag: String) =
    Canvas(Modifier.fillMaxWidth().height(18.dp).testTag(tag)) {
        val r = CornerRadius(size.height / 2)
        drawRoundRect(p.sunken, cornerRadius = r)
        drawRect(lerp(p.accent, p.surface, 0.45f), Offset(size.width * band.start, 0f), Size(size.width * (band.endInclusive - band.start), size.height))
        drawCircle(p.ink, size.height / 2.6f, Offset(size.width * at.coerceIn(0f, 1f), size.height / 2))
    }

// the cup from the side: its ware's outline, what is in it, the line the order wants
@Composable
private fun CupDrawing(c: Cup, line: Double?, p: Palette, modifier: Modifier) = Canvas(modifier.testTag("cup").semantics { contentDescription = if (c.ware.isEmpty()) "No cup" else "Cup ${(c.fill * 100).toInt()}% full" }) {
    if (c.ware.isEmpty()) return@Canvas
    val h = size.height * when (c.ware) { "demitasse" -> 0.45f; "cup" -> 0.6f; "mug" -> 0.8f; else -> when (c.size) { "S" -> 0.6f; "M" -> 0.78f; else -> 0.95f } }
    val w = size.width * if (c.ware == "demitasse") 0.6f else 0.85f
    val left = (size.width - w) / 2; val top = size.height - h
    val inside = (c.fill.coerceIn(0.0, 1.0) * h).toFloat()
    val coffee = Color(0xFF5A2E16); val milky = Color(0xFFE9D9BF)
    val shotsH = min(inside, (c.shots.size * 0.12f * h))
    drawRect(coffee, Offset(left, size.height - shotsH), Size(w, shotsH))
    if (inside > shotsH) drawRect(if (c.liquid == "water") Color(0xFF7A4A2A) else milky, Offset(left, size.height - inside), Size(w, inside - shotsH))
    if (c.foam > 0.05 && inside > 0) { val f = (c.foam * 0.25 * h).toFloat().coerceAtMost(inside); drawRect(Color(0xFFF8F1E4), Offset(left, size.height - inside), Size(w, f)) }
    if (c.ice) for (i in 0..2) drawRect(Color(0x99FFFFFF), Offset(left + w * (0.15f + 0.27f * i), size.height - inside + 6f), Size(w * 0.18f, w * 0.18f))
    drawRoundRect(p.ink, Offset(left, top), Size(w, h), CornerRadius(8f), style = Stroke(3f))
    if (line != null) { val y = size.height - (line * h).toFloat(); drawLine(p.accent, Offset(left - 6f, y), Offset(left + w + 6f, y), 3f) }
}

@Composable
private fun Chip(t: String, picked: Boolean, look: Look, p: Palette, tag: String, on: Boolean = true, tap: () -> Unit) =
    Box(Modifier.alpha(if (on || picked) 1f else 0.4f).heightIn(min = 44.dp).clip(CircleShape).background(if (picked) p.accent else p.raised)
        .clickable(enabled = on, role = Role.Button, onClick = tap).padding(horizontal = 14.dp).testTag(tag), contentAlignment = Alignment.Center) {
        Text(t, color = if (picked) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1)
    }

// a station held: `run` while the finger is down (cancelled on lift), `let` on lift
@Composable
private fun Hold(t: String, look: Look, p: Palette, tag: String, on: Boolean, let: () -> Unit = {}, run: suspend () -> Unit) {
    val scope = rememberCoroutineScope()
    var held by remember { mutableStateOf(false) }
    Box(Modifier.alpha(if (on) 1f else 0.4f).heightIn(min = 44.dp).clip(CircleShape).background(if (held) p.accent else p.raised).border(1.dp, p.accent, CircleShape)
        .semantics { role = Role.Button; stateDescription = if (held) "held" else "hold" }
        .pointerInput(on) {
            if (!on) return@pointerInput
            detectTapGestures(onPress = {
                held = true
                val job = scope.launch { run() }
                tryAwaitRelease()
                job.cancel(); held = false; let()
            })
        }.padding(horizontal = 14.dp).testTag(tag), contentAlignment = Alignment.Center) {
        Text("Hold · $t", color = if (held) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1)
    }
}

// the stations: the cups and the extras a row each, scrolling sideways; the hands' stations wrapped
@Composable
private fun Rows(look: Look, p: Palette, content: @Composable RowsScope.() -> Unit) =
    Column(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { RowsScope.content() }
private object RowsScope {
    @Composable
    fun Line(content: @Composable () -> Unit) =
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) { content() }
    // the hands' stations: all in sight, wrapped onto a second line rather than scrolled away
    @OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
    @Composable
    fun Wrap(content: @Composable () -> Unit) =
        androidx.compose.foundation.layout.FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { content() }
}
