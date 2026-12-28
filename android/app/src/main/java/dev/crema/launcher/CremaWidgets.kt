package dev.crema.launcher

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Typeface
import android.graphics.drawable.Icon
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.text.TextPaint
import android.text.TextUtils
import android.util.TypedValue
import android.widget.RemoteViews
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.sin

// crema's own widgets, for any home screen (crema's included): the cat, a clock, the weather and the glance, each in
// the current look's colours and faces. Day and night ride in the same RemoteViews (setColorInt and setIcon take both),
// so the system's dark switch needs no update; a look change does (CremaWidgets.refresh, from home).
abstract class CremaWidget : AppWidgetProvider() {
    internal abstract fun views(ctx: Context, look: Look): RemoteViews
    internal open val online = false // reads the weather and the calendar

    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        val done = goAsync() // the network and the drawing stay off the main thread
        CremaWidgets.work.execute { try { CremaWidgets.push(ctx.applicationContext, this, fresh = true) } finally { done.finish() } }
    }
}

class CatWidget : CremaWidget() {
    override fun views(ctx: Context, look: Look) = CremaWidgets.panel(ctx, look, R.layout.crema_widget_cat, CremaWidgets.home(ctx)).apply {
        val skin = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("skin", "house")!!
        setIcon(R.id.crema_w_cat, "setImageIcon", Icon.createWithBitmap(CremaWidgets.cat(ctx, skin, look.latte, false)),
            Icon.createWithBitmap(CremaWidgets.cat(ctx, skin, look.espresso, true)))
    }
}

class ClockWidget : CremaWidget() {
    override fun views(ctx: Context, look: Look) = CremaWidgets.panel(ctx, look, R.layout.crema_widget_clock,
        PendingIntent.getActivity(ctx, 1, Intent(AlarmClock.ACTION_SHOW_ALARMS), PendingIntent.FLAG_IMMUTABLE)).apply {
        val times = intArrayOf(R.id.crema_w_time0, R.id.crema_w_time1, R.id.crema_w_time2, R.id.crema_w_time3, R.id.crema_w_time4)
        val dates = intArrayOf(R.id.crema_w_date0, R.id.crema_w_date1, R.id.crema_w_date2, R.id.crema_w_date3, R.id.crema_w_date4)
        val t = times[systemFace(CremaWidgets.face(ctx, look.id, "display").first)]
        val d = dates[systemFace(CremaWidgets.face(ctx, look.id, "ui").first)]
        setViewVisibility(t, android.view.View.VISIBLE); setViewVisibility(d, android.view.View.VISIBLE)
        setColorInt(t, "setTextColor", look.latte.ink.toArgb(), look.espresso.ink.toArgb())
        setColorInt(d, "setTextColor", look.latte.accent.toArgb(), look.espresso.accent.toArgb())
    }
}

class WeatherWidget : CremaWidget() {
    override val online = true
    override fun views(ctx: Context, look: Look) = CremaWidgets.panel(ctx, look, R.layout.crema_widget_weather, CremaWidgets.home(ctx)).apply {
        val (temp, kind) = splitSky(CremaWidgets.cache(ctx).getString("sky", null))
        CremaWidgets.line(ctx, this, R.id.crema_w_line1, look, temp ?: "—°", display = true, sp = 52f, colour = { it.ink })
        CremaWidgets.line(ctx, this, R.id.crema_w_line2, look, kind, sp = 15f, colour = { it.inkSoft })
        if (kind == null) setViewVisibility(R.id.crema_w_glyph, android.view.View.GONE)
        else {
            setImageViewBitmap(R.id.crema_w_glyph, CremaWidgets.sky(ctx, kind, CremaWidgets.cache(ctx).getBoolean("day", true)))
            setColorInt(R.id.crema_w_glyph, "setColorFilter", look.latte.accent.toArgb(), look.espresso.accent.toArgb())
        }
    }
}

class GlanceWidget : CremaWidget() {
    override val online = true
    override fun views(ctx: Context, look: Look) = CremaWidgets.panel(ctx, look, R.layout.crema_widget_glance,
        PendingIntent.getActivity(ctx, 2, Intent(Intent.ACTION_VIEW, CalendarContract.CONTENT_URI.buildUpon().appendPath("time").appendPath(System.currentTimeMillis().toString()).build()), PendingIntent.FLAG_IMMUTABLE)).apply {
        val c = CremaWidgets.cache(ctx)
        CremaWidgets.line(ctx, this, R.id.crema_w_line1, look, SimpleDateFormat("EEEE, d MMMM", Locale.getDefault()).format(Date()), display = true, sp = 28f, colour = { it.ink })
        CremaWidgets.line(ctx, this, R.id.crema_w_line2, look, c.getString("sky", null), sp = 15f, colour = { it.inkSoft })
        CremaWidgets.line(ctx, this, R.id.crema_w_line3, look, c.getString("event", null), sp = 15f, colour = { it.accent }, caps = false)
    }
}

// the specials board as a widget: what plays now (Media, through the dots' notification access), redrawn by home's
// process as the track or its state changes; the buttons reach the session even with home closed (Media.act).
// shortcut: the progress is where it was at the last change, not a moving line (a widget redrawn every second costs battery)
class MusicWidget : CremaWidget() {
    override fun views(ctx: Context, look: Look) = CremaWidgets.panel(ctx, look, R.layout.crema_widget_music, CremaWidgets.home(ctx)).apply {
        val m = Media.now
        CremaWidgets.line(ctx, this, R.id.crema_w_line1, look, m?.title ?: "Nothing playing", display = true, sp = 18f, colour = { it.ink }, caps = false)
        CremaWidgets.line(ctx, this, R.id.crema_w_line2, look, m?.artist?.ifEmpty { null }, sp = 13f, colour = { it.inkSoft }, caps = false)
        val art = m?.art?.let { Bitmap.createScaledBitmap(it, 160, 160 * it.height / it.width.coerceAtLeast(1), true) }
        if (art != null) setImageViewBitmap(R.id.crema_w_cover, art) else setViewVisibility(R.id.crema_w_cover, android.view.View.GONE)
        if (m != null && m.duration > 0) setProgressBar(R.id.crema_w_progress, 1000, (m.now() * 1000 / m.duration).toInt(), false)
        else setViewVisibility(R.id.crema_w_progress, android.view.View.GONE)
        setColorStateList(R.id.crema_w_progress, "setProgressTintList", ColorStateList.valueOf(look.latte.accent.toArgb()), ColorStateList.valueOf(look.espresso.accent.toArgb()))
        setImageViewResource(R.id.crema_w_play, if (m?.playing == true) R.drawable.crema_media_pause else R.drawable.crema_media_play)
        setContentDescription(R.id.crema_w_play, if (m?.playing == true) "Pause" else "Play")
        for ((id, act) in listOf(R.id.crema_w_prev to "prev", R.id.crema_w_play to "play", R.id.crema_w_next to "next")) {
            setColorInt(id, "setColorFilter", look.latte.ink.toArgb(), look.espresso.ink.toArgb())
            setOnClickPendingIntent(id, PendingIntent.getBroadcast(ctx, 10, Intent(ctx, MusicWidget::class.java).setAction("dev.crema.launcher.media.$act"), PendingIntent.FLAG_IMMUTABLE))
        }
    }
    override fun onReceive(ctx: Context, intent: Intent) {
        val act = intent.action.orEmpty()
        if (act.startsWith("dev.crema.launcher.media.")) Media.act(ctx, act.substringAfterLast('.')) else super.onReceive(ctx, intent)
    }
}

// which of the clock's five system faces stands nearest a look's font (the layout's order): sans light, serif,
// condensed, mono, script. By name: the font files are generated assets, so nothing here can measure them
internal fun systemFace(font: String): Int = when {
    Regex("Mono|Pixel|VT323|3270|Courier|TT2020").containsMatchIn(font) -> 3
    Regex("Dancing|Shantell|Knewave|Shrikhand").containsMatchIn(font) -> 4
    Regex("Condensed|Oswald|Antonio|Gothic|Neue|Orbitron|Kanit|Barlow").containsMatchIn(font) -> 2
    Regex("Besley|Literata|Bodoni|Fraunces|Garamond|Spectral|Cormorant|Goudy|Cinzel|Junicode|Linden").containsMatchIn(font) -> 1
    else -> 0
}

// the glance's weather line ("12° · partly cloudy") as the temperature and the sky's word
internal fun splitSky(s: String?): Pair<String?, String?> = s?.split(" · ", limit = 2)?.let { it[0] to it.getOrNull(1) } ?: (null to null)

// the next midnight after now, for the glance's date to turn over
internal fun nextMidnight(now: Long): Long = Calendar.getInstance().apply {
    timeInMillis = now; add(Calendar.DAY_OF_YEAR, 1); set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 5); set(Calendar.MILLISECOND, 0)
}.timeInMillis

object CremaWidgets {
    internal val work = java.util.concurrent.Executors.newSingleThreadExecutor { Thread(it, "crema-widgets").apply { isDaemon = true } }
    internal val all = listOf(CatWidget(), ClockWidget(), WeatherWidget(), GlanceWidget(), MusicWidget())
    internal fun cache(ctx: Context) = ctx.getSharedPreferences("crema-widgets", Context.MODE_PRIVATE)

    // home calls this when the look or the cat's skin changes: every widget redrawn from what it has, no network,
    // and the tile's subtitle asked for again
    fun refresh(ctx: Context) {
        val app = ctx.applicationContext
        work.execute { for (w in all) runCatching { push(app, w, fresh = false) }.onFailure { android.util.Log.e("crema-widgets", "refresh", it) } }
        runCatching { android.service.quicksettings.TileService.requestListeningState(app, ComponentName(app, CremaTile::class.java)) } // a tile not added yet
    }

    internal fun push(ctx: Context, w: CremaWidget, fresh: Boolean) {
        val mgr = AppWidgetManager.getInstance(ctx)
        val cn = ComponentName(ctx, w.javaClass)
        val ids = mgr.getAppWidgetIds(cn)
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val look = Looks.byId(ctx, prefs.getString("look", "") ?: "")
        // the picker shows the widget as it is, in this look; the system allows only a few a day, so only when it changed
        val dressed = "${look.id}/${prefs.getString("skin", "house")}"
        val previewed = cache(ctx).getString("preview:${cn.className}", null) == dressed
        if (ids.isEmpty() && previewed) return
        if (fresh && w.online && ids.isNotEmpty()) fetch(ctx)
        val v = w.views(ctx, look)
        if (ids.isNotEmpty()) mgr.updateAppWidget(cn, v)
        if (!previewed && runCatching { mgr.setWidgetPreview(cn, android.appwidget.AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN, v) }.getOrDefault(false))
            cache(ctx).edit().putString("preview:${cn.className}", dressed).apply()
        // the glance's date turns over at midnight, not up to 30 minutes after (an inexact alarm: no wake, no permission)
        if (w is GlanceWidget && ids.isNotEmpty())
            ctx.getSystemService(AlarmManager::class.java).set(AlarmManager.RTC, nextMidnight(System.currentTimeMillis()),
                PendingIntent.getBroadcast(ctx, 3, Intent(ctx, GlanceWidget::class.java).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    }

    // the glance's own fetch (Glance.kt), once for both widgets: a second widget within 25 minutes reads what the first got
    @Synchronized private fun fetch(ctx: Context) {
        val c = cache(ctx)
        if (System.currentTimeMillis() - c.getLong("at", 0) < 25 * 60_000L) return
        val (sky, event) = kotlinx.coroutines.runBlocking { weather(ctx)?.line to nextEvent(ctx)?.first }
        val e = c.edit().putString("event", event)
        // offline: the last sky stays, and the next update tries again
        if (sky != null) e.putString("sky", sky).putBoolean("day", Sky.day).putLong("at", System.currentTimeMillis())
        e.apply()
    }

    // the music widget, as what plays changes (Media.read)
    fun music(ctx: Context) { val app = ctx.applicationContext; work.execute { runCatching { push(app, all.first { it is MusicWidget }, fresh = false) }.onFailure { android.util.Log.e("crema-widgets", "music", it) } } }

    internal fun home(ctx: Context): PendingIntent =
        PendingIntent.getActivity(ctx, 0, Intent(ctx, HomeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE)

    // a layout on the look's surface, with the look's corners; a tap anywhere sends tap
    internal fun panel(ctx: Context, look: Look, layout: Int, tap: PendingIntent) = RemoteViews(ctx.packageName, layout).apply {
        val r = look.world.round
        setInt(R.id.crema_w_panel, "setBackgroundResource", when { r < 0.15f -> R.drawable.crema_widget_square; r < 0.7f -> R.drawable.crema_widget_soft; else -> R.drawable.crema_widget_round })
        setColorStateList(R.id.crema_w_panel, "setBackgroundTintList", ColorStateList.valueOf(look.latte.surface.toArgb()), ColorStateList.valueOf(look.espresso.surface.toArgb()))
        setOnClickPendingIntent(R.id.crema_w_panel, tap)
    }

    // one line of text in the look's own face, drawn white and tinted per palette (a widget can't load an asset font);
    // read out as text. Absent text hides the line
    internal fun line(ctx: Context, v: RemoteViews, id: Int, look: Look, text: String?, display: Boolean = false, sp: Float,
                      colour: (Palette) -> androidx.compose.ui.graphics.Color, caps: Boolean = true) {
        if (text == null) { v.setViewVisibility(id, android.view.View.GONE); return }
        val s = if (caps && look.world.caps) text.uppercase() else text
        v.setImageViewBitmap(id, words(ctx, s, face(ctx, look.id, if (display) "display" else "ui").second, sp, look.world.track, plain = if (display) face(ctx, look.id, "ui").second else null))
        v.setColorInt(id, "setColorFilter", colour(look.latte).toArgb(), colour(look.espresso).toArgb())
        v.setContentDescription(id, text)
    }

    private fun words(ctx: Context, s: String, face: Typeface, sp: Float, track: Float, plain: Typeface?): Bitmap {
        val dm = ctx.resources.displayMetrics
        val p = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = face; color = android.graphics.Color.WHITE
            textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp, dm)
            letterSpacing = track / sp // the look's tracking is in sp, as home's Compose text takes it; Paint's is in ems
        }
        val room = 320 * dm.density
        if (plain != null) { // a wide face's date gets smaller, not cut; one that would need under 0.65 of its size is unreadable, so it is written in the ui face
            if (room / p.measureText(s) < 0.65f) p.typeface = plain
            p.textSize *= (room * 0.99f / p.measureText(s)).coerceIn(0.5f, 1f) // 0.99: glyph advances round up at the new size
        }
        val line = TextUtils.ellipsize(s, p, room, TextUtils.TruncateAt.END).toString()
        val fm = p.fontMetricsInt
        val pad = (fm.bottom - fm.top) / 8 // a display face's italic or swash runs past its advance
        return Bitmap.createBitmap(ceil(p.measureText(line)).toInt() + pad, fm.bottom - fm.top, Bitmap.Config.ARGB_8888).also {
            Canvas(it).drawText(line, 0f, -fm.top.toFloat(), p); it.density = dm.densityDpi
        }
    }

    // a look's display or ui font, by name, from looks.json (Looks keeps only Compose's families, which hide the file)
    private var looksJson: JSONObject? = null
    private val faces = HashMap<String, Typeface>()
    @Synchronized internal fun face(ctx: Context, lookId: String, which: String): Pair<String, Typeface> {
        val root = looksJson ?: JSONObject(ctx.assets.open("looks.json").bufferedReader().use { it.readText() }).also { looksJson = it }
        val looks = root.getJSONArray("looks")
        val l = (0 until looks.length()).map { looks.getJSONObject(it) }.firstOrNull { it.getString("id") == lookId } ?: looks.getJSONObject(0) // as Looks.byId
        val name = l.getJSONObject("world").getString(which)
        // a font missing from the APK (assets/fonts is generated) must not take a widget down: Serif, as Looks does
        return name to faces.getOrPut(name) { runCatching { Typeface.createFromAsset(ctx.assets, root.getJSONObject("fonts").getString(name)) }.getOrDefault(Typeface.SERIF) }
    }

    // the cat at rest, still, in its skin as home last drew it (CatView keeps both); the house cat before home ever has
    internal fun cat(ctx: Context, skin: String, p: Palette, dark: Boolean): Bitmap { // dark: drawn for the espresso (night) widget
        val kept = ctx.getSharedPreferences("crema-cat", Context.MODE_PRIVATE)
        val rig = CatRig(kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.Unconfined)).apply { init(kept.getString("rest", null) ?: CatDefault.rest(ctx)) }
        val lk = kept.getString("look:$skin", null)?.let { JSONObject(it) } ?: CatDefault.look(ctx)
        val w = (176 * ctx.resources.displayMetrics.density).toInt() // a 2-cell widget's width, at the screen's density
        val h = w * 16 / 30 // the cat's 30 × 16 units
        val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        CanvasDrawScope().draw(Density(1f), LayoutDirection.Ltr, androidx.compose.ui.graphics.Canvas(b.asImageBitmap()), Size(w.toFloat(), h.toFloat())) {
            scale(w / 30f, w / 30f, pivot = Offset.Zero) { runCatching { drawCat(rig.still(lk), lk, p["shadow"], 0f, dark) }.onFailure { android.util.Log.e("crema-widgets", "cat", it) } }
        }
        return b
    }

    // the sky's glyph, line-drawn on a 24-unit grid in white (tinted with the accent): the glance's eight kinds
    internal fun sky(ctx: Context, kind: String, day: Boolean): Bitmap {
        val px = (40 * ctx.resources.displayMetrics.density).toInt()
        val b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888)
        val c = Canvas(b).apply { scale(px / 24f, px / 24f) }
        val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 1.6f; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND; color = android.graphics.Color.WHITE }
        val clear = Paint(Paint.ANTI_ALIAS_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR) }
        fun circle(x: Float, y: Float, r: Float) = Path().apply { addCircle(x, y, r, Path.Direction.CW) }
        fun sun(x: Float, y: Float, r: Float) {
            if (!day) { c.drawPath(circle(x, y, r + 1).apply { op(circle(x + r * 0.7f, y - r * 0.6f, r), Path.Op.DIFFERENCE) }, ink); return } // a moon
            c.drawCircle(x, y, r, ink)
            for (i in 0 until 8) { val a = i * PI / 4; c.drawLine(x + (r + 2) * cos(a).toFloat(), y + (r + 2) * sin(a).toFloat(), x + (r + 3.5f) * cos(a).toFloat(), y + (r + 3.5f) * sin(a).toFloat(), ink) }
        }
        fun cloud(dy: Float) { // cut out first, so a sun behind it stays behind
            val p = circle(8f, 14f + dy, 4f).apply {
                op(circle(13f, 10.5f + dy, 5f), Path.Op.UNION); op(circle(17.5f, 14f + dy, 3.5f), Path.Op.UNION)
                op(Path().apply { addRect(8f, 14f + dy, 17.5f, 17.5f + dy, Path.Direction.CW) }, Path.Op.UNION)
            }
            c.drawPath(p, clear); c.drawPath(p, ink)
        }
        when (kind) {
            "clear" -> sun(12f, 12f, 4.5f)
            "partly cloudy" -> { sun(15.5f, 8f, 3f); cloud(2f) }
            "cloudy" -> cloud(0f)
            "fog" -> { c.drawLine(4f, 8f, 20f, 8f, ink); c.drawLine(6f, 12f, 18f, 12f, ink); c.drawLine(4f, 16f, 16f, 16f, ink) }
            "drizzle" -> { cloud(-3f); c.drawLine(10f, 18f, 9.5f, 19.5f, ink); c.drawLine(15f, 18f, 14.5f, 19.5f, ink) }
            "rain" -> { cloud(-3f); for (x in listOf(8f, 12.5f, 17f)) c.drawLine(x, 17.5f, x - 1.5f, 21f, ink) }
            "snow" -> { cloud(-3f); ink.style = Paint.Style.FILL; for (x in listOf(8.5f, 12.5f, 16.5f)) c.drawCircle(x, 19.5f, 1f, ink) }
            else -> { cloud(-3f); c.drawPath(Path().apply { moveTo(13f, 15.5f); lineTo(10.5f, 19f); lineTo(13.5f, 19f); lineTo(11f, 22.5f) }, ink) } // storm
        }
        return b
    }
}
