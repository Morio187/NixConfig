package dev.crema.launcher

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import java.io.File
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Process
import android.service.quicksettings.TileService
import android.widget.FrameLayout
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

// crema's own widgets and tile: each widget is offered to home screens, and its views inflate and take every call
// (a RemoteViews call a view doesn't accept only fails here, at apply, never at build); the tile is bound
class CremaWidgetsTest {
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun eachWidgetIsListed() {
        val listed = AppWidgetManager.getInstance(ctx).getInstalledProvidersForProfile(Process.myUserHandle()).map { it.provider }
        for (w in CremaWidgets.all) assertTrue("${w.javaClass.simpleName} not listed", ComponentName(ctx, w.javaClass) in listed)
    }

    @Test fun eachWidgetInflatesInEveryLook() {
        // the weather and the glance with something to show, as after a fetch
        CremaWidgets.cache(ctx).edit().putString("sky", "12° · partly cloudy").putString("event", "14:00 Coffee").commit()
        try {
            val looks = Looks.all(ctx); val dp = ctx.resources.displayMetrics.density
            val cw = (190 * dp).toInt(); val ch = (110 * dp).toInt(); val sheet = Bitmap.createBitmap(cw * CremaWidgets.all.size, ch * 7, Bitmap.Config.ARGB_8888)
            val draw = Canvas(sheet).apply { drawColor(0xFF6A7A6C.toInt()) }
            looks.filterIndexed { i, _ -> i % (looks.size / 7) == 0 }.take(7).forEachIndexed { y, look -> CremaWidgets.all.forEachIndexed { x, w -> val v = w.views(ctx, look)
                InstrumentationRegistry.getInstrumentation().runOnMainSync {
                    val f = FrameLayout(ctx); f.addView(v.apply(ctx, f), FrameLayout.LayoutParams(-1, -1))
                    // a TextClock fills itself in only on a window; here it gets its own format's text
                    (f.getChildAt(0) as android.view.ViewGroup).let { g -> (0 until g.childCount).mapNotNull { g.getChildAt(it) as? android.widget.TextClock } }
                        .forEach { it.text = android.text.format.DateFormat.format(it.format24Hour, java.util.Date()) }
                    f.setPadding(16, 16, 16, 16)
                    f.measure(View.MeasureSpec.makeMeasureSpec(cw, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(ch, View.MeasureSpec.EXACTLY)); f.layout(0, 0, cw, ch)
                    draw.save(); draw.translate((x * cw).toFloat(), (y * ch).toFloat()); f.draw(draw); draw.restore()
                }
            } }
            File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("widgets.png").outputStream().use { sheet.compress(Bitmap.CompressFormat.PNG, 90, it) }
            for (look in looks) for (w in CremaWidgets.all) {
                val v = w.views(ctx, look)
                InstrumentationRegistry.getInstrumentation().runOnMainSync {
                    assertNotNull("${w.javaClass.simpleName} in ${look.id}", v.apply(ctx, FrameLayout(ctx)))
                }
            }
        } finally { CremaWidgets.cache(ctx).edit().remove("sky").remove("event").commit() } // the next update fetches the real ones
    }

    @Test fun theTileIsBound() {
        val tiles = ctx.packageManager.queryIntentServices(Intent(TileService.ACTION_QS_TILE).setPackage(ctx.packageName), 0)
        assertTrue(tiles.any { it.serviceInfo.name == CremaTile::class.java.name })
    }
}
