package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONObject

// The café club on the phone, as the laptop's club window shows it (modules/club/ClubBody.qml): the account and the cat,
// the collection (a skin worn here is worn on the laptop too, through sync) and the achievements. Everything it shows
// is the laptop's state, computed by the laptop's own rules (Club.js, Skins.js) in the cat's sandbox: clubView.
class ClubView(val o: JSONObject) {
    val level get() = o.getInt("level")
    val equipped get() = o.getString("equipped")
    val skins = o.getJSONArray("skins").let { a -> List(a.length()) { a.getJSONObject(it) } }
    val tiers = o.getJSONArray("tiers").let { a -> List(a.length()) { a.getJSONObject(it) } }
    val ach = o.getJSONArray("ach").let { a -> List(a.length()) { a.getJSONObject(it) } }
    companion object {
        suspend fun of(ctx: android.content.Context): ClubView? {
            val doc = Sync.doc(ctx) ?: return null
            val js = CatJs.open(ctx) ?: return null
            val s = js.call("clubView", doc)
            return if (s == "null") null else ClubView(JSONObject(s))
        }
    }
}

internal fun grouped(n: Long) = "%,d".format(n)
internal fun hex(s: String) = Color(android.graphics.Color.parseColor(s))

@Composable
fun ClubSheet(look: Look, p: Palette, view: ClubView, equip: (String) -> Unit) {
    val feel = LocalHapticFeedback.current
    val r = (16 * look.world.round).dp
    var tab by remember { mutableStateOf(0) }
    val ctx = LocalContext.current; val scope = rememberCoroutineScope()
    val tins = remember { TinCounter(ctx, scope) }
    // read again when the club opens: home's copy is from before the tins opened here. What home says is worn stays
    var v by remember { mutableStateOf(view) }
    suspend fun reread() { ClubView.of(ctx)?.let { v = if (it.equipped == view.equipped) it else ClubView(it.o.put("equipped", view.equipped)) } }
    LaunchedEffect(view) { v = ClubView(v.o.put("equipped", view.equipped)); reread() }
    Box(Modifier.fillMaxSize().testTag("club").background(p.surface)) {
    Column(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal = 16.dp)) {
        Text("Café club", color = p.ink, fontFamily = look.world.display, fontSize = 28.sp, modifier = Modifier.padding(start = 6.dp, top = 16.dp, bottom = 12.dp))
        // the tabs, as the drawer's: one pill, the picked one filled
        Row(Modifier.fillMaxWidth().clip(CircleShape).background(p.sunken).padding(4.dp)) {
            listOf("Profile", "Collection", "Achievements", "Tins").forEachIndexed { i, t ->
                Box(Modifier.weight(t.length + 4f).clip(CircleShape).background(if (i == tab) p.accent else Color.Transparent)
                    .clickable { if (tab != i) { Haptics.play(feel, HapticFeedbackType.SegmentTick, "tab"); tab = i } }
                    .padding(vertical = 9.dp).testTag("club-tab-$i"), contentAlignment = Alignment.Center) {
                    Text(t, color = if (i == tab) p.accentInk else p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, maxLines = 1, softWrap = false)
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        when (tab) {
            0 -> Profile(look, p, v, r)
            1 -> Collection(look, p, v, r) { id -> Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); equip(id) }
            2 -> Achievements(look, p, v, r)
            else -> TinsTab(look, p, tins, v, r) { reread() }
        }
    }
    TinShow(look, p, tins, r, equip) { reread() }
    }
}

@Composable
private fun Bar(p: Palette, frac: Float, color: Color = p.accent) =
    Box(Modifier.fillMaxWidth().height(6.dp).clip(CircleShape).background(p.sunken)) {
        Box(Modifier.fillMaxWidth(frac.coerceIn(0f, 1f)).height(6.dp).clip(CircleShape).background(color))
    }

@Composable
private fun Profile(look: Look, p: Palette, v: ClubView, r: androidx.compose.ui.unit.Dp) {
    val o = v.o
    val card = Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(16.dp)
    LazyColumn(Modifier.fillMaxSize().testTag("club-profile"), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Column(card) {
                Row(verticalAlignment = Alignment.Bottom) {
                    Text("${v.level}", color = p.ink, fontFamily = look.world.display, fontSize = 44.sp)
                    Text("  " + o.getString("title"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 2, modifier = Modifier.padding(bottom = 8.dp))
                }
                Spacer(Modifier.height(8.dp)); Bar(p, o.getDouble("frac").toFloat())
                Text("${grouped(o.getLong("toNext"))} XP to level ${v.level + 1}", color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 6.dp))
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                for ((label, n) in listOf("Beans" to o.getLong("beans"), "Tins" to o.getLong("tins"), "Opened" to o.getLong("opened")))
                    Column(Modifier.weight(1f).clip(RoundedCornerShape(r)).background(p.raised).padding(vertical = 14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(grouped(n), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp, maxLines = 1)
                        Text(label, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                    }
            }
        }
        item {
            Row(card, verticalAlignment = Alignment.CenterVertically) {
                SkinPreview(v.equipped, false, p["shadow"], Modifier.width(96.dp).aspectRatio(30f / 16f))
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(o.getString("catName").ifEmpty { "The café cat" }, color = p.ink, fontFamily = look.world.display, fontSize = 18.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text("Level ${o.getInt("catLevel")} · ${o.getString("mood")}", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    Spacer(Modifier.height(8.dp)); Bar(p, o.getDouble("catFrac").toFloat())
                }
            }
        }
        item {
            Text("${grouped(o.getLong("count"))} of ${grouped(o.getLong("all"))} skins collected",
                color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 6.dp, vertical = 4.dp))
        }
    }
}

@Composable
private fun Collection(look: Look, p: Palette, v: ClubView, r: androidx.compose.ui.unit.Dp, equip: (String) -> Unit) {
    val tierOf = v.tiers.associateBy { it.getString("id") }
    val have = v.tiers.filter { t -> v.skins.any { it.getString("tier") == t.getString("id") } }
    var only by remember { mutableStateOf<String?>(null) }
    val shown = remember(only, v) { (if (only == null) v.skins else v.skins.filter { it.getString("tier") == only }) }
    Column(Modifier.fillMaxSize()) {
        // a chip per tier the collection has, rarest last, as the laptop's filter row
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            (listOf<JSONObject?>(null) + have).forEach { t ->
                val id = t?.getString("id"); val on = only == id
                Row(Modifier.clip(CircleShape).background(if (on) p.accent else p.raised).clickable { only = id }.padding(horizontal = 12.dp, vertical = 7.dp).testTag("tier-${id ?: "all"}"),
                    verticalAlignment = Alignment.CenterVertically) {
                    if (t != null) { Box(Modifier.size(8.dp).clip(CircleShape).background(hex(t.getString("c")))); Spacer(Modifier.width(6.dp)) }
                    Text(t?.getString("name") ?: "All", color = if (on) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 13.sp)
                }
            }
        }
        LazyVerticalGrid(GridCells.Fixed(3), Modifier.fillMaxSize().testTag("club-collection"), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item(span = { GridItemSpan(3) }) {
                Text("${grouped(shown.size.toLong())} skins · tap one to wear it here and on the laptop", color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(start = 4.dp, bottom = 2.dp))
            }
            items(shown, key = { it.getString("id") }) { s ->
                val id = s.getString("id"); val worn = id == v.equipped
                val t = tierOf[s.getString("tier")]
                Column(Modifier.clip(RoundedCornerShape(r)).background(p.raised)
                    .then(if (worn) Modifier.border(2.dp, p.accent, RoundedCornerShape(r)) else Modifier)
                    .clickable(enabled = !worn) { equip(id) }.padding(8.dp).testTag("skin-$id"), horizontalAlignment = Alignment.CenterHorizontally) {
                    SkinPreview(id, false, p["shadow"], Modifier.fillMaxWidth().aspectRatio(30f / 16f))
                    Text(s.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (t != null) Box(Modifier.size(6.dp).clip(CircleShape).background(hex(t.getString("c"))))
                        Text((if (worn) " Wearing" else " ×${s.getInt("n")}") + (if (s.getInt("shiny") > 0) " ✦" else ""), color = if (worn) p.accent else p.inkSoft, fontFamily = look.world.ui, fontSize = 11.sp, maxLines = 1)
                    }
                }
            }
        }
    }
}

@Composable
private fun Achievements(look: Look, p: Palette, v: ClubView, r: androidx.compose.ui.unit.Dp) {
    // the nearest first: what is under way by how far along, then what is done
    val list = remember(v) { v.ach.sortedWith(compareBy<JSONObject> { it.getBoolean("done") }.thenByDescending { it.getDouble("at") / it.getDouble("n").coerceAtLeast(1.0) }) }
    val done = v.ach.count { it.getBoolean("done") }
    LazyColumn(Modifier.fillMaxSize().testTag("club-achievements"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item { Text("$done of ${v.ach.size} earned", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp, bottom = 4.dp)) }
        items(list, key = { it.getString("id") }) { a ->
            val ok = a.getBoolean("done")
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(14.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(a.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(if (ok) "✓" else "${grouped(a.getLong("at"))} / ${grouped(a.getLong("n"))}", color = if (ok) p.accent else p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                }
                Text(a.getString("desc"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, modifier = Modifier.padding(top = 2.dp, bottom = if (ok) 0.dp else 8.dp))
                if (!ok) Bar(p, (a.getDouble("at") / a.getDouble("n").coerceAtLeast(1.0)).toFloat())
            }
        }
    }
}
