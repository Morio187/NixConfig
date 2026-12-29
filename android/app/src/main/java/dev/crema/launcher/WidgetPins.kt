package dev.crema.launcher

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.pm.LauncherApps
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.drawable.toBitmap

// What the system opens when an app asks to pin one of its widgets (AppWidgetManager.requestPinAppWidget, the
// CONFIRM_PIN_APPWIDGET action): the widget's preview on the look's glass, Add to home or not, as ConfirmPin does for
// shortcuts. Accepted, crema binds the id first, as Launcher3 does (accept alone leaves the id empty; the system's bind
// dialog if crema may not), then the widget joins home's first app page, where widgets sit.
class ConfirmWidgetPin : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val req = getSystemService(LauncherApps::class.java).getPinItemRequest(intent)
        val info = req?.takeIf { it.isValid && it.requestType == LauncherApps.PinItemRequest.REQUEST_TYPE_APPWIDGET }?.getAppWidgetProviderInfo(this)
        if (req == null || info == null) { finish(); return }
        val look = Looks.byId(this, getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", "") ?: "")
        val preview = (info.loadPreviewImage(this, 0) ?: info.loadIcon(this, 0))?.toBitmap(360, 240)?.asImageBitmap()
        val label = info.loadLabel(packageManager)
        var pending = 0
        // an expired request or a refused bind gives the id back: nothing half-placed on home
        fun done(bound: Boolean) {
            if (bound && req.isValid && req.accept(Bundle().apply { putInt(AppWidgetManager.EXTRA_APPWIDGET_ID, pending) })) {
                Widgets.add(this, pending, 0); Widgets.added.intValue++
            } else Widgets.host.deleteAppWidgetId(pending)
            finish()
        }
        val bind = registerForActivityResult(androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult()) { done(it.resultCode == RESULT_OK) }
        setContent {
            val p = look.palette(isSystemInDarkTheme())
            val shape = lookShape(look, (18 * look.world.round).dp)
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.35f)).clickable { finish() }, contentAlignment = Alignment.BottomCenter) {
                Column(Modifier.fillMaxWidth().padding(12.dp).background(p.raised, shape).lookSurface(look, p, shape).border(look.world.border.dp, p.inkFaint.copy(alpha = 0.4f), shape)
                    .clickable(enabled = false) {}.lookInset(look).lookPad(look).padding(20.dp).testTag("confirm-widget-pin"), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(look.world.word("pinAsk", "Add to home screen"), color = p.ink, fontFamily = look.world.display, fontSize = 20.sp.base)
                    if (preview != null) Image(preview, null, Modifier.padding(16.dp).size(180.dp, 120.dp).background(p.sunken, RoundedCornerShape((12 * look.world.round).dp)))
                    Text(label, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp)
                    Row(Modifier.fillMaxWidth().padding(top = 18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.End)) {
                        Text("Cancel", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 15.sp,
                            modifier = Modifier.clickable { finish() }.padding(horizontal = 14.dp, vertical = 10.dp))
                        Text("Add to home", color = p.accentInk, fontFamily = look.world.ui, fontSize = 15.sp,
                            modifier = Modifier.testTag("confirm-widget-add").background(p.accent, RoundedCornerShape((10 * look.world.round).dp)).clickable {
                                Widgets.init(this@ConfirmWidgetPin)
                                pending = Widgets.host.allocateAppWidgetId()
                                if (AppWidgetManager.getInstance(this@ConfirmWidgetPin).bindAppWidgetIdIfAllowed(pending, info.profile, info.provider, null)) done(true)
                                else bind.launch(android.content.Intent(AppWidgetManager.ACTION_APPWIDGET_BIND).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, pending)
                                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, info.provider).putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER_PROFILE, info.profile))
                            }.padding(horizontal = 14.dp, vertical = 10.dp))
                    }
                }
            }
        }
    }
}
