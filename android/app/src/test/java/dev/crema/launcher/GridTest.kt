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
}
