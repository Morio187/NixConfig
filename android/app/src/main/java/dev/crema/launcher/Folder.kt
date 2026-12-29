package dev.crema.launcher

import androidx.compose.ui.platform.testTag
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.drawable.toBitmap

// A folder is one home entry: "folder\t<name>\t<app key>\t<app key>…" (HomeActivity's pins). On home it is a plate with
// up to four of its apps small; a tap opens it over home, where its name can be changed and its apps opened.
data class Folder(val name: String, val keys: List<String>) {
    fun entry() = (listOf("folder", name) + keys).joinToString("\t")
    // an unnamed folder (name "") is called after its apps: their most common Android category, else "Tools"; it
    // follows them as apps come and go, until the user names it
    // unnamed, as the Pixel names one: the short word for a category most of its apps share, else "Folder" (never a list)
    fun title(apps: List<LauncherActivityInfo>): String = name.ifEmpty { suggested(apps.map { it.applicationInfo.category }) }
    companion object {
        fun kind(a: LauncherActivityInfo) = shortCategory[a.applicationInfo.category] ?: Orders.OTHER
        // the suggested name from its apps' Android categories (ApplicationInfo.category): one most of them share, else "Folder"
        fun suggested(categories: List<Int>): String = categories.mapNotNull { shortCategory[it] }.groupingBy { it }.eachCount()
            .entries.firstOrNull { it.value * 2 > categories.size }?.key ?: "Folder"
        const val PAGE = 16 // apps a page of an open folder holds, 4 × 4 as the Pixel's; more turn into pages
        private val shortCategory = mapOf(
            android.content.pm.ApplicationInfo.CATEGORY_GAME to "Games", android.content.pm.ApplicationInfo.CATEGORY_AUDIO to "Music", android.content.pm.ApplicationInfo.CATEGORY_VIDEO to "Entertainment", android.content.pm.ApplicationInfo.CATEGORY_IMAGE to "Photos",
            android.content.pm.ApplicationInfo.CATEGORY_SOCIAL to "Social", android.content.pm.ApplicationInfo.CATEGORY_NEWS to "News", android.content.pm.ApplicationInfo.CATEGORY_MAPS to "Travel", android.content.pm.ApplicationInfo.CATEGORY_PRODUCTIVITY to "Productivity",
            android.content.pm.ApplicationInfo.CATEGORY_ACCESSIBILITY to "Accessibility")
        // a list of home's entries without the apps that are gone: a folder loses them, one app left stands alone in its
        // place, none left and the folder goes; `gap` stands where something went ("~" on an app page, nothing elsewhere)
        fun purge(l: List<String>, gone: (String) -> Boolean, gap: String? = null): List<String> = l.flatMap { e ->
            val f = of(e)
            val left = f?.keys?.filterNot(gone)
            when {
                f != null && left!!.size == f.keys.size -> listOf(e)
                f != null && left!!.size > 1 -> listOf(Folder(f.name, left).entry())
                f != null && left!!.size == 1 -> left
                f != null || gone(e) -> listOfNotNull(gap)
                else -> listOf(e)
            }
        }
        // anything malformed is no folder; empty or blank app keys inside one are dropped (FolderTest)
        fun of(entry: String): Folder? = entry.split("\t").takeIf { it.size >= 2 && it[0] == "folder" }
            ?.let { Folder(it[1].trim(), it.drop(2).filter { k -> k.isNotBlank() && k != "~" }) }
    }
}

// The drawer's folders hold app keys only: an app in one leaves the drawer's list but stays installed, in the search and on
// home; taking it out or deleting the folder puts it back in the list. Folders here never touch home's entries
object DrawerFolders {
    // into folder i, or a new unnamed one at the end (i null); out of any other first: an app sits in one folder at most
    fun put(l: List<Folder>, k: String, i: Int?): List<Folder> {
        val out = takeOut(l, k)
        return if (i == null || i !in out.indices) out + Folder("", listOf(k)) else out.mapIndexed { j, f -> if (j == i) Folder(f.name, f.keys + k) else f }
    }
    // out of every folder; a folder left empty goes
    fun takeOut(l: List<Folder>, k: String): List<Folder> = l.map { Folder(it.name, it.keys - k) }.filter { it.keys.isNotEmpty() }
    fun delete(l: List<Folder>, i: Int): List<Folder> = l.filterIndexed { j, _ -> j != i }
    fun rename(l: List<Folder>, i: Int, name: String): List<Folder> = l.mapIndexed { j, f -> if (j == i) Folder(name, f.keys) else f }
    // the apps the drawer's list shows: all but those inside a folder
    fun <T> loose(apps: List<T>, l: List<Folder>, key: (T) -> String): List<T> { val inside = l.flatMap { it.keys }.toSet(); return apps.filter { key(it) !in inside } }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun FolderTile(f: Folder, apps: List<LauncherActivityInfo>, look: Look, p: Palette, drag: DragState, dragKey: String, source: String,
               target: Boolean, onWall: Boolean, moves: List<Pair<String, () -> Unit>> = emptyList(), removeLabel: String = "Remove from home", onRemove: () -> Unit, open: () -> Unit) {
    val tileScale = LocalTileScale.current // drawn smaller on a full page: where its plate really is
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val ip = IconPrefs.of(ctx); val side = 52.dp * ip.scale // Home settings' size and shape, as an app's tile
    val shape = RoundedCornerShape(ip.corner(look, side))
    // as an app's tile (Tile, the Pixel's): a tap opens, a hold shows its menu, a hold then a move carries it
    var menu by remember { mutableStateOf(false) }
    val haptics = androidx.compose.ui.platform.LocalHapticFeedback.current
    val origin = remember { arrayOf(androidx.compose.ui.geometry.Offset.Zero, androidx.compose.ui.geometry.Offset.Zero) } // the tile's, its plate's
    val moving = androidx.compose.runtime.rememberUpdatedState(LocalMoving.current)
    Box {
        androidx.compose.material3.DropdownMenu(menu, { menu = false }, containerColor = p.raised, shape = RoundedCornerShape((10 * look.world.round).dp),
            border = androidx.compose.foundation.BorderStroke(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f))) { LookText(look) {
            for ((label, act) in listOf("Open" to open, removeLabel to onRemove))
                androidx.compose.material3.DropdownMenuItem(text = { Text(Words.of(label), color = p.ink, fontFamily = look.world.ui, fontSize = 15.sp) }, onClick = { menu = false; act() })
        } }
    }
    val toWindow = remember { ToWindow() }
    Column(Modifier.testTag("folder-tile").onGloballyPositioned { toWindow.at = it }
        // TalkBack: a double tap opens it, a hold its menu, and its actions move it as a carry would (Moves.kt)
        .semantics { onClick { open(); true }; onLongClick { menu = true; true }
            if (moves.isNotEmpty()) customActions = moves.map { (l, act) -> androidx.compose.ui.semantics.CustomAccessibilityAction(l) { act(); true } } }
        .keyStop(p, ip.corner(look, side), open) { menu = true } // a keyboard's Enter and Menu (Keys.kt)
        .pointerInput(dragKey, drag) {
            tileGesture(
                onTap = { if (!drag.dragging) open() }, // a second finger while carrying: never opens the folder
                onHold = { Haptics.play(haptics, androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress, "hold"); menu = true },
                onLift = { at -> if (!HomePrefs.locked(ctx)) { menu = false; val ts = tileScale; val o = ts?.drawn(origin[1]) ?: origin[1]; drag.start(dragKey, source, at, at - o, ts?.f?.invoke() ?: 1f) } },
                onCarry = { at -> drag.move(at) },
                onDrop = { drag.finish() },
                origin = toWindow,
                moving = { moving.value() },
            )
        }
        .graphicsLayer { alpha = if (drag.key == dragKey && drag.dragging) 0.25f else 1f },
        horizontalAlignment = Alignment.CenterHorizontally) {
        // an app's plate, a touch lighter, with its first four glyphs 2×2 (the Pixel's)
        Box(Modifier.size(side).onGloballyPositioned { origin[1] = it.positionInWindow() }.dropRing(target, p.accent, ip.corner(look, side))
            .background(androidx.compose.ui.graphics.lerp(p.raised, p.ink, 0.08f), shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape).padding(4.dp)) {
            apps.take(4).forEachIndexed { i, a ->
                // each mini icon under its own key: glyph() remembers, and a folder's apps change (the crash was this)
                androidx.compose.runtime.key(a.componentName.flattenToString() + "#" + a.user.hashCode()) {
                    val g = glyph(a) // the same themed glyph as the app's own tile
                    if (g != null) Image(g, null, Modifier.size(20.dp).align(listOf(Alignment.TopStart, Alignment.TopEnd, Alignment.BottomStart, Alignment.BottomEnd)[i]),
                        colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(p.ink))
                }
            }
            // any app inside with a dot: the folder wears one, as on the Pixel
            if (apps.any { Dots.has(it) })
                Box(Modifier.align(Alignment.TopEnd).size(10.dp).background(p.accent, RoundedCornerShape(5.dp)).testTag("dot"))
        }
        if (ip.labels) ContrastLabel(f.title(apps), look, p, onWall)
    }
}

@Composable
fun FolderSheet(f: Folder, apps: List<LauncherActivityInfo>, launcher: LauncherApps, look: Look, p: Palette,
                drag: DragState, away: Boolean, panel: Modifier, pinned: (LauncherActivityInfo) -> Boolean = { true }, rename: (String) -> Unit, takeOut: (LauncherActivityInfo) -> Unit, remove: (LauncherActivityInfo) -> Unit, close: () -> Unit) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    var name by remember(f) { mutableStateOf(f.title(apps)) }
    val shape = lookShape(look, (18 * look.world.round).dp)
    // an app carried past the folder's edge: the folder goes from behind the finger but stays composed, its tile's gesture
    // still carrying the app; over the folder it takes a new place among its apps ("fold", "fold:<app key>": DragState.target)
    androidx.compose.runtime.DisposableEffect(away) { if (away) drag.targets.keys.removeAll { it.startsWith("fold") }; onDispose { drag.targets.keys.removeAll { it.startsWith("fold") } } }
    Box(Modifier.fillMaxSize().graphicsLayer { alpha = if (away) 0f else 1f }.background(Color.Black.copy(alpha = 0.35f)).combinedClickableNoRipple(close), contentAlignment = Alignment.Center) {
        Column(Modifier.fillMaxWidth(0.86f).then(panel).onGloballyPositioned { if (!away) drag.targets["fold"] = it.boundsInWindow() }.background(p.raised, shape).lookSurface(look, p, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape).lookInset(look).lookPad(look).padding(18.dp)) {
            val focus = androidx.compose.ui.platform.LocalFocusManager.current
            val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
            // an app lifted (the folder stays composed, and hides once it is carried out): the keyboard goes
            androidx.compose.runtime.LaunchedEffect(away || drag.dragging) { if (away || drag.dragging) { keyboard?.hide(); focus.clearFocus() } }
            // Done puts the keyboard away and leaves the name as typed
            BasicTextField(name, { name = it; if (it.isNotBlank()) rename(it.trim()) }, singleLine = true,
                keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(imeAction = androidx.compose.ui.text.input.ImeAction.Done),
                keyboardActions = androidx.compose.foundation.text.KeyboardActions(onDone = { focus.clearFocus() }),
                textStyle = TextStyle(color = p.ink, fontFamily = look.world.display, fontSize = 22.sp.base, textAlign = TextAlign.Center),
                cursorBrush = SolidColor(p.accent), modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp).testTag("folder-name"))
            // more than a page's apps: pages side by side with dots under them, as the Pixel's folder
            // shortcut: an app carried inside doesn't turn the folder's pages (swipe to its page first); add an edge flip if missed
            val chunks = apps.chunked(Folder.PAGE).ifEmpty { listOf(emptyList()) }
            val pages = androidx.compose.foundation.pager.rememberPagerState { chunks.size }
            androidx.compose.runtime.CompositionLocalProvider(LocalMoving provides { pages.isScrollInProgress }) {
            androidx.compose.foundation.pager.HorizontalPager(pages, Modifier.testTag("folder"), verticalAlignment = Alignment.Top) { pg ->
            LazyVerticalGrid(GridCells.Fixed(4), userScrollEnabled = false, verticalArrangement = Arrangement.spacedBy(14.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(bottom = 6.dp), modifier = Modifier.testTag("folder-page-$pg")) { // room for the last names' tails
                items(chunks[pg], key = { it.componentName.flattenToString() + "#" + it.user.hashCode() }) { a ->
                    val k = a.componentName.flattenToString() + "#" + a.user.hashCode()
                    androidx.compose.runtime.DisposableEffect(k) { onDispose { drag.targets.remove("fold:$k") } }
                    Box(Modifier.onGloballyPositioned { if (!away) drag.targets["fold:$k"] = it.boundsInWindow() }) {
                        Tile(a, launcher, look, p, label = true, pinned = pinned(a), extra = listOf("Take out of folder" to { takeOut(a) }),
                            drag = drag, dragKey = k, source = "folder:" + f.entry()) { remove(a) }
                    }
                }
            }
            }
            }
            if (chunks.size > 1) androidx.compose.foundation.layout.Row(Modifier.fillMaxWidth().padding(top = 10.dp).testTag("folder-dots"), horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally)) {
                repeat(chunks.size) { i -> Box(Modifier.size(7.dp).background(if (i == pages.currentPage) p.ink else p.inkFaint.copy(alpha = 0.5f), RoundedCornerShape(4.dp))) }
            }
        }
    }
}

// a tap on the dimmed home around an open folder closes it
@OptIn(ExperimentalFoundationApi::class)
private fun Modifier.combinedClickableNoRipple(onClick: () -> Unit) = this.combinedClickable(onClick = onClick, indication = null, interactionSource = null)

// the ring round a plate that a carried app would join (its middle under the finger)
fun Modifier.dropRing(on: Boolean, color: androidx.compose.ui.graphics.Color, corner: androidx.compose.ui.unit.Dp) = if (!on) this else drawBehind {
    val out = 4.dp.toPx()
    drawRoundRect(color, androidx.compose.ui.geometry.Offset(-out, -out), androidx.compose.ui.geometry.Size(size.width + 2 * out, size.height + 2 * out),
        androidx.compose.ui.geometry.CornerRadius(corner.toPx() + out), style = androidx.compose.ui.graphics.drawscope.Stroke(2.dp.toPx()))
}

// "Put in a folder" from a drawer app's menu: its folders by name, then a new one; a tap outside leaves it where it was
@Composable
fun FolderPick(names: List<String>, look: Look, p: Palette, radius: androidx.compose.ui.unit.Dp, pick: (Int?) -> Unit, close: () -> Unit) {
    val shape = lookShape(look, (18 * look.world.round).dp)
    Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.35f)).combinedClickableNoRipple(close), contentAlignment = Alignment.Center) {
        Column(Modifier.fillMaxWidth(0.86f).testTag("folder-pick").background(p.raised, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape)
            .verticalScroll(androidx.compose.foundation.rememberScrollState()).padding(12.dp)) {
            Text(Words.of("Put in a folder"), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp, modifier = Modifier.padding(8.dp))
            for ((i, n) in names.withIndex() + IndexedValue(-1, Words.of("New folder")))
                Text(n, color = if (i < 0) p.accent else p.ink, fontFamily = look.world.ui, fontSize = 16.sp, modifier = Modifier.fillMaxWidth()
                    .heightIn(min = 48.dp).clip(RoundedCornerShape(radius)).clickable { pick(i.takeIf { it >= 0 }) }.padding(horizontal = 8.dp, vertical = 12.dp))
        }
    }
}
