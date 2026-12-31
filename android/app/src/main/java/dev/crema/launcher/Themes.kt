package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.foundation.border
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// The café themes, as the laptop's ThemesTab.qml: the phone's looks, bought with beans by the laptop's rules
// (cat-bridge.js lookBuy). Bought is not worn: the look you have on stays, and Wear, or the look picker, puts the new one on.
@Composable
internal fun ThemesTab(look: Look, p: Palette, v: ClubView, c: TinCounter, r: Dp, wear: (String) -> Unit, focus: String? = null, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    val ctx = LocalContext.current
    LaunchedEffect(v, CatJs.lost.intValue) { c.read() }
    val s = c.looks
    if (s == null) {
        if (c.asked) Text(Words.of("The themes come here once the laptop has synced again."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
        return
    }
    val beans = s.getLong("beans")
    val all = remember(s) { s.getJSONArray("looks").let { a -> List(a.length()) { a.getJSONObject(it) } } }
    val card = Modifier.fillMaxWidth().clip(RoundedCornerShape(r)).background(p.raised).padding(14.dp)
    // from the Looks sheet: the look picked there scrolled into view and ringed for a moment; buying stays the user's tap
    val list = rememberLazyListState()
    var marked by remember { mutableStateOf(focus) }
    LaunchedEffect(all) {
        val i = all.indexOfFirst { it.getString("id") == marked }
        if (i >= 0) { list.scrollToItem(i + 1 + (if (c.failed) 1 else 0)); kotlinx.coroutines.delay(1600) }
        marked = null
    }
    LazyColumn(Modifier.fillMaxSize().testTag("club-themes"), state = list, contentPadding = pageEnd(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item { Text(Words.of("%1\$s beans · %2\$d of %3\$d owned").format(grouped(beans), s.getInt("have"), s.getInt("total")), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(horizontal = 6.dp)) }
        if (c.failed) item { Note(Words.of("That didn't go through, and nothing was spent. Try again in a moment."), look, p) }
        items(all, key = { it.getString("id") }) { t ->
            val id = t.getString("id"); val price = t.getLong("price"); val renown = t.getInt("renown"); val worn = look.id == id
            val words: @Composable (Modifier) -> Unit = { m -> Column(m) {
                Text(t.getString("name"), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Note(Looks.all(ctx).firstOrNull { it.id == id }?.about(ctx) ?: t.getString("about"), look, p)
            } }
            val button: @Composable () -> Unit = {
                val go = Modifier.testTag("theme-go-$id")
                if (t.getBoolean("mine")) Press(Words.of(if (worn) "Wearing" else "Wear"), look, p, go, fill = false, on = !worn) { if (c.free(id)) { Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); wear(id) } } // free: a tap too many on Buy lands here
                else if (renown > 0) Press(Words.of("At renown %1\$d").format(renown), look, p, go, fill = false, on = false) {}
                else Twice(Words.of("Buy · %1\$s").format(grouped(price)), Words.of("Press again"), id, look, p, go, on = beans >= price) {
                    if (c.free(id)) { Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); c.order("lookBuy", id, 1, done) }
                }
            }
            // at a large font the button goes under the words, which beside it would wrap a few letters a line
            val ring = if (id == marked) Modifier.border(2.dp, p.accent, RoundedCornerShape(r)) else Modifier
            if (LocalDensity.current.fontScale >= 1.5f) Column(ring.then(card).testTag("theme-$id"), verticalArrangement = Arrangement.spacedBy(10.dp)) { words(Modifier); button() }
            else Row(ring.then(card).testTag("theme-$id"), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) { words(Modifier.weight(1f)); button() }
        }
    }
}
