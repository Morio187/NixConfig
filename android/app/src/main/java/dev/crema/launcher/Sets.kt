package dev.crema.launcher

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// The sets, as the laptop's SetsTab.qml: how far each is, and the little trick a finished one teaches the cat.
@Composable
internal fun SetsTab(look: Look, p: Palette, v: ClubView, c: TinCounter, r: Dp, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    LaunchedEffect(v, CatJs.lost.intValue) { c.read() }
    val s = c.sets
    if (s == null) {
        if (c.asked) Text(Words.of("The sets come here once the laptop has synced again."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
        return
    }
    var only by remember { mutableStateOf("near") }
    val all = remember(s) { s.getJSONArray("sets").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    fun left(i: org.json.JSONObject) = i.getInt("n") - i.getInt("have")
    val full = all.count { left(it) == 0 }
    val shown = remember(s, only) { if (only == "done") all.filter { left(it) == 0 } else all.filter { left(it) > 0 }.sortedBy { left(it) } }
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            for ((id, name) in listOf("near" to Words.of("To finish · %1\$d").format(all.size - full), "done" to Words.of("Complete · %1\$d").format(full))) {
                val on = only == id
                Text(name, color = if (on) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 1,
                    modifier = Modifier.clip(CircleShape).background(if (on) p.accent else p.raised).selectable(on, role = Role.Tab) { only = id }.padding(horizontal = 12.dp, vertical = 7.dp).testTag("sets-$id"))
            }
        }
        LazyColumn(Modifier.fillMaxSize().testTag("club-sets"), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (shown.isEmpty()) item { Text(Words.of(if (only == "done") "No set is complete yet." else "Every set is complete."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(6.dp)) }
            items(shown, key = { it.getString("id") }) { i ->
                val id = i.getString("id")
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(14.dp).testTag("set-$id"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (i.getString("c").isNotEmpty()) Box(Modifier.padding(end = 8.dp).size(8.dp).clip(CircleShape).background(hex(i.getString("c"))))
                        Text(i.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.weight(1f))
                        Text("${i.getInt("have")} / ${i.getInt("n")}", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                    }
                    Text(i.getString("reward"), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                    if (left(i) > 0) Bar(p, i.getInt("have").toFloat() / i.getInt("n"))
                    else Press(Words.of(if (i.getBoolean("on")) "Stop the trick" else "Let the cat do it"), look, p, Modifier.fillMaxWidth().testTag("set-go-$id"), fill = !i.getBoolean("on")) {
                        if (c.free(id)) { Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); c.order("setTrick", id, 1, done) }
                    }
                }
            }
        }
    }
}

// The courier's letters and the cat's gifts, as the laptop's LettersTab.qml and GiftsTab.qml; the laptop opens and collects them.
@Composable
internal fun PostTab(look: Look, p: Palette, v: ClubView, c: TinCounter, r: Dp) {
    val ctx = LocalContext.current
    LaunchedEffect(v, CatJs.lost.intValue) { c.read() }
    val o = c.post
    if (o == null) {
        if (c.asked) Text(Words.of("The post comes here once the laptop has synced again."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
        return
    }
    var only by remember { mutableStateOf("letters") }
    val letters = remember(o) { o.getJSONArray("letters").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    val gifts = remember(o) { o.getJSONArray("gifts").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    @Composable fun line(text: String, soft: Boolean = true) = Text(text, color = if (soft) p.inkSoft else p.ink, fontFamily = look.world.ui, fontSize = if (soft) 12.sp else 15.sp)
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            for ((id, name) in listOf("letters" to Words.of("Letters · %1\$s of %2\$s").format(grouped(letters.size.toLong()), grouped(o.getLong("of"))), "gifts" to Words.of("Gifts · %1\$s of %2\$s").format(grouped(gifts.sumOf { it.getJSONArray("mine").length() }.toLong()), grouped(o.getLong("kinds"))))) {
                val on = only == id
                Text(name, color = if (on) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 1,
                    modifier = Modifier.clip(CircleShape).background(if (on) p.accent else p.raised).selectable(on, role = Role.Tab) { only = id }.padding(horizontal = 12.dp, vertical = 7.dp).testTag("post-$id"))
            }
        }
        LazyColumn(Modifier.fillMaxSize().testTag("club-post"), contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (only == "letters") {
                if (letters.isEmpty()) item { Text(Words.of("No post yet. Say hello to the bird with the envelope when it comes along the laptop's bar."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(6.dp)) }
                items(letters, key = { "letter-${it.getInt("i")}" }) { l ->
                    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(16.dp).testTag("letter-${l.getInt("i")}"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Postcard(l.getJSONObject("card"), look, p)
                        val day = runCatching { java.time.LocalDate.parse(l.getString("day")).format(java.time.format.DateTimeFormatter.ofPattern("d MMMM yyyy", java.util.Locale.getDefault())) }.getOrDefault("")
                        line(if (l.getBoolean("read")) day else Words.of("%1\$s · not opened on the laptop yet").format(day))
                        line(Words.of("Dear barista,"), false); line(l.getString("body"), false); line("— ${l.getString("from")}", false)
                    }
                }
            } else items(gifts, key = { "gift-${it.getString("id")}" }) { g ->
                val mine = g.getJSONArray("mine").let { a -> List(a.length()) { a.getJSONObject(it) } }
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(14.dp).testTag("gift-${g.getString("id")}"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row { Text(g.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, modifier = Modifier.weight(1f)); line("${mine.size} / ${g.getInt("total")}") }
                    line(Words.of("%1\$s · now %2\$s of %3\$s%4\$s").format(g.getString("sub"), g.get("now"), g.get("cap"), g.getString("unit")))
                    Bar(p, (g.getDouble("now") / g.getDouble("cap")).toFloat())
                    if (mine.isNotEmpty()) {
                        LaunchedEffect(mine, CatJs.lost.intValue) { CatJs.open(ctx)?.let { ToyArts.load(it, mine.map { m -> m.getString("art") }) } }
                        // one picture for all of them, kept as a layer: a full shelf is a hundred drawings, and they scroll
                        BoxWithConstraints(Modifier.fillMaxWidth()) {
                            val across = (maxWidth / 36.dp).toInt().coerceAtLeast(1)
                            Canvas(Modifier.fillMaxWidth().height(36.dp * ((mine.size + across - 1) / across)).graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }) {
                                val cell = 36.dp.toPx()
                                mine.forEachIndexed { n, m -> ToyArts[m.getString("art")]?.let { drawToy(it, cell * (n % across + 0.5f) - 3.dp.toPx(), cell * (n / across + 0.5f), 30.dp.toPx() / 10.6f) } }
                            }
                        }
                    }
                    if (mine.isNotEmpty()) line(mine.joinToString { it.getString("name") + if (it.getInt("n") > 1) " ×${it.getInt("n")}" else "" })
                }
            }
        }
    }
}
