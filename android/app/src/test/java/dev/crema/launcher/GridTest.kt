package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// a smaller grid flows the app pages on, so no app falls off a page that lost its room (Grid in Settings.kt)
class GridTest {
    private val apps = (1..30).map { "a$it" }

    @Test fun fiveAcrossToThreeKeepsEveryAppInOrder() {
        val out = Grid.reflow(listOf(apps), 3)
        assertEquals(listOf(18, 12), out.map { it.size }) // 3 × 6 a page
        assertEquals(apps, out.flatten())
    }

    @Test fun gapsInsideStayAndTrailingOnesGo() {
        val out = Grid.reflow(listOf(listOf("a", "~", "b"), listOf("~", "~")), 4)
        assertEquals(listOf(listOf("a", "~", "b")), out)
    }

    @Test fun nothingLeftIsStillOnePage() = assertEquals(listOf(emptyList<String>()), Grid.reflow(listOf(listOf("~")), 2))

    // a drop on an app page (Grid.drop): at the place shown, nothing pushed out of sight
    private val all = { e: String -> e != "away" }
    @Test fun aDropPastTheEndStaysAtItsPlace() = assertEquals(listOf(listOf("a", "b", "~", "~", "~", "k")), Grid.drop(listOf(listOf("a", "b")), 0, 5, "k", 24, all))
    @Test fun aDropOnAGapFillsIt() = assertEquals(listOf(listOf("a", "k", "b")), Grid.drop(listOf(listOf("a", "~", "b")), 0, 1, "k", 24, all))
    @Test fun aDropCountsPlacesAsShown() = assertEquals(listOf(listOf("a", "away", "k", "b")), Grid.drop(listOf(listOf("a", "away", "b")), 0, 1, "k", 24, all))
    @Test fun aDropOntoANewPage() = assertEquals(listOf(listOf("a"), listOf("~", "k")), Grid.drop(listOf(listOf("a")), 1, 1, "k", 24, all))
    @Test fun aFullPageTakesUpItsNextGap() = assertEquals(listOf(listOf("k", "a", "b", "c")), Grid.drop(listOf(listOf("a", "b", "~", "c")), 0, 0, "k", 4, all))
    @Test fun aFullPageGivesItsLastToTheNext() =
        assertEquals(listOf(listOf("a", "k", "b", "c"), listOf("d", "e", "f", "g"), listOf("h")),
            Grid.drop(listOf(listOf("a", "b", "c", "d"), listOf("e", "f", "g", "h")), 0, 1, "k", 4, all))

    // a move on a full page, as home's drop does it: the place it left is a gap, then it is let go at `to`. The apps between
    // the two places close up toward the gap; it lands on the place it was let go at; nothing leaves the page
    private val full = List(30) { "a$it" }
    private fun move(from: Int, to: Int) = Grid.drop(listOf(full.toMutableList().apply { this[from] = "~" }), 0, to, full[from], 30, all)
    private fun moved(from: Int, to: Int) = listOf(full.toMutableList().apply { add(to, removeAt(from)) })
    @Test fun aMoveTowardTheEndOfAFullPageStaysOnIt() = assertEquals(moved(24, 29), move(24, 29))
    @Test fun aMoveFromTheStartToTheEndOfAFullPageStaysOnIt() = assertEquals(moved(0, 29), move(0, 29))
    @Test fun aMoveTowardTheStartOfAFullPageStaysOnIt() = assertEquals(moved(29, 24), move(29, 24))
    @Test fun aMoveOneOnStaysOnIt() = assertEquals(moved(5, 6), move(5, 6))
}
