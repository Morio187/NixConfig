package dev.crema.launcher

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog

// The laptop's napkin (Napkin.qml): one note on a paper with a turned-up corner, saved as it is typed. It stays on this
// phone. In its own window, so back and a tap beside it put it away, and the keyboard never moves the home behind it
@Composable
fun Napkin(look: Look, p: Palette, close: () -> Unit) {
    val ctx = LocalContext.current
    var text by remember { mutableStateOf(ctx.getSharedPreferences("crema", android.content.Context.MODE_PRIVATE).getString("napkin", "")!!.let { TextFieldValue(it, TextRange(it.length)) }) }
    fun keep(v: TextFieldValue) { text = v; ctx.getSharedPreferences("crema", android.content.Context.MODE_PRIVATE).edit().putString("napkin", v.text).apply() }
    val at = remember { FocusRequester() }
    Dialog(close) { LookText(look) {
        LaunchedEffect(Unit) { at.requestFocus() }
        val fold = 22.dp
        Column(
            Modifier.fillMaxWidth().drawWithContent {
                val f = fold.toPx(); val w = size.width; val h = size.height
                drawPath(Path().apply { moveTo(0f, 0f); lineTo(w, 0f); lineTo(w, h - f); lineTo(w - f, h); lineTo(0f, h); this.close() } /* the outline, not the napkin */, p.surface)
                drawContent()
                drawPath(Path().apply { moveTo(w, h - f); lineTo(w - f, h - f); lineTo(w - f, h); this.close() } /* the outline, not the napkin */, p.sunken)
            }.padding(20.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(look.world.word("napkin", "Napkin"), Modifier.weight(1f), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp.base)
                Dictate(p) { keep(HandOff.said(text, it)) }
            }
            BasicTextField(
                text, { keep(it) },
                Modifier.fillMaxWidth().padding(top = 12.dp).heightIn(min = 120.dp, max = 320.dp).focusRequester(at).testTag("napkin").semantics { contentDescription = "Napkin" },
                textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp, lineHeight = 24.sp), cursorBrush = SolidColor(p.accent),
                decorationBox = { field -> Box { if (text.text.isEmpty()) Text("Jot something down…", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp); field() } },
            )
        }
    } }
}
