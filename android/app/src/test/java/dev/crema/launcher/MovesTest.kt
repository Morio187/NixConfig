package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// TalkBack's moves (Moves.kt): every other page, a new one, the dock while it has room; each a drop home already knows
class MovesTest {
    @Test fun anAppOnAnAppPage() {
        assertEquals(listOf("Move to page 1" to "grid:3", "Move to page 2" to "cell:0:7", "Move to a new page" to "cell:2:0", "Add to the dock" to "dock:4"),
            Moves.of("cell:1:5", pages = 2, places = { if (it == 0) 7 else 9 }, dockRoom = 4, pinsCount = 3))
    }
    @Test fun anAppOnPageOneWithAFullDock() {
        assertEquals(listOf("Move to page 2" to "cell:0:0", "Move to a new page" to "cell:1:0"),
            Moves.of("grid:0", pages = 1, places = { 0 }, dockRoom = null, pinsCount = 1))
    }
    @Test fun aWidget() {
        assertEquals(listOf("Move to page 2" to "page:0", "Move to page 4" to "page:2"), Moves.ofWidget(1, 3))
        assertEquals(emptyList<Pair<String, String>>(), Moves.ofWidget(0, 1))
        // with a free block: its row and column, counted from 1
        assertEquals(listOf("Move to page 2, row 2, column 3" to "spot:0:6", "Move to page 4" to "page:2"),
            Moves.ofWidget(1, 3, columns = 4) { p -> if (p == 0) 6 else null })
    }
}
