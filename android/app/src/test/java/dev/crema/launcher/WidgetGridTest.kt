package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

// widgets in cells (Grid in Settings.kt): which cells they cover, where a block fits, and a settle of an old layout
// that keeps every app and folder, once, in order
class WidgetGridTest {
    private val shown = { e: String -> e != "~" && !e.startsWith("away") }
    private fun apps(n: Int, from: Int = 1) = (from until from + n).map { "a$it" }
    // the entries of every page that show, in order: what a settle must keep
    private fun kept(pages: List<List<String>>) = pages.flatten().filter { it != "~" }

    @Test fun aWidgetCoversItsBlock() {
        assertEquals(setOf(0, 1, 4, 5), Grid.covered(4, listOf(Widgets.Spec(1, 0, 2, 2, 0, 0))))
        assertEquals((0 until 24).toList() - setOf(6, 7), Grid.free(4, listOf(Widgets.Spec(1, 0, 2, 1, 2, 1))))
        assertTrue("unplaced covers nothing", Grid.covered(4, listOf(Widgets.Spec(1, 0, 2, 2))).isEmpty())
    }

    @Test fun aBlockFitsFirstOrNearest() {
        assertEquals(0, Grid.spot(4, emptySet(), 2, 2))
        assertEquals(2, Grid.spot(4, setOf(0, 1), 2, 2)) // beside what is taken
        assertEquals(20, Grid.spot(4, emptySet(), 1, 1, near = 20)) // the cell itself when free
        assertEquals(18, Grid.spot(4, emptySet(), 2, 2, near = 23)) // clamped: a 2 × 2 can't start in the last row or column
        assertNull(Grid.spot(4, emptySet(), 5, 1))
        assertEquals(0, Grid.spot(4, (1 until 24).toSet(), 1, 1, near = 23)) // the only free cell, however far
        assertNull(Grid.spot(4, (0 until 24).toSet(), 1, 1))
    }

    @Test fun anOldWidgetTakesTheTopRowsAndAppsFlowAfter() {
        val pages = listOf(apps(20))
        val (out, specs) = Grid.settle(pages, listOf(Widgets.Spec(9, 0, 4, 2)), 4, shown) { null }!!
        assertEquals(listOf(Widgets.Spec(9, 0, 4, 2, 0, 0)), specs)
        assertEquals(listOf(apps(16), apps(4, 17)), out) // 24 - 8 cells: four go on, at the front of a new page
        assertEquals(kept(pages), kept(out))
    }

    @Test fun gapsGiveWayBeforeAnyAppMoves() {
        val page = apps(10) + "~" + apps(5, 11) + "~" + "~" // 18 places, a 2 × 2 leaves 20
        val (out, _) = Grid.settle(listOf(page), listOf(Widgets.Spec(9, 0, 2, 2)), 4, shown) { null }!!
        assertEquals(1, out.size)
        assertEquals(kept(listOf(page)), kept(out))
        val full = apps(10) + "~" + apps(12, 11) + "~" // 24 places: two gaps go, then two apps
        val (out2, _) = Grid.settle(listOf(full), listOf(Widgets.Spec(9, 0, 2, 2)), 4, shown) { null }!!
        assertEquals(listOf(apps(10) + apps(10, 11), apps(2, 21)), out2)
    }

    @Test fun aFullPageAndAFullLastPageLoseNothing() {
        val pages = listOf(apps(24), apps(24, 25)) + listOf(listOf("folder\tTools\ta99", "away1") + apps(22, 49))
        val (out, specs) = Grid.settle(pages, listOf(Widgets.Spec(9, 0, 4, 2), Widgets.Spec(8, 2, 4, 2)), 4, shown) { null }!!
        assertEquals(kept(pages), kept(out)) // every app and folder (and the away one), once, in order
        assertEquals(kept(pages).size, kept(out).toSet().size)
        assertEquals(listOf(0, 2), specs.map { it.page })
        for ((i, l) in out.withIndex()) assertTrue("page $i holds its room", l.count(shown) + l.count { it == "~" } <= 24 - specs.filter { it.page == i }.sumOf { it.w * it.h })
    }

    @Test fun aSavedSizeStaysAndAMissingProviderKeepsItsWidget() {
        // resized by the user to 3 × 1: kept, though the provider would say 2 × 2
        val (_, specs) = Grid.settle(listOf(apps(4)), listOf(Widgets.Spec(9, 0, 3, 1)), 4, shown) { 2 to 2 }!!
        assertEquals(Widgets.Spec(9, 0, 3, 1, 0, 0), specs.single())
        // no size and no provider: nothing to do, nothing lost
        assertNull(Grid.settle(listOf(apps(4)), listOf(Widgets.Spec(9)), 4, shown) { null })
        // already placed: nothing to do, whatever its provider
        assertNull(Grid.settle(listOf(apps(4)), listOf(Widgets.Spec(9, 0, 2, 2, 2, 0)), 4, shown) { null })
    }

    @Test fun overlapsAndOutsidersAreSettledAgain() {
        val specs = listOf(Widgets.Spec(1, 0, 2, 2, 0, 0), Widgets.Spec(2, 0, 2, 2, 1, 1), Widgets.Spec(3, 0, 2, 1, 3, 0))
        val (_, out) = Grid.settle(listOf(apps(2)), specs, 4, shown) { null }!!
        assertEquals(Widgets.Spec(1, 0, 2, 2, 0, 0), out[0])
        assertEquals(Widgets.Spec(2, 0, 2, 2, 2, 0), out[1]) // the overlap moves to the first free block
        assertEquals(Widgets.Spec(3, 0, 2, 1, 0, 2), out[2]) // past the edge: moved inside
    }

    @Test fun aPageWithoutWidgetsIsLeftAsItIs() {
        val pages = listOf(apps(3), apps(24, 4) , listOf("a40", "~", "a41"))
        val (out, _) = Grid.settle(pages, listOf(Widgets.Spec(9, 0, 2, 2)), 4, shown) { null }!!
        assertEquals(pages.drop(1), out.drop(1))
    }
    // a widget let go on a cell takes it; one it covers moves to the nearest free block on that page
    @Test fun aDroppedWidgetTakesItsCellAndPushesTheOneThere() {
        val a = Widgets.Spec(1, 0, 2, 2, 0, 0); val b = Widgets.Spec(2, 0, 2, 2, 2, 0)
        val (out, specs, away) = Grid.placeWidget(listOf(apps(10)), listOf(a, b), 4, shown, b, 0, 0)
        assertEquals(Widgets.Spec(2, 0, 2, 2, 0, 0), specs[1])
        assertEquals("a: nearest free block to where it was", Widgets.Spec(1, 0, 2, 2, 2, 0), specs[0])
        assertEquals(false, away)
        assertEquals(listOf(apps(10)), out)
    }

    @Test fun aCellNearTheEdgeIsMovedInSoTheWidgetFits() {
        val (_, specs, _) = Grid.placeWidget(listOf(emptyList()), emptyList(), 4, shown, Widgets.Spec(5, 0, 2, 2), 0, 23)
        assertEquals(Widgets.Spec(5, 0, 2, 2, 2, 4), specs.single())
    }

    @Test fun withNoCellItTakesTheFirstFreeBlock() {
        val a = Widgets.Spec(1, 0, 4, 1, 0, 0)
        val (_, specs, away) = Grid.placeWidget(listOf(emptyList()), listOf(a), 4, shown, Widgets.Spec(5, 0, 2, 2), 0, null)
        assertEquals(Widgets.Spec(5, 0, 2, 2, 0, 1), specs[1]); assertEquals(false, away)
    }

    // a full page: the pushed widget goes on to the next page (home says so); the apps it no longer has room for go to
    // the next page's front, none lost, in order
    @Test fun aPushedWidgetWithNoRoomGoesToTheNextPage() {
        val a = Widgets.Spec(1, 0, 4, 3, 0, 0); val b = Widgets.Spec(2, 0, 4, 3, 0, 3)
        val (out, specs, away) = Grid.placeWidget(listOf(listOf("x"), apps(3)), listOf(a, b), 4, shown, Widgets.Spec(3, 0, 4, 4), 0, 0)
        assertEquals(true, away)
        assertEquals(Widgets.Spec(3, 0, 4, 4, 0, 0), specs[2])
        assertTrue("a and b left page 1 for page 2: ${specs.take(2)}", specs.take(2).all { it.page == 1 })
        assertEquals(kept(listOf(listOf("x"), apps(3))), kept(out))
        assertEquals(Grid.free(4, specs.filter { it.page == 0 }).size >= out[0].count(shown), true)
    }

    @Test fun appsMakeRoomForAWidgetAndKeepTheirOrder() {
        val (out, _, _) = Grid.placeWidget(listOf(apps(24)), emptyList(), 4, shown, Widgets.Spec(7, 0, 2, 2), 0, 5)
        assertEquals(listOf(apps(20), apps(4, 21)), out)
    }

    // kept 5 wide from a 5-column grid, pushed on a 4-column one: it narrows to the page, never searches forever
    @Test(timeout = 5000) fun aPushedWidgetWiderThanThePageNarrowsToIt() {
        val wide = Widgets.Spec(1, 0, 5, 1, 0, 0)
        val (_, specs, _) = Grid.placeWidget(listOf(emptyList()), listOf(wide), 4, shown, Widgets.Spec(2, 0, 2, 1), 0, 0)
        assertEquals(Widgets.Spec(1, 0, 4, 1, 0, 1), specs[0])
    }
}
