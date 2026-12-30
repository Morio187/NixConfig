package dev.crema.launcher

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog

// To-dos as orders on the counter's spike: a tap spikes one (done), another tap takes it back off. Kept on this phone,
// one per line in pref `spike`, its first character saying whether it is done. In its own window, as the napkin is
@Composable
fun Spike(look: Look, p: Palette, close: () -> Unit) {
    val prefs = LocalContext.current.getSharedPreferences("crema", Context.MODE_PRIVATE)
    var orders by remember { mutableStateOf(prefs.getString("spike", "")!!.lines().filter { it.length > 1 }) }
    var text by remember { mutableStateOf("") }
    val list = rememberLazyListState()
    fun keep(next: List<String>) { orders = next; prefs.edit().putString("spike", next.joinToString("\n")).apply() }
    fun add() { if (text.isNotBlank()) { keep(orders + "-${text.trim()}"); text = "" } }
    // the newest order is in sight, also when the list opens
    LaunchedEffect(orders.size) { if (orders.isNotEmpty()) list.scrollToItem(orders.size - 1) }
    DisposableEffect(Unit) { onDispose { add() } } // typed and not yet added isn't lost, however the list closes (back, a tap beside it, Home)
    Dialog(close) { LookText(look) {
        Column(Modifier.fillMaxWidth().background(p.surface, RoundedCornerShape((10 * look.world.round).dp)).padding(20.dp)) {
            Text(look.world.word("orders", "To-dos"), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp.base)
            LazyColumn(Modifier.fillMaxWidth().padding(top = 8.dp).heightIn(max = 320.dp).testTag("spike-list"), list) {
                itemsIndexed(orders) { i, order ->
                    val done = order[0] == 'x'
                    Row(
                        Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("order-$i").toggleable(done, role = Role.Checkbox) { now ->
                            keep(orders.mapIndexed { n, o -> if (n == i) (if (now) "x" else "-") + o.drop(1) else o })
                        }.padding(vertical = 8.dp),
                        Arrangement.spacedBy(12.dp), Alignment.CenterVertically,
                    ) {
                        // the hole the spike leaves in the ticket
                        Box(Modifier.size(18.dp).then(if (done) Modifier.background(p.accent, CircleShape) else Modifier.border(1.5.dp, p.inkSoft, CircleShape)))
                        Text(order.drop(1), Modifier.weight(1f), color = if (done) p.inkSoft else p.ink, fontFamily = look.world.ui, fontSize = 16.sp,
                            textDecoration = if (done) TextDecoration.LineThrough else null)
                    }
                }
            }
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                BasicTextField(
                    text, { text = it }, Modifier.weight(1f).testTag("spike-new").semantics { contentDescription = "New to-do" }, singleLine = true,
                    textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp), cursorBrush = SolidColor(p.accent),
                    keyboardOptions = KeyboardOptions(KeyboardCapitalization.Sentences, imeAction = ImeAction.Done), keyboardActions = KeyboardActions { add() },
                    decorationBox = { field -> Box(Modifier.heightIn(min = 48.dp), Alignment.CenterStart) { if (text.isEmpty()) Text("Something to do…", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp); field() } },
                )
                Dictate(p) { text = "$text $it".trim() }
                Press("Add", look, p, on = text.isNotBlank()) { add() }
            }
            if (orders.any { it[0] == 'x' }) Press("Clear the done ones", look, p, Modifier.padding(top = 8.dp), fill = false) { keep(orders.filter { it[0] != 'x' }) }
        }
    } }
}
