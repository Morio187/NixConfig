package dev.crema.launcher

import android.content.Context
import android.net.Uri
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.Rule

// a backup round trip through a real file: back up, change the layout, restore, and page 1, the pages and the dock
// are as they were. The user's own layout is put back afterwards
class LayoutBackupTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)

    @Test fun aBackupRestoresTheLayout() {
        val keep = prefs.all
        val f = java.io.File(ctx.cacheDir, "layout-test.json")
        try {
            val a = "com.example.a/.Main#0"; val b = "com.example.b/.Main#0" // not installed: kept as away entries
            prefs.edit().putString("pins", a).putBoolean("dockIdeas", true).putBoolean("weatherGlass", true).putString("blends", "$b\n$a").putString("dock", "$b\n$a").putString("pages", """[["$a","~","$b"],["$b"]]""").commit()
            f.writeText(LayoutBackup.write(ctx))

            prefs.edit().putString("pins", b).remove("dockIdeas").putBoolean("weatherGlass", false).putString("blends", a).putString("dock", a).putString("pages", """[["$a"]]""").commit()

            val parsed = LayoutFile.parse(LayoutBackup.read(ctx, Uri.fromFile(f)))
            LayoutBackup.apply(ctx, parsed)
            assertEquals(a, prefs.getString("pins", null))
            assertEquals("$b\n$a", prefs.getString("dock", null))
            assertTrue("the dock's suggestions", prefs.getBoolean("dockIdeas", false))
            assertTrue("the weather glass", prefs.getBoolean("weatherGlass", false))
            assertEquals("the shelf", "$b\n$a", prefs.getString("blends", null))
            // compared as JSON: org.json writes "/" as "\/", as home's own saves do
            assertEquals(org.json.JSONArray("""[["$a","~","$b"],["$b"]]""").toString(), org.json.JSONArray(prefs.getString("pages", null)).toString())
            assertEquals(null, appPagesState.value) // home reads its pages again
        } finally {
            f.delete()
            val e = prefs.edit().clear()
            for ((k, v) in keep) when (v) {
                is String -> e.putString(k, v); is Int -> e.putInt(k, v); is Long -> e.putLong(k, v)
                is Boolean -> e.putBoolean(k, v); is Float -> e.putFloat(k, v)
                is Set<*> -> e.putStringSet(k, v.map { it.toString() }.toSet())
            }
            e.commit()
        }
    }

    // a file whose widgets are another phone's (or an earlier install's): the widgets on home now stay, and the message
    // doesn't claim widgets came back (the review, 2026-12-22: all were deleted and "Restored widgets" was said)
    @Test fun foreignWidgetsLeaveTheOnesOnHome() {
        val keep = prefs.getString("widgets", null)
        Widgets.init(ctx)
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestListWidget::class.java.name }
        val id = Widgets.host.allocateAppWidgetId()
        try {
            org.junit.Assume.assumeTrue("crema may bind widgets (interact.sh)", mgr.bindAppWidgetIdIfAllowed(id, info.provider))
            Widgets.save(ctx, listOf(Widgets.Spec(id, 0, 2, 2)))
            val foreign = Widgets.Spec(id + 100_000, 0, 2, 2).entry() // no such id here
            val parsed = LayoutFile.parse("""{"app":"crema","version":1,"widgets":["$foreign"]}""")
            val lost = LayoutBackup.apply(ctx, parsed)
            assertEquals("the widget on home stays", listOf(id), Widgets.specs(ctx).map { it.id })
            assertTrue("still bound", id in Widgets.host.appWidgetIds.toList())
            val said = LayoutFile.said(parsed, lost)
            assertTrue("no widgets claimed: $said", !said.startsWith("Restored") && "1 widget couldn't come back" in said)
        } finally {
            Widgets.host.deleteAppWidgetId(id)
            prefs.edit().putString("widgets", keep).commit()
        }
    }

    // a widget's place on its page goes out with the file and comes back; a file from before places (no widgetCells)
    // brings the widget back unplaced, to settle into the top rows, and nothing else of it is lost
    @Test fun widgetPlacesGoOutAndComeBack() {
        val keep = prefs.getString("widgets", null); val keepCells = prefs.getString("widgetCells", null)
        Widgets.init(ctx)
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestListWidget::class.java.name }
        val id = Widgets.host.allocateAppWidgetId()
        try {
            org.junit.Assume.assumeTrue("crema may bind widgets (interact.sh)", mgr.bindAppWidgetIdIfAllowed(id, info.provider))
            Widgets.save(ctx, listOf(Widgets.Spec(id, 1, 2, 2, x = 1, y = 3)))
            val text = LayoutBackup.write(ctx)
            assertTrue("the file holds the place: $text", "\"$id@1:3\"" in text)
            Widgets.save(ctx, listOf(Widgets.Spec(id, 1, 2, 2)))
            LayoutBackup.apply(ctx, LayoutFile.parse(text))
            assertEquals(listOf(Widgets.Spec(id, 1, 2, 2, 1, 3)), Widgets.specs(ctx))
            // an older file: the same widget, no places
            LayoutBackup.apply(ctx, LayoutFile.parse("""{"app":"crema","version":1,"widgets":["$id@1:2:2"]}"""))
            assertEquals("back, its size kept, unplaced", listOf(Widgets.Spec(id, 1, 2, 2)), Widgets.specs(ctx))
        } finally {
            Widgets.host.deleteAppWidgetId(id)
            prefs.edit().putString("widgets", keep).putString("widgetCells", keepCells).commit()
        }
    }
}
