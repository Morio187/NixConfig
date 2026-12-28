package dev.crema.launcher

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.ceil
import kotlin.math.min
import kotlin.random.Random

// The back room, as the laptop's BackRoomTab.qml: a cast an hour, the regulars, the furniture beside the laptop's cat, and the star.
@Composable
internal fun RoomTab(look: Look, p: Palette, v: ClubView, c: TinCounter, r: Dp, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    val ctx = androidx.compose.ui.platform.LocalContext.current
    LaunchedEffect(v, CatJs.lost.intValue) { c.read() }
    var fish by remember { mutableStateOf("idle") } // idle, wait (line out), bite (press now), in (reeled), gone
    var caught by remember { mutableStateOf<String?>(null) } // kept here: the next order clears the counter's own note
    LaunchedEffect(fish) {
        if (fish == "wait") {
            caught = null
            while (!c.free("")) delay(50) // the cast is saved first, so the reel is never dropped
            if (c.failed) { fish = "idle"; return@LaunchedEffect }
            delay(Random.nextLong(3000, 8000))
            Haptics.play(feel, HapticFeedbackType.LongPress, "tin"); fish = "bite"
        } else if (fish == "bite") { delay(1500); fish = "gone" }
        else if (fish == "in") { while (!c.free("reeled")) delay(50); caught = c.said?.takeIf { it.first == "fishReel" }?.second ?: Words.of(ctx, "It got away") }
    }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(Unit) { while (true) { delay(1000); now = System.currentTimeMillis() } }
    var mine by remember { mutableStateOf<Boolean?>(null) }
    val s = c.room
    if (s == null) {
        if (c.asked) Text(Words.of("The back room opens once the laptop has synced again."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
        return
    }
    val all = remember(s) { s.getJSONArray("furniture").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    val regulars = remember(s) { s.getJSONArray("regulars").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    val own = all.count { it.getBoolean("own") }; val out = s.getInt("out"); val more = s.getInt("more")
    val yours = mine ?: (own > 0)
    val beans = s.getLong("beans")
    fun order(fn: String, kind: String = "") { if (c.free(kind)) { Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); c.order(fn, kind, 1, done) } }
    val card = Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(14.dp)
    LazyColumn(Modifier.fillMaxSize().testTag("club-room"), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (c.failed) item { Note(Words.of("That didn't go through, and nothing was changed. Try again in a moment."), look, p) }
        item {
            val wait = ceil((s.getLong("fishAt") + 3600000 - now) / 60000.0).toInt().coerceIn(0, 60)
            Column(card) {
                Column(Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }) {
                    Head(when (fish) { "wait" -> Words.of("Line out…"); "bite" -> Words.of("A bite!"); "gone" -> Words.of("It got away"); "in" -> caught ?: Words.of("Reeling in…"); else -> Words.of("Fishing") }, look, p)
                    Note(if (fish == "bite") Words.of("Reel in, quick") else if (fish == "wait") Words.of("Wait for the bite") else if (wait > 0) Words.of("The next cast in %1\$d min").format(wait) else Words.of("A cast an hour · 5 to 40 beans, now and then a tin"), look, p)
                }
                Press(Words.of(if (fish == "bite") "Reel in" else "Cast"), look, p, Modifier.fillMaxWidth().padding(top = 6.dp).testTag("fish"), on = fish == "bite" || (fish != "wait" && wait == 0)) {
                    if (fish == "bite") { fish = "in"; order("fishReel") } else if (c.free("")) { order("fishCast"); fish = "wait" }
                }
            }
        }
        item { Head(Words.of("Bar furniture"), look, p, Modifier.padding(start = 6.dp, top = 12.dp)) }
        item {
            Column(card) {
                Text(Words.of("%1\$d of %2\$d out").format(out, s.getInt("spots")), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp)
                Note(Words.of("%1\$s · it stands beside the cat on the laptop").format(if (own == 0) Words.of("Nothing bought yet") else if (more > 0) Words.of(if (more == 1) "%1\$d more fits on the rim" else "%1\$d more fit on the rim").format(more)
                    else if (own == out) Words.of("Everything you own is out") else Words.of("Nothing in the back fits on the rim")), look, p)
                Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Press(Words.of("Put out all"), look, p, Modifier.weight(1f).testTag("room-all"), fill = false, on = more > 0, lines = 2) { order("roomShelf", "all") }
                    Press(Words.of("Put away all"), look, p, Modifier.weight(1f).testTag("room-none"), fill = false, on = out > 0, lines = 2) { order("roomShelf", "none") }
                }
            }
        }
        item {
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for ((has, name) in listOf(true to Words.of("Yours · %1\$d").format(own), false to Words.of("To buy · %1\$d").format(all.size - own))) {
                    val on = yours == has
                    Text(name, color = if (on) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 1,
                        modifier = Modifier.clip(CircleShape).background(if (on) p.accent else p.raised).selectable(on, role = Role.Tab) { mine = has }.padding(horizontal = 12.dp, vertical = 7.dp).testTag(if (has) "room-yours" else "room-buy"))
                }
            }
        }
        items(all.filter { it.getBoolean("own") == yours }, key = { it.getString("id") }) { f ->
            val id = f.getString("id"); val has = f.getBoolean("own"); val isOut = f.getBoolean("out"); val room = f.getBoolean("room"); val price = f.getLong("price")
            Row(card.testTag("piece-$id"), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Piece(id, f.getJSONArray("art"), f.getDouble("w").toFloat(), f.getDouble("b").toFloat())
                Column(Modifier.weight(1f)) {
                    Text(f.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    val place = if (!has) some(price, "bean", "beans", ctx) else Words.of(if (isOut) "Beside the cat" else if (room) "In the back" else "In the back · no room on the rim")
                    Note(f.getString("move").let { if (it.isEmpty()) place else Words.of("%1\$s · cat move “%2\$s”").format(place, it) }, look, p)
                }
                val go = Modifier.testTag("piece-go-$id")
                if (has) Press(Words.of(if (isOut) "Put away" else "Put out"), look, p, go, fill = false, on = isOut || room) { order("roomShelf", id) }
                else Twice(Words.of("Buy"), Words.of("Press again"), id, look, p, go, on = beans >= price) { order("roomBuy", id) }
            }
        }
        item { Head(Words.of("Regulars"), look, p, Modifier.padding(start = 6.dp, top = 12.dp)) }
        items(regulars, key = { "regular-" + it.getString("id") }) { g ->
            val n = g.getLong("n"); val h = g.getInt("hearts")
            Row(card.testTag("regular-${g.getString("id")}").semantics(mergeDescendants = true) {}, verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(g.getString("name").replaceFirstChar { it.uppercase() }, color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp)
                    Note(if (h < 5) Words.of("%1\$s · a heart and %2\$d beans at %3\$d").format(some(n, "visit", "visits", ctx), 50 * (h + 1), 10 * (h + 1)) else Words.of("%1\$s · a regular through and through").format(some(n, "visit", "visits", ctx)), look, p)
                }
                Text("♥\uFE0E".repeat(h) + "♡\uFE0E".repeat(5 - h), color = p.ink, fontSize = 15.sp, maxLines = 1, softWrap = false, modifier = Modifier.padding(start = 8.dp).semantics { contentDescription = Words.of(ctx, "%1\$d of 5 hearts").format(h) })
            }
        }
        item { Head("Prestige", look, p, Modifier.padding(start = 6.dp, top = 12.dp)) }
        item {
            val stars = s.getInt("stars"); val from = s.getInt("from")
            Column(card) {
                Text(if (stars > 0) "★".repeat(stars) else Words.of("No stars yet"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.semantics { contentDescription = if (stars > 0) some(stars.toLong(), "star", "stars", ctx) else Words.of(ctx, "No stars yet") })
                Note(if (v.level >= from) Words.of("Back to level 1 for a star and 1,000 beans · skins and beans stay") else Words.of("From level %1\$d · you're on %2\$d").format(from, v.level), look, p)
                Twice(Words.of("Start over"), Words.of("Back to level 1? Press again"), stars, look, p, Modifier.fillMaxWidth().padding(top = 6.dp).testTag("room-star"), on = v.level >= from) { order("roomStar") }
            }
        }
    }
}

// one piece, drawn as the laptop's bar draws it (ToyArt.kt; the plain one until its drawing is in) and fitted in its
// square; w and b are its half width and half height
@Composable
private fun Piece(id: String, art: JSONArray, w: Float, b: Float) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    LaunchedEffect(id, CatJs.lost.intValue) { CatJs.open(ctx)?.let { ToyArts.load(it, listOf(id)) } }
    Canvas(Modifier.size(52.dp)) {
        val s = min(size.width / w, size.height / b) * 0.45f
        ToyArts[id]?.let { drawToy(it, size.width / 2, size.height / 2, s) } ?: drawProp(art, size.width / 2, size.height / 2, 0f, s, 1f, 1f)
    }
}
