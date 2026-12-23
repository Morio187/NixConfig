package dev.crema.launcher

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// The Pixel's search bar under the dock, only when Home settings turn it on (page 1 and home stay as they were without
// it): the look's glass with a magnifier, and a tap opens the drawer with its search ready, as "Swipe down opens: Search"
@Composable
fun HomeSearchBar(look: Look, p: Palette, radius: Dp, open: () -> Unit) {
    val shape = RoundedCornerShape(radius * 2) // a pill, in the look's own roundness
    Row(Modifier.fillMaxWidth().padding(top = 8.dp).testTag("home-search").background(p.glass, shape)
        .border(look.world.border.dp, p.inkFaint.copy(alpha = 0.3f), shape)
        .keyStop(p, radius * 2, open, open).focusProperties { canFocus = false }.clickable(role = Role.Button, onClick = open) // one keyboard stop, ringed (Keys.kt)
        .padding(horizontal = 18.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        val ink = p.inkSoft
        Canvas(Modifier.size(18.dp)) {
            val w = 2.dp.toPx()
            drawCircle(ink, size.minDimension * 0.33f, Offset(size.width * 0.42f, size.height * 0.42f), style = Stroke(w))
            drawLine(ink, Offset(size.width * 0.66f, size.height * 0.66f), Offset(size.width * 0.94f, size.height * 0.94f), w)
        }
        Spacer(Modifier.width(12.dp))
        Text(look.world.word("search", Words.of("Search")), color = ink, fontFamily = look.world.ui, fontSize = 16.sp)
    }
}
