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
}
