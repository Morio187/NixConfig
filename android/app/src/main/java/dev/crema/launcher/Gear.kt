package dev.crema.launcher

import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONArray
import org.json.JSONObject

private fun JSONArray.objects() = List(length()) { getJSONObject(it) }
private val DYES = listOf("Red", "Green", "Amber", "Blue", "Plum") // Skins.js gearColours, for TalkBack

// The accessories, as the laptop's AccessoriesTab.qml: each on the café's own cat, bought with beans, one per slot, in five colours.
@Composable
internal fun GearTab(look: Look, p: Palette, v: ClubView, c: TinCounter, r: Dp, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    val ctx = androidx.compose.ui.platform.LocalContext.current
    LaunchedEffect(v, CatJs.lost.intValue) { c.read() }
    val g = c.gear
    if (g == null) {
        if (c.asked) Text(Words.of("The accessories come here once the laptop has synced again."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.padding(6.dp))
        return
    }
    var only by remember { mutableStateOf("head") } // a slot, or "mine"
    val beans = g.getLong("beans"); val wearing = g.getJSONObject("wearing")
    val slots = g.getJSONArray("slots").objects()
    val slot = slots.firstOrNull { it.getString("id") == only }
    val shown = slots.filter { slot == null || it === slot }.flatMap { s -> s.getJSONArray("items").objects().filter { slot != null || it.getBoolean("mine") }.map { s to it } }
    fun order(fn: String, kind: String) { if (c.free(kind)) { Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); c.order(fn, kind, 1, done) } }
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            (slots.map { it.getString("id") to (slotWords[it.getString("id")]?.let { r -> androidx.compose.ui.res.stringResource(r) } ?: it.getString("name")) } + ("mine" to Words.of("Mine · %1\$d").format(g.getInt("have")))).forEach { (id, name) ->
                val on = only == id
                Text(name, color = if (on) p.accentInk else p.ink, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 1,
                    modifier = Modifier.clip(CircleShape).background(if (on) p.accent else p.raised).selectable(on, role = Role.Tab) { only = id }.padding(horizontal = 12.dp, vertical = 7.dp).testTag("slot-$id"))
            }
        }
        LazyVerticalGrid(GridCells.Fixed(2), Modifier.fillMaxSize().testTag("club-gear"), contentPadding = pageEnd(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item(span = { GridItemSpan(2) }) {
                Column(Modifier.padding(horizontal = 4.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(Words.of("%1\$s to spend · %2\$d of %3\$d owned").format(some(beans, "bean", "beans", ctx), g.getInt("have"), g.getInt("total")), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
                    val worn = slot?.getString("worn")
                    val stack = LocalDensity.current.fontScale >= 1.5f // the name over the dots, which leave it too little beside them
                    @Composable fun name(m: Modifier) = Text(slot!!.getJSONArray("items").objects().first { it.getString("id") == worn }.getString("name"), m, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp)
                    if (slot?.getBoolean("coloured") == true && stack) name(Modifier)
                    if (slot?.getBoolean("coloured") == true) Row(verticalAlignment = Alignment.CenterVertically) {
                        val colours = g.getJSONArray("colours")
                        if (!stack) name(Modifier.weight(1f))
                        for (i in 0 until colours.length()) {
                            val dye = colours.getString(i); val on = dye == slot.getString("c")
                            Box(Modifier.size(48.dp).clip(CircleShape).selectable(on, role = Role.RadioButton) { if (!on) order("accWear", "$only|$worn|$dye") }
                                .semantics { contentDescription = DYES.getOrNull(i)?.let { Words.of(ctx, it) } ?: Words.of(ctx, "Colour %1\$d").format(i + 1) }.testTag("dye-$i"), contentAlignment = Alignment.Center) {
                                Box(Modifier.size(32.dp).then(if (on) Modifier.border(2.dp, p.ink, CircleShape) else Modifier).padding(5.dp).clip(CircleShape).background(hex(dye)))
                            }
                        }
                    }
                    if (shown.isEmpty()) Text(Words.of("Nothing bought yet."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp)
                    if (c.failed) Text(Words.of("That didn't go through, and nothing was spent. Try again in a moment."), color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp)
                }
            }
            items(shown, key = { it.second.getString("id") }) { (s, a) ->
                val id = a.getString("id"); val at = s.getString("id"); val mine = a.getBoolean("mine"); val worn = s.getString("worn") == id; val price = a.getLong("price")
                val dye = if (worn) s.getString("c") else a.getString("c")
                val on = remember(g, id) { JSONObject(wearing.toString()).put(at, JSONObject().put("id", id).put("c", dye)).toString() }
                Column(Modifier.clip(RoundedCornerShape(r)).background(p.raised).then(if (worn) Modifier.border(2.dp, p.accent, RoundedCornerShape(r)) else Modifier).padding(10.dp).testTag("acc-$id"),
                    horizontalAlignment = Alignment.CenterHorizontally) {
                    // the room over its ears is for the hats
                    SkinPreview(v.equipped, v.wornShiny, p["shadow"], Modifier.fillMaxWidth().padding(top = 22.dp).aspectRatio(30f / 16f), on)
                    // one text, so that a card keeps three lines of room whatever its name needs: a row's buttons stay level
                    Text(buildAnnotatedString {
                        append(a.getString("name"))
                        a.getString("move").let { if (it.isNotEmpty()) withStyle(SpanStyle(p.inkSoft, 12.sp, FontWeight.Normal)) { append("\n" + Words.of("Teaches: %1\$s").format(it)) } }
                    }, color = p.ink, fontFamily = look.world.ui, fontWeight = FontWeight.Medium, fontSize = 14.sp, lineHeight = 18.sp, minLines = 3, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 6.dp, bottom = 2.dp))
                    val wide = Modifier.fillMaxWidth().testTag("acc-go-$id")
                    if (mine) Press(Words.of(if (worn) "Take off" else "Wear"), look, p, wide, fill = !worn) { order("accWear", if (worn) "$at||" else "$at|$id|$dye") }
                    else Twice(Words.of("Buy · %1\$s").format(grouped(price)), Words.of("Press again"), id, look, p, wide, on = beans >= price) { order("accBuy", id) }
                }
            }
        }
    }
}

// the gear's slots on screen, by their id: "Back" is a slot here, not the way back (Words' "Back")
private val slotWords = mapOf("head" to R.string.w_slot_n_head, "face" to R.string.w_slot_n_face, "neck" to R.string.w_slot_n_neck,
    "back" to R.string.w_slot_n_back, "paw" to R.string.w_slot_n_paw)
