package dev.crema.launcher

import androidx.compose.ui.platform.testTag
import android.app.Activity
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.Context
import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.unit.coerceAtLeast
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.graphics.drawable.toBitmap

// Widgets on home: an AppWidgetHost that listens while home is started (HomeActivity), the ids kept in prefs. Adding
// one goes through Android's own steps: the bind confirmation the first time a provider is used, then its configure
// screen if it has one.
object Widgets {
    lateinit var host: AppWidgetHost
    fun init(ctx: Context) { if (!::host.isInitialized) host = AppWidgetHost(ctx.applicationContext, 1024) }
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    fun ids(ctx: Context): List<Int> = prefs(ctx).getString("widgets", "")!!.split(",").mapNotNull { it.toIntOrNull() }
    fun save(ctx: Context, ids: List<Int>) = prefs(ctx).edit().putString("widgets", ids.joinToString(",")).apply()
    fun remove(ctx: Context, id: Int) { host.deleteAppWidgetId(id); save(ctx, ids(ctx) - id) }
}

// one placed widget on a card of its own size (the provider's minimum width and height, at most the row), on the look's
// glass; a long-press takes it off home. One whose provider is gone draws nothing at all (resizing is a later step)
@Composable
fun WidgetView(id: Int, p: Palette, radius: androidx.compose.ui.unit.Dp, onRemove: () -> Unit) {
    val ctx = LocalContext.current
    val info = remember(id) { AppWidgetManager.getInstance(ctx).getAppWidgetInfo(id) } ?: return
    val density = ctx.resources.displayMetrics.density
    androidx.compose.foundation.layout.Box(Modifier.background(p.glass, RoundedCornerShape(radius)).padding(8.dp)) {
        AndroidView(
            factory = { Widgets.host.createView(it.applicationContext, id, info).apply { setOnLongClickListener { onRemove(); true } } },
            modifier = Modifier.width((info.minWidth / density).dp.coerceAtLeast(60.dp)).height((info.minHeight / density).dp.coerceAtLeast(60.dp)),
        )
    }
}

// the picker: every installed widget by its app, with its preview; a pick allocates, binds, configures and places it
@Composable
fun WidgetPicker(look: Look, p: Palette, close: (Int?) -> Unit) {
    val ctx = LocalContext.current
    val mgr = remember { AppWidgetManager.getInstance(ctx) }
    val providers = remember { mgr.getInstalledProvidersForProfile(null).sortedBy { it.loadLabel(ctx.packageManager) } }
    var pending by remember { mutableStateOf(-1) }
    val configure = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        if (r.resultCode == Activity.RESULT_OK) close(pending) else { Widgets.host.deleteAppWidgetId(pending); close(null) }
    }
    fun placed(id: Int, info: AppWidgetProviderInfo) {
        if (info.configure != null)
            configure.launch(Intent(AppWidgetManager.ACTION_APPWIDGET_CONFIGURE).setComponent(info.configure).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id))
        else close(id)
    }
    val bind = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val info = mgr.getAppWidgetInfo(pending)
        if (r.resultCode == Activity.RESULT_OK && info != null) placed(pending, info) else { Widgets.host.deleteAppWidgetId(pending); close(null) }
    }
    LazyColumn(Modifier.fillMaxSize().testTag("widgets").background(p.surface).safeDrawingPadding().padding(16.dp)) {
        item { Text("Widgets", color = p.ink, fontFamily = look.world.display, fontSize = 26.sp, modifier = Modifier.padding(bottom = 12.dp)) }
        items(providers, key = { it.provider.flattenToString() }) { info ->
            val preview = remember(info) { (info.loadPreviewImage(ctx, 0) ?: info.loadIcon(ctx, 0))?.toBitmap(240, 160)?.asImageBitmap() }
            Row(Modifier.fillMaxWidth().clickable {
                val id = Widgets.host.allocateAppWidgetId()
                pending = id
                if (mgr.bindAppWidgetIdIfAllowed(id, info.provider)) placed(id, info)
                else bind.launch(Intent(AppWidgetManager.ACTION_APPWIDGET_BIND).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, info.provider))
            }.padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (preview != null) Image(preview, null, Modifier.size(96.dp, 64.dp).background(p.sunken, RoundedCornerShape(8.dp)))
                Spacer(Modifier.width(14.dp))
                Column {
                    Text(info.loadLabel(ctx.packageManager), color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                    Text(ctx.packageManager.getApplicationLabel(ctx.packageManager.getApplicationInfo(info.provider.packageName, 0)).toString(),
                        color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp)
                }
            }
        }
    }
}
