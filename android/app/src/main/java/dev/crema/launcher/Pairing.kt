package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Pairing with the laptop: `node crema/sync/laptop.mjs pair` shows a QR code; the phone's camera reads it and copies its
// text, which is pasted here. No camera code of crema's own, and the code never leaves this screen and the keystore.
@Composable
fun Pairing(look: Look, p: Palette, radius: Dp, done: (Boolean) -> Unit) {
    val ctx = LocalContext.current
    var code by remember { mutableStateOf("") }
    var wrong by remember { mutableStateOf(false) }
    Box(Modifier.fillMaxSize().background(p.surface.copy(alpha = 0.6f)).clickable { done(false) }, contentAlignment = Alignment.Center) {
        Column(Modifier.fillMaxWidth(0.88f).background(p.raised, RoundedCornerShape(radius)).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), RoundedCornerShape(radius))
            .clickable(enabled = false) {}.padding(18.dp)) {
            Text("Pair with the laptop", color = p.ink, fontFamily = look.world.display, fontSize = 22.sp)
            Text("On the laptop run crema's pairing (node crema/sync/laptop.mjs pair), scan its QR code with the camera, copy the text and paste it here.",
                color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(vertical = 10.dp))
            BasicTextField(code, { code = it; wrong = false }, textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 13.sp),
                cursorBrush = SolidColor(p.accent), modifier = Modifier.fillMaxWidth().background(p.sunken, RoundedCornerShape(radius)).padding(12.dp))
            if (wrong) Text("That isn't a crema pairing code.", color = p["cherry"], fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.padding(top = 8.dp))
            Text("Pair", color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp,
                modifier = Modifier.padding(top = 14.dp).align(Alignment.End).background(p.accent, RoundedCornerShape(radius))
                    .clickable { if (Sync.pair(ctx, code)) done(true) else wrong = true }.padding(horizontal = 18.dp, vertical = 10.dp))
        }
    }
}
