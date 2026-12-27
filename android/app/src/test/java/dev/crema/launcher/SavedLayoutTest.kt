package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// saved home layouts load as they always have: the prefs strings as the phone writes them today ("pages", "widgets",
// "widgetCells"), read the way home reads them (Grid.saved, Widgets.merged, Grid.settle, then each entry in the k-th free
// cell), give the same pages, widgets and cells. The expected values are what the code before widgets-beside-apps loaded
class SavedLayoutTest {
    private val shown = { e: String -> e != "~" && e != "gone" }
    // page → its entries with their cells, and the widgets, as home draws them
    private fun load(pages: String, widgets: String, cells: String, columns: Int = 4, size: (Widgets.Spec) -> Pair<Int, Int>? = { null }):
            Pair<List<List<Pair<String, Int>>>, List<Widgets.Spec>> {
        val pg0 = Grid.saved(pages)!!
        val sp0 = Widgets.merged(widgets, cells)
        val (pg, sp) = Grid.settle(pg0, sp0, columns, shown, size) ?: (pg0 to sp0)
        return pg.mapIndexed { p, l ->
            val free = Grid.free(columns, sp.filter { it.page == p && it.x >= 0 })
            l.filter { it == "~" || shown(it) }.mapIndexedNotNull { i, e -> free.getOrNull(i)?.let { e to it } }
        } to sp
    }

    @Test fun appPagesWithoutWidgets() {
        val (pages, specs) = load("""[["a1","a2","~","a3"],["a4"]]""", "", "")
        assertEquals(listOf(listOf("a1" to 0, "a2" to 1, "~" to 2, "a3" to 3), listOf("a4" to 0)), pages)
        assertEquals(emptyList<Widgets.Spec>(), specs)
    }

    @Test fun aWidgetBesideAppsAndAWidgetOnlyPage() {
        val (pages, specs) = load("""[["a1","a2","a3"],[]]""", "7@0:2:2,9@1:4:2", "7@0:0,9@0:0")
        assertEquals(listOf(listOf("a1" to 2, "a2" to 3, "a3" to 6), emptyList<Pair<String, Int>>()), pages)
        assertEquals(listOf(Widgets.Spec(7, 0, 2, 2, 0, 0), Widgets.Spec(9, 1, 4, 2, 0, 0)), specs)
    }

    @Test fun gapsAndAnAppThatIsAwayKeepTheirPlaces() {
        val (pages, _) = load("""[["a1","gone","~","a2"]]""", "8@0:1:1", "8@1:0")
        assertEquals(listOf(listOf("a1" to 0, "~" to 2, "a2" to 3)), pages)
    }

    // from before cells: a bare id and a widget without a place settle once, into the first free block of their page
    @Test fun anOlderLayoutSettlesAsBefore() {
        val (pages, specs) = load("""[["a1"],["b1","b2"]]""", "5,6@1:2:1", "") { 2 to 2 }
        assertEquals(listOf(Widgets.Spec(5, 0, 2, 2, 0, 0), Widgets.Spec(6, 1, 2, 1, 0, 0)), specs)
        assertEquals(listOf(listOf("a1" to 2), listOf("b1" to 2, "b2" to 3)), pages)
    }

    @Test fun aFullFiveColumnPageWithAWideWidget() {
        val apps = (1..20).map { "a$it" }
        val (pages, specs) = load(org.json.JSONArray(listOf(org.json.JSONArray(apps))).toString(), "3@0:5:2", "3@0:4", columns = 5)
        assertEquals(apps.zip(0 until 20), pages.single())
        assertEquals(listOf(Widgets.Spec(3, 0, 5, 2, 0, 4)), specs)
    }

    @Test fun noPagesOrUnreadableOnes() {
        assertNull(Grid.saved(null))
        assertNull(Grid.saved("not json"))
    }

    // the save format is unchanged: what home writes reads back the same
    @Test fun writtenAndReadBack() {
        val specs = listOf(Widgets.Spec(7, 0, 2, 2, 1, 3), Widgets.Spec(9, 2, 4, 1, 0, 0))
        assertEquals(specs, Widgets.merged(specs.joinToString(",") { it.entry() }, specs.joinToString(",") { it.cellEntry() }))
        val pages = listOf(listOf("a1", "~", "a2"), emptyList(), listOf("a3"))
        assertEquals(pages, Grid.saved(org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString()))
    }
}
