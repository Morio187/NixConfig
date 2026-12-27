package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// an app carried over a widget's cells (Grid.makeRoom): the widget moves to the nearest block that leaves that cell free,
// or the app is refused when there is none; nothing else moves
class WidgetRoomTest {
    private val a = Widgets.Spec(1, 0, 2, 2, 0, 2) // cells 8, 9, 12, 13 of a 4-column page

    @Test fun theWidgetMovesToTheNearestBlockLeavingTheCellFree() {
        val other = Widgets.Spec(5, 1, 2, 2, 0, 2)
        val out = Grid.makeRoom(listOf(a, other), 4, 0, 8)!!
        assertEquals(Widgets.Spec(1, 0, 2, 2, 1, 2), out[0]) // one to the right (ties: reading order before one down)
        assertEquals("another page's widget stays", other, out[1])
        assertEquals((0 until 24).toList() - setOf(9, 10, 13, 14), Grid.free(4, out.filter { it.page == 0 }))
    }

    @Test fun otherWidgetsOnThePageStayPut() {
        val b = Widgets.Spec(2, 0, 2, 2, 2, 2)
        val out = Grid.makeRoom(listOf(a, b), 4, 0, 13)!!
        assertEquals(b, out[1])
        assertEquals(Widgets.Spec(1, 0, 2, 2, 0, 1), out[0]) // up a row: the nearest block clear of b and cell 13
    }

    @Test fun noRoomRefuses() {
        val full = listOf(Widgets.Spec(3, 0, 2, 2, 0, 0), a, Widgets.Spec(4, 0, 2, 2, 0, 4), Widgets.Spec(2, 0, 2, 6, 2, 0))
        assertNull(Grid.makeRoom(full, 4, 0, 8))
    }

    @Test fun aCellNoWidgetCoversIsNoneOfItsBusiness() {
        assertNull(Grid.makeRoom(listOf(a), 4, 0, 0))
        assertNull(Grid.makeRoom(listOf(a), 4, 1, 8)) // another page
        assertNull(Grid.makeRoom(listOf(Widgets.Spec(1, 0, 2, 2)), 4, 0, 0)) // unplaced covers nothing
    }
}
