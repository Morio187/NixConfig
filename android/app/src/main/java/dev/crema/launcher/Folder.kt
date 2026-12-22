package dev.crema.launcher

import androidx.compose.ui.platform.testTag
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.TextStyle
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
    fun title(ctx: android.content.Context, apps: List<LauncherActivityInfo>): String = name.ifEmpty {
        apps.mapNotNull { android.content.pm.ApplicationInfo.getCategoryTitle(ctx, it.applicationInfo.category)?.toString() }
            .groupingBy { it }.eachCount().maxByOrNull { it.value }?.key ?: "Tools"
    }
    companion object {
        // anything malformed is no folder; empty or blank app keys inside one are dropped (FolderTest)
        fun of(entry: String): Folder? = entry.split("\t").takeIf { it.size >= 2 && it[0] == "folder" }
            ?.let { Folder(it[1].trim(), it.drop(2).filter { k -> k.isNotBlank() && k != "~" }) }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun FolderTile(f: Folder, apps: List<LauncherActivityInfo>, look: Look, p: Palette, open: () -> Unit) {
    val shape = RoundedCornerShape((14 * look.world.round).dp)
    Column(Modifier.testTag("folder-tile").combinedClickable(onClick = open, onLongClick = open), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(52.dp).background(p.sunken, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape).padding(5.dp)) {
            apps.take(4).forEachIndexed { i, a ->
                // each mini icon under its own key: glyph() remembers, and a folder's apps change (the crash was this)
                androidx.compose.runtime.key(a.componentName.flattenToString() + "#" + a.user.hashCode()) {
                    val g = glyph(a) // the same themed glyph as the app's own tile
                    if (g != null) Image(g, null, Modifier.size(13.dp).align(listOf(Alignment.TopStart, Alignment.TopEnd, Alignment.BottomStart, Alignment.BottomEnd)[i]),
                        colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(p.ink))
                }
            }
        }
        Text(f.title(androidx.compose.ui.platform.LocalContext.current, apps), color = p.ink, fontFamily = look.world.ui, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
            modifier = Modifier.width(72.dp).padding(top = 4.dp), textAlign = TextAlign.Center)
    }
}

@Composable
fun FolderSheet(f: Folder, apps: List<LauncherActivityInfo>, launcher: LauncherApps, look: Look, p: Palette,
                rename: (String) -> Unit, takeOut: (LauncherActivityInfo) -> Unit, close: () -> Unit) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    var name by remember(f) { mutableStateOf(f.title(ctx, apps)) }
    val shape = RoundedCornerShape((18 * look.world.round).dp)
    Box(Modifier.fillMaxSize().background(p.surface.copy(alpha = 0.55f)).combinedClickableNoRipple(close), contentAlignment = Alignment.Center) {
        Column(Modifier.fillMaxWidth(0.86f).background(p.raised, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape).padding(18.dp)) {
            val focus = androidx.compose.ui.platform.LocalFocusManager.current
            // Done puts the keyboard away and leaves the name as typed
            BasicTextField(name, { name = it; if (it.isNotBlank()) rename(it.trim()) }, singleLine = true,
                keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(imeAction = androidx.compose.ui.text.input.ImeAction.Done),
                keyboardActions = androidx.compose.foundation.text.KeyboardActions(onDone = { focus.clearFocus() }),
                textStyle = TextStyle(color = p.ink, fontFamily = look.world.display, fontSize = 22.sp, textAlign = TextAlign.Center),
                cursorBrush = SolidColor(p.accent), modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp).testTag("folder-name"))
            LazyVerticalGrid(GridCells.Fixed(4), verticalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.testTag("folder")) {
                items(apps, key = { it.componentName.flattenToString() + "#" + it.user.hashCode() }) { a ->
                    Tile(a, launcher, look, p, label = true, pinned = true, extra = listOf("Take out of folder" to { takeOut(a) })) {}
                }
            }
        }
    }
}

// a tap on the dimmed home around an open folder closes it
@OptIn(ExperimentalFoundationApi::class)
private fun Modifier.combinedClickableNoRipple(onClick: () -> Unit) = this.combinedClickable(onClick = onClick, indication = null, interactionSource = null)
