package dev.crema.launcher

import android.view.KeyEvent
import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.focusable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.nativeKeyCode
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.semantics.SemanticsPropertyKey
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

// A hardware keyboard or a D-pad on home: the arrows move a ring between the tiles, the dock, folders and widgets
// (Compose's own focus search, by where they sit); Enter opens, Menu or Shift+F10 shows the tile's menu, as a hold
// does; Tab and Shift+Tab go from one part of home to the next (the pages, the dock, the search bar)
object Keys {
    enum class Act { OPEN, MENU }
    fun act(code: Int, shift: Boolean): Act? = when (code) {
        KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER, KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_SPACE -> Act.OPEN
        KeyEvent.KEYCODE_MENU -> Act.MENU
        KeyEvent.KEYCODE_F10 -> if (shift) Act.MENU else null
        else -> null
    }
    // the part Tab goes to from part `at` of `n`, or back with Shift
    fun next(at: Int, n: Int, shift: Boolean) = (at + (if (shift) -1 else 1)).mod(n)
}

// whether a tile wears the focus ring; read by the tests
val KeyRing = SemanticsPropertyKey<Boolean>("KeyRing")

// a tile, folder or widget as a keyboard stop: the ring in the accent with an ink edge inside, so it reads on any ground
@Composable
fun Modifier.keyStop(p: Palette, corner: Dp, open: () -> Unit, menu: () -> Unit): Modifier {
    var on by remember { mutableStateOf(false) }
    return semantics { this[KeyRing] = on }
        .onFocusChanged { on = it.isFocused }
        .onKeyEvent { e ->
            if (e.type != KeyEventType.KeyDown) return@onKeyEvent false
            when (Keys.act(e.key.nativeKeyCode, e.isShiftPressed)) { Keys.Act.OPEN -> { open(); true }; Keys.Act.MENU -> { menu(); true }; null -> false }
        }
        .focusable()
        .drawWithContent {
            drawContent()
            if (on) {
                val r = CornerRadius(corner.toPx())
                drawRoundRect(p.accent, cornerRadius = r, style = Stroke(3.dp.toPx()))
                drawRoundRect(p.ink, topLeft = androidx.compose.ui.geometry.Offset(3.dp.toPx(), 3.dp.toPx()),
                    size = androidx.compose.ui.geometry.Size(size.width - 6.dp.toPx(), size.height - 6.dp.toPx()), cornerRadius = r, style = Stroke(1.dp.toPx()))
            }
        }
}

// one part of home for Tab: a focus group with its requester; Tab asks the next part's, Shift+Tab the one before
fun Modifier.keyPart(parts: List<FocusRequester>, at: Int): Modifier = focusRequester(parts[at])
    .onPreviewKeyEvent { e ->
        if (e.type != KeyEventType.KeyDown || e.key.nativeKeyCode != KeyEvent.KEYCODE_TAB) false
        else { runCatching { parts[Keys.next(at, parts.size, e.isShiftPressed)].requestFocus() }; true }
    }
    .focusGroup()
