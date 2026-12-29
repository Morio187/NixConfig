package dev.crema.launcher

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.rules.ExternalResource

// Device tests may one day run on a real phone: a test that clears or overwrites crema's prefs ("crema", "crema-guard",
// "crema-sync"), its widgets (kept in "crema", Widgets.save) or the drawer sort (DrawerSort.set) puts them back. Taken
// before the test's own setup and put back after its own tidy-up, failed or not (ExternalResource's after runs in a
// finally); outermost, so the activity is closed first: @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot()
class PrefsSnapshot : ExternalResource() {
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val names = listOf("crema", "crema-guard", "crema-sync")
    private var saved = emptyMap<String, Map<String, *>>()
    private var sort = ""
    private var widgetIds = emptySet<Int>()

    override fun before() {
        saved = names.associateWith { HashMap(ctx.getSharedPreferences(it, Context.MODE_PRIVATE).all) }
        sort = DrawerSort.of(ctx).order
        Widgets.init(ctx); widgetIds = Widgets.host.appWidgetIds.toSet()
    }

    override fun after() {
        DrawerSort.set(ctx, sort) // its order is also held in memory; first, so the prefs below end exactly as they were
        for ((name, all) in saved) {
            val e = ctx.getSharedPreferences(name, Context.MODE_PRIVATE).edit().clear()
            for ((k, v) in all) when (v) {
                is Boolean -> e.putBoolean(k, v); is Int -> e.putInt(k, v); is Long -> e.putLong(k, v); is Float -> e.putFloat(k, v)
                is String -> e.putString(k, v); is Set<*> -> e.putStringSet(k, v.map { it as String }.toSet())
            }
            e.commit()
        }
        // the widgets' places come back with "crema"; the ids a test bound on the way are let go
        for (id in Widgets.host.appWidgetIds) if (id !in widgetIds) Widgets.host.deleteAppWidgetId(id)
    }
}
