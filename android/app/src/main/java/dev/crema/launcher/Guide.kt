package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import kotlinx.coroutines.launch

// The house guide, as crema/modules/guide/Guide.js on the laptop: every feature by its name and what it does.
// A new feature on the phone gets its line here.
internal val guide: List<Pair<String, List<Pair<String, String>>>> = listOf(
    "Getting around" to listOf(
        "Pages" to "Swipe left or right. The first page has the clock and the cat, the others hold your apps.",
        "All apps" to "Swipe up anywhere on home. Swipe down on the list, or go back, to close it.",
        "Swipe down" to "Opens your notifications, or the search. Pick which in Home settings → Gestures.",
        "Home's menu" to "Hold an empty spot on home. Looks, wallpaper, widgets and settings are in there; the papers, Today and the control centre are under More.",
        "Double tap to sleep" to "Off at first. Turn it on in Home settings → Gestures.",
    ),
    "Arranging home" to listOf(
        "Move an app" to "Hold it and carry it. Faint dots show the free places, and it snaps to the one that lights up.",
        "Move several at once" to "Carry one app and tap the others with a second finger.",
        "Remove or uninstall" to "Carry an app to the top of the screen. Removing can be undone for about five seconds.",
        "Folders" to "Let an app go on another app's middle. Tap the folder's name to change it. Hold an app inside for Take out.",
        "App pages" to "Add, delete and reorder pages in Home settings → App pages.",
        "Lock the layout" to "Home settings → Lock home screen layout keeps everything in its place.",
        "App shortcuts" to "Hold an app for its shortcuts. Hold a shortcut to pin it to home.",
        "Notification dots" to "A dot marks an app, or a folder, with something new. It needs notification access.",
    ),
    "The top of home" to listOf(
        "Clock, date and alarm" to "Tap the clock for the clock app, the date for the calendar, the alarm for your alarms.",
        "Weather" to "The weather now, with rain on its way and sunrise or sunset when they are close.",
        "Warnings and bad air" to "Official weather warnings for where you are, and a line when the air is bad.",
        "Next event" to "What is next in your calendar. Tap it to open it.",
        "Battery, flashlight and timer" to "Charging, a light left on (tap to turn it off) and a running timer.",
        "Now playing and birthdays" to "The song that plays, and whose birthday is today or tomorrow.",
        "Choose the lines" to "Home settings → At a glance has a switch for each one.",
        "Morning menu" to "Your first look at home from five in the morning shows the day on one card.",
    ),
    "Finding things" to listOf(
        "Search" to "Type in the app list. The search key opens the first app. Small typos are fine.",
        "Jump to a letter" to "Hold the right edge of the app list and slide.",
        "Sort and suggestions" to "Sort by name, by newest, by use or by kind (a named shelf each), and show the apps you used last. Both are in Home settings → App drawer.",
        "Your shelf" to "Hold an app in the list and pick \"Keep on the shelf\". Up to five stay above the list.",
        "Kinds of apps" to "Type a kind, such as \"games\", \"music\" or \"photos\".",
        "Contacts, calendar and settings" to "Search finds people to call or message, events and Android's settings pages.",
        "Sums, units and time zones" to "Type a sum, a conversion or a time somewhere else. The search key copies the answer.",
        "Emoji" to "Type \"emoji\" and a name, such as \"emoji cat\". Tap one to copy it.",
        "Notifications" to "Type @ and a word to search the ones still waiting. A tap opens one. Needs notification access. For cleared ones, type \"history\".",
        "Voice and Lens" to "The two buttons in the empty search field.",
        "Work apps" to "They have their own tab, where you can pause them.",
        "Hide an app" to "Home settings → Hidden apps takes it out of the app list.",
    ),
    "Looks and wallpaper" to listOf(
        "Looks" to "Hold home → Looks. Star the ones you like, or tap Surprise me. On a paired phone the laptop unlocks them.",
        "Another look at night" to "Home settings → Look: one look for light, one for dark.",
        "Phone colours" to "Android's own colours can follow the look.",
        "Wallpaper" to "Hold home → Wallpaper. Take the look's, or your own photo, and dim or tint it.",
        "Wallpaper follows the day" to "Rose at dawn, amber at dusk and darker at night.",
        "Less motion" to "Home settings → Look. Panels snap into place and the cat rests.",
    ),
    "The cat" to listOf(
        "The cat's place" to "Hold home → The cat's place. Tap or fling its toys, tap the basket to put them away, tap Treat to feed it.",
        "Play" to "Hold the floor and move your finger for the wand. Tap the post, the basket or the lamp.",
    ),
    "Café club" to listOf(
        "Pair with the laptop" to "Home settings → Pair with the laptop. The club, its beans and its unlocked looks then come along.",
        "Profile" to "Your level, the bean jar, the cat's name and your days.",
        "Collection" to "Every skin and its odds. Hold one to wear or roast it, and wish for up to three you miss.",
        "Tins" to "Order and open tins, trade spares in, and read the tin diary.",
        "Gear and sets" to "Buy, dye and wear accessories. A complete set teaches the cat a trick.",
        "Achievements, quests and post" to "Medals, today's order and the week's three, and the courier's letters.",
        "Back room" to "Fishing once an hour, and furniture for the cat.",
    ),
    "Papers" to listOf(
        "Napkin" to "One note that is always there. It saves as you type.",
        "Order pad" to "Draw with a finger or a pen. Keep saves the drawing to your pictures.",
        "To-dos" to "Tap one when it's done, tap it again to take that back.",
    ),
    "Widgets and extras" to listOf(
        "Widgets" to "Hold home → Widgets, then carry one onto a page. Hold it there to resize it.",
        "crema's own widgets" to "The cat, the clock, the weather and the glance, in your look.",
        "Screensaver" to "The sleeping cat and the time. Choose it in Android's screensaver settings.",
        "Quick settings tile" to "Add crema's tile in Android's quick settings.",
        "Sounds" to "Home settings → Sounds: the volume, and the cat, the club and the panels one by one.",
        "Screen time" to "Home settings → Apps shows today and the last seven days. It needs usage access.",
        "Uninstall several apps" to "Home settings → Apps → Uninstall apps lists yours, newest first.",
        "Backup" to "Home settings → Backup saves your layout to a file and brings it back.",
    ),
)

// every word typed has to be in the feature's name, its text or its area
internal fun guideFind(q: String) = q.trim().split(Regex("\\s+")).let { words ->
    guide.map { (area, items) -> area to items.filter { (name, text) -> words.all { "$area $name $text".contains(it, true) } } }.filter { it.second.isNotEmpty() }
}

@Composable
fun Guide(look: Look, p: Palette, close: () -> Unit) {
    var q by rememberSaveable { mutableStateOf("") }
    val found = remember(q) { guideFind(q) }
    val list = rememberLazyListState()
    val scope = rememberCoroutineScope()
    val areas = rememberScrollState()
    LaunchedEffect(q) { if (q.isNotEmpty()) list.scrollToItem(0) }
    Dialog(close) {
        Column(Modifier.fillMaxWidth().fillMaxHeight(0.85f).background(p.surface, RoundedCornerShape((10 * look.world.round).dp)).padding(20.dp)) {
            Text(look.world.word("guide", "House guide"), Modifier.semantics { heading() }, color = p.ink, fontFamily = look.world.display, fontSize = 20.sp)
            BasicTextField(
                q, { q = it }, Modifier.fillMaxWidth().padding(top = 8.dp).background(p.sunken, RoundedCornerShape((8 * look.world.round).dp)).padding(horizontal = 14.dp)
                    .testTag("guide-search").semantics { contentDescription = "Find a feature" }, singleLine = true,
                textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp), cursorBrush = SolidColor(p.accent),
                decorationBox = { field -> Box(Modifier.heightIn(min = 48.dp), Alignment.CenterStart) { if (q.isEmpty()) Text("Find a feature…", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp); field() } },
            )
            // the areas, to jump to: each is its heading and its features in the list
            if (q.isBlank()) Row(Modifier.padding(top = 8.dp).drawWithContent {
                drawContent()
                // more areas to the side: the row fades out at that end instead of stopping dead
                if (areas.canScrollForward) drawRect(Brush.horizontalGradient(listOf(p.surface.copy(alpha = 0f), p.surface), size.width - 56.dp.toPx(), size.width))
                if (areas.canScrollBackward) drawRect(Brush.horizontalGradient(listOf(p.surface, p.surface.copy(alpha = 0f)), 0f, 56.dp.toPx()))
            }.horizontalScroll(areas), Arrangement.spacedBy(8.dp)) {
                guide.forEachIndexed { i, (area, _) -> Press(area, look, p, fill = false) { scope.launch { list.scrollToItem(guide.take(i).sumOf { it.second.size + 1 }) } } }
            }
            if (found.isEmpty()) Text("Nothing in the guide matches", Modifier.padding(top = 20.dp), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp)
            LazyColumn(Modifier.fillMaxWidth().weight(1f).padding(top = 8.dp).testTag("guide-list"), list) {
                found.forEach { (area, items) ->
                    item { Text(area, Modifier.padding(top = 16.dp, bottom = 4.dp).semantics { heading() }, color = p.accent, fontFamily = look.world.display, fontSize = 17.sp) }
                    items(items.size) { i ->
                        Column(Modifier.fillMaxWidth().padding(vertical = 8.dp).semantics(mergeDescendants = true) {}) {
                            Text(items[i].first, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                            Text(items[i].second, Modifier.padding(top = 2.dp), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp)
                        }
                    }
                }
            }
        }
    }
}
