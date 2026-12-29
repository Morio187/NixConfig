@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.size
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.LocalDate
import java.time.MonthDay
import java.time.format.TextStyle as Names
import java.util.Locale

// The rest of the club's profile, as ProfileTab.qml has it: the cat's name, the bean jar, the streak and birthday, last week's receipt.

@Composable
internal fun Head(t: String, look: Look, p: Palette, m: Modifier = Modifier) = Text(t, color = p.ink, fontFamily = look.world.display, fontSize = 18.sp.base, modifier = m.padding(bottom = 4.dp))

@Composable
internal fun Note(t: String, look: Look, p: Palette) = Text(t, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(bottom = 4.dp))

@Composable
internal fun CatName(look: Look, p: Palette, v: ClubView, c: TinCounter, card: Modifier, done: suspend () -> Unit) {
    val now = v.o.getString("catName")
    var name by remember(now) { mutableStateOf(now) }
    val focus = LocalFocusManager.current; val feel = LocalHapticFeedback.current
    val ctx = androidx.compose.ui.platform.LocalContext.current
    fun save() { focus.clearFocus(); if (name.trim() != now && c.free(name)) { Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); c.order("nameCat", name, 1, done) } }
    Column(card) {
        Head(Words.of("The cat's name"), look, p)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            BasicTextField(name, { name = it.take(16) }, singleLine = true,
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Done), keyboardActions = KeyboardActions(onDone = { save() }),
                textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp), cursorBrush = SolidColor(p.accent),
                modifier = Modifier.weight(1f).clip(CircleShape).background(p.sunken).heightIn(min = 48.dp).wrapContentHeight().padding(horizontal = 16.dp).testTag("cat-name").semantics { contentDescription = Words.of(ctx, "The cat's name") })
            Press(Words.of("Save"), look, p, Modifier.testTag("cat-name-save"), on = name.trim() != now && c.stock != null) { save() }
        }
    }
}

@Composable
internal fun BeanJar(look: Look, p: Palette, v: ClubView, c: TinCounter, card: Modifier, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    val jar = v.o.getLong("jar"); val beans = v.o.getLong("beans"); val next = v.o.getLong("jarNext")
    val ctx = androidx.compose.ui.platform.LocalContext.current
    fun order(fn: String, n: Long) { if (c.free(fn)) { Haptics.play(feel, HapticFeedbackType.Confirm, "tin"); c.order(fn, "", n.toLong(), fn, done) } }
    Column(card) {
        Head(if (jar > 0) Words.of("%1\$s in the jar").format(some(jar, "bean", "beans", ctx)) else Words.of("The jar is empty"), look, p)
        if (next > 0) Text(Words.of("+%1\$d tomorrow").format(next), color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp)
        Note(Words.of("Each day the beans that sat in it since yesterday grow 1%, up to 30. Take them out whenever you like."), look, p)
        Spacer(Modifier.height(6.dp))
        val on = c.stock != null
        // three across while their words fit on one line each, else on to a second row: no word split inside a button
        FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Press(Words.of("Put in 100"), look, p, Modifier.weight(1f).testTag("jar-100"), fill = false, on = on && beans >= 100) { order("jarPut", 100) }
            Press(Words.of("Put in all"), look, p, Modifier.weight(1f).testTag("jar-all"), fill = false, on = on && beans > 0) { order("jarPut", beans) }
            Press(Words.of("Take out"), look, p, Modifier.weight(1f).testTag("jar-take"), on = on && jar > 0) { order("jarTake", 1) }
        }
        if (c.failed) Text(Words.of("That didn't go through, and nothing was changed. Try again in a moment."), color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(top = 8.dp))
    }
}

@Composable
internal fun Days(look: Look, p: Palette, v: ClubView, c: TinCounter, card: Modifier, done: suspend () -> Unit) {
    val feel = LocalHapticFeedback.current
    val streak = v.o.getLong("streak"); val steps = v.o.getJSONArray("streakAt").let { a -> List(a.length()) { a.getInt(it) } }
    val saved = runCatching { MonthDay.parse("--" + v.o.getString("birthday")) }.getOrNull()
    val ctx = androidx.compose.ui.platform.LocalContext.current
    var at by remember(saved) { mutableStateOf(saved) }
    fun order(day: String) { if (c.free(day)) { Haptics.play(feel, HapticFeedbackType.Confirm, "equip"); c.order("setBirthday", day, 1, done) } }
    Column(card) {
        Head(Words.of("%1\$s in a row").format(some(streak, "day", "days", ctx)), look, p)
        Note(if (streak >= steps.last()) Words.of("Every milestone reached") else Words.of("Streak tins on days %1\$s and %2\$d").format(steps.dropLast(1).joinToString(), steps.last()), look, p)
        Spacer(Modifier.height(12.dp))
        Head(Words.of("Your birthday"), look, p)
        Note(Words.of(if (saved != null) "Its tin comes in the week around it" else "For the birthday tin, a week of it each year"), look, p)
        val d = at
        if (d == null) Press(Words.of("Set the day"), look, p, Modifier.fillMaxWidth().testTag("birthday-set"), fill = false) { at = MonthDay.from(LocalDate.now()) }
        else {
            Turn(d.month.getDisplayName(Names.FULL, Locale.getDefault()), "month", look, p) { at = d.with(d.month.plus(it.toLong())) }
            Turn("${d.dayOfMonth}", "day", look, p) { at = d.withDayOfMonth((d.dayOfMonth - 1 + it).mod(d.month.maxLength()) + 1) }
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Press(Words.of(if (saved == null) "Cancel" else "Remove"), look, p, Modifier.weight(1f).testTag("birthday-none"), fill = false) { if (saved == null) at = null else order("") }
                Press(Words.of("Save"), look, p, Modifier.weight(1f).testTag("birthday-save"), on = d != saved && c.stock != null) { order(d.toString().drop(2)) }
            }
        }
    }
}

@Composable
private fun Turn(value: String, what: String, look: Look, p: Palette, by: (Int) -> Unit) =
    Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Step("‹", Words.of(if (what == "month") "Previous month" else "Previous day"), look, p, true) { by(-1) }
        Text(value, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp, textAlign = TextAlign.Center, modifier = Modifier.weight(1f).testTag("birthday-$what"))
        Step("›", Words.of(if (what == "month") "Next month" else "Next day"), look, p, true) { by(1) }
    }

private val LINES = listOf("Tins opened" to "opened", "New skins" to "count", "Shiny skins" to "shinies", "Pets" to "pets", "Visitors greeted" to "visitors", "Beans earned" to "earned",
    "Bean jar interest" to "interest", "Hours at the counter" to "deskHours", "Levels" to "level", "Cat levels" to "catLevel", "Achievements" to "ach", "Sets completed" to "sets")

@Composable
internal fun Receipt(look: Look, p: Palette, v: ClubView, card: Modifier) = Column(card.testTag("receipt")) {
    val o = v.o.optJSONObject("receipt")
    Head(Words.of("Last week"), look, p)
    if (o == null) Note(Words.of("The first receipt prints next Monday."), look, p)
    else {
        for ((label, key) in LINES) Row(Modifier.fillMaxWidth().padding(vertical = 3.dp).semantics(mergeDescendants = true) {}) {
            Text(Words.of(label), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp, modifier = Modifier.weight(1f))
            Text(grouped(o.optLong(key)), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp)
        }
        Spacer(Modifier.height(6.dp))
        Note(Words.of("%1\$s to %2\$s · thank you for your custom").format(day(o.optString("from")), day(o.optString("to"))), look, p)
    }
}

private fun day(iso: String) = runCatching { LocalDate.parse(iso).let { "${it.month.getDisplayName(Names.SHORT, Locale.getDefault())} ${it.dayOfMonth}" } }.getOrDefault(iso)

// the laptop's loyalty card and the badges on its back (Live.qml, CalendarPage.qml): the laptop stamps and counts, the
// phone shows them (cardOf). A stamp is the laptop card's bean, stamped a little crooked; one to come a dashed ring;
// a badge its enamel pin, or the pin's dashed outline while it is still to earn
@Composable
internal fun Loyalty(look: Look, p: Palette, v: ClubView, card: Modifier) = Column(card.testTag("loyalty")) {
    val o = v.o.optJSONObject("card") ?: return@Column
    val on = o.getInt("on"); val full = o.getLong("full")
    val ctx = androidx.compose.ui.platform.LocalContext.current
    Head(Words.of("Loyalty card"), look, p)
    Note(if (full > 0) Words.of("%1\$s · the laptop's bar cup pours a swan").format(some(full, "full card", "full cards", ctx)) else Words.of("A stamp for each brew or rebuild on the laptop · ten fill the card"), look, p)
    Row(Modifier.fillMaxWidth().padding(vertical = 12.dp).semantics(mergeDescendants = true) { contentDescription = Words.of(ctx, "%1\$d of 10 stamps").format(on) }, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        repeat(10) { i ->
            Canvas(Modifier.weight(1f).aspectRatio(1f)) {
                if (i < on) rotate(90f + ((i + 1) * 47) % 40 - 20f) { coffee(Markers.bean, true, p.accent, p.raised) }
                else drawCircle(p.inkFaint, size.minDimension / 2 - 1.dp.toPx(), style = Stroke(1.2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(2.5.dp.toPx(), 2.5.dp.toPx()))))
            }
        }
    }
    val badges = o.getJSONArray("badges")
    for (i in 0 until badges.length()) {
        val b = badges.getJSONObject(i); val got = b.getBoolean("got"); val id = b.getString("id")
        Row(Modifier.fillMaxWidth().padding(vertical = 4.dp).testTag("badge-$id").semantics(mergeDescendants = true) { stateDescription = Words.of(ctx, if (got) "earned" else "not yet") },
            verticalAlignment = Alignment.CenterVertically) {
            Drawn("pin-$id" + if (got) "" else "-blank", Modifier.size(40.dp))
            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                Text(b.getString("title"), color = if (got) p.ink else p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp)
                Text(b.getString("sub"), color = p.inkFaint, fontFamily = look.world.ui, fontSize = 12.sp)
            }
        }
    }
}
