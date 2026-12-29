package dev.crema.launcher

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.Description
import org.junit.runners.model.Statement

// PrefsSnapshot's round trip: what was there before a test comes back after it, though the test cleared it and failed
class PrefsSnapshotTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // this test's own values go too
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private fun prefs(name: String) = ctx.getSharedPreferences(name, Context.MODE_PRIVATE)

    @Test fun aValueSetBeforeSurvivesATestThatClearsIt() {
        prefs("crema").edit().putString("snapshotProbe", "kept").putStringSet("snapshotSet", setOf("a", "b")).putFloat("snapshotF", 1.5f).commit()
        prefs("crema-guard").edit().putLong("snapshotProbe", 7L).commit()
        prefs("crema-sync").edit().putBoolean("snapshotProbe", true).commit()
        DrawerSort.set(ctx, "kind")
        Widgets.save(ctx, listOf(Widgets.Spec(4711, 0, 2, 2)))
        val before = listOf("crema", "crema-guard", "crema-sync").associateWith { HashMap(prefs(it).all) }
        var bound = 0
        val failing = object : Statement() {
            override fun evaluate() {
                listOf("crema", "crema-guard", "crema-sync").forEach { prefs(it).edit().clear().putInt("snapshotLeft", 1).commit() }
                DrawerSort.set(ctx, "installed"); Widgets.save(ctx, emptyList())
                bound = Widgets.host.allocateAppWidgetId()
                throw AssertionError("the test fails")
            }
        }
        val failed = runCatching { PrefsSnapshot().apply(failing, Description.EMPTY).evaluate() }.exceptionOrNull()
        assertEquals("the test fails", failed?.message)
        assertEquals(before, listOf("crema", "crema-guard", "crema-sync").associateWith { HashMap(prefs(it).all) })
        assertEquals("kind", DrawerSort.of(ctx).order)
        assertEquals(listOf(4711), Widgets.specs(ctx).map { it.id })
        assertTrue(bound != 0 && bound !in Widgets.host.appWidgetIds)
    }
}
