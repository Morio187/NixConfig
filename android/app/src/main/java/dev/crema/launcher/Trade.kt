package dev.crema.launcher

import androidx.compose.ui.platform.LocalDensity
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import org.json.JSONObject

// Spares: traded up, sold and roasted, and the skins wished for, as the laptop's TradeTab and CollectionTab. The rules
// are the laptop's (tools/cat-bridge.js tradeView, tinTrade, tinSell, tinRoast, tinWish), the orders TinCounter's

// ctx: the word in the phone's language (Words), English without
internal fun some(n: Long, one: String, many: String = one + "s", ctx: android.content.Context? = null) = "${grouped(n)} ${Words.of(ctx, if (n == 1L) one else many)}"

// a button that asks once more: the second press counts for 4 s, and not as the second tap of a double tap
@Composable
internal fun Twice(text: String, ask: String, sure: Any?, look: Look, p: Palette, modifier: Modifier = Modifier, on: Boolean = true, tap: () -> Unit) {
    var since by remember(sure) { mutableLongStateOf(0L) }
    LaunchedEffect(since) { if (since > 0) { delay(4000); since = 0 } }
    Press(if (since > 0) ask else text, look, p, modifier.semantics { liveRegion = LiveRegionMode.Polite }, fill = since > 0, on = on, lines = 2) {
        val now = android.os.SystemClock.uptimeMillis()
        if (since == 0L) since = now else if (now - since > 400) { since = 0; tap() }
    }
}

@Composable
internal fun TradeAll(look: Look, p: Palette, c: TinCounter, t: JSONObject, r: Dp, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    val trades = t.getLong("trades"); val sale = t.getJSONObject("sale"); val n = sale.getLong("n")
    val ctx = androidx.compose.ui.platform.LocalContext.current
    Column(Modifier.fillMaxWidth().padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(Words.of("Trade-in"), color = p.ink, fontFamily = look.world.display, fontSize = 22.sp.base, modifier = Modifier.padding(horizontal = 6.dp))
        Text(Words.of("%1\$d spares of a tier buy a skin of the tier above, one you don't have first. The most-doubled go first; one of every skin and all shinies stay.").format(t.getInt("need")),
            color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(horizontal = 6.dp))
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(if (trades > 0) Words.of("Spares for %1\$s across the tiers").format(some(trades, "trade-in", "trade-ins", ctx)) else Words.of("No tier has %1\$d spares yet").format(t.getInt("need")), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp)
            Press(Words.of("Trade in all"), look, p, Modifier.fillMaxWidth().testTag("trade-all"), on = trades > 0) {
                if (c.free("all")) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.order("tinTrade", "all", 1, done) }
            }
            SellSome(n, steps(sale), "sell-all", look, p, { _, _ -> Words.of(ctx, "Sell all duplicates") },
                { k, b -> Words.of(ctx, "Sell %1\$s for %2\$s? Press again.").format(some(k, "spare copy", "spare copies", ctx), some(b, "bean", "beans", ctx)) }) { k, b ->
                if (c.free("all")) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.sell("tinSell", "all", k, b, done) }
            }
            Said(look, p, c, "tinSell")
            // the shinies past the first of each skin, 10x a plain duplicate; Sell all duplicates and the trade-in leave them
            val shy = t.optJSONObject("shinySale"); val sn = shy?.getLong("n") ?: 0
            SellSome(sn, steps(shy), "sell-shinies", look, p, { _, _ -> Words.of(ctx, "Sell duplicate shinies") },
                { k, b -> Words.of(ctx, "Sell %1\$s for %2\$s? Press again.").format(some(k, "spare shiny", "spare shinies", ctx), some(b, "bean", "beans", ctx)) }) { k, b ->
                if (c.free("all")) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.sell("tinSellShiny", "all", k, b, done) }
            }
            Said(look, p, c, "tinSellShiny")
        }
    }
}

// tradeView's sale steps: [copies, beans each], the commonest tier first
private fun steps(sale: JSONObject?) = sale?.optJSONArray("steps")?.let { a -> List(a.length()) { a.getJSONArray(it).let { x -> x.getLong(0) to x.getLong(1) } } } ?: emptyList()

// a sale of every spare, or of as many as typed (AmountField), its beans shown before it goes. ask: the second press
// the sales of all ask for; fewer than all of those go the commonest tier first (Skins.js saleOrder), and it says so
@Composable
internal fun SellSome(all: Long, steps: List<Pair<Long, Long>>, tag: String, look: Look, p: Palette, text: (n: Long, beans: Long) -> String, ask: ((n: Long, beans: Long) -> String)?, sell: (n: Long, beans: Long) -> Unit) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    var typed by remember(all) { mutableStateOf("$all") } // everything until changed; a count changed by a sale or a sync starts over
    val n = amountOf(typed); val beans = beansFor(steps, n)
    val area = remember { Lift() }
    Column(Modifier.lift(area).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (all > 0) Row(verticalAlignment = Alignment.CenterVertically) {
            AmountField(typed, { typed = it }, Words.of("How many to sell"), look, p, area, Modifier.testTag("$tag-amount"))
            Text(if (n > all) Words.of("At most %1\$s to sell").format(grouped(all)) else if (n == 0L) "" else some(beans, "bean", "beans", ctx) + if (n < all && ask != null) " · " + Words.of("Commonest tier first") else "",
                color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.weight(1f).padding(start = 12.dp).semantics { liveRegion = LiveRegionMode.Polite }.testTag("$tag-beans"))
        }
        // a changed amount or price takes back a press that asked; the sale pays what the button said, or nothing
        if (ask != null) Twice(text(n, beans), ask(n, beans), Triple(n, all, beans), look, p, Modifier.fillMaxWidth().testTag(tag), on = n in 1..all) { sell(n, beans) }
        else Press(text(n, beans), look, p, Modifier.fillMaxWidth().testTag(tag), fill = false, on = n in 1..all) { sell(n, beans) }
    }
}

// what the last sale or roast came to
@Composable
internal fun Said(look: Look, p: Palette, c: TinCounter, fn: String) {
    val (what, text) = c.said ?: return
    if (what == fn) Text(text, color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }.testTag("said"))
}

@Composable
internal fun TradeTier(look: Look, p: Palette, c: TinCounter, x: JSONObject, need: Int, r: Dp, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    val id = x.getString("id"); val spare = x.getLong("spare"); val left = x.getInt("left")
    val count = "${minOf(spare, need.toLong())}/$need"; val stack = LocalDensity.current.fontScale >= 1.5f // under the names, which need the width
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(16.dp).testTag("trade-$id"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(10.dp).clip(CircleShape).background(hex(x.getString("c"))))
            Text("  ${x.getString("name")} → ", color = p.ink, fontFamily = look.world.ui, fontWeight = FontWeight.Medium, fontSize = 15.sp)
            Box(Modifier.size(10.dp).clip(CircleShape).background(hex(x.getString("upC"))))
            Text("  ${x.getString("up")}", color = p.ink, fontFamily = look.world.ui, fontWeight = FontWeight.Medium, fontSize = 15.sp, modifier = Modifier.weight(1f))
            if (!stack) Text(count, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
        }
        if (stack) Text(count, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
        Bar(p, spare.toFloat() / need, hex(x.getString("c")))
        Text(if (left > 0) Words.of("%1\$s spare · %2\$d of %3\$d still to find").format(grouped(spare), left, x.getInt("total")) else Words.of("%1\$s spare · every one found").format(grouped(spare)), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
        Press(Words.of("Trade %1\$d").format(need), look, p, Modifier.fillMaxWidth().testTag("trade-go-$id"), fill = false, on = spare >= need) {
            if (c.free(id)) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.order("tinTrade", id, 1, done) }
        }
    }
}

// a skin not found yet: its shape, all in one colour
internal fun Modifier.shape(tint: Color) = drawWithContent {
    drawIntoCanvas { it.saveLayer(Rect(Offset.Zero, size), Paint().apply { colorFilter = ColorFilter.tint(tint, BlendMode.SrcIn) }) }
    drawContent()
    drawIntoCanvas { it.restore() }
}

// the card a held skin opens: what it is, and what can be done with it. Over the whole club, as what a tin gave
@Composable
internal fun SkinCard(look: Look, p: Palette, c: TinCounter, v: ClubView, id: String, r: Dp, done: suspend () -> Unit, shut: () -> Unit) {
    val feel = LocalHapticFeedback.current
    BackHandler { shut() }
    val own = v.skins.firstOrNull { it.getString("id") == id }
    val s = own ?: v.missing.firstOrNull { it.getString("id") == id } ?: return
    val tier = v.tiers.first { it.getString("id") == s.getString("tier") }; val secret = s.getBoolean("secret")
    val t = c.trade
    fun order(fn: String) { if (c.free(id)) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.order(fn, id, 1, done) } }
    val ctx = androidx.compose.ui.platform.LocalContext.current
    Box(Modifier.fillMaxSize().background(p.surface.copy(alpha = 0.94f)), contentAlignment = Alignment.Center) {
        Behind(Words.of("Close"), "skin-behind", shut)
        ShowCard(p, hex(tier.getString("c")), r, 380.dp, "skin-card", Calm.still(androidx.compose.ui.platform.LocalContext.current), 0.92f, androidx.compose.animation.core.FastOutSlowInEasing) {
            Column(Modifier.verticalScroll(androidx.compose.foundation.rememberScrollState()).padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) { // scrolls above the keyboard
                SkinPreview(id, id == v.equipped && v.wornShiny, if (own == null) Color.Transparent else p["shadow"], Modifier.width(210.dp).aspectRatio(30f / 16f).then(if (own == null) Modifier.shape(p.inkFaint) else Modifier))
                Text(own?.getString("name") ?: Words.of(if (secret) "A secret" else "Not yet"), color = p.ink, fontFamily = look.world.display, fontSize = 24.sp.base, textAlign = TextAlign.Center)
                Text(if (secret) Words.of("%1\$s · no tin drops it").format(tier.getString("name")) else "${tier.getString("name")} · ${s.getString("pool")} · ${s.getString("odds")}",
                    color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, textAlign = TextAlign.Center)
                if (own != null) Text(if (own.getInt("shiny") > 0) Words.of("Drawn %1\$s× · shiny %2\$d").format(grouped(own.getLong("n")), own.getInt("shiny")) else Words.of("Drawn %1\$s×").format(grouped(own.getLong("n"))), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                if (own != null && own.getInt("shiny") > 0 && id == v.equipped) Press(Words.of(if (v.wornShiny) "Wear it plain" else "Wear it shiny"), look, p, Modifier.fillMaxWidth().testTag("shiny"), fill = !v.wornShiny) { order("wearShiny") }
                // the shinies past the first, for 10x a plain duplicate's beans (Skins.js sellShinies)
                if (own != null && own.optLong("shinySell") > 0) own.getLong("shinySell").let { all ->
                    SellSome(all, listOf(all to own.getLong("shinyBeans") / all), "sell-shiny", look, p, { k, b -> Words.of(ctx, "Sell %1\$s shiny → %2\$s").format(grouped(k), some(b, "bean", "beans", ctx)) }, null) { k, b ->
                        if (c.free(id)) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.sell("tinSellShiny", id, k, b, done) }
                    }
                }
                if (t != null && !secret) {
                    if (own != null) Press(Words.of("Roast %1\$d → %2\$s").format(t.getJSONObject("roast").getInt("of"), some(own.getLong("pays"), "bean", "beans", ctx)), look, p, Modifier.fillMaxWidth().testTag("roast"), on = own.getLong("roast") > 0) { order("tinRoast") }
                    else {
                        val wish = t.getJSONArray("wish"); val mine = (0 until wish.length()).any { wish.getString(it) == id }; val full = wish.length() >= t.getInt("wishes")
                        Press(if (mine) Words.of("Unwish") else if (full) Words.of("Wishlist full · %1\$d").format(t.getInt("wishes")) else Words.of("Wish · 2× odds"), look, p, Modifier.fillMaxWidth().testTag("wish"), fill = !mine, on = mine || !full) { order("tinWish") }
                    }
                }
                if (c.failed) Text(Words.of("That didn't go through, and nothing was spent."), color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp, textAlign = TextAlign.Center)
                if (own != null) { Said(look, p, c, "tinRoast"); Said(look, p, c, "tinSellShiny") }
                Press(Words.of("Close"), look, p, Modifier.fillMaxWidth().testTag("skin-close"), fill = false, tap = shut)
            }
        }
    }
}
