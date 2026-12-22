package dev.crema.launcher

import android.content.Context
import android.net.Uri
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Test

// a backup round trip through a real file: back up, change the layout, restore, and page 1, the pages and the dock
// are as they were. The user's own layout is put back afterwards
class LayoutBackupTest {
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)

    @Test fun aBackupRestoresTheLayout() {
        val keep = prefs.all
        val f = java.io.File(ctx.cacheDir, "layout-test.json")
        try {
            val a = "com.example.a/.Main#0"; val b = "com.example.b/.Main#0" // not installed: kept as away entries
            prefs.edit().putString("pins", a).putString("dock", "$b\n$a").putString("pages", """[["$a","~","$b"],["$b"]]""").commit()
            f.writeText(LayoutBackup.write(ctx))

            prefs.edit().putString("pins", b).putString("dock", a).putString("pages", """[["$a"]]""").commit()

            val parsed = LayoutFile.parse(LayoutBackup.read(ctx, Uri.fromFile(f)))
            LayoutBackup.apply(ctx, parsed)
            assertEquals(a, prefs.getString("pins", null))
            assertEquals("$b\n$a", prefs.getString("dock", null))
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
}
