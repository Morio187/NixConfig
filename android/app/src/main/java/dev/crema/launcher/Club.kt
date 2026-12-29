package dev.crema.launcher

import androidx.compose.animation.togetherWith
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.paddingFromBaseline
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import org.json.JSONObject

// The café club on the phone, as the laptop's club window shows it (modules/club/ClubBody.qml): the account and the cat,
// the collection (a skin worn here is worn on the laptop too, through sync) and the achievements. Everything it shows
// is the laptop's state, computed by the laptop's own rules (Club.js, Skins.js) in the cat's sandbox: clubView.
class ClubView(val o: JSONObject) {
    val level get() = o.getInt("level")
    val equipped get() = o.getString("equipped")
    val wornShiny get() = o.getBoolean("wornShiny")
    val wearing get() = o.getJSONObject("wearing").toString()
    val skins = o.getJSONArray("skins").let { a -> List(a.length()) { a.getJSONObject(it) } }
    val missing = o.getJSONArray("missing").let { a -> List(a.length()) { a.getJSONObject(it) } }
    val tiers = o.getJSONArray("tiers").let { a -> List(a.length()) { a.getJSONObject(it) } }
    val ach = o.getJSONArray("ach").let { a -> List(a.length()) { a.getJSONObject(it) } }
    companion object {
        suspend fun of(ctx: android.content.Context): ClubView? {
            val doc = Sync.doc(ctx) ?: return null
            val js = CatJs.open(ctx) ?: return null
            val s = js.call("clubView", doc)
            return if (s == "null") null else kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) { ClubView(JSONObject(s)) }
        }
    }
}

internal fun grouped(n: Long) = "%,d".format(n)
internal fun hex(s: String) = Color(android.graphics.Color.parseColor(s))

@Composable
fun ClubSheet(look: Look, p: Palette, view: ClubView, startTab: Int = 0, startCounter: Boolean = false, focusLook: String? = null, wearLook: (String) -> Unit, equip: (String) -> Unit) {
    val feel = LocalHapticFeedback.current
    val r = (16 * look.world.round).dp
    var tab by remember { mutableStateOf(startTab) }
    var serving by remember { mutableStateOf(startCounter) } // the counter (Counter.kt) over the club; back comes to Profile
    val ctx = LocalContext.current; val scope = rememberCoroutineScope()
    val tins = remember { TinCounter(ctx, scope) }
    var held by remember { mutableStateOf<String?>(null) } // the skin whose card is open
    // read again when the club opens: home's copy is from before the tins opened here. What home says is worn stays
    var v by remember { mutableStateOf(view) }
    var fresh by remember { mutableStateOf(false) } // v is the club's own, no longer home's copy
    suspend fun reread() { ClubView.of(ctx)?.let { v = if (it.equipped == view.equipped) it else ClubView(it.o.put("equipped", view.equipped).put("wornShiny", false)) } }
    LaunchedEffect(view) { if (v.equipped != view.equipped) v = ClubView(v.o.put("equipped", view.equipped).put("wornShiny", false)); reread(); fresh = true }
    // what a count reached while the club is open is said here once; the laptop pays it and ticks it off at its next sync
    val due = remember(v) { v.ach.filter { reached(it) } }
    var had by remember { mutableStateOf<Set<String>?>(null) }
    var news by remember { mutableStateOf(emptyList<JSONObject>()) }
    LaunchedEffect(due, fresh) {
        if (!fresh) return@LaunchedEffect
        val ids = due.map { it.getString("id") }.toSet()
        had?.let { h -> news = news + due.filter { it.getString("id") !in h } }
        had = ids + had.orEmpty()
    }
    @OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
    val typing = androidx.compose.foundation.layout.WindowInsets.isImeVisible
    val telling = if (tins.drawn == null && held == null && !typing) news else emptyList() // not over an open tin, a skin's card or the field being typed in
    LaunchedEffect(telling) { if (telling.isNotEmpty()) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); Sounds.play(ctx, "quest"); kotlinx.coroutines.delay(5000); news = emptyList() } }
    Box(Modifier.fillMaxSize().testTag("club").background(p.surface)) {
    Column(Modifier.fillMaxSize().pageInsets().padding(horizontal = 16.dp)) {
        Text(Words.of("Café club"), color = p.ink, fontFamily = look.world.display, fontSize = 28.sp.base, modifier = Modifier.padding(start = 6.dp, top = 16.dp, bottom = 12.dp))
        // the tabs, as the drawer's: one pill, the picked one filled
        // ten tabs do not fit one line at a readable size: the row scrolls, and fades out at an end where more tabs are
        val tabs = rememberScrollState(); val fade = 40.dp
        Row(Modifier.fillMaxWidth().clip(CircleShape).background(p.sunken).drawWithContent {
            drawContent()
            if (tabs.canScrollForward) drawRect(Brush.horizontalGradient(listOf(p.sunken.copy(alpha = 0f), p.sunken), size.width - fade.toPx(), size.width))
            if (tabs.canScrollBackward) drawRect(Brush.horizontalGradient(listOf(p.sunken, p.sunken.copy(alpha = 0f)), 0f, fade.toPx()))
        }.horizontalScroll(tabs).padding(4.dp)) {
            listOf("Profile", "Collection", "Achievements", "Tins", "Gear", "Quests", "Sets", "Post", "Back room", "Themes").forEachIndexed { i, t ->
                val sight = remember { androidx.compose.foundation.relocation.BringIntoViewRequester() }
                var box by remember { mutableStateOf(androidx.compose.ui.geometry.Size.Zero) }
                val fadePx = with(androidx.compose.ui.platform.LocalDensity.current) { fade.toPx() }
                // a half-hidden tab slides in once picked, clear of the fade; each tab is 48 dp to touch, its pill drawn at its own size
                LaunchedEffect(tab) { if (i == tab) sight.bringIntoView(androidx.compose.ui.geometry.Rect(-fadePx, 0f, box.width + fadePx, box.height)) }
                Box(Modifier.minimumInteractiveComponentSize().bringIntoViewRequester(sight).onSizeChanged { box = androidx.compose.ui.geometry.Size(it.width.toFloat(), it.height.toFloat()) }.clip(CircleShape).background(if (i == tab) p.accent else Color.Transparent)
                    .clickable { if (tab != i) { Haptics.play(feel, HapticFeedbackType.SegmentTick, "tab"); tab = i } }
                    .padding(horizontal = 14.dp, vertical = 9.dp).testTag("club-tab-$i"), contentAlignment = Alignment.Center) {
                    Text(Words.of(t), color = if (i == tab) p.accentInk else p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1, softWrap = false)
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        when (tab) {
            0 -> Profile(look, p, v, tins, r, { serving = true }) { reread() }
            1 -> Collection(look, p, v, tins, r, { reread() }, { held = it }) { id -> Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); equip(id) }
            2 -> Achievements(look, p, v, r)
            3 -> TinsTab(look, p, tins, v, r) { reread() }
            4 -> GearTab(look, p, v, tins, r) { reread() }
            5 -> Quests(look, p, v, r)
            6 -> SetsTab(look, p, v, tins, r) { reread() }
            7 -> PostTab(look, p, v, tins, r)
            8 -> RoomTab(look, p, v, tins, r) { reread() }
            else -> ThemesTab(look, p, v, tins, r, wearLook, focusLook) { reread() }
        }
    }
    TinShow(look, p, tins, r, equip) { reread() }
    held?.let { SkinCard(look, p, tins, v, it, r, { reread() }) { held = null } }
    Told(look, p, telling, r) { news = emptyList(); tab = 2 }
    if (serving) CounterPage(look, p) { serving = false; tab = 0; scope.launch { reread() } }
    }
}

private fun reached(a: JSONObject) = !a.getBoolean("done") && a.getDouble("at") >= a.getDouble("n")

// the achievements just reached, as the laptop's own message words them; a tap opens their tab. At the bottom: at the top it took the tabs' taps
@Composable
private fun androidx.compose.foundation.layout.BoxScope.Told(look: Look, p: Palette, a: List<JSONObject>, r: Dp, open: () -> Unit) =
    androidx.compose.animation.AnimatedContent(a, Modifier.align(Alignment.BottomCenter), label = "told", transitionSpec = {
        (androidx.compose.animation.slideInVertically { it } + androidx.compose.animation.fadeIn()) togetherWith (androidx.compose.animation.slideOutVertically { it } + androidx.compose.animation.fadeOut())
    }) { l ->
        if (l.isEmpty()) { Spacer(Modifier.fillMaxWidth()); return@AnimatedContent }
        Column(Modifier.safeDrawingPadding().padding(16.dp, 8.dp).fillMaxWidth().clip(RoundedCornerShape(r)).background(p.accent).clickable(onClick = open)
            .semantics(mergeDescendants = true) { liveRegion = androidx.compose.ui.semantics.LiveRegionMode.Polite }.padding(16.dp, 14.dp).testTag("told")) {
            val ctx = LocalContext.current
            Text(if (l.size == 1) Words.of("Achievement · %1\$s").format(l[0].getString("name")) else Words.of("%1\$d achievements").format(l.size), color = p.accentInk, fontFamily = look.world.ui, fontSize = 16.sp)
            val names = l.take(3).joinToString { it.getString("name") }.let { if (l.size > 3) Words.of("%1\$s and more").format(it) else it }
            Text(Words.of("%1\$s. %2\$s and %3\$s XP once the laptop has synced.").format(if (l.size == 1) l[0].getString("desc") else names, some(l.sumOf { it.getLong("beans") }, "bean", "beans", ctx), grouped(l.sumOf { it.getLong("xp") })),
                color = p.accentInk, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(top = 2.dp))
        }
    }

@Composable
internal fun Bar(p: Palette, frac: Float, color: Color = p.accent) =
    Box(Modifier.fillMaxWidth().height(6.dp).clip(CircleShape).background(p.sunken)) {
        Box(Modifier.fillMaxWidth(frac.coerceIn(0f, 1f)).height(6.dp).clip(CircleShape).background(color))
    }

@Composable
private fun Profile(look: Look, p: Palette, v: ClubView, c: TinCounter, r: Dp, serve: () -> Unit, done: suspend () -> Unit) {
    val o = v.o
    val card = Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(16.dp)
    LaunchedEffect(v, CatJs.lost.intValue) { c.readStock() } // an order needs its turn
    LazyColumn(Modifier.fillMaxSize().imePadding().testTag("club-profile"), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Column(card) {
                Row(verticalAlignment = Alignment.Bottom) {
                    Text("${v.level}", color = p.ink, fontFamily = look.world.display, fontSize = 44.sp.base)
                    Text("  " + o.getString("title"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 2, modifier = Modifier.padding(bottom = 8.dp))
                }
                Spacer(Modifier.height(8.dp)); Bar(p, o.getDouble("frac").toFloat())
                Text(Words.of("%1\$s XP to level %2\$d").format(grouped(o.getLong("toNext")), v.level + 1), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 6.dp))
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                for ((label, n) in listOf("Beans" to o.getLong("beans"), "Tins" to o.getLong("tins"), "Opened" to o.getLong("opened")))
                    Column(Modifier.weight(1f).clip(RoundedCornerShape(r)).background(p.raised).padding(vertical = 14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        // a long total shrinks to its box; its baseline is set from the box's top and bottom, so the three boxes
                        // stand the same height with their numbers on one line, whatever size each shrank to (10 below: under the deepest descent of a 20 sp number)
                        BasicText(grouped(n), Modifier.padding(horizontal = 8.dp).testTag("total-$label").paddingFromBaseline(top = 24.sp.base, bottom = 10.sp.base), TextStyle(p.ink, fontFamily = look.world.display), maxLines = 1, softWrap = false,
                            autoSize = TextAutoSize.StepBased(minFontSize = 5.sp.base, maxFontSize = 20.sp.base)) // 5: seventeen digits fit a third at font 2.0
                        Text(Words.of(label), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                    }
            }
        }
        item {
            Row(card, verticalAlignment = Alignment.CenterVertically) {
                SkinPreview(v.equipped, v.wornShiny, p["shadow"], Modifier.width(96.dp).aspectRatio(30f / 16f), v.wearing)
                Spacer(Modifier.width(30.dp)) // a fan tail reaches some 17 dp past the picture's box
                Column(Modifier.weight(1f)) {
                    Text(o.getString("catName").ifEmpty { Words.of("The café cat") }, color = p.ink, fontFamily = look.world.display, fontSize = 18.sp.base, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text("Level ${o.getInt("catLevel")} · ${o.getString("mood")}", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    Spacer(Modifier.height(8.dp)); Bar(p, o.getDouble("catFrac").toFloat())
                }
            }
        }
        // the laptop's coffee game, served by hand here (Counter.kt); right under the cat, in sight without scrolling
        item { Press(Words.of("Serve at the counter"), look, p, Modifier.fillMaxWidth().testTag("serve-counter")) { serve() } }
        item {
            Text(Words.of("%1\$s of %2\$s skins collected").format(grouped(o.getLong("count")), grouped(o.getLong("all"))),
                color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 6.dp, vertical = 4.dp))
        }
        item { CatName(look, p, v, c, card, done) }
        item { BeanJar(look, p, v, c, card, done) }
        item { Days(look, p, v, c, card, done) }
        item { Loyalty(look, p, v, card) }
        item { Receipt(look, p, v, card) }
    }
}

@Composable
private fun Collection(look: Look, p: Palette, v: ClubView, c: TinCounter, r: Dp, done: suspend () -> Unit, hold: (String) -> Unit, equip: (String) -> Unit) {
    val tierOf = v.tiers.associateBy { it.getString("id") }
    val have = v.tiers.filter { t -> v.skins.any { it.getString("tier") == t.getString("id") } }
    var only by remember { mutableStateOf<String?>(null) }
    val find = only == "find"
    val shown = remember(only, v) { if (only == null) v.skins else if (find) v.missing else v.skins.filter { it.getString("tier") == only } }
    val feel = LocalHapticFeedback.current
    LaunchedEffect(v, CatJs.lost.intValue) { c.read() }
    val wish = c.trade?.getJSONArray("wish").let { a -> List(a?.length() ?: 0) { a!!.getString(it) } }
    Column(Modifier.fillMaxSize()) {
        // a chip per tier the collection has, rarest last, as the laptop's filter row
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            (listOf<JSONObject?>(null) + have + listOfNotNull(JSONObject().put("id", "find").put("name", Words.of("To find")).takeIf { v.missing.isNotEmpty() })).forEach { t ->
                val id = t?.getString("id"); val on = only == id
                Row(Modifier.clip(CircleShape).background(if (on) p.accent else p.raised).clickable { only = id }.padding(horizontal = 12.dp, vertical = 7.dp).testTag("tier-${id ?: "all"}"),
                    verticalAlignment = Alignment.CenterVertically) {
                    if (t?.has("c") == true) { Box(Modifier.size(8.dp).clip(CircleShape).background(hex(t.getString("c")))); Spacer(Modifier.width(6.dp)) }
                    Text(Words.of(t?.getString("name") ?: "All"), color = if (on) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 13.sp)
                }
            }
        }
        // two across at a large font: three would break "Americano" inside the word
        LazyVerticalGrid(GridCells.Fixed(if (LocalDensity.current.fontScale >= 1.5f) 2 else 3), Modifier.fillMaxSize().testTag("club-collection"), contentPadding = pageEnd(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item(span = { GridItemSpan(maxLineSpan) }) {
                Column(Modifier.padding(horizontal = 4.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    val ctx = LocalContext.current
                    Text(if (find) Words.of("%1\$s still to find · tap one to wish for it, %2\$d of %3\$d wished").format(some(shown.size.toLong(), "skin", "skins", ctx), wish.size, c.trade?.optInt("wishes") ?: 3)
                        else Words.of("%1\$s · tap one to wear it here and on the laptop, hold it for more").format(some(shown.size.toLong(), "skin", "skins", ctx)), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp)
                    val roast = c.trade?.getJSONObject("roast"); val n = roast?.getLong("n") ?: 0
                    if (find && wish.isNotEmpty()) Twice(Words.of("Clear wishlist"), Words.of("Clear %1\$s? Press again.").format(some(wish.size.toLong(), "wish", "wishes", ctx)), wish, look, p, Modifier.fillMaxWidth().testTag("wish-none")) { c.order("tinWish", "none", 1, done) }
                    if (only == null && n > 0) Twice(Words.of("Roast all · %1\$s").format(grouped(n)), Words.of("Roast %1\$s× for %2\$s? Press again.").format(grouped(n), some(roast!!.getLong("beans"), "bean", "beans", ctx)), n, look, p, Modifier.fillMaxWidth().testTag("roast-all")) {
                        if (c.free("all")) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.order("tinRoast", "all", n, done) }
                    }
                    if (only == null) Said(look, p, c, "tinRoast")
                    if (c.failed) Text(Words.of("That didn't go through, and nothing was spent. Try again in a moment."), color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp)
                }
            }
            items(shown, key = { it.getString("id") }) { s ->
                val id = s.getString("id"); val worn = id == v.equipped
                val t = tierOf[s.getString("tier")]
                Column(Modifier.clip(RoundedCornerShape(r)).background(p.raised)
                    .then(if (worn) Modifier.border(2.dp, p.accent, RoundedCornerShape(r)) else Modifier)
                    .combinedClickable(onClickLabel = if (find) Words.of("Open") else if (worn) null else Words.of("Wear"), onLongClickLabel = Words.of("More"), onLongClick = { hold(id) }) { if (find) hold(id) else if (!worn) equip(id) }.padding(8.dp).testTag("skin-$id"), horizontalAlignment = Alignment.CenterHorizontally) {
                    SkinPreview(id, false, if (find) Color.Transparent else p["shadow"], Modifier.fillMaxWidth().aspectRatio(30f / 16f).then(if (find) Modifier.shape(p.inkFaint) else Modifier))
                    Text(if (find) Words.of(if (s.getBoolean("secret")) "A secret" else "Not yet") else s.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 12.sp, textAlign = TextAlign.Center,
                        // two lines at a large font, the same two in every cell so a row's cards stand level
                        maxLines = 2, minLines = if (LocalDensity.current.fontScale >= 1.5f) 2 else 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (t != null) Box(Modifier.size(6.dp).clip(CircleShape).background(hex(t.getString("c"))))
                        Text(if (find) (if (id in wish) " " + Words.of("Wished") else " ${t?.getString("name")?.let { Words.of(it) } ?: ""}") else (if (worn) " " + Words.of("Wearing") else " ×${s.getInt("n")}") + (if (s.getInt("shiny") > 0) " ✦" else ""), color = if (worn || id in wish) p.accent else p.inkSoft, fontFamily = look.world.ui, fontSize = 11.sp, maxLines = 1)
                    }
                }
            }
        }
    }
}

// Today's order over the week's three quests. The laptop picks, counts and pays them; here they are shown.
@Composable
private fun Quests(look: Look, p: Palette, v: ClubView, r: androidx.compose.ui.unit.Dp) {
    val today = java.time.LocalDate.now()
    val monday = today.with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY))
    val order = v.o.optJSONObject("order")?.takeIf { v.o.getString("orderDay") == today.toString() }
    val quests = v.o.getJSONArray("quests").let { a -> List(a.length()) { a.getJSONObject(it) } }.takeIf { v.o.getString("questWeek") == monday.toString() }.orEmpty()
    val paid = quests.count { it.getBoolean("paid") }
    val left = 7 - (today.dayOfWeek.value - 1)
    @Composable fun note(text: String) = Text(Words.of(text), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(horizontal = 6.dp, vertical = 4.dp))
    @Composable fun card(q: JSONObject, title: String) {
        val ok = q.getBoolean("paid")
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(14.dp).testTag("quest-" + q.getString("id"))) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(title, color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.weight(1f), maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(if (ok) Words.of("Done") else "${grouped(q.getLong("at"))} / ${grouped(q.getLong("n"))}", color = if (ok) p.accent else p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(start = 10.dp))
            }
            Text(Words.of("%1\$s. %2\$d beans, %3\$d XP").format(q.getString("desc"), q.getInt("beans"), q.getInt("xp")), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 2.dp, bottom = if (ok) 0.dp else 8.dp))
            if (!ok) Bar(p, (q.getDouble("at") / q.getDouble("n").coerceAtLeast(1.0)).toFloat())
        }
    }
    LazyColumn(Modifier.fillMaxSize().testTag("club-quests"), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item { note("Done at the desk: one order a day, three quests a week.") }
        item { if (order != null) card(order, Words.of("Today's order · %1\$s").format(order.getString("name"))) else note("Today's order comes when the laptop is next on.") }
        item { note(if (quests.isEmpty()) "This week's quests come when the laptop is next on." else if (left == 1) "New quests tomorrow" else Words.of("New quests in %1\$d days").format(left)) }
        items(quests, key = { it.getString("id") }) { card(it, it.getString("name")) }
        if (quests.isNotEmpty()) item { note(if (paid == 3) "All three done: a café tin, on the house." else Words.of("%1\$d of 3 done. All three earn a café tin.").format(paid)) }
    }
}

@Composable
private fun Achievements(look: Look, p: Palette, v: ClubView, r: androidx.compose.ui.unit.Dp) {
    // the nearest first: what is under way by how far along, then what is done
    val list = remember(v) { v.ach.sortedWith(compareBy<JSONObject> { it.getBoolean("done") }.thenByDescending { it.getDouble("at") / it.getDouble("n").coerceAtLeast(1.0) }) }
    val done = v.ach.count { it.getBoolean("done") }
    LazyColumn(Modifier.fillMaxSize().testTag("club-achievements"), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item { Text(Words.of("%1\$d of %2\$d earned").format(done, v.ach.size), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 4.dp)) }
        items(list, key = { it.getString("id") }) { a ->
            val ok = a.getBoolean("done")
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
              Drawn("medal-${TinArt.grade(a.getLong("xp"))}" + if (ok) "" else "-blank", Modifier.padding(end = 12.dp).size(36.dp, 48.dp))
              Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(a.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(if (ok) "✓" else if (reached(a)) Words.of("Reached") else "${grouped(a.getLong("at"))} / ${grouped(a.getLong("n"))}", color = if (ok) p.accent else p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                }
                Text(a.getString("desc"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 2.dp, bottom = if (ok) 0.dp else 8.dp))
                if (!ok) Bar(p, (a.getDouble("at") / a.getDouble("n").coerceAtLeast(1.0)).toFloat())
              }
            }
        }
    }
}
