package dev.crema.launcher

import android.content.Context
import android.os.SystemClock
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.text.BasicText
import androidx.compose.ui.text.TextStyle
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.DisposableEffect
import android.view.WindowManager
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import kotlinx.coroutines.flow.collectLatest
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDateTime
import kotlin.math.ceil
import kotlin.math.min

// The club's tins, as the laptop's TinsTab, TinReel, TinReveal and TinHaul (modules/club): bought with beans, opened one
// at a time with the strip that rolls, or several at once with the haul. The laptop's rules decide (tools/cat-bridge.js
// tinView, tinBuy, tinOpen), and what came of an order is saved (Sync.change) before anything is shown.
class TinCounter(private val ctx: Context, private val scope: CoroutineScope) {
    var stock by mutableStateOf<JSONObject?>(null); private set // tinView's; null too while the laptop's club can't be written to
    var asked by mutableStateOf(false); private set // whether stock is an answer yet
    var trade by mutableStateOf<JSONObject?>(null); private set // tradeView's: the spares, the sale, the roasts and the wishes
    var gear by mutableStateOf<JSONObject?>(null); private set // accView's: the accessories, owned and worn
    var sets by mutableStateOf<JSONObject?>(null); private set
    var post by mutableStateOf<JSONObject?>(null); private set
    var room by mutableStateOf<JSONObject?>(null); private set // roomView's: the line, the regulars, the furniture and the stars
    var looks by mutableStateOf<JSONObject?>(null); private set // lookView's: the café themes, owned and for sale
    var drawn by mutableStateOf<JSONObject?>(null) // what tinOpen or tinTrade gave, while it is shown
    var said by mutableStateOf<Pair<String, String>?>(null); private set // the last sale or roast, by its order's name
    var failed by mutableStateOf(false); private set
    private var busy = false // an order under way
    private var last = ""; private var lastAt = 0L // the last one's button, and when it was done
    // whether an order for this may start: the second tap of a double tap is not another, a quick tap on something else is
    fun free(button: String? = null) = !busy && (SystemClock.uptimeMillis() - lastAt > 400 || button != null && button != last)

    private fun now() = LocalDateTime.now()
    private suspend fun ask(vararg views: String): List<JSONObject?>? {
        val doc = Sync.doc(ctx) ?: return null
        val js = CatJs.awaitOpen(ctx) ?: return null
        val device = ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).getString("device", "phone")!!; val day = now().toLocalDate().toString()
        return try {
            views.map { v -> (if (v == "postView") js.call(v, doc) else js.call(v, doc, device, day)).let { if (it == "null") null else withContext(Dispatchers.Default) { JSONObject(it) } } }
        } catch (e: Exception) {
            currentCoroutineContext().ensureActive() // the club closed; else the sandbox went, and the tab asks again when it is back
            android.util.Log.w("crema-tins", views.joinToString(), e); null
        }
    }
    internal suspend fun readStock() { ask("tinView")?.let { stock = it[0]; asked = true } }
    private suspend fun readRest() { ask("tradeView", "accView", "setsView", "postView", "roomView", "lookView")?.let { trade = it[0]; gear = it[1]; sets = it[2]; post = it[3]; room = it[4]; looks = it[5] } }
    suspend fun read() = withContext(Dispatchers.Main.immediate) { readStock(); readRest() }
    fun order(fn: String, kind: String, n: Long, done: suspend () -> Unit) = order(fn, kind, n, kind, done)
    // button: named where one thing has two of them side by side (Buy and Open). Buy that turns into Wear is one button
    fun order(fn: String, kind: String, n: Long, button: String, done: suspend () -> Unit) = order(fn, kind, n, button, -1, done)
    // a sale: beans, what its button said it pays; refused if it would pay otherwise (cat-bridge.js sold)
    fun sell(fn: String, kind: String, n: Long, beans: Long, done: suspend () -> Unit) = order(fn, kind, n, kind, beans, done)
    private fun order(fn: String, kind: String, n: Long, button: String, beans: Long, done: suspend () -> Unit) {
        val turn = stock?.getLong("turn") ?: return
        if (!free(button)) return
        busy = true; said = null
        val sale = fn == "tinSell" || fn == "tinRoast" || fn == "tinSellShiny"
        scope.launch(Dispatchers.Main.immediate) { // a test's own dispatcher comes back on a worker, and a redraw asked for there can get lost
            var got: JSONObject? = null
            try {
                val t = now()
                got = try {
                    CatJs.open(ctx)?.let { js -> Sync.change(ctx) { doc, device ->
                        val s = js.call(fn, doc, kind, n, turn, device, System.currentTimeMillis(), t.toLocalDate().toString(), t.hour, Sky.kind ?: "", beans)
                        if (s == "null") null else JSONObject(s)
                    } }
                } catch (e: Exception) {
                    ensureActive() // the club closed; else it was the sandbox that went
                    android.util.Log.w("crema-tins", fn, e)
                    null
                }
                failed = got == null
                val told = if (got != null && sale) fn to Words.of(ctx, if (fn == "tinRoast") "Roasted %1\$s× for %2\$s" else if (fn == "tinSellShiny") "Sold %1\$s shiny for %2\$s" else "Sold %1\$s for %2\$s")
                    .format(grouped(got.getLong("n")), some(got.getLong("beans"), "bean", "beans", ctx)) else null
                if (got != null && fn == "fishReel") said = fn to if (got.getBoolean("tin")) Words.of(ctx, "A café tin, on the line") else some(got.getLong("beans"), "bean", "beans", ctx)
                if (fn == "tinOpen" || fn == "tinTrade") drawn = got // null closes the last one, so the note under it is seen
                readStock()
                // a sale or roast: its buttons stay shut, and it is told, once the cards show what is left; none is pressed on old counts
                if (sale) { readRest(); if (got != null) done(); said = told }
            } finally { busy = false; last = button; lastAt = SystemClock.uptimeMillis() }
            if (sale) return@launch
            readRest() // the other tabs, last: reading the whole club is slow, and Open right after Buy must not wait for it
            if (got != null) done()
        }
    }
    // Open all, past the 2000 one order draws (cat-bridge.js tinAllStart/Step/End): the walk a slice of 40 ms per call,
    // so the bar moves and the cat's own calls get between; written once at the end, on top of the doc as it is then.
    // The page left or the app gone midway: nothing written, every tin still there.
    var opening by mutableStateOf<Triple<String, Long, Long>?>(null); private set // kind, tins walked, of how many
    fun openAll(kind: String, n: Long, button: String, done: suspend () -> Unit) {
        val turn = stock?.getLong("turn") ?: return
        if (!free(button)) return
        busy = true; said = null
        scope.launch(Dispatchers.Main.immediate) {
            var got: JSONObject? = null
            try {
                got = try {
                    var want = n; var end: JSONObject? = null
                    while (want >= 1) {
                        val js = CatJs.open(ctx) ?: break
                        val doc = Sync.doc(ctx) ?: break
                        val device = ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).getString("device", "phone")!!
                        val start = js.call("tinAllStart", doc, kind, want, turn, device, now().toLocalDate().toString(), Sky.kind ?: "")
                        if (start == "null") break
                        val all = JSONObject(start).getLong("n"); opening = Triple(kind, 0L, all)
                        do { val s = JSONObject(js.call("tinAllStep", 40)); opening = Triple(kind, s.getLong("done"), all) } while (s.getLong("done") < all)
                        var redo = -1L
                        end = Sync.change(ctx) { d, dev ->
                            val t = now()
                            val o = JSONObject(js.call("tinAllEnd", d, kind, dev, System.currentTimeMillis(), t.toLocalDate().toString(), t.hour))
                            if (o.has("redo")) { redo = o.getLong("redo"); null } else o // the laptop changed the tins or the collection: walk again
                        }
                        if (redo < 0) break
                        want = minOf(want, redo)
                    }
                    end
                } catch (e: Exception) {
                    ensureActive()
                    android.util.Log.w("crema-tins", "tinAll", e)
                    null
                }
                failed = got == null
                drawn = got
                readStock()
            } finally { opening = null; busy = false; last = button; lastAt = SystemClock.uptimeMillis() }
            readRest()
            if (got != null) done()
        }
    }
}

// ---- the tab ----
@Composable
@OptIn(ExperimentalLayoutApi::class)
fun TinsTab(look: Look, p: Palette, c: TinCounter, view: ClubView, r: Dp, done: suspend () -> Unit) {
    LaunchedEffect(view, CatJs.lost.intValue) { c.read() }
    val s = c.stock
    if (s == null) {
        if (c.asked) Text(Words.of("The tins come here once the laptop has synced again."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
        return
    }
    val beans = s.getLong("beans")
    val tins = remember(s) { s.getJSONArray("tins").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    LazyColumn(Modifier.fillMaxSize().imePadding().testTag("club-tins"), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            FlowRow(Modifier.padding(horizontal = 6.dp), itemVerticalAlignment = Alignment.Bottom) { // the unit goes under a long total, never splits
                Text(grouped(beans), color = p.ink, fontFamily = look.world.display, fontSize = 28.sp.base, modifier = Modifier.testTag("tins-beans"))
                Text(" " + Words.of("beans"), softWrap = false, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(bottom = 4.dp))
            }
        }
        if (c.failed) item {
            Text(Words.of("That didn't go through, and nothing was spent. Try again in a moment."), color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp,
                modifier = Modifier.padding(horizontal = 6.dp).semantics { liveRegion = LiveRegionMode.Polite })
        }
        items(tins, key = { it.getString("id") }) { t -> TinCard(look, p, c, t, beans, s.getInt("most"), r, done) }
        c.trade?.let { t ->
            item(key = "trade") { TradeAll(look, p, c, t, r, done) }
            val tiers = t.getJSONArray("tiers")
            items(tiers.length(), key = { "trade-" + tiers.getJSONObject(it).getString("id") }) { TradeTier(look, p, c, tiers.getJSONObject(it), t.getInt("need"), r, done) }
        }
        item(key = "diary") { TinDiary(look, p, s.getJSONArray("diary"), r) }
    }
}

// Tins opened in each of the last twelve months, as the laptop's Diary.qml.
@Composable
private fun TinDiary(look: Look, p: Palette, months: org.json.JSONArray, r: Dp) {
    val rows = List(months.length()) { months.getJSONObject(it).run { java.time.Month.of(getInt("m")) to getInt("n") } }
    val most = rows.maxOf { it.second }.coerceAtLeast(1)
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(16.dp).testTag("tin-diary"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(Words.of("Tin diary"), color = p.ink, fontFamily = look.world.ui, fontWeight = FontWeight.Medium, fontSize = 16.sp)
        Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.Bottom) {
            rows.forEachIndexed { i, (month, n) ->
                val name = month.getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.getDefault())
                Column(Modifier.weight(1f).clearAndSetSemantics { contentDescription = "$name: $n" }, horizontalAlignment = Alignment.CenterHorizontally) {
                    if (n > 0) Text(grouped(n.toLong()), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 10.sp, maxLines = 1, softWrap = false)
                    Box(Modifier.padding(vertical = 4.dp).fillMaxWidth().height(if (n > 0) (4 + 52f * n / most).dp else 2.dp).clip(RoundedCornerShape(2.dp))
                        .background(if (n == 0) p.sunken else if (i == rows.lastIndex) p.accent else p.accent.copy(alpha = 0.5f)))
                    Text(name.take(1), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 10.sp, maxLines = 1)
                }
            }
        }
    }
}

@Composable
private fun TinCard(look: Look, p: Palette, c: TinCounter, t: JSONObject, beans: Long, most: Int, r: Dp, done: suspend () -> Unit) {
    val ctx = LocalContext.current
    val feel = LocalHapticFeedback.current
    val id = t.getString("id"); val have = t.getLong("n"); val price = t.getInt("price") // Long: past 2,147,483,647
    val afford = if (price > 0) beans / price else 0L
    var several by remember { mutableStateOf(false) }
    var typed by remember { mutableStateOf("1") } // as typed: empty or 0 opens and buys nothing, and above a limit shows it, never another amount
    val top = maxOf(have, afford, 1L)
    val going = c.opening?.takeIf { it.first == id } // this tin's Open all, under way
    val n = if (several) amountOf(typed) else 1L
    val area = remember { Lift() }
    fun order(fn: String) { if (c.free("$fn $id")) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.order(fn, id, n, "$fn $id", done) } }
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(16.dp).testTag("tin-$id"), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            TinPicture(id, Modifier.size(52.dp, 61.dp))
            Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
                Text(Words.of(t.getString("name")), color = p.ink, fontFamily = look.world.ui, fontWeight = FontWeight.Medium, fontSize = 16.sp)
                Text(Words.of(t.getString("sub")), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                Text(Words.of("%1\$s of %2\$s skins").format(grouped(t.getLong("mine")), grouped(t.getLong("total"))), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp)
            }
            // a count of billions shrinks rather than squeeze the tin's name to a letter a line
            BasicText("×${grouped(have)}", Modifier.widthIn(max = 132.dp).testTag("have-$id"), TextStyle(if (have > 0) p.ink else p.inkFaint, fontFamily = look.world.display),
                maxLines = 1, softWrap = false, autoSize = TextAutoSize.StepBased(minFontSize = 7.sp.base, maxFontSize = 22.sp.base)) // 7: thirteen digits fit at font 2.0
        }
        if (going != null) Column(Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }.testTag("opening-$id"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Box(Modifier.fillMaxWidth().height(4.dp).clip(CircleShape).background(p.sunken)) {
                Box(Modifier.fillMaxWidth(going.second.toFloat() / maxOf(1L, going.third)).fillMaxHeight().clip(CircleShape).background(p.accent))
            }
            Text(Words.of("Opening %1\$s of %2\$s tins").format(grouped(going.second), grouped(going.third)), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
        }
        // the field down to the buttons, all shown over the number pad (AmountField); the tin's name may go
        Column(Modifier.lift(area), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (several) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Step("−", Words.of("One fewer"), look, p, n > 1) { typed = "${minOf(n - 1, top)}" }
                AmountField(typed, { typed = it }, Words.of("How many tins"), look, p, area, Modifier.padding(horizontal = 8.dp).testTag("amount-$id"))
                Step("+", Words.of("One more"), look, p, n < top) { typed = "${n + 1}" }
            }
            val over = listOfNotNull(Words.of("At most %1\$s to open").format(grouped(have)).takeIf { n > have }, Words.of("At most %1\$s to buy").format(grouped(afford)).takeIf { price > 0 && n > afford })
            if (over.isNotEmpty()) Text(over.joinToString(" · "), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }.testTag("most-$id"))
            // the quick picks on their own row: beside a ten-digit amount they were cut off at the card's edge
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                val quick = listOf("10" to 10L, Words.of("Open all") to have, Words.of("Buy most") to afford)
                quick.filterIndexed { i, q -> if (i == 0) top >= 10 else q.second > 1 }.forEach { (label, m) ->
                    Box(Modifier.heightIn(min = 48.dp).clip(CircleShape).clickable(role = Role.Button) { typed = "$m" }, contentAlignment = Alignment.Center) {
                        Text(label, color = if (n == m) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 1,
                            modifier = Modifier.clip(CircleShape).background(if (n == m) p.accent else p.sunken).padding(horizontal = 14.dp, vertical = 8.dp))
                    }
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            // a big count is in the amount above: the buttons leave it out, and the price may take a second line, never cut
            val lines = if (n >= 100_000) 2 else 1
            val many = n > 1 && lines == 1
            Press(if (going != null) "${going.second * 100 / maxOf(1L, going.third)} %" else if (many) Words.of("Open %1\$s").format(grouped(n)) else Words.of("Open"), look, p, Modifier.weight(1f).testTag("open-$id"), on = going == null && n in 1..have, lines = lines) {
                if (n > most) { if (c.free("tinOpen $id")) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.openAll(id, n, "tinOpen $id", done) } } else order("tinOpen")
            }
            val cost = grouped(times(price.toLong(), n))
            if (price > 0) Press((if (many) Words.of("Buy %1\$s · %2\$s").format(grouped(n), cost) else Words.of("Buy · %1\$s").format(cost)), look, p, Modifier.weight(1.3f).testTag("buy-$id"), fill = false, on = going == null && n in 1..afford, lines = lines) { order("tinBuy") }
            if (top > 1) Box(Modifier.size(48.dp).clip(CircleShape).background(if (several) p.sunken else Color.Transparent).border(1.dp, p.inkFaint, CircleShape)
                .clickable(role = Role.Button) { several = !several }.semantics { contentDescription = Words.of(ctx, if (several) "One at a time" else "Several at once") }.testTag("more-$id"), contentAlignment = Alignment.Center) {
                Text("×n", color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp)
            }
        }
        }
    }
}

@Composable
internal fun Step(sign: String, says: String, look: Look, p: Palette, on: Boolean, tap: () -> Unit) =
    Box(Modifier.alpha(if (on) 1f else 0.4f).size(48.dp).clip(CircleShape).background(p.sunken).clickable(enabled = on, role = Role.Button, onClick = tap).semantics { contentDescription = says }, contentAlignment = Alignment.Center) {
        Text(sign, color = p.ink, fontFamily = look.world.ui, fontSize = 20.sp)
    }

@Composable
internal fun Press(text: String, look: Look, p: Palette, modifier: Modifier = Modifier, fill: Boolean = true, on: Boolean = true, lines: Int = 1, tap: () -> Unit) =
    Box(modifier.alpha(if (on) 1f else 0.4f).heightIn(min = 48.dp).clip(CircleShape).then(if (fill) Modifier.background(p.accent) else Modifier.border(1.dp, p.inkFaint, CircleShape))
        .clickable(enabled = on, role = Role.Button, onClick = tap).padding(horizontal = 14.dp), contentAlignment = Alignment.Center) {
        // a button's word is never split: no hyphen inside a button, German's included (its row wraps instead)
        Text(text, color = if (fill) p.accentInk else p.ink, fontFamily = look.world.ui, fontWeight = FontWeight.Medium, fontSize = 14.sp, maxLines = lines, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center,
            style = androidx.compose.material3.LocalTextStyle.current.copy(hyphens = androidx.compose.ui.text.style.Hyphens.None))
    }

// ---- an amount typed on the number pad: tins to buy or open, spares to sell ----
// digits only (a paste keeps just its digits), no leading zeros, ten at most: 9,999,999,999 tops, far inside a Long
internal fun digits(s: String) = s.filter { it in '0'..'9' }.let { d -> d.trimStart('0').ifEmpty { d.take(1) }.take(10) }
internal fun amountOf(s: String) = s.toLongOrNull() ?: 0L // empty: 0, never 1
// a price times an amount; Long.MAX_VALUE where that would overflow
internal fun times(price: Long, n: Long) = if (n > 0 && price > Long.MAX_VALUE / n) Long.MAX_VALUE else price * n
// what the first n of a sale bring: steps as tradeView gives them, [copies, beans each] the commonest tier first
internal fun beansFor(steps: List<Pair<Long, Long>>, n: Long): Long {
    var left = n; var beans = 0L
    for ((k, each) in steps) { val x = minOf(k, left); left -= x; val b = times(each, x); beans = if (beans > Long.MAX_VALUE - b) Long.MAX_VALUE else beans + b }
    return beans
}

private var padFocus = 0; private var padWas = 0 // AmountFields with the focus (one, but a move between two overlaps), and home's own mode

// what must show over the number pad with an amount field (Modifier.lift on it). Its height is kept as state: at font
// 2.0 the area grew by 143 px a few frames after it was brought into view (545 to 688), so the buttons, the last of
// it, went back under the keys; asked again on every change of its height as well as of the keyboard's
class Lift {
    val ask = BringIntoViewRequester()
    var tall by mutableIntStateOf(0)
}
fun Modifier.lift(l: Lift) = bringIntoViewRequester(l.ask).onSizeChanged { l.tall = it.height }

// the one field for every amount (TinCard, SellSome): the number pad, whose Done only puts it away. area: what must
// show above the keyboard with it, its buttons too
@Composable
internal fun AmountField(text: String, set: (String) -> Unit, says: String, look: Look, p: Palette, area: Lift, modifier: Modifier = Modifier) {
    val focus = LocalFocusManager.current
    var on by remember { mutableStateOf(false) }
    val ime = WindowInsets.ime; val d = LocalDensity.current
    // home pans its window for a keyboard (adjustPan); here the list makes room for it itself (imePadding), and both at
    // once lifted the window and cut the list short above the keys, the button under the field outside it. So while a
    // field here has the focus the window only resizes, which edge to edge leaves to the insets
    val win = (LocalContext.current as? android.app.Activity)?.window
    DisposableEffect(on, win) {
        if (!on || win == null) return@DisposableEffect onDispose {}
        if (padFocus++ == 0) { padWas = win.attributes.softInputMode
            win.setSoftInputMode(padWas and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST.inv() or WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE) }
        onDispose { if (--padFocus == 0) win.setSoftInputMode(padWas) }
    }
    // the field down to its buttons above the keys: asked again, a frame on (once the list has laid out its shrunk window),
    // each time the keyboard's height or the area's own (Lift) changes while the field has the focus, at most 120 times a focus. No clock, so a
    // test's clock can't run it out; nothing waits while the keyboard stands still. (Waiting for imeAnimationTarget to be
    // reached never fired: the area was never asked for, and at font 2.0 the buttons stayed under the keys)
    LaunchedEffect(on) {
        if (!on) return@LaunchedEffect
        var left = 120
        snapshotFlow { ime.getBottom(d) to area.tall }.collectLatest { (keys, _) -> if (keys > 0 && left-- > 0) { withFrameNanos {}; area.ask.bringIntoView() } }
    }
    BasicTextField(text, { set(digits(it)) }, modifier.widthIn(min = 72.dp, max = 180.dp).clip(CircleShape).background(p.sunken).onFocusChanged { on = it.isFocused }.semantics { contentDescription = says },
        textStyle = TextStyle(p.ink, 20.sp.base, fontFamily = look.world.display, textAlign = TextAlign.Center), singleLine = true, cursorBrush = SolidColor(p.ink),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done), keyboardActions = KeyboardActions(onDone = { focus.clearFocus() })) { inner ->
        Box(Modifier.heightIn(min = 48.dp).padding(horizontal = 12.dp), contentAlignment = Alignment.Center) { inner() }
    }
}

// ---- what a tin gave, over the club ----
private val outQuint = CubicBezierEasing(0.22f, 1f, 0.36f, 1f)
private fun outBack(over: Float) = Easing { t -> val x = t - 1; x * x * ((over + 1) * x + over) + 1 }

@Composable
fun TinShow(look: Look, p: Palette, c: TinCounter, r: Dp, equip: (String) -> Unit, done: suspend () -> Unit) {
    var more by remember { mutableStateOf(false) } // another of the same tin: it is already on the counter
    AnimatedContent(c.drawn, Modifier.fillMaxSize(), transitionSpec = { fadeIn(tween(200)) togetherWith fadeOut(tween(120)) }, label = "tin") { got ->
        // a tap on one that is fading out is not for the next
        fun shut() { if (c.drawn === got) { more = false; c.drawn = null } }
        if (got != null) Box(Modifier.fillMaxSize().background(p.surface.copy(alpha = 0.94f)), contentAlignment = Alignment.Center) {
            BackHandler { shut() }
            if (got.has("haul")) Haul(look, p, got, r) { shut() }
            else Reveal(look, p, c, got, r, more, wear = { equip(got.getJSONObject("one").getString("id")); shut() }, shut = { shut() }) {
                if (c.drawn === got) { more = true; c.order("tinOpen", got.getString("kind"), 1, "tinOpen ${got.getString("kind")}", done) }
            }
        }
    }
}

// the whole screen behind the card: a tap there skips or closes
@Composable
internal fun Behind(says: String, tag: String, tap: () -> Unit) =
    Box(Modifier.fillMaxSize().clickable(remember { MutableInteractionSource() }, indication = null, onClickLabel = says, onClick = tap).testTag(tag))

private fun levelLine(got: JSONObject, ctx: Context): String? = got.optJSONObject("up")?.let { u ->
    val tins = u.getInt("tins")
    Words.of(ctx, if (tins == 1) "Level %1\$d · %2\$s beans and a café tin on the house" else if (tins > 1) "Level %1\$d · %2\$s beans and %3\$d café tins on the house" else "Level %1\$d · %2\$s beans on the house")
        .format(u.getInt("level"), grouped(u.getLong("beans")), tins)
}

@Composable
private fun BoxScope.Reveal(look: Look, p: Palette, c: TinCounter, got: JSONObject, r: Dp, more: Boolean, wear: () -> Unit, shut: () -> Unit, again: () -> Unit) {
    val ctx = LocalContext.current
    val feel = LocalHapticFeedback.current
    val one = remember(got) { got.getJSONObject("one") }
    val still = LocalContext.current.let { remember { Calm.still(it) } } // the phone's "remove animations": the card at once
    val roll = remember { Animatable(0f) }
    val rank = one.getInt("rank"); val trade = got.optBoolean("trade"); val pop = popAt(rank) // a trade has no tin
    val clock = remember { Animatable(if (trade) pop + POP_LEFT else if (more) pop - 330 else 0f) }
    var skip by remember { mutableStateOf(false) }
    var shown by remember { mutableStateOf(still) }
    LaunchedEffect(skip) {
        if (shown) return@LaunchedEffect
        if (skip) { clock.snapTo(pop + POP_LEFT); roll.snapTo(1f) }
        else {
            if (!trade) {
                clock.animateTo(pop, tween((pop - clock.value).toInt(), easing = LinearEasing))
                launch { clock.animateTo(pop + POP_LEFT, tween(POP_LEFT.toInt(), easing = LinearEasing)) }
            }
            roll.animateTo(1f, tween(5000, easing = outQuint))
        }
        Haptics.play(feel, HapticFeedbackType.Confirm, "tin-lands")
        delay(400)
        shown = true
    }
    if (!shown) {
        // the reel rises out of the tin's mouth
        Box(Modifier.offset(y = if (trade) 0.dp else (-122).dp).graphicsLayer {
            val up = ((clock.value - pop - 90) / 300).coerceIn(0f, 1f); val e = 1 - (1 - up) * (1 - up)
            alpha = min(1f, up * 3); scaleX = 0.55f + 0.45f * e; scaleY = scaleX; translationY = 90.dp.toPx() * (1 - up) * (1 - up)
        }) { Reel(p, one, r) { roll.value } }
        if (!trade) TinPop(got.optString("pool").takeIf { it.startsWith("wx-") } ?: got.getString("kind"), rank, Modifier.offset(y = 26.dp).size(132.dp, 154.dp)) { clock.value }
        Behind(Words.of("Skip"), "tin-reel") { if (c.free()) skip = true }
        return
    }
    Behind(Words.of("Close"), "tin-behind", shut)
    val tier = remember(one) { hex(one.getString("c")) }
    ShowCard(p, tier, r, 360.dp, "tin-card", still, 0.86f, outBack(if (rank >= 3) 2.4f else 1.2f)) { rise ->
        val beans = one.getInt("beans"); val shiny = one.getBoolean("shiny"); val left = got.getInt("left")
        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.fillMaxWidth().height(200.dp), contentAlignment = Alignment.Center) {
                TierBurst(one.getString("t"), tier, rank, p.raised, still, Modifier.matchParentSize())
                SkinPreview(one.getString("id"), shiny, p["shadow"], Modifier.width(150.dp).aspectRatio(30f / 16f).graphicsLayer { translationY = (1 - rise()) * -40.dp.toPx() })
                // the tier's seal, struck on
                Drawn("seal-" + one.getString("t"), Modifier.align(Alignment.BottomCenter).size(64.dp).graphicsLayer { val e = rise(); scaleX = 1 + (1 - e) * 0.8f; scaleY = scaleX; alpha = e.coerceIn(0f, 1f) })
            }
            Text(if (shiny) Words.of("Shiny %1\$s").format(one.getString("tier")) else one.getString("tier"), color = tier, fontFamily = look.world.ui, fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.padding(top = 10.dp).testTag("tin-tier"))
            Text(one.getString("name"), color = p.ink, fontFamily = look.world.display, fontSize = 24.sp.base, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp))
            Text((if (one.getBoolean("isNew")) Words.of("New for the collection") else Words.of("Again · +%1\$s beans").format(grouped(beans.toLong()))) + " · +${grouped(one.getLong("xp"))} XP" + one.getString("why"),
                color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 6.dp))
            Text(one.getString("odds"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp))
            levelLine(got, ctx)?.let { Text(it, color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 10.dp)) }
            Row(Modifier.fillMaxWidth().padding(top = 18.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Press(Words.of("Wear it"), look, p, Modifier.weight(1f).testTag("tin-wear"), fill = false, tap = wear)
                if (left > 0) Press(Words.of("Open another · %1\$s").format(grouped(left.toLong())), look, p, Modifier.weight(1.6f).testTag("tin-again"), tap = again)
                else Press(Words.of("Done"), look, p, Modifier.weight(1.6f).testTag("tin-done"), tap = shut)
            }
        }
    }
}

// the raised card in its tier's colour, growing in; `rise` runs 0 to 1 with it
@Composable
internal fun BoxScope.ShowCard(p: Palette, tier: Color, r: Dp, width: Dp, tag: String, still: Boolean, from: Float, ease: Easing, body: @Composable (rise: () -> Float) -> Unit) {
    val grow = remember { Animatable(if (still) 1f else 0f) }
    LaunchedEffect(Unit) { grow.animateTo(1f, tween(280, easing = ease)) }
    Box(Modifier.align(Alignment.Center).safeDrawingPadding().padding(24.dp).widthIn(max = width).fillMaxWidth()
        .graphicsLayer { val s = from + (1 - from) * grow.value; scaleX = s; scaleY = s }
        .clip(RoundedCornerShape(r * 2)).background(p.raised).border(2.dp, tier, RoundedCornerShape(r * 2))
        .pointerInput(Unit) { detectTapGestures {} } // a tap on the card is not one behind it
        .semantics { liveRegion = LiveRegionMode.Polite }.testTag(tag)) { body { grow.value } }
}

// the strip that rolls and stops at the skin drawn. Only the cards in view are there, and all share one rig at rest
@Composable
private fun Reel(p: Palette, one: JSONObject, r: Dp, at: () -> Float) {
    val night = androidx.compose.foundation.isSystemInDarkTheme() // its cards in the app's night (espresso) colours
    val ctx = LocalContext.current; val scope = rememberCoroutineScope()
    val rig = remember { CatRig(scope).also { it.init(ctx.getSharedPreferences("crema-cat", Context.MODE_PRIVATE).getString("rest", null) ?: CatDefault.rest(ctx)) } }
    val cards = remember(one) { one.getJSONArray("reel").let { a: JSONArray -> List(a.length()) { a.getJSONObject(it) } } }
    val off = remember(one) { (Math.random() - 0.5).toFloat() * 0.7f } // where on the card it stops
    val brass = p.c["brass"] ?: p.accent
    BoxWithConstraints(Modifier.widthIn(max = 560.dp).fillMaxWidth().height(116.dp)) {
        val d = LocalDensity.current
        val step = with(d) { 82.dp.toPx() }; val card = with(d) { 76.dp.toPx() }; val wide = with(d) { maxWidth.toPx() }
        val end = one.getInt("win") * step + card / 2 - wide / 2 + off * card
        val first by remember(end) { derivedStateOf { (at() * end / step).toInt().coerceAtLeast(0) } }
        val done by remember { derivedStateOf { at() >= 1f } }
        Box(Modifier.align(Alignment.Center).fillMaxWidth().height(96.dp).clipToBounds()) {
            for (i in first..min(first + ceil(wide / step).toInt(), cards.size - 1)) key(i) {
                val tier = remember { hex(cards[i].getString("c")) }
                val lk = remember { cards[i].getJSONObject("look") }
                Box(Modifier.graphicsLayer { translationX = i * step - at() * end; alpha = if (done && i != one.getInt("win")) 0.4f else 1f }.size(76.dp, 96.dp).clip(RoundedCornerShape(r))
                    .background(tier.copy(alpha = 0.12f).compositeOver(p.raised)).border(if (done && i == one.getInt("win")) 2.dp else 1.dp, if (done && i == one.getInt("win")) tier else p.inkFaint, RoundedCornerShape(r)), contentAlignment = Alignment.BottomCenter) {
                    Canvas(Modifier.offset(y = (-22).dp).size(63.dp, 33.6.dp)) {
                        val k = size.width / 30f
                        scale(k, k, pivot = Offset.Zero) { try { drawCat(rig.still(lk), lk, p["shadow"], 0f, night) } catch (e: Exception) { android.util.Log.e("crema-tins", "reel", e) } }
                    }
                    Box(Modifier.offset(y = (-6).dp).size(64.dp, 4.dp).clip(CircleShape).background(tier))
                    Drawn("seal-" + cards[i].getString("t"), Modifier.align(Alignment.TopStart).padding(5.dp).size(20.dp))
                }
            }
        }
        Box(Modifier.align(Alignment.CenterStart).width(48.dp).fillMaxHeight().background(Brush.horizontalGradient(listOf(p.surface, p.surface.copy(alpha = 0f)))))
        Box(Modifier.align(Alignment.CenterEnd).width(48.dp).fillMaxHeight().background(Brush.horizontalGradient(listOf(p.surface.copy(alpha = 0f), p.surface))))
        Canvas(Modifier.fillMaxSize()) { // the marker, a notch at each end
            val x = size.width / 2; val q = 10.dp.toPx(); val y = 5.dp.toPx()
            drawRect(brass, Offset(x - 1.dp.toPx(), y), Size(2.dp.toPx(), size.height - 2 * y))
            for (cy in listOf(y, size.height - y)) rotate(45f, pivot = Offset(x, cy)) { drawRect(brass, Offset(x - q / 2, cy - q / 2), Size(q, q)) }
        }
    }
}

@Composable
private fun Haul(look: Look, p: Palette, got: JSONObject, r: Dp, shut: () -> Unit) {
    val ctx = LocalContext.current
    val h = remember(got) { got.getJSONObject("haul") }
    val rows = remember(h) { h.getJSONArray("rows").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    val best = remember(rows) { hex(rows.maxBy { it.getInt("rank") }.getString("c")) }
    val still = LocalContext.current.let { remember { Calm.still(it) } }
    Behind(Words.of("Close"), "tin-behind", shut)
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val tall = maxHeight * 0.55f
        ShowCard(p, best, r, 560.dp, "tin-haul", still, 0.92f, outBack(1.2f)) {
            Column(Modifier.padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(if (h.optBoolean("trade")) some(h.getLong("n"), "trade", "trades", ctx) else some(h.getLong("n"), "tin", "tins", ctx), color = p.ink, fontFamily = look.world.display, fontSize = 24.sp.base)
                Text(listOfNotNull(Words.of("%1\$s new").format(grouped(h.getLong("fresh"))), Words.of("%1\$s shiny").format(grouped(h.getLong("shiny"))).takeIf { h.getLong("shiny") > 0 },
                    Words.of("+%1\$s beans").format(grouped(h.getLong("beans"))).takeIf { h.getLong("beans") > 0 }, "+${grouped(h.getLong("xp"))} XP").joinToString(" · "),
                    color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp))
                levelLine(got, ctx)?.let { Text(it, color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp)) }
                LazyVerticalGrid(GridCells.Adaptive(92.dp), Modifier.padding(vertical = 14.dp).fillMaxWidth().heightIn(max = tall).testTag("haul-grid"),
                    horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(rows, key = { it.getString("id") + it.getBoolean("shiny") }) { x ->
                        val tier = hex(x.getString("c")); val shape = RoundedCornerShape(r); val fresh = x.getBoolean("isNew"); val shiny = x.getBoolean("shiny"); val beans = x.getLong("beans")
                        Box(Modifier.height(108.dp).clip(shape).background(tier.copy(alpha = 0.08f + 0.04f * x.getInt("rank"))).border(2.dp, tier, shape)) {
                            Column(Modifier.fillMaxSize().padding(8.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Bottom) {
                                SkinPreview(x.getString("id"), shiny, p["shadow"], Modifier.width(60.dp).aspectRatio(30f / 16f))
                                Text(x.getString("name"), color = p.ink, fontFamily = look.world.ui, fontWeight = FontWeight.Medium, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 6.dp))
                                Text(listOfNotNull(Words.of("Shiny").takeIf { shiny }, Words.of("New").takeIf { fresh }, "+${grouped(beans)}".takeIf { beans > 0 }).joinToString(" · "),
                                    color = if (fresh) tier else p.inkSoft, fontFamily = look.world.ui, fontSize = 11.sp, lineHeight = 13.sp, maxLines = 2, textAlign = TextAlign.Center) // a big Open's +160,500 on a line of its own, not cut
                            }
                            Drawn("seal-" + x.getString("t"), Modifier.padding(5.dp).size(20.dp))
                            if (x.getLong("n") > 1) Text("×${grouped(x.getLong("n"))}", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 11.sp, modifier = Modifier.align(Alignment.TopEnd).padding(horizontal = 8.dp, vertical = 5.dp))
                        }
                    }
                }
                Press(Words.of("Done"), look, p, Modifier.fillMaxWidth().testTag("tin-done"), tap = shut)
            }
        }
    }
}
